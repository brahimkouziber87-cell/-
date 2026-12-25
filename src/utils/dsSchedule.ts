import type { BuiltCurriculum } from '../data/curricula';
import type { EvalSpec, LangMode, SemesterState } from '../types';
import {
  computeClassSlots,
  formatDateFR,
  formatSessionDurationAR,
  suggestedEvalDate,
  type ScheduledHourSlot,
} from './schedule';
import {
  evaluateEvalDate,
  findNextValidClassSession,
  findNextValidCorrectionSession,
  isBlockedHolidayDate,
} from './sessionValidation';
import { escapePlainTex, texifyInlineMath, wrapFrenchWithMath } from './texHelpers';

export interface DsScheduleRow {
  levelKey: string;
  levelShort: string;
  levelName: string;
  classId: string;
  className: string;
  evalId: string;
  evalNumber: number;
  semester: 1 | 2;
  chaptersAR: string;
  chaptersFR: string;
  durationHours: number;
  plannedDate: string;
  isActualDate: boolean;
  plannedSlotStart?: string;
  plannedSlotRange?: string;
  correctionDate: string;
  isActualCorrection: boolean;
  correctionSlotStart?: string;
  correctionSlotRange?: string;
  notifyDate: string;
  weekNumber?: number;
}

export interface DsSchedulePrintPayload {
  scope: 'current_level' | 'all_levels';
  semesterFilter: 'all' | 1 | 2;
  rows: DsScheduleRow[];
  langMode: LangMode;
  censeurNote: string;
}

export interface ResolvedEvalPlannedSchedule {
  plannedDate: string;
  isActualDate: boolean;
  plannedSlotStart?: string;
  plannedSlotRange?: string;
  correctionDate: string;
  isActualCorrection: boolean;
  correctionSlotStart?: string;
  correctionSlotRange?: string;
}

function formatSlotRange(startH: string, durationHours: number): string {
  const [hh, mm] = startH.split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return startH;
  const endMin = hh * 60 + mm + Math.max(1, durationHours) * 60;
  const eh = String(Math.floor(endMin / 60) % 24).padStart(2, '0');
  const em = String(endMin % 60).padStart(2, '0');
  return `${startH} – ${eh}:${em}`;
}

/**
 * يحسب تاريخ وساعة الفرض وتاريخ وساعة التصحيح لقسم معين بالاعتماد على محرك التحقق الموحد:
 * - يتخطى العطل المدرسية/الوطنية/الدينية ويوم الأحد تلقائياً عند التوليد التوقعي.
 * - يضمن التسلسل الزمني (تاريخ التصحيح > تاريخ الفرض، والفرض اللاحق بعد السابق).
 * - يوائم الساعة والمدة مع استعمال زمن القسم مع أولوية لحصة الساعتين للفرض من ساعتين.
 */
