import type { BuiltCurriculum } from '../data/curricula';
import type {
  IndexedChapter,
  ItemBadge,
  LangMode,
  LessonPrepPhaseRow,
  LessonPrepSheetData,
  SemesterState,
} from '../types';
import {
  formatDidacticList,
  getLessonDidactics,
  getLessonDidacticsFR,
} from '../data/lessonDidactics';
import { getOfficialTextbooksForTrack } from '../data/textbookRefs';
import { formatDateFR, getLogEntry, isoDate } from './schedule';
import { texifyInlineMath, texifyMathAware, wrapFrenchWithMath } from './texHelpers';

function badgeLabelFR(badge: ItemBadge): string {
  switch (badge) {
    case 'تذكير':
      return 'Rappel';
    case 'نشاط بنائي':
      return "Activité d'approche";
    case 'تعريف':
      return 'Définition';
    case 'خاصية':
      return 'Propriété';
    case 'مبرهنة':
      return 'Théorème';
    case 'طريقة':
      return 'Méthode';
    case 'تطبيق':
      return 'Application';
    case 'TICE':
      return 'TICE';
    default:
      return String(badge);
  }
}

function examContextForTrack(trackCode: string, lang: LangMode): string {
  const isNational = /^(2BSE|2BSM|2BECO|2BSGC|2BSTE|2BLSH)$/i.test(trackCode);
  const isRegional = /^1BLSH$/i.test(trackCode);
  if (lang === 'biof') {
    if (isNational) return "et extraits de sujets du Bac National";
    if (isRegional) return "et sujets de l'Examen Régional Unifié";
    return 'et problèmes de synthèse / devoirs surveillés';
  }
  if (isNational) return 'ونماذج الامتحان الوطني الموحد';
  if (isRegional) return 'ونماذج الامتحان الجهوي الموحد';
  return 'ونماذج الفروض المحروسة ومسائل التوليف';
}

function allocatePhaseMinutes(weights: number[], budget: number): number[] {
  if (weights.length === 0) return [];
  const totalW = weights.reduce((a, b) => a + b, 0) || weights.length;
  const unit = budget >= weights.length * 5 ? 5 : 1;
  const totalUnits = Math.round(budget / unit);
  const exact = weights.map((w) => ((w || 1) / totalW) * totalUnits);
  const mins = exact.map((e) =>
    totalUnits >= weights.length ? Math.max(1, Math.floor(e)) : Math.floor(e)
  );
  let used = mins.reduce((a, b) => a + b, 0);
  const order = exact
    .map((e, idx) => ({ idx, rem: e - Math.floor(e) }))
    .sort((a, b) => b.rem - a.rem);
  let cursor = 0;
  while (used < totalUnits) {
    mins[order[cursor % order.length].idx] += 1;
    used += 1;
    cursor += 1;
  }
  while (used > totalUnits) {
    let maxIdx = 0;
    for (let i = 1; i < mins.length; i++) {
      if (mins[i] > mins[maxIdx]) maxIdx = i;
    }
    if (mins[maxIdx] <= 0) break;
    mins[maxIdx] -= 1;
    used -= 1;
  }
  const result = mins.map((u) => u * unit);
  const diff = budget - result.reduce((a, b) => a + b, 0);
  if (diff !== 0 && result.length > 0) {
    let maxIdx = 0;
    for (let i = 1; i < result.length; i++) {
      if (result[i] > result[maxIdx]) maxIdx = i;
    }
    result[maxIdx] += diff;
  }
  return result;
}

function didacticRolesForBadge(
  badge: ItemBadge,
  lang: LangMode,
  chapterLabel = ''
): { teacher: string; student: string; eval: string } {
  if (lang === 'biof') {
    switch (badge) {
      case 'تذكير':
        return {
          teacher: 'Mobilise les prérequis par des questions ciblées.',
          student: 'Répond, rappelle les formules et corrige ses erreurs.',
          eval: 'Évaluation diagnostique orale / rapide.',
        };
      case 'نشاط بنائي':
        return {
          teacher: `Propose la situation-problème${chapterLabel ? ` (« ${chapterLabel} »)` : ''}, observe et oriente sans donner la réponse.`,
          student: 'Explore, conjecture, confronte en binôme et formule un résultat.',
          eval: 'Observation des démarches et mise en commun.',
        };
      case 'TICE':
        return {
          teacher: 'Projette et pilote la simulation (GeoGebra / Tableur).',
          student: 'Observe les invariants, vérifie les conjectures et interprète.',
          eval: 'Validation graphique des conjectures.',
        };
      case 'تطبيق':
        return {
          teacher: 'Gère la recherche individuelle et accompagne les élèves en difficulté.',
          student: 'Résout l’application au cahier et rédige la solution au tableau.',
          eval: 'Évaluation formative et remédiation immédiate.',
        };
      default:
        return {
          teacher: 'Institutionnalise le savoir mathématique et précise les conditions.',
          student: 'Participe à la démonstration, note la synthèse et pose des questions.',
          eval: 'Vérification de la compréhension par un exemple direct.',
        };
    }
  }

  switch (badge) {
    case 'تذكير':
      return {
        teacher: 'يستحضر المكتسبات القبلية عبر أسئلة مركزة ويعالج التعثرات الآنية.',
        student: 'يسترجع المعارف السابقة ويشارك في التصحيح الجماعي.',
        eval: 'تقويم تشخيصي شفهي / سريع على الألواح أو الدفاتر.',
      };
    case 'نشاط بنائي':
      return {
        teacher: `يقترح الوضعية البنائية${chapterLabel ? ` الخاصة بـ« ${chapterLabel} »` : ''}، ينظم العمل، ويواكب دون تقديم الجواب الجاهز.`,
        student: 'يبحث، يلاحظ، يقترح فرضيات ويناقشها لبناء المفهوم.',
        eval: 'ملاحظة سيرورات البحث وتقويم الفرضيات المصاغة.',
      };
    case 'TICE':
      return {
        teacher: 'يستثمر البرنام (GeoGebra / المجدول) للمعاينة البصرية وبناء الحدس.',
        student: 'يلاحظ المتغيرات والثوابت ويستخلص الخاصيات أو الحلول المبيانية.',
        eval: 'مطابقة النتائج الجبرية بالمعاينة التفاعلية.',
      };
    case 'تطبيق':
      return {
        teacher: 'يمرر التمرين التطبيقي، يرصد الأخطاء الشائعة ويوجه التصحيح.',
        student: 'ينجز التطبيق فرديا في دفتر البحث ثم يصوغ الحل على السبورة.',
        eval: 'تقويم تكويني فوري ومعالجة الصعوبات المرصودة.',
      };
    case 'طريقة':
      return {
        teacher: 'يبرز المنهجية التقنية وخطوات الحل المضبوطة مع التنبيه للأخطاء الشائعة.',
        student: 'يتدرب على الخوارزمية أو التقنية ويطبقها في أمثلة متدرجة.',
        eval: 'التحقق من سلامة المنهجية والبرهان.',
      };
    default:
      return {
        teacher: 'يمأسس المعرفة الرياضية ويبرز شروط التطبيق والترميز السليم.',
        student: 'يساهم في صياغة التعريف/الخاصية/البرهان ويدوّن الملخص المنظم.',
        eval: 'مثال تطبيقي مباشر للتحقق من الاستيعاب.',
      };
  }
}

