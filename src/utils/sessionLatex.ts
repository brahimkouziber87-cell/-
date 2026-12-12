import type { BuiltCurriculum } from '../data/curricula';
import type {
  FreeSessionEntry,
  IndexedChapter,
  IndexedItem,
  ItemBadge,
  LangMode,
  LogStatus,
  SemesterState,
} from '../types';
import { formatDateFR, getLogEntry } from './schedule';
import { texifyInlineMath, texifyMathAware, wrapFrenchWithMath } from './texHelpers';

export type SessionLatexSource = 'auto' | 'planned' | 'logged';

export interface BuildSessionLatexOptions {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  activeClassId: string;
  activeDate: string;
  exportLang: LangMode;
  sourceMode?: SessionLatexSource;
  draftSelectedItems?: IndexedItem[];
  draftStatusById?: Record<string, LogStatus>;
  draftExercises?: string;
  draftHomework?: string;
  freeSessionsToday?: FreeSessionEntry[];
}

export interface SessionLatexResult {
  tex: string;
  itemCount: number;
  freeCount: number;
  sourceUsed: 'logged' | 'planned';
  filename: string;
}

function freeKindToFrench(kind: FreeSessionEntry['kind']): string {
  switch (kind) {
    case 'تمارين ودعم':
      return 'Exercices et soutien';
    case 'تحضير للوطني':
      return 'Préparation au Baccalauréat';
    case 'نشاط TICE':
      return 'Activité TICE';
    case 'تعويض حصة':
      return 'Séance de rattrapage';
    case 'تغيب / تعليق':
      return 'Absence / Suspension';
    default:
      return 'Séance complémentaire';
  }
}

function envForBadge(badge: ItemBadge): {
  arEnv: string;
  frEnv: string;
} {
  switch (badge) {
    case 'تعريف':
      return { arEnv: 'تعريف', frEnv: 'definition' };
    case 'خاصية':
      return { arEnv: 'خاصية', frEnv: 'propriete' };
    case 'مبرهنة':
      return { arEnv: 'مبرهنة', frEnv: 'theoreme' };
    case 'طريقة':
      return { arEnv: 'طريقة', frEnv: 'methode' };
    case 'نشاط بنائي':
      return { arEnv: 'نشاط بنائي', frEnv: 'activite' };
    case 'تطبيق':
      return { arEnv: 'تطبيق', frEnv: 'application' };
    case 'تذكير':
      return { arEnv: 'تذكير', frEnv: 'rappel' };
    case 'TICE':
      return { arEnv: 'نشاط تفاعلي (TICE)', frEnv: 'tice' };
    default:
      return { arEnv: 'فقرة', frEnv: 'propriete' };
  }
}