export function resolveEvalPlannedSchedule(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  e: EvalSpec,
  slots?: ScheduledHourSlot[],
  prevExamDate?: string
): ResolvedEvalPlannedSchedule {
  const clsSlots = slots ?? computeClassSlots(state, classId);
  const durationHours =
    e.type === 'DS' ? (e.durationHours ?? curriculum.level.dsDurationHours ?? 2) : 1;

  const gRec = state.ev[`${classId}|${e.g}`];
  const loggedDate = (gRec?.date || '').trim();
  const isActualDate = Boolean(loggedDate);

  let plannedDate = loggedDate;
  if (!plannedDate) {
    let candidate = suggestedEvalDate(state, curriculum, classId, e.g, clsSlots);
    const needsFallback =
      !candidate ||
      isBlockedHolidayDate(state, candidate) ||
      Boolean(prevExamDate && candidate <= prevExamDate);

    if (needsFallback) {
      const anchor =
        candidate && prevExamDate
          ? candidate > prevExamDate
            ? candidate
            : prevExamDate
          : candidate || prevExamDate || state.config.week1;
      const next = findNextValidClassSession(state, classId, anchor, {
        includeFromDate: !candidate && !prevExamDate,
        preferredDurationHours: durationHours,
      });
      candidate = next?.date || '';
    }
    plannedDate = candidate;
  }

  let plannedSlotStart = gRec?.slotStart;
  let plannedSlotRange: string | undefined;
  if (plannedDate) {
    const examEval = evaluateEvalDate(state, classId, plannedDate, {
      role: 'exam',
      preferredDurationHours: durationHours,
    });
    const matchedSlot = plannedSlotStart
      ? examEval.scheduledSlots.find((s) => s.startH === plannedSlotStart)
      : examEval.preferredSlot;
    if (matchedSlot) {
      plannedSlotStart = matchedSlot.startH;
      plannedSlotRange = matchedSlot.rangeLabel;
    } else if (plannedSlotStart) {
      plannedSlotRange = formatSlotRange(plannedSlotStart, gRec?.durationHours || durationHours);
    }
  }

  const cRec = state.ev[`${classId}|${e.c}`];
  const loggedCorr = (cRec?.date || '').trim();
  const isActualCorrection = Boolean(loggedCorr);

  let correctionDate = loggedCorr;
  if (!correctionDate) {
    let candidate = suggestedEvalDate(state, curriculum, classId, e.c, clsSlots);
    const invalidVsExam = Boolean(plannedDate && (!candidate || candidate <= plannedDate));
    const hitsHoliday = Boolean(candidate && isBlockedHolidayDate(state, candidate));

    if (!candidate || invalidVsExam || hitsHoliday) {
      if (plannedDate && (invalidVsExam || !candidate)) {
        const nextCorr = findNextValidCorrectionSession(state, classId, plannedDate, {
          preferredDurationHours: 1,
        });
        candidate = nextCorr?.date || '';
      } else {
        const anchor = candidate || plannedDate || state.config.week1;
        const nextCorr = findNextValidClassSession(state, classId, anchor, {
          includeFromDate: false,
          preferredDurationHours: 1,
        });
        candidate = nextCorr?.date || '';
      }
    }
    correctionDate = candidate;
  }

  let correctionSlotStart = cRec?.slotStart;
  let correctionSlotRange: string | undefined;
  if (correctionDate) {
    const corrEval = evaluateEvalDate(state, classId, correctionDate, {
      role: 'correction',
      examDate: plannedDate || undefined,
      preferredDurationHours: 1,
    });
    const matchedSlot = correctionSlotStart
      ? corrEval.scheduledSlots.find((s) => s.startH === correctionSlotStart)
      : corrEval.preferredSlot;
    if (matchedSlot) {
      correctionSlotStart = matchedSlot.startH;
      correctionSlotRange = matchedSlot.rangeLabel;
    } else if (correctionSlotStart) {
      correctionSlotRange = formatSlotRange(correctionSlotStart, cRec?.durationHours || 1);
    }
  }

  return {
    plannedDate,
    isActualDate,
    plannedSlotStart,
    plannedSlotRange,
    correctionDate,
    isActualCorrection,
    correctionSlotStart,
    correctionSlotRange,
  };
}