export function generateLessonPrepSheet(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  chapterId: string,
  sectionScope = 'ALL',
  langVariant: LangMode = 'bilingual'
): LessonPrepSheetData {
  const chIdx = curriculum.chapters.findIndex((c) => c.id === chapterId);
  const chapter: IndexedChapter =
    chIdx >= 0 ? curriculum.chapters[chIdx] : curriculum.chapters[0];
  const resolvedIdx = chIdx >= 0 ? chIdx : 0;

  const isSpecificSec = sectionScope !== 'ALL' && Number.isFinite(Number(sectionScope));
  const secIdxNum = isSpecificSec ? Number(sectionScope) : -1;
  const targetSection = isSpecificSec ? chapter.sections[secIdxNum] : undefined;

  const prevChapter = resolvedIdx > 0 ? curriculum.chapters[resolvedIdx - 1] : null;
  const nextChapter =
    resolvedIdx < curriculum.chapters.length - 1
      ? curriculum.chapters[resolvedIdx + 1]
      : null;

  // معطيات ديدكتيكية خاصة بالدرس (عربية أو فرنسية BIOF) — تحل محل الصيغ العامة عند توفرها
  const diagFrItems = curriculum.level.diagnosticItems
    .slice(3, 6)
    .map((d) => d.fr)
    .filter(Boolean);
  const didactics =
    langVariant === 'biof'
      ? getLessonDidacticsFR(
          chapter,
          prevChapter,
          nextChapter,
          curriculum.level.nameFR,
          diagFrItems
        )
      : getLessonDidactics(curriculum.level.key, chapter.id);

  // Prerequisites
  const diagSummary = curriculum.level.diagnosticItems
    .slice(3, 5)
    .map((d) => (langVariant === 'biof' ? d.fr : d.ar))
    .join(' · ');

  const prerequisites = didactics
    ? formatDidacticList(didactics.prerequisites)
    : langVariant === 'biof'
      ? [
          prevChapter ? `Notions du chapitre précédent : ${prevChapter.fr}.` : '',
          diagSummary || 'Calcul algébrique, équations/inéquations et fonctions de référence.',
        ]
          .filter(Boolean)
          .join(' ')
      : [
          prevChapter ? `مكتسبات الدرس السابق (${prevChapter.ar}).` : '',
          diagSummary || 'الحساب الجبري، حل المعادلات والمتراجحات، والمكتسبات القبلية للأسدس/السلك.',
        ]
          .filter(Boolean)
          .join(' ');

  // Extensions
  const extensions = didactics
    ? formatDidacticList(didactics.extensions)
    : langVariant === 'biof'
      ? nextChapter
        ? `Préparation directe au chapitre « ${nextChapter.fr} », aux problèmes de synthèse et aux disciplines scientifiques (Physique / SVT).`
        : 'Réinvestissement dans les problèmes de synthèse, le Baccalauréat National et les sciences physiques.'
      : nextChapter
        ? `امتداد مباشر نحو درس « ${nextChapter.ar} »، المسائل التوليفية، والفيزياء والعلوم التجريبية.`
        : 'استثمار المفهوم في المسائل التوليفية، الفروض المحروسة، وتطبيقات المواد العلمية.';

  // Pedagogical Tools (with official Moroccan textbooks for this track)
  const hasTice = chapter.items.some((it) => it.badge === 'TICE');
  const textbooks = getOfficialTextbooksForTrack(curriculum.level.trackCode, langVariant);
  const tools =
    langVariant === 'biof'
      ? `Tableau, manuel scolaire (${textbooks}), calculatrice scientifique${hasTice ? ', vidéoprojecteur et GeoGebra' : ''}.`
      : `السبورة، الكتاب المدرسي (${textbooks})، الآلة الحاسبة العلمية، وثائق الأستاذ${hasTice ? '، الحاسوب والمسلاط الضوئي وبرنام GeoGebra' : ''}.`;

  // Items included in scope
  const scopedItems = isSpecificSec
    ? chapter.items.filter((it) => it.secIdx === secIdxNum)
    : chapter.items;

  // Aggregate existing class exercises/homework from state.real across all assigned classes
  const loggedNotes: string[] = [];
  const loggedHomeworks: string[] = [];
  state.config.classes.forEach((cls) => {
    const classNotes: string[] = [];
    const classHws: string[] = [];
    scopedItems.forEach((it) => {
      const log = getLogEntry(state, cls.id, it.id);
      if (log.note) classNotes.push(log.note);
      if (log.homework) classHws.push(log.homework);
    });
    const prefix = state.config.classes.length > 1 ? `[${cls.nom}] ` : '';
    if (classNotes.length > 0) loggedNotes.push(`${prefix}${classNotes.join(' ؛ ')}`);
    if (classHws.length > 0) loggedHomeworks.push(`${prefix}${classHws.join(' ؛ ')}`);
  });

  // Build didactic scenario rows with exact duration reconciliation against totalScopeHours
  const totalScopeHours = isSpecificSec
    ? scopedItems.reduce((acc, it) => acc + it.hours, 0)
    : chapter.h;
  const targetTotalMins =
    scopedItems.length > 0 ? Math.max(15, Math.round(totalScopeHours * 60)) : 0;
  const closingMins =
    scopedItems.length === 0
      ? 0
      : targetTotalMins >= 90
        ? 15
        : targetTotalMins >= 60
          ? 10
          : 0;
  const itemsBudget = Math.max(0, targetTotalMins - closingMins);
  const itemDurations = allocatePhaseMinutes(
    scopedItems.map((it) => Math.max(0.01, it.hours || it.weight || 1)),
    itemsBudget
  );

  const chapterTitleLabel = langVariant === 'biof' ? chapter.fr : chapter.ar;
  const phases: LessonPrepPhaseRow[] = scopedItems.map((it, idx) => {
    const roles = didacticRolesForBadge(it.badge, langVariant, chapterTitleLabel);
    const secTitle = chapter.sections[it.secIdx];
    const badgeLabel = langVariant === 'biof' ? badgeLabelFR(it.badge) : it.badge;
    const phaseHeader =
      langVariant === 'biof'
        ? `[${badgeLabel}] ${secTitle?.fr || ''}`
        : `[${badgeLabel}] ${secTitle?.ar || ''}`;

    const content =
      langVariant === 'biof'
        ? it.fr
        : langVariant === 'ar'
          ? it.ar
          : `${it.ar}\n(${it.fr})`;

    const mins = itemDurations[idx] ?? 15;
    return {
      id: `PH_${idx + 1}_${it.id}`,
      phase: phaseHeader.trim(),
      content,
      teacherRole: roles.teacher,
      studentRole: roles.student,
      durationMin: mins,
      evalNotes: roles.eval,
    };
  });

  if (phases.length > 0 && closingMins > 0) {
    phases.push({
      id: `PH_SYNTH_${chapter.id}`,
      phase: langVariant === 'biof' ? 'Bilan & Consolidation' : 'تقويم تكويني ختامي وتكليف بواجب',
      content:
        langVariant === 'biof'
          ? 'Synthèse des acquis essentiels du chapitre et présentation des exercices de maison.'
          : 'تلخيص المعارف الأساسية والمفاهيم المهيكلة للدرس، وتكليف المتعلمين بتمارين للدعم والتثبيت.',
      teacherRole:
        langVariant === 'biof'
          ? 'Récapitule les points clés et assigne les exercices ciblés.'
          : 'يوجّه لخلاصة الدرس ويقترح تمارين متدرجة الصعوبة.',
      studentRole:
        langVariant === 'biof'
          ? 'Formule les points retenus et note le travail à domicile.'
          : 'يشارك في التركيب ويدون التمارين المطلوبة.',
      durationMin: closingMins,
      evalNotes:
        langVariant === 'biof' ? 'Contrôle des cahiers et suivi.' : 'مراقبة الدفاتر وتتبع الإنجاز.',
    });
  }

  const orientations = didactics
    ? formatDidacticList(didactics.orientations)
    : langVariant === 'biof'
      ? `Respecter la progression officielle (${curriculum.level.nameFR}). Privilégier les situations d'approche avant l'institutionnalisation, veiller à la rigueur rédactionnelle et intégrer l'outil informatique (GeoGebra) lorsque pertinent.`
      : `احترام التوجيهات التربوية لمادة الرياضيات بالتعليم الثانوي التأهيلي (${curriculum.level.name})، الانطلاق من وضعيات بنائية دالة، إكساب المتعلمين دقة الصياغة والبرهان الرياضي، والانتقال المتدرج من البسيط نحو التوليف${hasTice ? ' مع إدماج تكنولوجيا المعلومات (GeoGebra)' : ''}.`;

  const difficultiesRemediation = didactics
    ? langVariant === 'biof'
      ? `Difficultés probables :\n${formatDidacticList(didactics.difficulties)}\nPistes de remédiation :\n${formatDidacticList(didactics.remediation)}`
      : `الصعوبات المحتملة:\n${formatDidacticList(didactics.difficulties)}\nسبل المعالجة:\n${formatDidacticList(didactics.remediation)}`
    : langVariant === 'biof'
      ? '• Difficultés probables : erreurs de calcul algébrique, confusion dans les conditions d’application des théorèmes, mauvaise lecture graphique.\n• Remédiation : proposer des contre-exemples ciblés, expliciter les hypothèses avant toute application et guider par des schémas.'
      : '• الصعوبات المحتملة: أخطاء في الحساب الجبري والتعميل، خلط في شروط تطبيق المبرهنات، وصعوبة التأويل الهندسي/المبياني.\n• سبل المعالجة: اعتماد أمثلة مضادة لتصحيح التمثلات، إبراز الشروط اللازمة قبل التطبيق، وتبسيط المفاهيم عبر التمثيل المبياني والتمارين الموجهة.';

  const examContext = examContextForTrack(curriculum.level.trackCode, langVariant);
  const exercisesHomework =
    [
      loggedNotes.length > 0
        ? langVariant === 'biof'
          ? `Exercices de classe consignés : ${loggedNotes.join(' ; ')}`
          : `تمارين القسم المسجلة: ${loggedNotes.join(' ؛ ')}`
        : '',
      loggedHomeworks.length > 0
        ? langVariant === 'biof'
          ? `Devoirs à domicile : ${loggedHomeworks.join(' ; ')}`
          : `الواجبات المنزلية: ${loggedHomeworks.join(' ؛ ')}`
        : '',
      !loggedNotes.length && !loggedHomeworks.length
        ? langVariant === 'biof'
          ? `Série d’exercices progressifs tirés de (${textbooks}) : application directe, approfondissement ${examContext}.`
          : `سلسلة تمارين متدرجة من (${textbooks}): تطبيقات مباشرة لتثبيت التعاريف والخاصيات + تمارين للتعمق والتوليف (${examContext}).`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

  const hrsStr = totalScopeHours.toFixed(1).replace(/\.0$/, '');
  const durationLabel =
    langVariant === 'biof'
      ? `${hrsStr} h (${chapter.w !== '—' ? `Semaines ${chapter.w}` : 'Séance planifiée'})`
      : `${hrsStr} س (${chapter.w !== '—' ? `الأسابيع ${chapter.w}` : 'حصة مجدولة'})`;

  return {
    chapterId: chapter.id,
    sectionScope,
    sheetNumber: `${chapter.n}${isSpecificSec ? `.${secIdxNum + 1}` : ''}`,
    prepDate: isoDate(new Date()),
    langVariant,
    titleAR: targetSection
      ? `الدرس ${chapter.n}: ${chapter.ar} — ${targetSection.ar}`
      : `الدرس ${chapter.n}: ${chapter.ar}`,
    titleFR: targetSection
      ? `Chapitre ${chapter.n} : ${chapter.fr} — ${targetSection.fr}`
      : `Chapitre ${chapter.n} : ${chapter.fr}`,
    durationLabel,
    tools,
    prerequisites,
    extensions,
    capacities:
      langVariant === 'biof' && chapter.capacitiesFR.length > 0
        ? [...chapter.capacitiesFR]
        : [...chapter.capacities],
    orientations,
    phases,
    difficultiesRemediation,
    exercisesHomework,
  };
}

const GLYPH_TO_MATH: Record<string, string> = {
  '↔': '\\leftrightarrow ',
  '←': '\\leftarrow ',
  '→': '\\rightarrow ',
  '↦': '\\mapsto ',
  '∧': '\\wedge ',
  '∨': '\\vee ',
  'Δ': '\\Delta ',
  'α': '\\alpha ',
  'β': '\\beta ',
  'γ': '\\gamma ',
  'δ': '\\delta ',
  'ε': '\\varepsilon ',
  'θ': '\\theta ',
  'λ': '\\lambda ',
  'μ': '\\mu ',
  'π': '\\pi ',
  'ρ': '\\rho ',
  'σ': '\\sigma ',
  'φ': '\\varphi ',
  'ω': '\\omega ',
  'Σ': '\\Sigma ',
  'Ω': '\\Omega ',
};
const GLYPH_RE = new RegExp(`[${Object.keys(GLYPH_TO_MATH).join('')}]`, 'g');

/** الخطوط (Amiri / Times New Roman) تفتقد هذه الرموز: تُحوَّل إلى أوامر رياضية آمنة داخل/خارج $...$ */
function fixMissingGlyphs(tex: string): string {
  return tex
    .split(/(\$[^$]*\$)/g)
    .map((seg, i) =>
      seg.replace(GLYPH_RE, (g) => (i % 2 === 1 ? GLYPH_TO_MATH[g] : `$${GLYPH_TO_MATH[g].trim()}$`))
    )
    .join('');
}

function escTex(s: string): string {
  return fixMissingGlyphs(texifyMathAware(s));
}

/** يحافظ على أسطر النقط (•) داخل خلايا الجدول والفقرات في LaTeX */
function escTexLines(s: string): string {
  return s
    .split('\n')
    .map((line) => escTex(line))
    .join(' \\newline ');
}

/** تحويل آمن للنص الفرنسي مع الصيغ الرياضية في وثيقة XeLaTeX بالفرنسية (LTR) */
function escBiofTex(s: string): string {
  return String(s ?? '')
    .split('\n')
    .map((line) => {
      const converted = fixMissingGlyphs(texifyInlineMath(line));
      return /[\u0600-\u06FF]/.test(line)
        ? converted.replace(/([\u0600-\u06FF][\u0600-\u06FF\s،؛؟«»\-()0-9]*)/g, '\\textarabic{$1}')
        : converted;
    })
    .join(' \\newline ');
}

function buildLessonPrepPreambleTex(
  isBiof: boolean,
  c: SemesterState['config'],
  lv: BuiltCurriculum['level'],
  headerCenter: string
): string {
  const r = String.raw;
  if (isBiof) {
    const lyceeLabel = escBiofTex(c.lyceeFR || c.lycee);
    const profLabel = escBiofTex(c.profFR || c.prof);
    return [
      '% !TEX program = xelatex',
      '% !TEX TS-program = xelatex',
      '% !TEX encoding = UTF-8 Unicode',
      r`\documentclass[10pt,a4paper]{article}`,
      r`\usepackage[margin=1.25cm, includeheadfoot, headheight=16pt, footskip=7mm]{geometry}`,
      r`\usepackage{amsmath,amssymb,amsthm,mathtools}`,
      r`\usepackage[table]{xcolor}`,
      r`\usepackage{array,longtable,booktabs,enumitem,multicol,needspace}`,
      r`\usepackage{fancyhdr,lastpage}`,
      r`\usepackage[most]{tcolorbox}`,
      r`\usepackage{polyglossia}`,
      r`\setdefaultlanguage{french}`,
      r`\setotherlanguage[numerals=maghrib]{arabic}`,
      r`\IfFontExistsTF{Times New Roman}{%`,
      r`  \setmainfont{Times New Roman}%`,
      r`  \newfontfamily\frenchfont{Times New Roman}%`,
      r`}{%`,
      r`  \IfFontExistsTF{TeX Gyre Termes}{%`,
      r`    \setmainfont{TeX Gyre Termes}%`,
      r`    \newfontfamily\frenchfont{TeX Gyre Termes}%`,
      r`  }{%`,
      r`    \setmainfont{Latin Modern Roman}%`,
      r`    \newfontfamily\frenchfont{Latin Modern Roman}%`,
      r`  }%`,
      r`}`,
      r`\IfFontExistsTF{Amiri}{%`,
      r`  \newfontfamily\arabicfont[Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=1.02]{Amiri}%`,
      r`}{%`,
      r`  \newfontfamily\arabicfont[Script=Arabic,Renderer=HarfBuzz]{DejaVu Sans}%`,
      r`}`,
      r`\definecolor{tealhead}{RGB}{0,98,51}`,
      r`\definecolor{tealsoft}{RGB}{236,253,245}`,
      r`\definecolor{rowalt}{RGB}{246,252,249}`,
      r`\definecolor{goldaccent}{RGB}{200,157,60}`,
      r`\definecolor{linegray}{RGB}{172,198,185}`,
      r`\setlength{\parindent}{0pt}`,
      r`\setlength{\aboverulesep}{0pt}`,
      r`\setlength{\belowrulesep}{0pt}`,
      r`\setlength{\extrarowheight}{2.2pt}`,
      r`\clubpenalty=10000\widowpenalty=10000`,
      r`\pagestyle{fancy}\fancyhf{}`,
      r`\renewcommand{\headrulewidth}{0.7pt}`,
      r`\renewcommand{\headrule}{\hbox to\headwidth{\color{tealhead}\leaders\hrule height \headrulewidth\hfill}}`,
      r`\renewcommand{\footrulewidth}{0.5pt}`,
      r`\renewcommand{\footrule}{\hbox to\headwidth{\color{goldaccent}\leaders\hrule height \footrulewidth\hfill}}`,
      `\\fancyhead[L]{\\footnotesize\\bfseries\\textcolor{tealhead}{${lyceeLabel}}}`,
      `\\fancyhead[C]{\\footnotesize\\textcolor{tealhead}{${escBiofTex(headerCenter)} -- ${escBiofTex(lv.short)}}}`,
      `\\fancyhead[R]{\\footnotesize\\textbf{${escBiofTex(c.annee)}}}`,
      `\\fancyfoot[L]{\\footnotesize ${profLabel}}`,
      r`\fancyfoot[R]{\footnotesize\textbf{\thepage\,/\,\pageref{LastPage}}}`,
      r`\begin{document}`,
    ].join('\n');
  }

  return [
    '% !TEX program = xelatex',
    '% !TEX TS-program = xelatex',
    '% !TEX encoding = UTF-8 Unicode',
    r`\documentclass[10pt,a4paper]{article}`,
    r`\usepackage[margin=1.25cm, includeheadfoot, headheight=16pt, footskip=7mm]{geometry}`,
    r`\usepackage{amsmath,amssymb,amsthm,mathtools}`,
    r`\usepackage[table]{xcolor}`,
    r`\usepackage{array,longtable,booktabs,enumitem,multicol,needspace}`,
    r`\usepackage{fancyhdr,lastpage}`,
    r`\usepackage[most]{tcolorbox}`,
    r`\PassOptionsToPackage{RTLdocument}{bidi}`,
    r`\usepackage{polyglossia}`,
    r`\setdefaultlanguage[numerals=maghrib]{arabic}`,
    r`\setotherlanguage{french}`,
    r`\IfFontExistsTF{Amiri}{%`,
    r`  \setmainfont[Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=1.06]{Amiri}%`,
    r`  \newfontfamily\arabicfont[Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=1.06]{Amiri}%`,
    r`}{%`,
    r`  \IfFontExistsTF{Noto Naskh Arabic}{%`,
    r`    \setmainfont[Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=1.06]{Noto Naskh Arabic}%`,
    r`    \newfontfamily\arabicfont[Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=1.06]{Noto Naskh Arabic}%`,
    r`  }{%`,
    r`    \IfFontExistsTF{FreeSerif}{%`,
    r`      \setmainfont[Script=Arabic,Scale=1.06]{FreeSerif}%`,
    r`      \newfontfamily\arabicfont[Script=Arabic,Scale=1.06]{FreeSerif}%`,
    r`    }{%`,
    r`      \IfFontExistsTF{Traditional Arabic}{%`,
    r`        \setmainfont[Script=Arabic,Scale=1.06]{Traditional Arabic}%`,
    r`        \newfontfamily\arabicfont[Script=Arabic,Scale=1.06]{Traditional Arabic}%`,
    r`      }{%`,
    r`        \setmainfont[Script=Arabic,Scale=1.06]{DejaVu Sans}%`,
    r`        \newfontfamily\arabicfont[Script=Arabic,Scale=1.06]{DejaVu Sans}%`,
    r`      }%`,
    r`    }%`,
    r`  }%`,
    r`}`,
    r`\IfFileExists{arabxetex.sty}{%`,
    r`  \usepackage[utf,novoc]{arabxetex}%`,
    r`  \let\textarabfont\arabicfont`,
    r`}{%`,
    r`  \providecommand{\textarab}[2][]{#2}%`,
    r`}`,
    r`\IfFontExistsTF{Times New Roman}{%`,
    r`  \newfontfamily\frenchfont{Times New Roman}%`,
    r`}{%`,
    r`  \IfFontExistsTF{TeX Gyre Termes}{%`,
    r`    \newfontfamily\frenchfont{TeX Gyre Termes}%`,
    r`  }{%`,
    r`    \newfontfamily\frenchfont{Latin Modern Roman}%`,
    r`  }%`,
    r`}`,
    r`\tcbset{before upper=\setRL, before lower=\setRL}`,
    r`\definecolor{tealhead}{RGB}{0,98,51}`,
    r`\definecolor{tealsoft}{RGB}{236,253,245}`,
    r`\definecolor{rowalt}{RGB}{246,252,249}`,
    r`\definecolor{goldaccent}{RGB}{200,157,60}`,
    r`\definecolor{linegray}{RGB}{172,198,185}`,
    r`\setlength{\parindent}{0pt}`,
    r`\setlength{\aboverulesep}{0pt}`,
    r`\setlength{\belowrulesep}{0pt}`,
    r`\setlength{\extrarowheight}{2.2pt}`,
    r`\clubpenalty=10000\widowpenalty=10000`,
    r`\pagestyle{fancy}\fancyhf{}`,
    r`\renewcommand{\headrulewidth}{0.7pt}`,
    r`\renewcommand{\headrule}{\hbox to\headwidth{\color{tealhead}\leaders\hrule height \headrulewidth\hfill}}`,
    r`\renewcommand{\footrulewidth}{0.5pt}`,
    r`\renewcommand{\footrule}{\hbox to\headwidth{\color{goldaccent}\leaders\hrule height \footrulewidth\hfill}}`,
    `\\fancyhead[R]{\\footnotesize\\bfseries\\textcolor{tealhead}{${escTex(c.lycee)}}}`,
    `\\fancyhead[C]{\\footnotesize\\textcolor{tealhead}{${escTex(headerCenter)} -- ${escTex(lv.short)}}}`,
    `\\fancyhead[L]{\\footnotesize\\LR{\\textbf{${texifyInlineMath(c.annee)}}}}`,
    `\\fancyfoot[R]{\\footnotesize ${escTex(c.prof)}}`,
    r`\fancyfoot[L]{\footnotesize\LR{\textbf{\thepage\,/\,\pageref{LastPage}}}}`,
    r`\begin{document}`,
  ].join('\n');
}

function renderLessonPrepBodyTex(
  sheet: LessonPrepSheetData,
  state: SemesterState,
  curriculum: BuiltCurriculum
): string {
  const r = String.raw;
  const c = state.config;
  const lv = curriculum.level;
  const totalMins = sheet.phases.reduce((a, p) => a + (Number(p.durationMin) || 0), 0);
  const isBiof = sheet.langVariant === 'biof';

  if (isBiof) {
    const biofPhasesRows = sheet.phases
      .map((p, idx) => {
        const phaseTxt = escBiofTex(p.phase);
        const contentTxt = escBiofTex(p.content);
        const teacherTxt = escBiofTex(p.teacherRole);
        const studentTxt = escBiofTex(p.studentRole);
        const evalTxt = escBiofTex(p.evalNotes);
        const rowBg = idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';
        const ruleEnd =
          idx < sheet.phases.length - 1
            ? '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}'
            : '\\arrayrulecolor{tealhead}\\bottomrule[1pt]\\arrayrulecolor{black}';
        return `${rowBg}\\textbf{${phaseTxt}} & ${contentTxt} & \\textbf{\\textcolor{tealhead}{Prof :}} ${teacherTxt} \\newline \\textbf{\\textcolor{goldaccent}{Élève :}} ${studentTxt} & \\textbf{${p.durationMin} min} & ${evalTxt} \\\\ ${ruleEnd}`;
      })
      .join('\n');

    const biofCapsItems =
      sheet.capacities.length > 0
        ? sheet.capacities.map((cap) => `\\item ${escBiofTex(cap)}`).join('\n')
        : '\\item Maîtriser les notions fondamentales du chapitre et les mobiliser en résolution de problèmes.';

    const biofCapsBody =
      sheet.capacities.length >= 3
        ? [
            r`\begin{multicols}{2}`,
            r`\begin{itemize}[leftmargin=*, nosep, topsep=2pt, label={\color{goldaccent}\tiny$\blacksquare$}]`,
            biofCapsItems,
            r`\end{itemize}`,
            r`\end{multicols}`,
          ].join('\n')
        : [
            r`\begin{itemize}[leftmargin=*, nosep, topsep=2pt, label={\color{goldaccent}\tiny$\blacksquare$}]`,
            biofCapsItems,
            r`\end{itemize}`,
          ].join('\n');

    const lyceeLabel = escBiofTex(c.lyceeFR || c.lycee);
    const profLabel = escBiofTex(c.profFR || c.prof);
    const levelLabel = escBiofTex(lv.nameFR || lv.name);

    return [
      r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=3.5mm, right=3.5mm, top=2.2mm, bottom=2.2mm, boxrule=0pt, borderline south={2pt}{0pt}{goldaccent}, after skip=2.5mm]`,
      `{\\color{white}\\large\\textbf{Fiche Pédagogique Modèle — N° ${escBiofTex(sheet.sheetNumber)}}} \\hfill {\\color{white}\\textbf{\\normalsize Option Internationale (BIOF)}}\\\\[1mm]`,
      `{\\footnotesize\\color{goldaccent!25!white} ${lyceeLabel} \\quad|\\quad Mathématiques --- ${levelLabel} \\quad|\\quad Année scolaire ${escBiofTex(c.annee)}}`,
      r`\end{tcolorbox}`,
      r`\renewcommand{\arraystretch}{1.28}`,
      r`\begin{longtable}{>{\raggedright\arraybackslash}p{0.48\textwidth}>{\raggedright\arraybackslash}p{0.48\textwidth}}`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      `\\rowcolor{white}\\textbf{\\textcolor{tealhead}{Professeur :}} ${profLabel} & \\textbf{\\textcolor{tealhead}{Matière et niveau :}} Mathématiques --- ${levelLabel} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
      `\\rowcolor{rowalt}\\textbf{\\textcolor{tealhead}{Titre du chapitre :}} ${escBiofTex(sheet.titleFR)} & \\textbf{\\textcolor{tealhead}{Fiche N° :}} ${escBiofTex(sheet.sheetNumber)} \\quad|\\quad \\textbf{\\textcolor{tealhead}{Date :}} ${escBiofTex(formatDateFR(sheet.prepDate))} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
      `\\rowcolor{white}\\textbf{\\textcolor{tealhead}{Enveloppe officielle :}} ${escBiofTex(sheet.durationLabel)} (Total : ${totalMins} min) & \\textbf{\\textcolor{tealhead}{Outils didactiques :}} ${escBiofTex(sheet.tools)} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
      `\\rowcolor{rowalt}\\textbf{\\textcolor{tealhead}{Prérequis :}} ${escBiofTex(sheet.prerequisites)} & \\textbf{\\textcolor{tealhead}{Prolongements :}} ${escBiofTex(sheet.extensions)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
      r`\end{longtable}`,
      r`\vspace{2mm}`,
      r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!70, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline west={2.2pt}{0pt}{goldaccent}, top=1.6mm, bottom=1.6mm, after skip=2mm]`,
      r`\textbf{\small\textcolor{tealhead}{Capacités attendues (Orientations Pédagogiques) :}}\vspace{1mm}`,
      biofCapsBody,
      r`\vspace{1.5mm}\textbf{\small\textcolor{tealhead}{Orientations pédagogiques :}} ` + escBiofTex(sheet.orientations),
      r`\end{tcolorbox}`,
      r`\renewcommand{\arraystretch}{1.2}`,
      r`\begin{longtable}{>{\raggedright\arraybackslash}p{0.16\textwidth}>{\raggedright\arraybackslash}p{0.28\textwidth}>{\raggedright\arraybackslash}p{0.28\textwidth}>{\centering\arraybackslash}p{0.08\textwidth}>{\raggedright\arraybackslash}p{0.15\textwidth}}`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize Étape / Séquence} & \color{white}\textbf{\footnotesize Contenus et activités} & \color{white}\textbf{\footnotesize Rôles pédagogiques} & \color{white}\textbf{\footnotesize Durée} & \color{white}\textbf{\footnotesize Évaluation} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
      r`\endfirsthead`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize Suite de séquence} & \color{white}\textbf{\footnotesize Contenus et activités} & \color{white}\textbf{\footnotesize Rôles pédagogiques} & \color{white}\textbf{\footnotesize Durée} & \color{white}\textbf{\footnotesize Évaluation} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
      r`\endhead`,
      r`\multicolumn{5}{r}{\footnotesize\itshape\textcolor{tealhead!75}{Suite à la page suivante $\rightarrow$}} \\`,
      r`\endfoot`,
      r`\endlastfoot`,
      biofPhasesRows,
      r`\end{longtable}`,
      r`\vspace{2mm}`,
      r`\begin{tcolorbox}[enhanced, breakable, colback=white, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline west={2pt}{0pt}{goldaccent}, after skip=2mm]`,
      `\\textbf{\\small\\textcolor{tealhead}{Difficultés probables et pistes de remédiation :}} \\newline ${escBiofTex(sheet.difficultiesRemediation)}`,
      r`\end{tcolorbox}`,
      r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!55, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, after skip=3mm]`,
      `\\textbf{\\small\\textcolor{tealhead}{Exercices d'application et devoirs à domicile :}} \\newline ${escBiofTex(sheet.exercisesHomework)}`,
      r`\end{tcolorbox}`,
      r`\Needspace{3.4cm}`,
      r`\begin{longtable}{>{\centering\arraybackslash}p{0.31\textwidth}>{\centering\arraybackslash}p{0.31\textwidth}>{\centering\arraybackslash}p{0.31\textwidth}}`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} Signature du professeur} & \textbf{\footnotesize\color{tealhead} Visa du Directeur / Censeur} & \textbf{\footnotesize\color{tealhead} Observations de l'Inspecteur Pédagogique} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
      r`\rowcolor{white}\rule{0pt}{1.15cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
      r`\end{longtable}`,
    ].join('\n');
  }

  const phasesRows = sheet.phases
    .map((p, idx) => {
      const phaseTxt = escTex(p.phase);
      const contentTxt = escTex(p.content);
      const teacherTxt = escTex(p.teacherRole);
      const studentTxt = escTex(p.studentRole);
      const evalTxt = escTex(p.evalNotes);
      const tLabel = '\\textbf{\\textcolor{tealhead}{الأستاذ:}}';
      const sLabel = '\\textbf{\\textcolor{goldaccent}{المتعلم:}}';
      const rowBg = idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';
      const ruleEnd =
        idx < sheet.phases.length - 1
          ? '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}'
          : '\\arrayrulecolor{tealhead}\\bottomrule[1pt]\\arrayrulecolor{black}';
      return `${rowBg}\\textbf{${phaseTxt}} & ${contentTxt} & ${tLabel} ${teacherTxt} \\newline ${sLabel} ${studentTxt} & \\LR{\\textbf{${p.durationMin} min}} & ${evalTxt} \\\\ ${ruleEnd}`;
    })
    .join('\n');

  const capsItems =
    sheet.capacities.length > 0
      ? sheet.capacities.map((cap) => `\\item ${escTex(cap)}`).join('\n')
      : '\\item استيعاب المفاهيم الأساسية للدرس وتوظيفها في حل وضعيات مسألة.';

  const sheetTitle =
    sheet.langVariant === 'bilingual'
      ? `${escTex(sheet.titleAR)} \\newline ${wrapFrenchWithMath(sheet.titleFR)}`
      : escTex(sheet.titleAR);

  const capsBody =
    sheet.capacities.length >= 3
      ? [
          r`\begin{multicols}{2}`,
          r`\begin{itemize}[leftmargin=*, nosep, topsep=2pt, label={\color{goldaccent}\tiny$\blacksquare$}]`,
          capsItems,
          r`\end{itemize}`,
          r`\end{multicols}`,
        ].join('\n')
      : [
          r`\begin{itemize}[leftmargin=*, nosep, topsep=2pt, label={\color{goldaccent}\tiny$\blacksquare$}]`,
          capsItems,
          r`\end{itemize}`,
        ].join('\n');

  return [
    r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=3.5mm, right=3.5mm, top=2.2mm, bottom=2.2mm, boxrule=0pt, borderline south={2pt}{0pt}{goldaccent}, after skip=2.5mm]`,
    `{\\color{white}\\large\\textbf{بطاقة إعداد درس — جذاذة تربوية نموذجية}} \\hfill \\LR{\\color{white}\\textbf{\\normalsize Fiche Pédagogique N° ${escTex(sheet.sheetNumber)}}}\\\\[1mm]`,
    `{\\footnotesize\\color{goldaccent!25!white} ${escTex(c.lycee)} \\quad|\\quad الرياضيات --- ${escTex(lv.name)} \\quad|\\quad الموسم الدراسي \\LR{${texifyInlineMath(c.annee)}}}`,
    r`\end{tcolorbox}`,
    r`\renewcommand{\arraystretch}{1.28}`,
    r`\begin{longtable}{>{\raggedleft\arraybackslash}p{0.48\textwidth}>{\raggedleft\arraybackslash}p{0.48\textwidth}}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    `\\rowcolor{white}\\textbf{\\textcolor{tealhead}{الأستاذ :}} ${escTex(c.prof)} & \\textbf{\\textcolor{tealhead}{المادة والمستوى :}} الرياضيات --- ${escTex(lv.name)} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
    `\\rowcolor{rowalt}\\textbf{\\textcolor{tealhead}{عنوان الدرس :}} ${sheetTitle} & \\textbf{\\textcolor{tealhead}{رقم الجذاذة :}} ${escTex(sheet.sheetNumber)} \\quad|\\quad \\textbf{\\textcolor{tealhead}{التاريخ :}} \\LR{${escTex(formatDateFR(sheet.prepDate))}} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
    `\\rowcolor{white}\\textbf{\\textcolor{tealhead}{الغلاف الرسمي :}} ${escTex(sheet.durationLabel)} (مجموع المقاطع : ${totalMins} د) & \\textbf{\\textcolor{tealhead}{الوسائط الديداكتيكية :}} ${escTex(sheet.tools)} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
    `\\rowcolor{rowalt}\\textbf{\\textcolor{tealhead}{المكتسبات القبلية :}} ${escTexLines(sheet.prerequisites)} & \\textbf{\\textcolor{tealhead}{الامتدادات :}} ${escTexLines(sheet.extensions)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
    r`\end{longtable}`,
    r`\vspace{2mm}`,
    r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!70, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline east={2.2pt}{0pt}{goldaccent}, top=1.6mm, bottom=1.6mm, after skip=2mm]`,
    r`\textbf{\small\textcolor{tealhead}{القدرات المنتظرة (التوجيهات التربوية) :}}\vspace{1mm}`,
    capsBody,
    r`\vspace{1.5mm}\textbf{\small\textcolor{tealhead}{التوجيهات التربوية :}} ` + escTexLines(sheet.orientations),
    r`\end{tcolorbox}`,
    r`\renewcommand{\arraystretch}{1.2}`,
    r`\begin{longtable}{>{\raggedleft\arraybackslash}p{0.16\textwidth}>{\raggedleft\arraybackslash}p{0.28\textwidth}>{\raggedleft\arraybackslash}p{0.28\textwidth}>{\centering\arraybackslash}p{0.08\textwidth}>{\raggedleft\arraybackslash}p{0.15\textwidth}}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize المقطع} & \color{white}\textbf{\footnotesize المضامين والأنشطة} & \color{white}\textbf{\footnotesize الأدوار البيداغوجية} & \color{white}\textbf{\footnotesize المدة} & \color{white}\textbf{\footnotesize التقويم} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    r`\endfirsthead`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize تابع المقطع} & \color{white}\textbf{\footnotesize المضامين والأنشطة} & \color{white}\textbf{\footnotesize الأدوار البيداغوجية} & \color{white}\textbf{\footnotesize المدة} & \color{white}\textbf{\footnotesize التقويم} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    r`\endhead`,
    r`\multicolumn{5}{l}{\footnotesize\itshape\textcolor{tealhead!75}{يتبع في الصفحة الموالية $\leftarrow$}} \\`,
    r`\endfoot`,
    r`\endlastfoot`,
    phasesRows,
    r`\end{longtable}`,
    r`\vspace{2mm}`,
    r`\begin{tcolorbox}[enhanced, breakable, colback=white, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline east={2pt}{0pt}{goldaccent}, after skip=2mm]`,
    `\\textbf{\\small\\textcolor{tealhead}{الصعوبات المتوقعة وسبل المعالجة :}} \\newline ${escTexLines(sheet.difficultiesRemediation)}`,
    r`\end{tcolorbox}`,
    r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!55, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, after skip=3mm]`,
    `\\textbf{\\small\\textcolor{tealhead}{التمارين والواجبات المنزلية :}} \\newline ${escTexLines(sheet.exercisesHomework)}`,
    r`\end{tcolorbox}`,
    r`\Needspace{3.4cm}`,
    r`\begin{longtable}{>{\centering\arraybackslash}p{0.31\textwidth}>{\centering\arraybackslash}p{0.31\textwidth}>{\centering\arraybackslash}p{0.31\textwidth}}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} توقيع الأستاذ} & \textbf{\footnotesize\color{tealhead} تأشيرة المدير / الناظر} & \textbf{\footnotesize\color{tealhead} ملاحظات المفتش التربوي} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    r`\rowcolor{white}\rule{0pt}{1.15cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
    r`\end{longtable}`,
  ].join('\n');
}

