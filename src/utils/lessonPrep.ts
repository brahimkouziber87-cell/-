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

export function badgeLabelFR(badge: ItemBadge): string {
  switch (badge) {
    case 'تذكير':
      return 'Rappel';
    case 'نشاط بنائي':
      return 'Activité';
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
      return 'Cours';
  }
}

function didacticRolesForBadge(
  badge: ItemBadge,
  lang: LangMode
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
          teacher: 'Propose la situation-problème, observe et oriente sans donner la réponse.',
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
      case 'طريقة':
        return {
          teacher: 'Explicite la démarche méthodologique et les points de vigilance.',
          student: 'Applique la méthode sur des exemples gradués.',
          eval: 'Vérification de la rigueur de la méthode et de la rédaction.',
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
        teacher: 'يقترح الوضعية البنائية، ينظم العمل، ويواكب دون تقديم الجواب الجاهز.',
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

function allocatePhaseDurations(rawDurations: number[], targetBudget: number): number[] {
  if (rawDurations.length === 0) return [];
  const totalRaw = rawDurations.reduce((a, b) => a + b, 0) || 1;
  const minDur = Math.min(15, Math.max(5, Math.floor(targetBudget / rawDurations.length)));
  const maxDur = 105;

  // Initial rounded allocation (nearest 5 min, clamped to [minDur, maxDur])
  const allocated = rawDurations.map((raw) => {
    const exact = (raw / totalRaw) * targetBudget;
    const rounded5 = Math.round(exact / 5) * 5;
    return Math.min(maxDur, Math.max(minDur, rounded5));
  });

  // Reconcile difference to hit targetBudget exactly while respecting [minDur, maxDur]
  let diff = targetBudget - allocated.reduce((a, b) => a + b, 0);

  // First adjust in 5-minute increments prioritizing largest fractional discrepancies
  let guard = 0;
  while (Math.abs(diff) >= 5 && guard < 400) {
    guard++;
    const step = diff > 0 ? 5 : -5;
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < allocated.length; i++) {
      const candidate = allocated[i] + step;
      if (candidate < minDur || candidate > maxDur) continue;
      const exact = (rawDurations[i] / totalRaw) * targetBudget;
      const score = step > 0 ? exact - allocated[i] : allocated[i] - exact;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    allocated[bestIdx] += step;
    diff -= step;
  }

  // Final 1-minute reconciliation if targetBudget is not divisible by 5
  guard = 0;
  while (diff !== 0 && guard < 400) {
    guard++;
    const step = diff > 0 ? 1 : -1;
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < allocated.length; i++) {
      const candidate = allocated[i] + step;
      if (candidate < 5 || candidate > maxDur) continue;
      const exact = (rawDurations[i] / totalRaw) * targetBudget;
      const score = step > 0 ? exact - allocated[i] : allocated[i] - exact;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    allocated[bestIdx] += step;
    diff -= step;
  }

  return allocated;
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

  // Pedagogical Tools (with official textbook references per track)
  const hasTice = chapter.items.some((it) => it.badge === 'TICE');
  const officialTextbooks =
    state.config.preferredTextbook?.trim() ||
    getOfficialTextbooksForTrack(curriculum.level.trackCode, langVariant);
  const tools =
    langVariant === 'biof'
      ? `Tableau, manuel scolaire (${officialTextbooks}), calculatrice scientifique${hasTice ? ', vidéoprojecteur et GeoGebra' : ''}.`
      : `السبورة، الكتاب المدرسي (${officialTextbooks})، الآلة الحاسبة العلمية، وثائق الأستاذ${hasTice ? '، الحاسوب والمسلاط الضوئي وبرنام GeoGebra' : ''}.`;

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

  const totalScopeHours = isSpecificSec
    ? scopedItems.reduce((acc, it) => acc + it.hours, 0)
    : chapter.h;
  const targetTotalMins = Math.max(15, Math.round(totalScopeHours * 60));

  // Build didactic scenario rows with exact total duration matching Math.round(totalScopeHours * 60)
  // and splitting any phase that would exceed 105 minutes into manageable sequences.
  const closingMins = scopedItems.length > 0 && targetTotalMins >= 45 ? 15 : 0;
  const itemBudgetMins = Math.max(15, targetTotalMins - closingMins);
  const rawHoursSum = scopedItems.reduce((acc, it) => acc + Math.max(0.1, it.hours), 0) || 1;

  const draftRows: Array<{
    id: string;
    phase: string;
    content: string;
    teacherRole: string;
    studentRole: string;
    rawMins: number;
    evalNotes: string;
  }> = [];

  scopedItems.forEach((it, idx) => {
    const roles = didacticRolesForBadge(it.badge, langVariant);
    const secTitle = chapter.sections[it.secIdx];
    const phaseHeader =
      langVariant === 'biof'
        ? `[${badgeLabelFR(it.badge)}] ${secTitle?.fr || ''}`.trim()
        : `[${it.badge}] ${secTitle?.ar || ''}`.trim();

    const content =
      langVariant === 'biof'
        ? it.fr
        : langVariant === 'ar'
          ? it.ar
          : `${it.ar}\n(${it.fr})`;

    const estMins = (Math.max(0.1, it.hours) / rawHoursSum) * itemBudgetMins;
    const splitCount = estMins > 95 ? Math.ceil(estMins / 80) : 1;

    for (let part = 0; part < splitCount; part++) {
      const partSuffix =
        splitCount > 1
          ? langVariant === 'biof'
            ? ` (Partie ${part + 1}/${splitCount})`
            : ` (المقطع ${part + 1}/${splitCount})`
          : '';
      draftRows.push({
        id: splitCount > 1 ? `PH_${idx + 1}_${part + 1}_${it.id}` : `PH_${idx + 1}_${it.id}`,
        phase: `${phaseHeader}${partSuffix}`.trim(),
        content,
        teacherRole: roles.teacher,
        studentRole: roles.student,
        rawMins: estMins / splitCount,
        evalNotes: roles.eval,
      });
    }
  });

  const allocatedMins = allocatePhaseDurations(
    draftRows.map((d) => d.rawMins),
    itemBudgetMins
  );

  const phases: LessonPrepPhaseRow[] = draftRows.map((row, idx) => ({
    id: row.id,
    phase: row.phase,
    content: row.content,
    teacherRole: row.teacherRole,
    studentRole: row.studentRole,
    durationMin: allocatedMins[idx] ?? 15,
    evalNotes: row.evalNotes,
  }));

  // Include a synthesis/closing assessment row budgeted within the chapter's exact official duration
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

  const exercisesHomework =
    [
      loggedNotes.length > 0
        ? langVariant === 'biof'
          ? `Exercices traités en classe : ${loggedNotes.join(' ; ')}`
          : `تمارين القسم المسجلة: ${loggedNotes.join(' ؛ ')}`
        : '',
      loggedHomeworks.length > 0
        ? langVariant === 'biof'
          ? `Devoirs à la maison : ${loggedHomeworks.join(' ; ')}`
          : `الواجبات المنزلية: ${loggedHomeworks.join(' ؛ ')}`
        : '',
      !loggedNotes.length && !loggedHomeworks.length
        ? langVariant === 'biof'
          ? 'Série d’exercices progressifs (application directe, approfondissement et extrait de sujet national).'
          : 'سلسلة تمارين متدرجة: تطبيقات مباشرة لتثبيت التعاريف والخاصيات + تمارين للتعمق والتوليف (الكتاب المدرسي ونماذج فروض/امتحانات وطنية).'
        : '',
    ]
      .filter(Boolean)
      .join('\n');

  const formattedHours = totalScopeHours.toFixed(1).replace(/\.0$/, '');
  const durationLabel =
    langVariant === 'biof'
      ? `${formattedHours} h (${chapter.w !== '—' ? `Semaines ${chapter.w}` : 'Séance programmée'})`
      : `${formattedHours} س (${chapter.w !== '—' ? `الأسابيع ${chapter.w}` : 'حصة مجدولة'})`;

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

function escTex(s: string): string {
  return texifyMathAware(s);
}

/** يحافظ على أسطر النقط (•) داخل خلايا الجدول والفقرات في LaTeX */
function escTexLines(s: string): string {
  return s
    .split('\n')
    .map((line) => escTex(line))
    .join(' \\newline ');
}

function escBiofLines(s: string): string {
  return s
    .split('\n')
    .map((line) => texifyMathAware(line))
    .join(' \\newline ');
}

export interface LessonPrepTexOptions {
  orientation?: 'portrait' | 'landscape';
  pageFrame?: 'none' | 'single' | 'double' | 'academic' | 'moroccan';
}

function buildFramePreamble(pageFrame: NonNullable<LessonPrepTexOptions['pageFrame']>): string {
  const r = String.raw;
  if (pageFrame === 'none') return '';
  const inset = '0.58cm';
  const moroccanMacro =
    pageFrame === 'moroccan'
      ? [
          r`\newcommand{\FicheCoin}[2][0.22]{%`,
          r`  \coordinate (fcoin@pt) at (#2);`,
          r`  \begin{scope}[shift={(fcoin@pt)}, scale=#1]`,
          r`    \draw[goldaccent, line width=0.65pt] (0,0.9)--(0.9,0)--(0,-0.9)--(-0.9,0)--cycle;`,
          r`    \draw[tealhead, line width=0.6pt] (0.64,0.64)--(-0.64,0.64)--(-0.64,-0.64)--(0.64,-0.64)--cycle;`,
          r`    \fill[goldaccent] (0,0) circle (0.14);`,
          r`  \end{scope}%`,
          r`}`,
        ].join('\n')
      : '';

  const drawLines =
    pageFrame === 'single'
      ? `\\draw[tealhead, line width=1pt, rounded corners=1mm] ($(current page.north west)+(${inset},-${inset})$) rectangle ($(current page.south east)+(-${inset},${inset})$);`
      : pageFrame === 'academic'
        ? [
            `\\draw[tealhead, line width=1.45pt, rounded corners=0.8mm] ($(current page.north west)+(${inset},-${inset})$) rectangle ($(current page.south east)+(-${inset},${inset})$);`,
            `\\draw[goldaccent, line width=0.55pt, rounded corners=0.5mm] ($(current page.north west)+(${inset},-${inset})+(0.11cm,-0.11cm)$) rectangle ($(current page.south east)+(-${inset},${inset})+(-0.11cm,0.11cm)$);`,
            `\\draw[tealhead!80, line width=0.38pt, rounded corners=0.3mm] ($(current page.north west)+(${inset},-${inset})+(0.19cm,-0.19cm)$) rectangle ($(current page.south east)+(-${inset},${inset})+(-0.19cm,0.19cm)$);`,
          ].join('\n    ')
        : pageFrame === 'moroccan'
          ? [
              `\\draw[tealhead, line width=1.25pt, rounded corners=1mm] ($(current page.north west)+(${inset},-${inset})$) rectangle ($(current page.south east)+(-${inset},${inset})$);`,
              `\\draw[goldaccent, line width=0.5pt, rounded corners=0.6mm] ($(current page.north west)+(${inset},-${inset})+(0.12cm,-0.12cm)$) rectangle ($(current page.south east)+(-${inset},${inset})+(-0.12cm,0.12cm)$);`,
              `\\FicheCoin[0.21]{$(current page.north west)+(${inset},-${inset})+(0.38cm,-0.38cm)$}`,
              `\\FicheCoin[0.21]{$(current page.north east)+(-${inset},-${inset})+(-0.38cm,-0.38cm)$}`,
              `\\FicheCoin[0.21]{$(current page.south west)+(${inset},${inset})+(0.38cm,0.38cm)$}`,
              `\\FicheCoin[0.21]{$(current page.south east)+(-${inset},${inset})+(-0.38cm,0.38cm)$}`,
            ].join('\n    ')
          : [
              `\\draw[tealhead, line width=1.2pt, rounded corners=1mm] ($(current page.north west)+(${inset},-${inset})$) rectangle ($(current page.south east)+(-${inset},${inset})$);`,
              `\\draw[goldaccent, line width=0.5pt, rounded corners=0.6mm] ($(current page.north west)+(${inset},-${inset})+(0.12cm,-0.12cm)$) rectangle ($(current page.south east)+(-${inset},${inset})+(-0.12cm,0.12cm)$);`,
            ].join('\n    ');

  return [
    r`\usepackage{tikz}`,
    r`\usetikzlibrary{calc}`,
    r`\usepackage{eso-pic}`,
    moroccanMacro,
    r`\AddToShipoutPictureBG{%`,
    r`  \begin{tikzpicture}[remember picture, overlay]`,
    `    ${drawLines}`,
    r`  \end{tikzpicture}%`,
    r`}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildLessonPrepTexPreamble(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  isBiof: boolean,
  isLandscape: boolean,
  pageFrame: NonNullable<LessonPrepTexOptions['pageFrame']>,
  headerCenterLabel: string
): string {
  const r = String.raw;
  const c = state.config;
  const framePreamble = buildFramePreamble(pageFrame);
  const geomMargin =
    pageFrame === 'none'
      ? isLandscape
        ? '1.1cm'
        : '1.25cm'
      : isLandscape
        ? '1.25cm'
        : '1.35cm';

  if (isBiof) {
    return [
      '% !TEX program = xelatex',
      '% !TEX TS-program = xelatex',
      '% !TEX encoding = UTF-8 Unicode',
      isLandscape
        ? r`\documentclass[10pt,a4paper,landscape]{article}`
        : r`\documentclass[10pt,a4paper]{article}`,
      isLandscape
        ? `\\usepackage[a4paper,landscape,margin=${geomMargin},includeheadfoot,headheight=15pt,footskip=6.5mm]{geometry}`
        : `\\usepackage[margin=${geomMargin}, includeheadfoot, headheight=16pt, footskip=7mm]{geometry}`,
      r`\usepackage{amsmath,amssymb,amsthm,mathtools}`,
      r`\usepackage[table]{xcolor}`,
      r`\usepackage{array,longtable,booktabs,enumitem,multicol,needspace}`,
      r`\usepackage{fancyhdr,lastpage}`,
      r`\usepackage[most]{tcolorbox}`,
      framePreamble,
      r`\usepackage{polyglossia}`,
      r`\setdefaultlanguage{french}`,
      r`\IfFontExistsTF{Times New Roman}{%`,
      r`  \setmainfont{Times New Roman}%`,
      r`}{%`,
      r`  \IfFontExistsTF{TeX Gyre Termes}{%`,
      r`    \setmainfont{TeX Gyre Termes}%`,
      r`  }{%`,
      r`    \setmainfont{Latin Modern Roman}%`,
      r`  }%`,
      r`}`,
      r`\definecolor{tealhead}{RGB}{0,98,51}`,
      r`\definecolor{tealsoft}{RGB}{236,253,245}`,
      r`\definecolor{rowalt}{RGB}{246,252,249}`,
      r`\definecolor{goldaccent}{RGB}{200,157,60}`,
      r`\definecolor{linegray}{RGB}{172,198,185}`,
      r`\setlength{\parindent}{0pt}`,
      r`\setlength{\aboverulesep}{0pt}`,
      r`\setlength{\belowrulesep}{0pt}`,
      r`\setlength{\extrarowheight}{2pt}`,
      r`\clubpenalty=10000\widowpenalty=10000`,
      r`\pagestyle{fancy}\fancyhf{}`,
      r`\renewcommand{\headrulewidth}{0.7pt}`,
      r`\renewcommand{\headrule}{\hbox to\headwidth{\color{tealhead}\leaders\hrule height \headrulewidth\hfill}}`,
      r`\renewcommand{\footrulewidth}{0.5pt}`,
      r`\renewcommand{\footrule}{\hbox to\headwidth{\color{goldaccent}\leaders\hrule height \footrulewidth\hfill}}`,
      `\\fancyhead[L]{\\footnotesize\\bfseries\\textcolor{tealhead}{${texifyInlineMath(c.lyceeFR || c.lycee)}}}`,
      `\\fancyhead[C]{\\footnotesize\\textcolor{tealhead}{${texifyInlineMath(headerCenterLabel)}}}`,
      `\\fancyhead[R]{\\footnotesize\\textbf{${texifyInlineMath(c.annee)}}}`,
      `\\fancyfoot[L]{\\footnotesize ${texifyInlineMath(c.profFR || c.prof)}}`,
      r`\fancyfoot[R]{\footnotesize\textbf{\thepage\,/\,\pageref{LastPage}}}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    '% !TEX program = xelatex',
    '% !TEX TS-program = xelatex',
    '% !TEX encoding = UTF-8 Unicode',
    isLandscape
      ? r`\documentclass[10pt,a4paper,landscape]{article}`
      : r`\documentclass[10pt,a4paper]{article}`,
    isLandscape
      ? `\\usepackage[a4paper,landscape,margin=${geomMargin},includeheadfoot,headheight=15pt,footskip=6.5mm]{geometry}`
      : `\\usepackage[margin=${geomMargin}, includeheadfoot, headheight=16pt, footskip=7mm]{geometry}`,
    r`\usepackage{amsmath,amssymb,amsthm,mathtools}`,
    r`\usepackage[table]{xcolor}`,
    r`\usepackage{array,longtable,booktabs,enumitem,multicol,needspace}`,
    r`\usepackage{fancyhdr,lastpage}`,
    r`\usepackage[most]{tcolorbox}`,
    framePreamble,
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
    r`\setlength{\extrarowheight}{2pt}`,
    r`\clubpenalty=10000\widowpenalty=10000`,
    r`\pagestyle{fancy}\fancyhf{}`,
    r`\renewcommand{\headrulewidth}{0.7pt}`,
    r`\renewcommand{\headrule}{\hbox to\headwidth{\color{tealhead}\leaders\hrule height \headrulewidth\hfill}}`,
    r`\renewcommand{\footrulewidth}{0.5pt}`,
    r`\renewcommand{\footrule}{\hbox to\headwidth{\color{goldaccent}\leaders\hrule height \footrulewidth\hfill}}`,
    `\\fancyhead[R]{\\footnotesize\\bfseries\\textcolor{tealhead}{${escTex(c.lycee)}}}`,
    `\\fancyhead[C]{\\footnotesize\\textcolor{tealhead}{${escTex(headerCenterLabel)}}}`,
    `\\fancyhead[L]{\\footnotesize\\LR{\\textbf{${texifyInlineMath(c.annee)}}}}`,
    `\\fancyfoot[R]{\\footnotesize ${escTex(c.prof)}}`,
    r`\fancyfoot[L]{\footnotesize\LR{\textbf{\thepage\,/\,\pageref{LastPage}}}}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildLessonPrepTexBody(
  sheet: LessonPrepSheetData,
  state: SemesterState,
  curriculum: BuiltCurriculum,
  isLandscape: boolean
): string {
  const r = String.raw;
  const c = state.config;
  const lv = curriculum.level;
  const totalMins = sheet.phases.reduce((a, p) => a + (Number(p.durationMin) || 0), 0);
  const totalHoursTxt = (totalMins / 60).toFixed(2).replace(/\.?0+$/, '');
  const isBiof = sheet.langVariant === 'biof';

  if (isBiof) {
    const phasesRows = sheet.phases
      .map((p, idx) => {
        const phaseTxt = texifyMathAware(p.phase);
        const contentTxt = escBiofLines(p.content);
        const teacherTxt = texifyMathAware(p.teacherRole);
        const studentTxt = texifyMathAware(p.studentRole);
        const evalTxt = texifyMathAware(p.evalNotes);
        const stepNum = String(idx + 1).padStart(2, '0');
        const rowBg = idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';
        const ruleEnd = '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}';

        if (isLandscape) {
          return `${rowBg}\\textbf{\\textcolor{tealhead}{${stepNum}.} ${phaseTxt}} & ${contentTxt} & ${teacherTxt} & ${studentTxt} & \\textbf{${p.durationMin} min} & ${evalTxt} \\\\ ${ruleEnd}`;
        }
        return `${rowBg}\\textbf{\\textcolor{tealhead}{${stepNum}.} ${phaseTxt}} & ${contentTxt} & \\textbf{\\textcolor{tealhead}{Prof :}} ${teacherTxt} \\newline \\textbf{\\textcolor{goldaccent}{Élève :}} ${studentTxt} & \\textbf{${p.durationMin} min} & ${evalTxt} \\\\ ${ruleEnd}`;
      })
      .join('\n');

    const totalRow = isLandscape
      ? `\\rowcolor{tealsoft}\\multicolumn{4}{r}{\\textbf{\\textcolor{tealhead}{Total du scénario didactique (${sheet.phases.length} étapes)}}} & \\textbf{\\textcolor{tealhead}{${totalMins} min}} & \\textbf{\\textcolor{tealhead}{${totalHoursTxt} h}} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`
      : `\\rowcolor{tealsoft}\\multicolumn{3}{r}{\\textbf{\\textcolor{tealhead}{Total du scénario didactique (${sheet.phases.length} étapes)}}} & \\textbf{\\textcolor{tealhead}{${totalMins} min}} & \\textbf{\\textcolor{tealhead}{${totalHoursTxt} h}} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`;

    const capsItems =
      sheet.capacities.length > 0
        ? sheet.capacities.map((cap) => `\\item ${texifyMathAware(cap)}`).join('\n')
        : '\\item Maîtriser les notions fondamentales du chapitre et les mobiliser en résolution de problèmes.';

    const capsListCompact = [
      r`\begin{itemize}[leftmargin=*, nosep, topsep=1pt, label={\color{goldaccent}\tiny$\blacksquare$}]`,
      capsItems,
      r`\end{itemize}`,
    ].join('\n');

    const capsBodyPortrait =
      sheet.capacities.length >= 3
        ? [r`\begin{multicols}{2}`, capsListCompact, r`\end{multicols}`].join('\n')
        : capsListCompact;

    const framingSection = isLandscape
      ? [
          r`\renewcommand{\arraystretch}{1.2}`,
          r`\begin{longtable}{|>{\raggedright\arraybackslash}p{0.25\textwidth}|>{\raggedright\arraybackslash}p{0.37\textwidth}|>{\raggedright\arraybackslash}p{0.33\textwidth}|}`,
          r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
          r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} Prérequis} & \textbf{\footnotesize\color{tealhead} Capacités attendues} & \textbf{\footnotesize\color{tealhead} Prolongements et orientations pédagogiques} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
          `\\rowcolor{white}${escBiofLines(sheet.prerequisites)} & ${capsListCompact} & \\textbf{\\textcolor{tealhead}{Prolongements :}} ${escBiofLines(sheet.extensions)} \\newline \\textbf{\\textcolor{tealhead}{Orientations :}} ${escBiofLines(sheet.orientations)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
          r`\end{longtable}`,
        ].join('\n')
      : [
          r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!70, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline west={2.2pt}{0pt}{goldaccent}, top=1.6mm, bottom=1.6mm, after skip=2mm]`,
          r`\textbf{\small\textcolor{tealhead}{Capacités attendues (Orientations officielles) :}}\vspace{1mm}`,
          capsBodyPortrait,
          r`\vspace{1.5mm}\textbf{\small\textcolor{tealhead}{Orientations pédagogiques :}} ` +
            escBiofLines(sheet.orientations),
          r`\end{tcolorbox}`,
        ].join('\n');

    const scenarioTable = isLandscape
      ? [
          r`\renewcommand{\arraystretch}{1.18}`,
          r`\begin{longtable}{|>{\raggedright\arraybackslash}p{0.13\textwidth}|>{\raggedright\arraybackslash}p{0.27\textwidth}|>{\raggedright\arraybackslash}p{0.17\textwidth}|>{\raggedright\arraybackslash}p{0.17\textwidth}|>{\centering\arraybackslash}p{0.065\textwidth}|>{\raggedright\arraybackslash}p{0.135\textwidth}|}`,
          r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
          r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize Étape / Phase} & \color{white}\textbf{\footnotesize Contenus et activités} & \color{white}\textbf{\footnotesize Rôle du professeur} & \color{white}\textbf{\footnotesize Rôle de l'élève} & \color{white}\textbf{\footnotesize Durée} & \color{white}\textbf{\footnotesize Évaluation et suivi} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
          r`\endfirsthead`,
          r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
          r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize Étape (suite)} & \color{white}\textbf{\footnotesize Contenus et activités} & \color{white}\textbf{\footnotesize Rôle du professeur} & \color{white}\textbf{\footnotesize Rôle de l'élève} & \color{white}\textbf{\footnotesize Durée} & \color{white}\textbf{\footnotesize Évaluation et suivi} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
          r`\endhead`,
          r`\multicolumn{6}{r}{\footnotesize\itshape\textcolor{tealhead!75}{Suite à la page suivante $\rightarrow$}} \\`,
          r`\endfoot`,
          r`\endlastfoot`,
          phasesRows,
          totalRow,
          r`\end{longtable}`,
        ].join('\n')
      : [
          r`\renewcommand{\arraystretch}{1.2}`,
          r`\begin{longtable}{|>{\raggedright\arraybackslash}p{0.16\textwidth}|>{\raggedright\arraybackslash}p{0.28\textwidth}|>{\raggedright\arraybackslash}p{0.28\textwidth}|>{\centering\arraybackslash}p{0.08\textwidth}|>{\raggedright\arraybackslash}p{0.14\textwidth}|}`,
          r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
          r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize Étape} & \color{white}\textbf{\footnotesize Contenus et activités} & \color{white}\textbf{\footnotesize Rôles (Prof. / Élève)} & \color{white}\textbf{\footnotesize Durée} & \color{white}\textbf{\footnotesize Évaluation} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
          r`\endfirsthead`,
          r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
          r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize Étape (suite)} & \color{white}\textbf{\footnotesize Contenus et activités} & \color{white}\textbf{\footnotesize Rôles (Prof. / Élève)} & \color{white}\textbf{\footnotesize Durée} & \color{white}\textbf{\footnotesize Évaluation} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
          r`\endhead`,
          r`\multicolumn{5}{r}{\footnotesize\itshape\textcolor{tealhead!75}{Suite à la page suivante $\rightarrow$}} \\`,
          r`\endfoot`,
          r`\endlastfoot`,
          phasesRows,
          totalRow,
          r`\end{longtable}`,
        ].join('\n');

    return [
      r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=3.5mm, right=3.5mm, top=2mm, bottom=2mm, boxrule=0pt, borderline south={2pt}{0pt}{goldaccent}, after skip=2mm]`,
      `{\\color{white}\\large\\textbf{Fiche Pédagogique N° ${texifyInlineMath(sheet.sheetNumber)} — Mathématiques}} \\hfill {\\color{white}\\textbf{\\normalsize ${texifyInlineMath(lv.short)}}}\\\\[0.8mm]`,
      `{\\footnotesize\\color{goldaccent!25!white} ${texifyInlineMath(c.lyceeFR || c.lycee)} \\quad|\\quad ${texifyInlineMath(lv.nameFR)} \\quad|\\quad Année scolaire ${texifyInlineMath(c.annee)}}`,
      r`\end{tcolorbox}`,
      r`\renewcommand{\arraystretch}{1.22}`,
      r`\begin{longtable}{|>{\raggedright\arraybackslash}p{0.14\textwidth}|>{\raggedright\arraybackslash}p{0.34\textwidth}|>{\raggedright\arraybackslash}p{0.14\textwidth}|>{\raggedright\arraybackslash}p{0.33\textwidth}|}`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      `\\rowcolor{white}\\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{Professeur}} & ${texifyInlineMath(c.profFR || c.prof)} & \\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{Niveau / Filière}} & Mathématiques --- ${texifyInlineMath(lv.nameFR)} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
      `\\rowcolor{white}\\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{Chapitre}} & ${texifyMathAware(sheet.titleFR)} & \\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{Fiche / Date}} & N° ${texifyInlineMath(sheet.sheetNumber)} \\quad|\\quad ${texifyInlineMath(formatDateFR(sheet.prepDate))} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
      `\\rowcolor{white}\\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{Enveloppe}} & ${texifyInlineMath(sheet.durationLabel)} (${totalMins} min / ${totalHoursTxt} h) & \\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{Outils}} & ${texifyMathAware(sheet.tools)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
      r`\end{longtable}`,
      r`\vspace{1.5mm}`,
      framingSection,
      r`\vspace{1.5mm}`,
      scenarioTable,
      r`\vspace{1.5mm}`,
      r`\renewcommand{\arraystretch}{1.2}`,
      r`\begin{longtable}{|>{\raggedright\arraybackslash}p{0.48\textwidth}|>{\raggedright\arraybackslash}p{0.48\textwidth}|}`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} Difficultés attendues et pistes de remédiation} & \textbf{\footnotesize\color{tealhead} Exercices d'application et devoirs à la maison} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
      `\\rowcolor{white}${escBiofLines(sheet.difficultiesRemediation)} & ${escBiofLines(sheet.exercisesHomework)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
      r`\end{longtable}`,
      r`\Needspace{4cm}`,
      r`\begin{longtable}{|>{\centering\arraybackslash}p{0.31\textwidth}|>{\centering\arraybackslash}p{0.31\textwidth}|>{\centering\arraybackslash}p{0.31\textwidth}|}`,
      r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
      r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} Signature du Professeur} & \textbf{\footnotesize\color{tealhead} Visa de la Direction} & \textbf{\footnotesize\color{tealhead} Observations de l'Inspecteur} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
      isLandscape
        ? r`\rowcolor{white}\rule{0pt}{2.3cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`
        : r`\rowcolor{white}\rule{0pt}{2.8cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
      r`\end{longtable}`,
    ].join('\n');
  }

  // Arabic / Bilingual RTL XeLaTeX Body
  const phasesRows = sheet.phases
    .map((p, idx) => {
      const phaseTxt = escTex(p.phase);
      const contentTxt = escTexLines(p.content);
      const teacherTxt = escTex(p.teacherRole);
      const studentTxt = escTex(p.studentRole);
      const evalTxt = escTex(p.evalNotes);
      const stepNum = String(idx + 1).padStart(2, '0');
      const rowBg = idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';
      const ruleEnd = '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}';

      if (isLandscape) {
        return `${rowBg}\\textbf{\\textcolor{tealhead}{\\LR{${stepNum}}.} ${phaseTxt}} & ${contentTxt} & ${teacherTxt} & ${studentTxt} & \\LR{\\textbf{${p.durationMin} min}} & ${evalTxt} \\\\ ${ruleEnd}`;
      }
      const tLabel = '\\textbf{\\textcolor{tealhead}{الأستاذ:}}';
      const sLabel = '\\textbf{\\textcolor{goldaccent}{المتعلم:}}';
      return `${rowBg}\\textbf{\\textcolor{tealhead}{\\LR{${stepNum}}.} ${phaseTxt}} & ${contentTxt} & ${tLabel} ${teacherTxt} \\newline ${sLabel} ${studentTxt} & \\LR{\\textbf{${p.durationMin} min}} & ${evalTxt} \\\\ ${ruleEnd}`;
    })
    .join('\n');

  const totalRow = isLandscape
    ? `\\rowcolor{tealsoft}\\multicolumn{4}{l}{\\textbf{\\textcolor{tealhead}{المجموع الإجمالي للتدبير الديداكتيكي (${sheet.phases.length} مقاطع)}}} & \\LR{\\textbf{\\textcolor{tealhead}{${totalMins} min}}} & \\textbf{\\textcolor{tealhead}{\\LR{${totalHoursTxt} h}}} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`
    : `\\rowcolor{tealsoft}\\multicolumn{3}{l}{\\textbf{\\textcolor{tealhead}{المجموع الإجمالي للتدبير الديداكتيكي (${sheet.phases.length} مقاطع)}}} & \\LR{\\textbf{\\textcolor{tealhead}{${totalMins} min}}} & \\textbf{\\textcolor{tealhead}{\\LR{${totalHoursTxt} h}}} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`;

  const capsItems =
    sheet.capacities.length > 0
      ? sheet.capacities.map((cap) => `\\item ${escTex(cap)}`).join('\n')
      : '\\item استيعاب المفاهيم الأساسية للدرس وتوظيفها في حل وضعيات مسألة.';

  const sheetTitle =
    sheet.langVariant === 'bilingual'
      ? `${escTex(sheet.titleAR)} \\newline ${wrapFrenchWithMath(sheet.titleFR)}`
      : escTex(sheet.titleAR);

  const capsListCompact = [
    r`\begin{itemize}[leftmargin=*, nosep, topsep=1pt, label={\color{goldaccent}\tiny$\blacksquare$}]`,
    capsItems,
    r`\end{itemize}`,
  ].join('\n');

  const capsBodyPortrait =
    sheet.capacities.length >= 3
      ? [r`\begin{multicols}{2}`, capsListCompact, r`\end{multicols}`].join('\n')
      : capsListCompact;

  const framingSection = isLandscape
    ? [
        r`\renewcommand{\arraystretch}{1.2}`,
        r`\begin{longtable}{|>{\raggedleft\arraybackslash}p{0.25\textwidth}|>{\raggedleft\arraybackslash}p{0.37\textwidth}|>{\raggedleft\arraybackslash}p{0.33\textwidth}|}`,
        r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
        r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} المكتسبات القبلية} & \textbf{\footnotesize\color{tealhead} القدرات والكفايات المنتظرة} & \textbf{\footnotesize\color{tealhead} الامتدادات والتوجيهات التربوية} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
        `\\rowcolor{white}${escTexLines(sheet.prerequisites)} & ${capsListCompact} & \\textbf{\\textcolor{tealhead}{الامتدادات :}} ${escTexLines(sheet.extensions)} \\newline \\textbf{\\textcolor{tealhead}{التوجيهات :}} ${escTexLines(sheet.orientations)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
        r`\end{longtable}`,
      ].join('\n')
    : [
        r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!70, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline east={2.2pt}{0pt}{goldaccent}, top=1.6mm, bottom=1.6mm, after skip=2mm]`,
        r`\textbf{\small\textcolor{tealhead}{القدرات المنتظرة (التوجيهات التربوية) :}}\vspace{1mm}`,
        capsBodyPortrait,
        r`\vspace{1.5mm}\textbf{\small\textcolor{tealhead}{التوجيهات التربوية :}} ` +
          escTexLines(sheet.orientations),
        r`\end{tcolorbox}`,
      ].join('\n');

  const scenarioTable = isLandscape
    ? [
        r`\renewcommand{\arraystretch}{1.18}`,
        r`\begin{longtable}{|>{\raggedleft\arraybackslash}p{0.13\textwidth}|>{\raggedleft\arraybackslash}p{0.27\textwidth}|>{\raggedleft\arraybackslash}p{0.17\textwidth}|>{\raggedleft\arraybackslash}p{0.17\textwidth}|>{\centering\arraybackslash}p{0.065\textwidth}|>{\raggedleft\arraybackslash}p{0.135\textwidth}|}`,
        r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
        r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize المقطع / المرحلة} & \color{white}\textbf{\footnotesize المضامين والأنشطة الديداكتيكية} & \color{white}\textbf{\footnotesize دور الأستاذ(ة)} & \color{white}\textbf{\footnotesize دور المتعلم(ة)} & \color{white}\textbf{\footnotesize المدة} & \color{white}\textbf{\footnotesize التقويم والتتبع} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
        r`\endfirsthead`,
        r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
        r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize تابع المقطع} & \color{white}\textbf{\footnotesize المضامين والأنشطة الديداكتيكية} & \color{white}\textbf{\footnotesize دور الأستاذ(ة)} & \color{white}\textbf{\footnotesize دور المتعلم(ة)} & \color{white}\textbf{\footnotesize المدة} & \color{white}\textbf{\footnotesize التقويم والتتبع} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
        r`\endhead`,
        r`\multicolumn{6}{l}{\footnotesize\itshape\textcolor{tealhead!75}{يتبع في الصفحة الموالية $\leftarrow$}} \\`,
        r`\endfoot`,
        r`\endlastfoot`,
        phasesRows,
        totalRow,
        r`\end{longtable}`,
      ].join('\n')
    : [
        r`\renewcommand{\arraystretch}{1.2}`,
        r`\begin{longtable}{|>{\raggedleft\arraybackslash}p{0.16\textwidth}|>{\raggedleft\arraybackslash}p{0.28\textwidth}|>{\raggedleft\arraybackslash}p{0.28\textwidth}|>{\centering\arraybackslash}p{0.08\textwidth}|>{\raggedleft\arraybackslash}p{0.14\textwidth}|}`,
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
        totalRow,
        r`\end{longtable}`,
      ].join('\n');

  return [
    r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=3.5mm, right=3.5mm, top=2mm, bottom=2mm, boxrule=0pt, borderline south={2pt}{0pt}{goldaccent}, after skip=2mm]`,
    `{\\color{white}\\large\\textbf{بطاقة إعداد درس — جذاذة تربوية نموذجية}} \\hfill \\LR{\\color{white}\\textbf{\\normalsize Fiche Pédagogique N° ${escTex(sheet.sheetNumber)}}}\\\\[0.8mm]`,
    `{\\footnotesize\\color{goldaccent!25!white} ${escTex(c.lycee)} \\quad|\\quad الرياضيات --- ${escTex(lv.name)} \\quad|\\quad الموسم الدراسي \\LR{${texifyInlineMath(c.annee)}}}`,
    r`\end{tcolorbox}`,
    r`\renewcommand{\arraystretch}{1.22}`,
    r`\begin{longtable}{|>{\raggedleft\arraybackslash}p{0.14\textwidth}|>{\raggedleft\arraybackslash}p{0.34\textwidth}|>{\raggedleft\arraybackslash}p{0.14\textwidth}|>{\raggedleft\arraybackslash}p{0.33\textwidth}|}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    `\\rowcolor{white}\\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{الأستاذ(ة)}} & ${escTex(c.prof)} & \\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{المادة والمستوى}} & الرياضيات --- ${escTex(lv.name)} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
    `\\rowcolor{white}\\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{عنوان الدرس}} & ${sheetTitle} & \\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{رقم الجذاذة / التاريخ}} & ${escTex(sheet.sheetNumber)} \\quad|\\quad \\LR{${escTex(formatDateFR(sheet.prepDate))}} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
    `\\rowcolor{white}\\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{الغلاف الزمني}} & ${escTex(sheet.durationLabel)} (${totalMins} د / \\LR{${totalHoursTxt} h}) & \\cellcolor{tealsoft}\\textbf{\\textcolor{tealhead}{الوسائط الديداكتيكية}} & ${escTex(sheet.tools)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
    r`\end{longtable}`,
    r`\vspace{1.5mm}`,
    framingSection,
    r`\vspace{1.5mm}`,
    scenarioTable,
    r`\vspace{1.5mm}`,
    r`\renewcommand{\arraystretch}{1.2}`,
    r`\begin{longtable}{|>{\raggedleft\arraybackslash}p{0.48\textwidth}|>{\raggedleft\arraybackslash}p{0.48\textwidth}|}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} الصعوبات والأخطاء المتوقعة وسبل المعالجة} & \textbf{\footnotesize\color{tealhead} التمارين التطبيقية والواجبات المنزلية} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    `\\rowcolor{white}${escTexLines(sheet.difficultiesRemediation)} & ${escTexLines(sheet.exercisesHomework)} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
    r`\end{longtable}`,
    r`\Needspace{4cm}`,
    r`\begin{longtable}{|>{\centering\arraybackslash}p{0.31\textwidth}|>{\centering\arraybackslash}p{0.31\textwidth}|>{\centering\arraybackslash}p{0.31\textwidth}|}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} توقيع الأستاذ(ة)} & \textbf{\footnotesize\color{tealhead} تأشيرة المدير / الناظر} & \textbf{\footnotesize\color{tealhead} ملاحظات المفتش التربوي} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    isLandscape
      ? r`\rowcolor{white}\rule{0pt}{2.3cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`
      : r`\rowcolor{white}\rule{0pt}{2.8cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
    r`\end{longtable}`,
  ].join('\n');
}

export function buildLessonPrepTex(
  sheet: LessonPrepSheetData,
  state: SemesterState,
  curriculum: BuiltCurriculum,
  options: LessonPrepTexOptions = {}
): string {
  const isLandscape = (options.orientation ?? 'landscape') === 'landscape';
  const pageFrame = options.pageFrame ?? 'double';
  const isBiof = sheet.langVariant === 'biof';
  const headerCenterLabel = isBiof
    ? `Fiche pédagogique N° ${sheet.sheetNumber} -- ${curriculum.level.short}`
    : `جذاذة تربوية رقم ${sheet.sheetNumber} -- ${curriculum.level.short}`;

  return [
    buildLessonPrepTexPreamble(
      state,
      curriculum,
      isBiof,
      isLandscape,
      pageFrame,
      headerCenterLabel
    ),
    '\\begin{document}',
    buildLessonPrepTexBody(sheet, state, curriculum, isLandscape),
    '\\end{document}',
  ].join('\n');
}

export function buildAllLessonPrepsTex(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  langVariant: LangMode = 'bilingual',
  options: LessonPrepTexOptions = {}
): string {
  const isLandscape = (options.orientation ?? 'landscape') === 'landscape';
  const pageFrame = options.pageFrame ?? 'double';
  const isBiof = langVariant === 'biof';
  const headerCenterLabel = isBiof
    ? `Dossier des fiches pédagogiques -- ${curriculum.level.short}`
    : `ملف الجذاذات التربوية الكامل -- ${curriculum.level.short}`;

  const sheets = curriculum.chapters.map((ch) => {
    const key = `${ch.id}|ALL|${langVariant}`;
    return (
      state.lessonSheets?.[key] ??
      generateLessonPrepSheet(state, curriculum, ch.id, 'ALL', langVariant)
    );
  });

  const bodies = sheets
    .map((sheet) => buildLessonPrepTexBody(sheet, state, curriculum, isLandscape))
    .join('\n\\newpage\n');

  return [
    buildLessonPrepTexPreamble(
      state,
      curriculum,
      isBiof,
      isLandscape,
      pageFrame,
      headerCenterLabel
    ),
    '\\begin{document}',
    bodies,
    '\\end{document}',
  ].join('\n');
}