export function buildSessionLessonLatex(
  opts: BuildSessionLatexOptions
): SessionLatexResult {
  const {
    state,
    curriculum,
    activeClassId,
    activeDate,
    exportLang,
    sourceMode = 'auto',
    draftSelectedItems = [],
    draftStatusById = {},
    draftExercises = '',
    draftHomework = '',
    freeSessionsToday = [],
  } = opts;

  const cls =
    state.config.classes.find((c) => c.id === activeClassId) ||
    state.config.classes[0];
  const clsNom = cls?.nom || activeClassId;
  const lv = curriculum.level;
  const cfg = state.config;

  const loggedToday = curriculum.items.filter(
    (it) => getLogEntry(state, activeClassId, it.id).date === activeDate
  );

  let sourceUsed: 'logged' | 'planned';
  let items: IndexedItem[];
  if (sourceMode === 'logged') {
    sourceUsed = 'logged';
    items = loggedToday;
  } else if (sourceMode === 'planned') {
    sourceUsed = 'planned';
    items = draftSelectedItems;
  } else if (loggedToday.length > 0) {
    sourceUsed = 'logged';
    items = loggedToday;
  } else {
    sourceUsed = 'planned';
    items = draftSelectedItems;
  }

  // Group items by chapter preserving curriculum order
  const chapterGroups: Array<{
    chapter: IndexedChapter;
    sections: Array<{ secTitleAR: string; secTitleFR: string; items: IndexedItem[] }>;
  }> = [];

  items.forEach((it) => {
    const ch = curriculum.chapterMap[it.ch];
    if (!ch) return;
    let grp = chapterGroups.find((g) => g.chapter.id === ch.id);
    if (!grp) {
      grp = { chapter: ch, sections: [] };
      chapterGroups.push(grp);
    }
    const sec = ch.sections[it.secIdx];
    const secAR = sec?.ar || '';
    const secFR = sec?.fr || '';
    let secGrp = grp.sections.find(
      (s) => s.secTitleAR === secAR && s.secTitleFR === secFR
    );
    if (!secGrp) {
      secGrp = { secTitleAR: secAR, secTitleFR: secFR, items: [] };
      grp.sections.push(secGrp);
    }
    secGrp.items.push(it);
  });

  // Collect exercises & homework notes
  const loggedNotes: string[] = [];
  const loggedHws: string[] = [];
  items.forEach((it) => {
    const log = getLogEntry(state, activeClassId, it.id);
    if (log.note) loggedNotes.push(log.note);
    if (log.homework) loggedHws.push(log.homework);
  });
  freeSessionsToday.forEach((fs) => {
    if (fs.homework) loggedHws.push(fs.homework);
  });

  const combinedExercises = [
    ...loggedNotes,
    ...(sourceUsed === 'planned' && draftExercises.trim() ? [draftExercises.trim()] : []),
  ].filter(Boolean);

  const combinedHomework = [
    ...loggedHws,
    ...(sourceUsed === 'planned' && draftHomework.trim() ? [draftHomework.trim()] : []),
  ].filter(Boolean);

  const dateFR = formatDateFR(activeDate);
  const safeClsFile = clsNom.replace(/[^A-Za-z0-9_-]+/g, '_');
  const filename = `seance_${safeClsFile}_${activeDate}.tex`;

  // Pure French BIOF LaTeX document
  if (exportLang === 'biof') {
    const r = String.raw;
    const bodyBlocks: string[] = [];

    chapterGroups.forEach(({ chapter, sections }) => {
      bodyBlocks.push(
        `\\section*{Chapitre ${chapter.n} : ${texifyInlineMath(chapter.fr)}}`
      );
      if (chapter.capacitiesFR.length > 0) {
        bodyBlocks.push(r`\begin{tcolorbox}[colback=tealsoft,colframe=navy,title=\textbf{Capacités attendues}]`);
        bodyBlocks.push(r`\begin{itemize}`);
        chapter.capacitiesFR.forEach((cap) => {
          bodyBlocks.push(`  \\item ${texifyInlineMath(cap)}`);
        });
        bodyBlocks.push(r`\end{itemize}`);
        bodyBlocks.push(r`\end{tcolorbox}`);
      }

      sections.forEach((sec) => {
        if (sec.secTitleFR) {
          bodyBlocks.push(`\\subsection*{${texifyInlineMath(sec.secTitleFR)}}`);
        }
        sec.items.forEach((it) => {
          const env = envForBadge(it.badge).frEnv;
          const st =
            sourceUsed === 'logged'
              ? getLogEntry(state, activeClassId, it.id).status
              : draftStatusById[it.id];
          const opt = st === 'in_progress' ? '[En cours]' : '';
          bodyBlocks.push(
            `\\begin{${env}}${opt}\n  ${texifyMathAware(it.fr)}\n\\end{${env}}`
          );
        });
      });
    });

    if (freeSessionsToday.length > 0) {
      bodyBlocks.push(r`\section*{Séance complémentaire / Soutien}`);
      freeSessionsToday.forEach((fs) => {
        bodyBlocks.push(
          `\\begin{exercice}[${texifyInlineMath(freeKindToFrench(fs.kind))} (${fs.duration}h)]\n  ${texifyMathAware(fs.title)}\n\\end{exercice}`
        );
      });
    }

    if (combinedExercises.length > 0) {
      bodyBlocks.push(r`\section*{Exercices d'application en classe}`);
      combinedExercises.forEach((ex) => {
        bodyBlocks.push(`\\begin{exercice}\n  ${texifyMathAware(ex)}\n\\end{exercice}`);
      });
    }

    if (combinedHomework.length > 0) {
      bodyBlocks.push(
        r`\begin{tcolorbox}[colback=amberbg,colframe=amberline,title=\textbf{Travail à domicile pour la prochaine séance}]`
      );
      bodyBlocks.push(r`\begin{itemize}`);
      combinedHomework.forEach((hw) => {
        bodyBlocks.push(`  \\item ${texifyMathAware(hw)}`);
      });
      bodyBlocks.push(r`\end{itemize}`);
      bodyBlocks.push(r`\end{tcolorbox}`);
    }

    if (bodyBlocks.length === 0) {
      bodyBlocks.push(
        r`\begin{remarque}Aucun élément de cours sélectionné pour cette séance. Ajoutez des paragraphes ou une séance libre dans l'onglet « Séance du jour ».\end{remarque}`
      );
    }

    const tex = [
      '% !TEX TS-program = xelatex',
      `% Fiche de cours — ${lv.nameFR} (${clsNom}) — ${dateFR}`,
      r`\documentclass[11pt,a4paper]{article}`,
      r`\usepackage[margin=1.6cm]{geometry}`,
      r`\usepackage{amsmath,amssymb,amsthm,mathtools}`,
      r`\usepackage{polyglossia}`,
      r`\setdefaultlanguage{french}`,
      r`\usepackage[dvipsnames]{xcolor}`,
      r`\usepackage[most]{tcolorbox}`,
      '',
      r`% --- Raccourcis mathématiques (Cycle Qualifiant) ---`,
      r`\newcommand{\N}{\mathbb{N}}`,
      r`\newcommand{\Z}{\mathbb{Z}}`,
      r`\newcommand{\D}{\mathbb{D}}`,
      r`\newcommand{\Q}{\mathbb{Q}}`,
      r`\newcommand{\R}{\mathbb{R}}`,
      r`\newcommand{\C}{\mathbb{C}}`,
      r`\newcommand{\vect}[1]{\overrightarrow{#1}}`,
      r`\newcommand{\ds}{\displaystyle}`,
      r`\DeclareMathOperator{\card}{card}`,
      '',
      r`% --- Couleurs & Styles AMS ---`,
      r`\definecolor{navy}{RGB}{13,92,87}`,
      r`\definecolor{tealsoft}{RGB}{240,253,250}`,
      r`\definecolor{amberbg}{RGB}{255,251,235}`,
      r`\definecolor{amberline}{RGB}{217,119,6}`,
      '',
      r`\theoremstyle{definition}`,
      r`\newtheorem{definition}{Définition}[section]`,
      r`\newtheorem{activite}{Activité}[section]`,
      r`\newtheorem{exercice}{Exercice}`,
      r`\newtheorem{application}{Application}[section]`,
      r`\theoremstyle{plain}`,
      r`\newtheorem{propriete}{Propriété}[section]`,
      r`\newtheorem{theoreme}{Théorème}[section]`,
      r`\newtheorem{methode}{Méthode}[section]`,
      r`\theoremstyle{remark}`,
      r`\newtheorem{rappel}{Rappel}[section]`,
      r`\newtheorem{tice}{Activité TICE}[section]`,
      r`\newtheorem{remarque}{Remarque}[section]`,
      '',
      r`\begin{document}`,
      r`\begin{tcolorbox}[enhanced,colback=navy,colframe=navy,arc=2mm,coltext=white]`,
      `  {\\large\\bfseries Fiche de Séance — Mathématiques (${texifyInlineMath(lv.short)})} \\hfill \\textbf{${texifyInlineMath(clsNom)}} \\\\[2pt]`,
      `  {\\small ${texifyInlineMath(cfg.lyceeFR)} \\quad|\\quad ${texifyInlineMath(cfg.profFR)} \\quad|\\quad Séance du ${texifyInlineMath(dateFR)}}`,
      r`\end{tcolorbox}`,
      r`\vspace{4pt}`,
      '',
      ...bodyBlocks,
      '',
      r`\end{document}`,
    ].join('\n');

    return {
      tex,
      itemCount: items.length,
      freeCount: freeSessionsToday.length,
      sourceUsed,
      filename,
    };
  }

  // Arabic / Bilingual (AR + FR) XeLaTeX document with full AMS math support
  const r = String.raw;
  const isBilingual = exportLang === 'bilingual';
  const bodyBlocks: string[] = [];

  chapterGroups.forEach(({ chapter, sections }) => {
    const chHeading = isBilingual
      ? `الدرس ${chapter.n}: ${texifyInlineMath(chapter.ar)} \\hfill \\LR{\\small ${texifyInlineMath(chapter.fr)}}`
      : `الدرس ${chapter.n}: ${texifyInlineMath(chapter.ar)}`;
    bodyBlocks.push(`\\section*{${chHeading}}`);

    if (chapter.capacities.length > 0) {
      bodyBlocks.push(
        r`\begin{tcolorbox}[colback=tealsoft,colframe=navy,title=\textbf{القدرات المنتظرة (التوجيهات التربوية)}]`
      );
      bodyBlocks.push(r`\begin{itemize}`);
      chapter.capacities.forEach((cap, idx) => {
        const capFr = chapter.capacitiesFR[idx];
        bodyBlocks.push(
          isBilingual && capFr
            ? `  \\item ${texifyInlineMath(cap)} \\\\ ${wrapFrenchWithMath(capFr)}`
            : `  \\item ${texifyInlineMath(cap)}`
        );
      });
      bodyBlocks.push(r`\end{itemize}`);
      bodyBlocks.push(r`\end{tcolorbox}`);
    }

    sections.forEach((sec) => {
      if (sec.secTitleAR) {
        const secHead =
          isBilingual && sec.secTitleFR
            ? `${texifyInlineMath(sec.secTitleAR)} \\hfill \\LR{\\footnotesize ${texifyInlineMath(sec.secTitleFR)}}`
            : texifyInlineMath(sec.secTitleAR);
        bodyBlocks.push(`\\subsection*{${secHead}}`);
      }
      sec.items.forEach((it) => {
        const env = envForBadge(it.badge).frEnv;
        const st =
          sourceUsed === 'logged'
            ? getLogEntry(state, activeClassId, it.id).status
            : draftStatusById[it.id];
        const statusOpt = st === 'in_progress' ? '[قيد الإنجاز]' : '';
        const arContent = texifyMathAware(it.ar);
        const frContent =
          isBilingual && it.fr
            ? `\n  \\\\ \\LR{\\small\\color{black!75} ${texifyInlineMath(it.fr)}}`
            : '';
        bodyBlocks.push(
          `\\begin{${env}}${statusOpt}\n  ${arContent}${frContent}\n\\end{${env}}`
        );
      });
    });
  });

  if (freeSessionsToday.length > 0) {
    bodyBlocks.push(r`\section*{أنشطة وحصص موازية (دعم / تمارين / تحضير)}`);
    freeSessionsToday.forEach((fs) => {
      bodyBlocks.push(
        `\\begin{exercice}[${texifyInlineMath(fs.kind)} --- ${fs.duration} س]\n  ${texifyMathAware(fs.title)}\n\\end{exercice}`
      );
    });
  }

  if (combinedExercises.length > 0) {
    bodyBlocks.push(r`\section*{التمارين والتطبيقات المنجزة داخل القسم}`);
    combinedExercises.forEach((ex) => {
      bodyBlocks.push(`\\begin{exercice}\n  ${texifyMathAware(ex)}\n\\end{exercice}`);
    });
  }

  if (combinedHomework.length > 0) {
    bodyBlocks.push(
      r`\begin{tcolorbox}[colback=amberbg,colframe=amberline,title=\textbf{الواجب المنزلي للحصة المقبلة}]`
    );
    bodyBlocks.push(r`\begin{itemize}`);
    combinedHomework.forEach((hw) => {
      bodyBlocks.push(`  \\item ${texifyMathAware(hw)}`);
    });
    bodyBlocks.push(r`\end{itemize}`);
    bodyBlocks.push(r`\end{tcolorbox}`);
  }

  if (bodyBlocks.length === 0) {
    bodyBlocks.push(
      r`\begin{remarque}لم يتم تحديد أو تسجيل أي فقرة درس لهذه الحصة بعد. يمكنك تحديد الفقرات من لائحة «حصة اليوم» أو إضافة حصة مستقلة.\end{remarque}`
    );
  }

  const tex = [
    '% !TEX TS-program = xelatex',
    `% ============================================================================`,
    `% محتوى درس حصة اليوم -- مادة الرياضيات (السلك الثانوي التأهيلي)`,
    `% المستوى: ${lv.name} | القسم: ${clsNom} | التاريخ: ${dateFR}`,
    `% ============================================================================`,
    r`\documentclass[11pt,a4paper]{article}`,
    r`\usepackage[margin=1.5cm]{geometry}`,
    r`\usepackage{amsmath,amssymb,amsthm,mathtools}`,
    r`\usepackage[dvipsnames]{xcolor}`,
    r`\usepackage[most]{tcolorbox}`,
    r`\usepackage{polyglossia}`,
    r`\setdefaultlanguage[numerals=maghrib]{arabic}`,
    r`\setotherlanguage{french}`,
    '',
    r`\IfFontExistsTF{Amiri}{%`,
    r`  \setmainfont[Script=Arabic,Scale=1.08]{Amiri}%`,
    r`  \newfontfamily\arabicfont[Script=Arabic,Scale=1.08]{Amiri}%`,
    r`}{%`,
    r`  \setmainfont[Script=Arabic,Scale=1.08]{Traditional Arabic}%`,
    r`  \newfontfamily\arabicfont[Script=Arabic,Scale=1.08]{Traditional Arabic}%`,
    r`}`,
    r`\IfFontExistsTF{Times New Roman}{%`,
    r`  \newfontfamily\frenchfont{Times New Roman}%`,
    r`}{%`,
    r`  \newfontfamily\frenchfont{Latin Modern Roman}%`,
    r`}`,
    r`\tcbset{before upper=\setRL, before lower=\setRL}`,
    '',
    r`% --- اختصارات رموز الرياضيات للسلك التأهيلي (AMS) ---`,
    r`\newcommand{\N}{\mathbb{N}}`,
    r`\newcommand{\Z}{\mathbb{Z}}`,
    r`\newcommand{\D}{\mathbb{D}}`,
    r`\newcommand{\Q}{\mathbb{Q}}`,
    r`\newcommand{\R}{\mathbb{R}}`,
    r`\newcommand{\C}{\mathbb{C}}`,
    r`\newcommand{\vect}[1]{\overrightarrow{#1}}`,
    r`\newcommand{\ds}{\displaystyle}`,
    r`\DeclareMathOperator{\card}{card}`,
    '',
    r`% --- ألوان وبيئات المبرهنات التربوية (AMS-Theorems) ---`,
    r`\definecolor{navy}{RGB}{13,92,87}`,
    r`\definecolor{tealsoft}{RGB}{240,253,250}`,
    r`\definecolor{amberbg}{RGB}{255,251,235}`,
    r`\definecolor{amberline}{RGB}{217,119,6}`,
    '',
    r`\theoremstyle{definition}`,
    r`\newtheorem{definition}{تعريف}`,
    r`\newtheorem{activite}{نشاط بنائي}`,
    r`\newtheorem{application}{تطبيق}`,
    r`\newtheorem{exercice}{تمرين تطبيقي}`,
    r`\theoremstyle{plain}`,
    r`\newtheorem{propriete}{خاصية}`,
    r`\newtheorem{theoreme}{مبرهنة}`,
    r`\newtheorem{methode}{طريقة}`,
    r`\theoremstyle{remark}`,
    r`\newtheorem{rappel}{تذكير}`,
    r`\newtheorem{tice}{نشاط تفاعلي (TICE)}`,
    r`\newtheorem{remarque}{ملاحظة}`,
    '',
    r`\begin{document}`,
    r`\begin{tcolorbox}[enhanced,colback=navy,colframe=navy,arc=2mm,coltext=white,borderline south={1.5pt}{0pt}{amberline}]`,
    `  {\\large\\bfseries بطاقة محتوى حصة الرياضيات --- ${texifyInlineMath(lv.name)}} \\hfill \\LR{\\textbf{${texifyInlineMath(clsNom)}}} \\\\[3pt]`,
    `  {\\small ${texifyInlineMath(cfg.lycee)} \\quad|\\quad ${texifyInlineMath(cfg.prof)} \\quad|\\quad التاريخ: \\LR{${texifyInlineMath(dateFR)}}}`,
    r`\end{tcolorbox}`,
    r`\vspace{4pt}`,
    '',
    ...bodyBlocks,
    '',
    r`\end{document}`,
  ].join('\n');

  return {
    tex,
    itemCount: items.length,
    freeCount: freeSessionsToday.length,
    sourceUsed,
    filename,
  };
}
