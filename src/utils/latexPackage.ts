import { levelPeriodLabel } from '../data/curricula';
import type { LangMode } from '../types';
import {
  buildStandalonePairTex,
  buildTexBundleSections,
  buildTexCoverAndToc,
  buildTexData,
  buildTexPreamble,
  safeTexFilename,
  type TexBundleInput,
  type TexExportLayoutOptions,
} from './latexExport';
import { buildLessonPrepTex, generateLessonPrepSheet } from './lessonPrep';
import { getSharedEvalMeta } from './schedule';
import { escapePlainTex } from './texHelpers';
import { buildZipArchive, decodeBase64DataUrl, type ZipEntryInput } from './zipBuilder';

export interface LatexPackageOptions {
  /** تضمين أوراق الفروض المستوردة (صور الصفحات / النصوص) داخل مجلد annexes/sujets_devoirs */
  includeExamAssets?: boolean;
  /** تضمين جذاذات الدروس التربوية الرسمية داخل مجلد annexes/fiches_pedagogiques */
  includeLessonPreps?: boolean;
  /** تضمين ملفات مستقلة جاهزة للتجميع الفردي لكل مستوى وثنائية داخل standalone/ */
  includeStandaloneCopies?: boolean;
  /** اللغة المعتمدة للجذاذات التربوية المرفقة */
  langMode?: LangMode;
}

export interface LatexPackageBuildResult {
  zipBytes: Uint8Array<ArrayBuffer>;
  fileCount: number;
  levelCount: number;
  classCount: number;
  pairCount: number;
  examAssetCount: number;
  lessonPrepCount: number;
  rootFolder: string;
  manifestPaths: string[];
}

interface PairUnit {
  bundle: TexBundleInput;
  bundleIndex: number;
  pairIndex: number;
  classIds: string[];
  classNames: string[];
  slug: string;
  prefix: string;
}

function splitBundlesIntoPairs(bundles: TexBundleInput[]): PairUnit[] {
  const units: PairUnit[] = [];
  const usedSlugs = new Set<string>();
  const makeUniqueSlug = (base: string): string => {
    const clean = safeTexFilename(base) || 'section';
    if (!usedSlugs.has(clean)) {
      usedSlugs.add(clean);
      return clean;
    }
    let suffix = 2;
    while (usedSlugs.has(`${clean}_${suffix}`)) suffix++;
    const unique = `${clean}_${suffix}`;
    usedSlugs.add(unique);
    return unique;
  };

  bundles.forEach((bundle, bundleIndex) => {
    const classes = bundle.state.config.classes;
    if (classes.length === 0) {
      units.push({
        bundle,
        bundleIndex,
        pairIndex: 0,
        classIds: [],
        classNames: bundle.curriculum.level.defaultClasses.slice(0, 2),
        slug: makeUniqueSlug(`${bundle.curriculum.level.file}_G1`),
        prefix: `B${bundleIndex + 1}P1:`,
      });
      return;
    }
    for (let i = 0; i < classes.length; i += 2) {
      const slice = classes.slice(i, i + 2);
      const pairIndex = Math.floor(i / 2);
      const pairNames = slice.map((c) => c.nom);
      const pairSlugPart = safeTexFilename(pairNames.join('_')) || `G${pairIndex + 1}`;
      units.push({
        bundle,
        bundleIndex,
        pairIndex,
        classIds: slice.map((c) => c.id),
        classNames: pairNames,
        slug: makeUniqueSlug(`${bundle.curriculum.level.file}_${pairSlugPart}`),
        prefix: `B${bundleIndex + 1}P${pairIndex + 1}:`,
      });
    }
  });
  return units;
}