export function buildDsScheduleRows(
  bundles: Array<{ state: SemesterState; curriculum: BuiltCurriculum }>,
  semesterFilter: 'all' | 1 | 2
): DsScheduleRow[] {
  const rows: DsScheduleRow[] = [];

  for (const { state, curriculum } of bundles) {
    const lv = curriculum.level;
    const dsEvals = lv.evals.filter(
      (e) => e.type === 'DS' && (semesterFilter === 'all' || (e.semester ?? 1) === semesterFilter)
    );
    if (!dsEvals.length) continue;

    for (const cls of state.config.classes) {
      const slots = computeClassSlots(state, cls.id);
      let prevExamDate = '';
      for (const e of dsEvals) {
        const resolved = resolveEvalPlannedSchedule(
          state,
          curriculum,
          cls.id,
          e,
          slots,
          prevExamDate || undefined
        );
        if (resolved.plannedDate && resolved.plannedDate > prevExamDate) {
          prevExamDate = resolved.plannedDate;
        }

        const weekNumber =
          (resolved.plannedDate
            ? slots.find((s) => s.date === resolved.plannedDate)?.week
            : undefined) ??
          (curriculum.evUnit[e.g] !== undefined
            ? curriculum.units[curriculum.evUnit[e.g]]?.week
            : undefined);

        const durationHours = e.durationHours ?? lv.dsDurationHours ?? 2;
        const notifyDate = state.ev[`${cls.id}|${e.id}`]?.notifyDate || '';

        rows.push({
          levelKey: lv.key,
          levelShort: lv.short,
          levelName: lv.name,
          classId: cls.id,
          className: cls.nom,
          evalId: e.id,
          evalNumber: e.n,
          semester: (e.semester ?? 1) as 1 | 2,
          chaptersAR: e.ch,
          chaptersFR: e.chFR,
          durationHours,
          plannedDate: resolved.plannedDate,
          isActualDate: resolved.isActualDate,
          plannedSlotStart: resolved.plannedSlotStart,
          plannedSlotRange: resolved.plannedSlotRange,
          correctionDate: resolved.correctionDate,
          isActualCorrection: resolved.isActualCorrection,
          correctionSlotStart: resolved.correctionSlotStart,
          correctionSlotRange: resolved.correctionSlotRange,
          notifyDate,
          weekNumber,
        });
      }
    }
  }

  return rows;
}