export function buildLessonPrepTex(
  sheet: LessonPrepSheetData,
  state: SemesterState,
  curriculum: BuiltCurriculum
): string {
  const isBiof = sheet.langVariant === 'biof';
  const headerCenter = isBiof
    ? `Fiche pédagogique N° ${sheet.sheetNumber}`
    : `جذاذة تربوية رقم ${sheet.sheetNumber}`;
  return [
    buildLessonPrepPreambleTex(isBiof, state.config, curriculum.level, headerCenter),
    renderLessonPrepBodyTex(sheet, state, curriculum),
    '\\end{document}',
  ].join('\n');
}

/** تصدير ملف XeLaTeX موحد يضم جميع جذاذات دروس المستوى مع صفحة فهرس للمفتش التربوي */
export function buildAllLessonPrepsTex(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  langVariant: LangMode = 'bilingual'
): string {
  const r = String.raw;
  const c = state.config;
  const lv = curriculum.level;
  const isBiof = langVariant === 'biof';
  const textbooks = getOfficialTextbooksForTrack(lv.trackCode, langVariant);

  const sheets = curriculum.chapters.map((ch) => {
    const key = `${ch.id}|ALL|${langVariant}`;
    return (
      state.lessonSheets?.[key] ??
      generateLessonPrepSheet(state, curriculum, ch.id, 'ALL', langVariant)
    );
  });

  const indexRows = curriculum.chapters
    .map((ch, idx) => {
      const sh = sheets[idx];
      const bg = idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';
      if (isBiof) {
        return `${bg}\\textbf{${escBiofTex(sh.sheetNumber)}} & ${escBiofTex(ch.fr)} & ${escBiofTex(ch.w || '—')} & ${escBiofTex(`${ch.h} h`)} \\\\ \\hline`;
      }
      return `${bg}\\textbf{${escTex(sh.sheetNumber)}} & ${escTex(ch.ar)} & \\LR{${escTex(ch.w || '—')}} & ${escTex(`${ch.h} س`)} \\\\ \\hline`;
    })
    .join('\n');

  const coverPage = isBiof
    ? [
        r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=4mm, right=4mm, top=3mm, bottom=3mm, boxrule=0pt, borderline south={2.5pt}{0pt}{goldaccent}, after skip=3mm]`,
        `{\\color{white}\\Large\\textbf{Dossier Complet des Fiches Pédagogiques — ${escBiofTex(lv.nameFR || lv.name)}}}\\\\[1.5mm]`,
        `{\\small\\color{goldaccent!25!white} ${escBiofTex(c.lyceeFR || c.lycee)} \\quad|\\quad Professeur : ${escBiofTex(c.profFR || c.prof)} \\quad|\\quad Année scolaire ${escBiofTex(c.annee)}}`,
        r`\end{tcolorbox}`,
        `\\textbf{\\textcolor{tealhead}{Manuels de référence :}} ${escBiofTex(textbooks)} \\quad|\\quad \\textbf{\\textcolor{tealhead}{Volume global :}} ${curriculum.totalResourceHours} h \\quad|\\quad \\textbf{\\textcolor{tealhead}{Nombre de fiches :}} ${sheets.length}\\\\[3mm]`,
        r`\renewcommand{\arraystretch}{1.25}`,
        r`\begin{longtable}{>{\centering\arraybackslash}p{0.10\textwidth}>{\raggedright\arraybackslash}p{0.58\textwidth}>{\centering\arraybackslash}p{0.14\textwidth}>{\centering\arraybackslash}p{0.12\textwidth}}`,
        r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
        r`\rowcolor{tealhead} \color{white}\textbf{N°} & \color{white}\textbf{Intitulé du chapitre} & \color{white}\textbf{Semaines} & \color{white}\textbf{Enveloppe} \\ \midrule`,
        indexRows,
        r`\arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
        r`\end{longtable}`,
      ].join('\n')
    : [
        r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=4mm, right=4mm, top=3mm, bottom=3mm, boxrule=0pt, borderline south={2.5pt}{0pt}{goldaccent}, after skip=3mm]`,
        `{\\color{white}\\Large\\textbf{الملف الكامل للجذاذات التربوية — ${escTex(lv.name)}}}\\\\[1.5mm]`,
        `{\\small\\color{goldaccent!25!white} ${escTex(c.lycee)} \\quad|\\quad الأستاذ(ة) : ${escTex(c.prof)} \\quad|\\quad الموسم الدراسي \\LR{${texifyInlineMath(c.annee)}}}`,
        r`\end{tcolorbox}`,
        `\\textbf{\\textcolor{tealhead}{الكتب المدرسية المعتمدة :}} ${escTex(textbooks)} \\quad|\\quad \\textbf{\\textcolor{tealhead}{الغلاف السنوي للدروس :}} ${curriculum.totalResourceHours} س \\quad|\\quad \\textbf{\\textcolor{tealhead}{عدد الجذاذات :}} ${sheets.length}\\\\[3mm]`,
        r`\renewcommand{\arraystretch}{1.25}`,
        r`\begin{longtable}{>{\centering\arraybackslash}p{0.10\textwidth}>{\raggedleft\arraybackslash}p{0.58\textwidth}>{\centering\arraybackslash}p{0.14\textwidth}>{\centering\arraybackslash}p{0.12\textwidth}}`,
        r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
        r`\rowcolor{tealhead} \color{white}\textbf{الرقم} & \color{white}\textbf{عنوان الدرس} & \color{white}\textbf{الأسابيع} & \color{white}\textbf{الغلاف} \\ \midrule`,
        indexRows,
        r`\arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
        r`\end{longtable}`,
      ].join('\n');

  const headerCenter = isBiof
    ? 'Dossier des fiches pédagogiques'
    : 'ملف الجذاذات التربوية';

  const bodies = sheets
    .map((sh) => renderLessonPrepBodyTex(sh, state, curriculum))
    .join('\n\\newpage\n');

  return [
    buildLessonPrepPreambleTex(isBiof, c, lv, headerCenter),
    coverPage,
    '\\newpage',
    bodies,
    '\\end{document}',
  ].join('\n');
}