function summarizeBundlesMeta(bundles: TexBundleInput[]) {
  const primary = bundles[0];
  const isMultiLevel = bundles.length > 1;
  const allClassNames = Array.from(
    new Set(bundles.flatMap((b) => b.state.config.classes.map((c) => c.nom)))
  );
  const allLevelShorts = bundles.map((b) => b.curriculum.level.short);

  const coverAR = isMultiLevel
    ? `الدفتر السنوي الشامل — جميع المستويات المسندة (${allLevelShorts.join(' ، ')})`
    : primary.curriculum.level.cover;
  const coverFR = isMultiLevel
    ? `Édition intégrale — ${allLevelShorts.join(' / ')}`
    : primary.curriculum.level.coverFR;
  const semFR = isMultiLevel
    ? 'ANNÉE SCOLAIRE COMPLÈTE'
    : levelPeriodLabel(primary.curriculum.level, 'fr');

  const classesSummaryLatex =
    allClassNames.length > 0
      ? `\\LR{\\textbf{\\large \\textcolor{tealaccent}{${allClassNames.map((n) => escapePlainTex(n)).join(' -- ')}}}}`
      : '\\LR{\\textbf{\\large \\textcolor{tealaccent}{\\ClasseA} -- \\textcolor{tealaccent}{\\ClasseB}}}';

  const normsSummaryLatex = isMultiLevel
    ? `${bundles.length} مستويات تعليمية \\quad|\\quad ${allClassNames.length} أقسام مسندة \\quad|\\quad متوافق مع المذكرة الوزارية 142-08`
    : `المعامل \\LR{\\textbf{${primary.curriculum.level.coefficient ?? '—'}}} \\quad|\\quad ${primary.curriculum.level.weeklyHours} س/أسبوع \\quad|\\quad ${primary.curriculum.level.dsCount ?? 3} فروض محروسة (${primary.curriculum.level.dsDurationHours ?? 2}س)`;

  return {
    primary,
    isMultiLevel,
    allClassNames,
    allLevelShorts,
    coverAR,
    coverFR,
    semFR,
    classesSummaryLatex,
    normsSummaryLatex,
  };
}

/**
 * Generates ONE self-contained standalone XeLaTeX document (.tex) combining ALL
 * classes and ALL selected levels, ready for immediate Overleaf or xelatex compilation.
 */
export function buildCompleteBookStandaloneTex(
  bundles: TexBundleInput[],
  layoutOptions: TexExportLayoutOptions = {}
): string {
  if (bundles.length === 0) return '';
  const pairs = splitBundlesIntoPairs(bundles);
  const meta = summarizeBundlesMeta(bundles);
  const primary = meta.primary;

  const preamble = buildTexPreamble(primary.state, primary.curriculum, layoutOptions, {
    asStyPackage: false,
    pdfTitle: meta.isMultiLevel
      ? `Cahier de Textes Intégral -- Mathématiques (${meta.allLevelShorts.join(', ')})`
      : `Cahier de Textes -- Mathématiques -- ${primary.curriculum.level.nameFR}`,
    pdfSubject: meta.semFR,
    defaultClassA: pairs[0]?.classNames[0],
    defaultClassB: pairs[0]?.classNames[1] || ' ',
  });

  const coverAndToc = buildTexCoverAndToc(
    {
      semFR: meta.semFR,
      coverAR: meta.coverAR,
      coverFR: meta.coverFR,
      classesSummaryLatex: meta.classesSummaryLatex,
      normsSummaryLatex: meta.normsSummaryLatex,
    },
    layoutOptions
  );

  const bodyChunks = pairs.map((unit, idx) => {
    const dataTex = buildTexData(
      unit.bundle.state,
      unit.bundle.curriculum,
      unit.classIds,
      unit.prefix
    );
    const sectionTex = buildTexBundleSections(
      unit.bundle.state,
      unit.bundle.curriculum,
      unit.classIds,
      layoutOptions,
      {
        dataPrefix: unit.prefix,
        includeProfileSection: idx === 0,
        includeAdminSection: idx === pairs.length - 1,
        includeLevelDivider: pairs.length > 1,
        pairTag: unit.classNames.join(' / '),
      }
    );
    return `% ==============================================================================
% [${idx + 1}/${pairs.length}] ${unit.bundle.curriculum.level.nameFR} (${unit.classNames.join(' / ')})
% ==============================================================================
${dataTex}
${sectionTex}`;
  });

  return `${preamble}

\\begin{document}
${coverAndToc}
${bodyChunks.join('\n\n')}
\\end{document}
`;
}

function buildLatexmkrc(): string {
  return `# Auto-configuration XeLaTeX pour Overleaf et compilation locale (latexmk)
$pdf_mode = 5;
$xelatex = 'xelatex -interaction=nonstopmode -synctex=1 %O %S';
$bibtex_use = 0;
$max_repeat = 3;
`;
}