export function buildDsScheduleTex(
  payload: DsSchedulePrintPayload,
  state: SemesterState
): string {
  const r = String.raw;
  const tx = escapePlainTex;
  const c = state.config;
  const isBiof = payload.langMode === 'biof';

  const semLabel =
    payload.semesterFilter === 1
      ? 'الأسدس الأول'
      : payload.semesterFilter === 2
        ? 'الأسدس الثاني'
        : 'السنة الدراسية كاملة (الأسدسان 1 و 2)';

  const scopeLabel =
    payload.scope === 'all_levels'
      ? 'جميع الأقسام والمستويات المسندة'
      : 'المستوى الدراسي المحدد';

  const tableRows = payload.rows
    .map((row, idx) => {
      const rowBg = idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';
      const chText = isBiof
        ? wrapFrenchWithMath(row.chaptersFR)
        : payload.langMode === 'bilingual'
          ? `${texifyInlineMath(row.chaptersAR)} \\newline ${wrapFrenchWithMath(row.chaptersFR)}`
          : texifyInlineMath(row.chaptersAR);
      const dateStr = row.plannedDate ? formatDateFR(row.plannedDate) : '---';
      const dateTag = row.plannedDate
        ? row.isActualDate
          ? ' \\newline {\\tiny\\color{tealhead}(منجز)}'
          : ' \\newline {\\tiny\\color{gray}(توقعي)}'
        : '';
      const corrStr = row.correctionDate ? formatDateFR(row.correctionDate) : '---';
      const corrTag = row.correctionDate
        ? row.isActualCorrection
          ? ' \\newline {\\tiny\\color{tealhead}(منجز)}'
          : ' \\newline {\\tiny\\color{gray}(توقعي)}'
        : '';
      const weekCell = row.weekNumber ? `أ ${row.weekNumber}` : '---';
      const durCell = tx(formatSessionDurationAR(row.durationHours));
      const classCell = `\\textbf{\\LR{${tx(row.className)}}} \\newline {\\scriptsize\\color{gray}\\LR{${tx(row.levelShort)}}}`;
      const evalCell = `\\textbf{\\LR{${tx(row.evalId)}}} \\newline {\\scriptsize\\color{gray} س ${row.semester}}`;

      const sep =
        idx < payload.rows.length - 1
          ? '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}'
          : '\\arrayrulecolor{tealhead}\\bottomrule[1pt]\\arrayrulecolor{black}';

      return `${rowBg}${classCell} & ${evalCell} & ${chText} & ${durCell} & \\LR{${tx(weekCell)}} & \\LR{${tx(dateStr)}}${dateTag} & \\LR{${tx(corrStr)}}${corrTag} & \\\\ ${sep}`;
    })
    .join('\n');

  const emptyRow =
    payload.rows.length === 0
      ? `\\rowcolor{white}\\multicolumn{8}{c}{لا توجد فروض محروسة مطابقة لمعايير التصفية المختارة.} \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1pt]\\arrayrulecolor{black}`
      : '';

  const noteBox = payload.censeurNote.trim()
    ? [
        r`\vspace{2mm}`,
        r`\begin{tcolorbox}[enhanced, breakable, colback=tealsoft!55, colframe=tealhead!45, boxrule=0.5pt, arc=1.6mm, borderline east={2pt}{0pt}{goldaccent}, after skip=2.5mm]`,
        `\\textbf{\\small\\textcolor{tealhead}{ملاحظات الأستاذ(ة) وتنسيق النظارة :}} \\newline ${texifyInlineMath(payload.censeurNote.trim())}`,
        r`\end{tcolorbox}`,
      ].join('\n')
    : '';

  const profInfo = c.ppr.trim()
    ? `${tx(c.prof)} (ر.ت: \\LR{${tx(c.ppr)}})`
    : tx(c.prof);

  return [
    '% !TEX program = xelatex',
    '% !TEX TS-program = xelatex',
    '% !TEX encoding = UTF-8 Unicode',
    r`\documentclass[10pt,a4paper]{article}`,
    r`\usepackage[margin=1.2cm, includeheadfoot, headheight=16pt, footskip=7mm]{geometry}`,
    r`\usepackage{amsmath,amssymb}`,
    r`\usepackage[table]{xcolor}`,
    r`\usepackage{array,longtable,booktabs,needspace}`,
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
    r`    \setmainfont[Script=Arabic,Scale=1.06]{DejaVu Sans}%`,
    r`    \newfontfamily\arabicfont[Script=Arabic,Scale=1.06]{DejaVu Sans}%`,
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
    r`  \newfontfamily\frenchfont{Latin Modern Roman}%`,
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
    r`\pagestyle{fancy}\fancyhf{}`,
    r`\renewcommand{\headrulewidth}{0.7pt}`,
    r`\renewcommand{\headrule}{\hbox to\headwidth{\color{tealhead}\leaders\hrule height \headrulewidth\hfill}}`,
    r`\renewcommand{\footrulewidth}{0.5pt}`,
    r`\renewcommand{\footrule}{\hbox to\headwidth{\color{goldaccent}\leaders\hrule height \footrulewidth\hfill}}`,
    `\\fancyhead[R]{\\footnotesize\\bfseries\\textcolor{tealhead}{${tx(c.lycee)}}}`,
    r`\fancyhead[C]{\footnotesize\textcolor{tealhead}{البرمجة التوقعية للفروض المحروسة (142-08)}}`,
    `\\fancyhead[L]{\\footnotesize\\LR{\\textbf{${tx(c.annee)}}}}`,
    `\\fancyfoot[R]{\\footnotesize ${tx(c.prof)}}`,
    r`\fancyfoot[L]{\footnotesize\LR{\textbf{\thepage\,/\,\pageref{LastPage}}}}`,
    r`\begin{document}`,
    r`\begin{tcolorbox}[enhanced, colback=tealhead, colframe=tealhead, arc=2mm, left=3.5mm, right=3.5mm, top=2.2mm, bottom=2.2mm, boxrule=0pt, borderline south={2pt}{0pt}{goldaccent}, after skip=2.5mm]`,
    r`{\color{white}\large\textbf{البرمجة التوقعية لفروض المراقبة المستمرة المحروسة}} \hfill \LR{\color{white}\textbf{\normalsize Planning Prévisionnel des DS}}\\[1mm]`,
    `{\\footnotesize\\color{goldaccent!25!white} ${tx(c.academie)} -- ${tx(c.direction)} \\quad|\\quad ${tx(c.lycee)} \\quad|\\quad ${tx(semLabel)}}`,
    r`\end{tcolorbox}`,
    r`\renewcommand{\arraystretch}{1.22}`,
    r`\begin{longtable}{>{\raggedleft\arraybackslash}p{0.48\textwidth}>{\raggedleft\arraybackslash}p{0.48\textwidth}}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    `\\rowcolor{white}\\textbf{\\textcolor{tealhead}{الأستاذ(ة) :}} ${profInfo} & \\textbf{\\textcolor{tealhead}{المادة والموسم :}} الرياضيات --- \\LR{${tx(c.annee)}} \\\\ \\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}`,
    `\\rowcolor{rowalt}\\textbf{\\textcolor{tealhead}{النطاق :}} ${tx(scopeLabel)} & \\textbf{\\textcolor{tealhead}{المرجع والعدد :}} المذكرة 142-08 (${payload.rows.length} فرضاً) \\\\ \\arrayrulecolor{tealhead}\\bottomrule[1.1pt]\\arrayrulecolor{black}`,
    r`\end{longtable}`,
    r`\vspace{1.5mm}`,
    r`\begin{longtable}{>{\centering\arraybackslash}p{0.13\textwidth}>{\centering\arraybackslash}p{0.07\textwidth}>{\raggedleft\arraybackslash}p{0.27\textwidth}>{\centering\arraybackslash}p{0.08\textwidth}>{\centering\arraybackslash}p{0.06\textwidth}>{\centering\arraybackslash}p{0.12\textwidth}>{\centering\arraybackslash}p{0.12\textwidth}>{\raggedleft\arraybackslash}p{0.10\textwidth}}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize القسم / المستوى} & \color{white}\textbf{\footnotesize الفرض} & \color{white}\textbf{\footnotesize الدروس والمجالات المستهدفة} & \color{white}\textbf{\footnotesize المدة} & \color{white}\textbf{\footnotesize الأسبوع} & \color{white}\textbf{\footnotesize تاريخ الإنجاز} & \color{white}\textbf{\footnotesize تاريخ التصحيح} & \color{white}\textbf{\footnotesize ملاحظات النظارة} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    r`\endfirsthead`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealhead} \color{white}\textbf{\footnotesize القسم / المستوى} & \color{white}\textbf{\footnotesize الفرض} & \color{white}\textbf{\footnotesize الدروس والمجالات المستهدفة} & \color{white}\textbf{\footnotesize المدة} & \color{white}\textbf{\footnotesize الأسبوع} & \color{white}\textbf{\footnotesize تاريخ الإنجاز} & \color{white}\textbf{\footnotesize تاريخ التصحيح} & \color{white}\textbf{\footnotesize ملاحظات النظارة} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    r`\endhead`,
    r`\multicolumn{8}{l}{\footnotesize\itshape\textcolor{tealhead!75}{يتبع في الصفحة الموالية $\leftarrow$}} \\`,
    r`\endfoot`,
    r`\endlastfoot`,
    tableRows || emptyRow,
    r`\end{longtable}`,
    noteBox,
    r`\Needspace{3.4cm}`,
    r`\begin{longtable}{>{\centering\arraybackslash}p{0.31\textwidth}>{\centering\arraybackslash}p{0.31\textwidth}>{\centering\arraybackslash}p{0.31\textwidth}}`,
    r`\arrayrulecolor{tealhead}\toprule[1.1pt]\arrayrulecolor{black}`,
    r`\rowcolor{tealsoft}\textbf{\footnotesize\color{tealhead} توقيع الأستاذ(ة)} & \textbf{\footnotesize\color{tealhead} تأشيرة وملاحظات السيد الناظر} & \textbf{\footnotesize\color{tealhead} تأشيرة السيد المدير} \\ \arrayrulecolor{tealhead}\midrule[0.65pt]\arrayrulecolor{black}`,
    r`\rowcolor{white}\rule{0pt}{1.2cm} & & \\ \arrayrulecolor{tealhead}\bottomrule[1.1pt]\arrayrulecolor{black}`,
    r`\end{longtable}`,
    r`\end{document}`,
  ]
    .filter(Boolean)
    .join('\n');
}