function buildPackageReadme(
  bundles: TexBundleInput[],
  pairs: PairUnit[],
  layoutOptions: TexExportLayoutOptions,
  stats: {
    hasLogo: boolean;
    examAssetCount: number;
    lessonPrepCount: number;
    includeStandaloneCopies: boolean;
  }
): string {
  const primary = bundles[0];
  const cfg = primary.state.config;
  const levelsList = bundles
    .map(
      (b) =>
        `- **${b.curriculum.level.name}** (\`${b.curriculum.level.short}\`): ${b.state.config.classes.map((c) => c.nom).join('، ')}`
    )
    .join('\n');

  return `# حزمة LaTeX الرسمية لدفتر النصوص — مادة الرياضيات (التعليم الثانوي التأهيلي بالمغرب)

تم توليد هذه الحزمة الاحترافية تلقائياً وفق **التوجيهات التربوية الرسمية لمادة الرياضيات** و**المذكرة الوزارية رقم 142-08** الخاصة بالتقويم التربوي والمراقبة المستمرة.

- **المؤسسة:** ${cfg.lycee || '—'} ${cfg.lyceeFR ? `(${cfg.lyceeFR})` : ''}
- **الأستاذ(ة):** ${cfg.prof || '—'} ${cfg.profFR ? `(${cfg.profFR})` : ''}
- **الموسم الدراسي:** ${cfg.annee || '—'}
- **إعدادات الإخراج:** حزمة العربية \`${layoutOptions.arabicEngine ?? 'arabxetex_polyglossia'}\` (أرقام \`${layoutOptions.arabicNumerals ?? 'maghrib'}\`) · خريطة الألوان \`${layoutOptions.headerPalette ?? 'men_official'}\` · نمط الجداول \`${layoutOptions.tableStyle ?? 'editorial_booktabs'}\` · الإطار \`${layoutOptions.pageFrame ?? 'double'}\` · الخط \`${layoutOptions.fontPreset ?? 'amiri_ibm'}\` (\`${layoutOptions.fontSizePt ?? 10}pt\`) · التسليك \`${layoutOptions.bindingMode ?? 'rtl_single'}\`

## المستويات والأقسام المضمَّنة
${levelsList}

## بنية الحزمة
- \`main.tex\` : الملف الرئيسي الجامع لكل المستويات والأقسام المختارة.
- \`preamble_maroc_maths.sty\` : حزمة التنسيق الرسمية (الخطوط العربية، الاختصارات الرياضية المغربية \`\\R, \\N, \\Z, \\vect, \\intervalcc...\`, الإطارات، بطاقات المذكرة 142-08، المبيانات، ألسنة الفهرسة).
- \`latexmkrc\` : إعداد تلقائي لمحرك **XeLaTeX** للتجميع السريع.
- \`data/\` : ملفات المعطيات المفصولة لكل مستوى وثنائية أقسام (${pairs.length} ملفات).
- \`sections/\` : المقاطع البيداغوجية المنظمة لكل مستوى وثنائية (${pairs.length} ملفات).${
    stats.includeStandaloneCopies
      ? `\n- \`standalone/\` : نسخ مستقلة جاهزة للتجميع الفردي لكل ثنائية أقسام (${pairs.length} ملفات).`
      : ''
  }${stats.hasLogo ? '\n- `assets/` : شعار المؤسسة المضمَّن تلقائياً في صفحة الغلاف.' : ''}${
    stats.examAssetCount > 0
      ? `\n- \`annexes/sujets_devoirs/\` : مرفقات وصفحات مواضيع الفروض المستوردة (${stats.examAssetCount} ملفات) مدرجة تلقائياً داخل الدفتر.`
      : ''
  }${
    stats.lessonPrepCount > 0
      ? `\n- \`annexes/fiches_pedagogiques/\` : جذاذات إعداد الدروس الرسمية بصيغة XeLaTeX (${stats.lessonPrepCount} جذاذة).`
      : ''
  }

---

## طريقة التجميع إلى PDF (بضغطة واحدة)

### 1. عبر Overleaf (موصى به — بدون تثبيت)
1. افتح [Overleaf](https://www.overleaf.com) ← **New Project** ← **Upload Project**.
2. ارفع ملف \`.zip\` مباشرة كما هو.
3. من قائمة **Menu** ← **Compiler** اختر **XeLaTeX** (مع وجود \`latexmkrc\` يتم تفعيله تلقائياً).
4. اضغط **Recompile** مرتين لتحديث الفهرس المطبوع وأرقام الصفحات (\`LastPage\`).

### 2. محلياً عبر TeX Live أو MiKTeX
\`\`\`bash
latexmk -xelatex main.tex
# أو يدوياً (مرتين لتحديث الفهرس):
xelatex main.tex && xelatex main.tex
\`\`\`

### 3. نصائح الطباعة الرسمية
- الحجم: **A4** بنسبة **100%** (دون تقليص).
- عند تفعيل الطباعة على الوجهين (\`rtl_duplex\`): اختر **القلب على الحافة الطويلة (Long-Edge)**؛ هامش التسليك (22 مم) والأرقام الخارجية وألسنة الفهرسة تتناوب تلقائياً بين الوجه والظهر.
`;
}

/**
 * Builds a complete, ready-to-compile professional XeLaTeX ZIP package (.zip)
 * containing the entire Cahier de Textes (all selected levels & classes),
 * reusable Moroccan math `.sty` style package, modular data & sections,
 * Overleaf `latexmkrc`, custom logo, imported exam paper images, and optional lesson prep sheets.
 */
export function buildFullLatexPackageZip(
  bundles: TexBundleInput[],
  layoutOptions: TexExportLayoutOptions = {},
  pkgOptions: LatexPackageOptions = {}
): LatexPackageBuildResult {
  const includeExamAssets = pkgOptions.includeExamAssets ?? true;
  const includeLessonPreps = pkgOptions.includeLessonPreps ?? true;
  const includeStandaloneCopies = pkgOptions.includeStandaloneCopies ?? true;
  const langMode: LangMode = pkgOptions.langMode ?? 'bilingual';

  const rootFolder = 'cahier_textes_maths';
  const pairs = splitBundlesIntoPairs(bundles);
  const meta = summarizeBundlesMeta(bundles);
  const primary = meta.primary;

  const entries: ZipEntryInput[] = [];
  const docClassOpts =
    layoutOptions.bindingMode === 'rtl_duplex'
      ? `a4paper,${layoutOptions.fontSizePt ?? 10}pt,twoside`
      : `a4paper,${layoutOptions.fontSizePt ?? 10}pt`;

  // 1. Custom institution logo (if uploaded as PNG/JPEG data URL)
  const decodedLogo = decodeBase64DataUrl(primary.state.config.customLogo);
  let logoRelativePath: string | undefined;
  if (decodedLogo) {
    logoRelativePath = `assets/logo_etablissement.${decodedLogo.ext}`;
    entries.push({
      path: `${rootFolder}/${logoRelativePath}`,
      content: decodedLogo.bytes,
    });
  }

  // 2. Reusable Moroccan Mathematics .sty style package
  const styContent = buildTexPreamble(primary.state, primary.curriculum, layoutOptions, {
    asStyPackage: true,
    pdfTitle: meta.isMultiLevel
      ? `Cahier de Textes Intégral -- Mathématiques (${meta.allLevelShorts.join(', ')})`
      : `Cahier de Textes -- Mathématiques -- ${primary.curriculum.level.nameFR}`,
    pdfSubject: meta.semFR,
    defaultClassA: pairs[0]?.classNames[0],
    defaultClassB: pairs[0]?.classNames[1] || ' ',
  });
  entries.push({
    path: `${rootFolder}/preamble_maroc_maths.sty`,
    content: styContent,
  });

  // 3. Extract imported exam paper pages (JPEG) once per level/eval
  let examAssetCount = 0;
  const examPathsByBundle = new Map<string, Record<string, string[]>>();

  if (includeExamAssets) {
    bundles.forEach((b) => {
      const levelKey = b.curriculum.level.key;
      const evMap: Record<string, string[]> = {};
      b.curriculum.level.evals.forEach((ev) => {
        const shared = getSharedEvalMeta(b.state, ev.id);
        const paper = shared.subjectPaper;
        if (!paper || paper.includeInPrint === false) return;
        const pagePaths: string[] = [];
        if (Array.isArray(paper.pages) && paper.pages.length > 0) {
          paper.pages.forEach((pageDataUrl, pIdx) => {
            const decoded = decodeBase64DataUrl(pageDataUrl);
            if (!decoded) return;
            const rel = `annexes/sujets_devoirs/${safeTexFilename(b.curriculum.level.file)}_${safeTexFilename(ev.id)}_p${pIdx + 1}.${decoded.ext}`;
            entries.push({
              path: `${rootFolder}/${rel}`,
              content: decoded.bytes,
            });
            pagePaths.push(rel);
            examAssetCount++;
          });
        }
        if (pagePaths.length > 0) {
          evMap[ev.id] = pagePaths;
        }
      });
      examPathsByBundle.set(levelKey, evMap);
    });
  }

  // 4. Modular data/*.tex, sections/*.tex, and optional standalone/*.tex
  const mainInputs: string[] = [];

  pairs.forEach((unit, idx) => {
    const dataRel = `data/donnees_${unit.slug}.tex`;
    const sectionRel = `sections/section_${unit.slug}.tex`;

    const dataTex = buildTexData(
      unit.bundle.state,
      unit.bundle.curriculum,
      unit.classIds,
      unit.prefix
    );
    const sectionTex = buildTexBundleSections(
      unit.bundle.state,
      unit.bundle.curriculum,
      unit.classIds,
      layoutOptions,
      {
        dataPrefix: unit.prefix,
        examAssetsPrefix: 'annexes/sujets_devoirs',
        examPageImagePaths: examPathsByBundle.get(unit.bundle.curriculum.level.key),
        includeProfileSection: idx === 0,
        includeAdminSection: idx === pairs.length - 1,
        includeLevelDivider: pairs.length > 1,
        pairTag: unit.classNames.join(' / '),
      }
    );

    entries.push({ path: `${rootFolder}/${dataRel}`, content: dataTex });
    entries.push({ path: `${rootFolder}/${sectionRel}`, content: sectionTex });

    mainInputs.push(
      `% --- [${idx + 1}/${pairs.length}] ${unit.bundle.curriculum.level.nameFR} (${unit.classNames.join(' / ')}) ---`,
      `\\input{${dataRel}}`,
      `\\input{${sectionRel}}`,
      ''
    );

    if (includeStandaloneCopies) {
      const standaloneTex = buildStandalonePairTex(
        unit.bundle.state,
        unit.bundle.curriculum,
        unit.classIds,
        layoutOptions
      );
      entries.push({
        path: `${rootFolder}/standalone/${unit.slug}_complet.tex`,
        content: standaloneTex,
      });
    }
  });

  // 5. Master main.tex
  const coverAndToc = buildTexCoverAndToc(
    {
      semFR: meta.semFR,
      coverAR: meta.coverAR,
      coverFR: meta.coverFR,
      classesSummaryLatex: meta.classesSummaryLatex,
      normsSummaryLatex: meta.normsSummaryLatex,
      logoRelativePath,
    },
    layoutOptions
  );

  const mainTex = `% !TEX program = xelatex
% !TEX TS-program = xelatex
% !TEX encoding = UTF-8 Unicode
% ==============================================================================
% دفتر النصوص الرسمي الكامل -- مادة الرياضيات (التعليم الثانوي التأهيلي بالمغرب)
% ملف رئيسي جامع (${bundles.length} مستوى / ${meta.allClassNames.length} أقسام)
% متوافق مع التوجيهات التربوية والمذكرة الوزارية 142-08 والهوية البصرية للوزارة
% حزمة العربية: ${layoutOptions.arabicEngine ?? 'arabxetex_polyglossia'} | خريطة الألوان: ${layoutOptions.headerPalette ?? 'men_official'}
% طريقة التجميع: xelatex main.tex (مرتين لتحديث الفهرس وأرقام الصفحات)
% ==============================================================================
\\documentclass[${docClassOpts}]{article}
\\usepackage{preamble_maroc_maths}

\\begin{document}
${coverAndToc}
${mainInputs.join('\n')}
\\end{document}
`;
  entries.unshift({ path: `${rootFolder}/main.tex`, content: mainTex });

  // 6. Optional Moroccan Lesson Prep Sheets (جذاذات الدروس الرسمية)
  let lessonPrepCount = 0;
  if (includeLessonPreps) {
    bundles.forEach((b) => {
      b.curriculum.chapters.forEach((ch) => {
        const sheet = generateLessonPrepSheet(b.state, b.curriculum, ch.id, 'ALL', langMode);
        const prepTex = buildLessonPrepTex(sheet, b.state, b.curriculum);
        const prepFile = `annexes/fiches_pedagogiques/${safeTexFilename(b.curriculum.level.file)}_Fiche_L${String(ch.n).padStart(2, '0')}.tex`;
        entries.push({
          path: `${rootFolder}/${prepFile}`,
          content: prepTex,
        });
        lessonPrepCount++;
      });
    });
  }

  // 7. latexmkrc & README.md
  entries.push({ path: `${rootFolder}/latexmkrc`, content: buildLatexmkrc() });
  entries.push({
    path: `${rootFolder}/README.md`,
    content: buildPackageReadme(bundles, pairs, layoutOptions, {
      hasLogo: Boolean(logoRelativePath),
      examAssetCount,
      lessonPrepCount,
      includeStandaloneCopies,
    }),
  });

  const zipBytes = buildZipArchive(entries);

  return {
    zipBytes,
    fileCount: entries.length,
    levelCount: bundles.length,
    classCount: meta.allClassNames.length,
    pairCount: pairs.length,
    examAssetCount,
    lessonPrepCount,
    rootFolder,
    manifestPaths: entries.map((e) => e.path),
  };
}
