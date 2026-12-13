import { getEventName, type BuiltCurriculum } from '../data/curricula';
import type {
  FreeSessionEntry,
  IndexedItem,
  LangMode,
  LogStatus,
  SemesterState,
} from '../types';
import {
  computeEvalStats,
  computeProgress,
  DAYS_AR,
  formatDateFR,
  formatHoursLabel,
  formatSessionDurationAR,
  getLogEntry,
  getLoggedItemHours,
  getOfficialClassDateHours,
  getOfficialClassDefaultSessionHours,
  getSessionDisplayHours,
  isoDate,
  parseIsoDate,
} from './schedule';

export interface WeeklyLessonActivity {
  kind: 'lesson';
  date: string;
  dayName: string;
  classId: string;
  className: string;
  chapterId: string;
  chapterNumber: number;
  chapterTitleAR: string;
  chapterTitleFR: string;
  sectionTitleAR: string;
  sectionTitleFR: string;
  item: IndexedItem;
  status: LogStatus;
  hours: number;
  sessionHours: number;
  isActualHours: boolean;
  note: string;
  homework: string;
}

export interface WeeklyFreeActivity {
  kind: 'free';
  date: string;
  dayName: string;
  classId: string;
  className: string;
  entry: FreeSessionEntry;
  chapterTitleAR?: string;
}

export interface WeeklyEvalActivity {
  kind: 'eval';
  date: string;
  dayName: string;
  classId: string;
  className: string;
  eventKey: string;
  evalId: string;
  labelAR: string;
  labelFR: string;
  avg?: number;
}

export interface WeeklyDiagnosticActivity {
  kind: 'diagnostic';
  date: string;
  dayName: string;
  classId: string;
  className: string;
  badge: string;
  titleAR: string;
  titleFR: string;
  note: string;
}

export type WeeklyActivityEntry =
  | WeeklyLessonActivity
  | WeeklyFreeActivity
  | WeeklyEvalActivity
  | WeeklyDiagnosticActivity;

export interface WeeklyClassSummary {
  classId: string;
  className: string;
  lessonCount: number;
  doneHours: number;
  freeCount: number;
  freeHours: number;
  evalCount: number;
  diagCount: number;
  homeworkCount: number;
  overallProgressPct: number;
  entries: WeeklyActivityEntry[];
}

export interface WeeklyReportSummary {
  fromDate: string;
  toDate: string;
  classFilter: string; // 'ALL' or classId
  totalActivities: number;
  totalLessonItems: number;
  totalHours: number;
  totalFreeSessions: number;
  totalEvals: number;
  totalDiagnostics: number;
  activeDaysCount: number;
  classSummaries: WeeklyClassSummary[];
  chronologicalEntries: WeeklyActivityEntry[];
}

/**
 * Returns the Monday..Sunday ISO date range containing `refDateStr`.
 */
export function getWeekBounds(refDateStr: string): { from: string; to: string } {
  const d = parseIsoDate(refDateStr);
  const offset = (d.getDay() + 6) % 7; // Monday = 0
  const mon = new Date(d);
  mon.setDate(mon.getDate() - offset);
  const sun = new Date(mon);
  sun.setDate(sun.getDate() + 6);
  return { from: isoDate(mon), to: isoDate(sun) };
}

export function shiftWeekBounds(
  fromDate: string,
  deltaWeeks: number
): { from: string; to: string } {
  const d = parseIsoDate(fromDate);
  d.setDate(d.getDate() + deltaWeeks * 7);
  return getWeekBounds(isoDate(d));
}

function dayNameFor(dateStr: string): string {
  return DAYS_AR[parseIsoDate(dateStr).getDay()] || '';
}

function cleanMathForPlainText(s: string): string {
  return s.replace(/\$([^$]+)\$/g, '$1').trim();
}

export function buildWeeklyReportSummary(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  fromDate: string,
  toDate: string,
  classFilter = 'ALL'
): WeeklyReportSummary {
  const from = fromDate <= toDate ? fromDate : toDate;
  const to = fromDate <= toDate ? toDate : fromDate;

  const targetClasses =
    classFilter === 'ALL'
      ? state.config.classes
      : state.config.classes.filter((c) => c.id === classFilter);

  const inRange = (d?: string) => Boolean(d && d >= from && d <= to);

  const allEntries: WeeklyActivityEntry[] = [];
  const classSummaries: WeeklyClassSummary[] = [];

  for (const cls of targetClasses) {
    const classEntries: WeeklyActivityEntry[] = [];

    // 1. Logged curriculum items
    for (const item of curriculum.items) {
      const log = getLogEntry(state, cls.id, item.id);
      if (!inRange(log.date)) continue;

      const ch = curriculum.chapterMap[item.ch];
      const sec = ch?.sections[item.secIdx];
      const hasActual =
        (typeof log.actualHours === 'number' &&
          Number.isFinite(log.actualHours) &&
          log.actualHours > 0) ||
        getOfficialClassDateHours(state, cls.id, log.date) !== null ||
        getOfficialClassDefaultSessionHours(state, cls.id) !== null;
      classEntries.push({
        kind: 'lesson',
        date: log.date!,
        dayName: dayNameFor(log.date!),
        classId: cls.id,
        className: cls.nom,
        chapterId: item.ch,
        chapterNumber: ch?.n || 1,
        chapterTitleAR: ch?.ar || item.ch,
        chapterTitleFR: ch?.fr || item.ch,
        sectionTitleAR: sec?.ar || '',
        sectionTitleFR: sec?.fr || '',
        item,
        status: log.status === 'in_progress' ? 'in_progress' : 'done',
        hours: getLoggedItemHours(item, log, state, cls.id, curriculum.items),
        sessionHours: getSessionDisplayHours(item, log, state, cls.id, curriculum.items),
        isActualHours: hasActual,
        note: log.note?.trim() || '',
        homework: log.homework?.trim() || '',
      });
    }

    // 2. Free sessions (support, prep, TICE, catch-up, absence)
    for (const fs of state.freeSessions) {
      if (fs.classId !== cls.id || !inRange(fs.date)) continue;
      const chTitle = fs.chapterId ? curriculum.chapterMap[fs.chapterId]?.ar : undefined;
      classEntries.push({
        kind: 'free',
        date: fs.date,
        dayName: dayNameFor(fs.date),
        classId: cls.id,
        className: cls.nom,
        entry: fs,
        chapterTitleAR: chTitle,
      });
    }

    // 3. Evaluations logged in range
    for (const evKey of Object.keys(curriculum.evUnit)) {
      const evDate = state.ev[`${cls.id}|${evKey}`]?.date;
      if (!inRange(evDate)) continue;
      const spec = curriculum.level.evals.find((e) => evKey.startsWith(e.id));
      const stats = spec ? computeEvalStats(state, cls.id, spec.id) : null;
      classEntries.push({
        kind: 'eval',
        date: evDate!,
        dayName: dayNameFor(evDate!),
        classId: cls.id,
        className: cls.nom,
        eventKey: evKey,
        evalId: spec?.id || evKey,
        labelAR: getEventName(curriculum.level, evKey, 'ar'),
        labelFR: getEventName(curriculum.level, evKey, 'fr'),
        avg: stats ? stats.moy : undefined,
      });
    }

    // 4. Diagnostic items logged in range
    for (const dItem of curriculum.level.diagnosticItems) {
      const dKey = `${cls.id}|${dItem.id}`;
      const dDate = state.diagnostic.dates[dKey];
      if (!inRange(dDate)) continue;
      classEntries.push({
        kind: 'diagnostic',
        date: dDate,
        dayName: dayNameFor(dDate),
        classId: cls.id,
        className: cls.nom,
        badge: dItem.badge,
        titleAR: dItem.ar,
        titleFR: dItem.fr,
        note: state.diagnostic.notes[dKey]?.trim() || '',
      });
    }

    // Sort entries inside class chronologically
    classEntries.sort((a, b) => a.date.localeCompare(b.date));

    const lessonEntries = classEntries.filter(
      (e): e is WeeklyLessonActivity => e.kind === 'lesson'
    );
    const freeEntries = classEntries.filter(
      (e): e is WeeklyFreeActivity => e.kind === 'free'
    );
    const evalEntries = classEntries.filter(
      (e): e is WeeklyEvalActivity => e.kind === 'eval'
    );
    const diagEntries = classEntries.filter(
      (e): e is WeeklyDiagnosticActivity => e.kind === 'diagnostic'
    );

    const doneHours = lessonEntries.reduce((acc, e) => acc + e.hours, 0);
    const freeHours = freeEntries.reduce(
      (acc, e) =>
        e.entry.kind === 'تغيب / تعليق' ? acc : acc + (Number(e.entry.duration) || 0),
      0
    );
    const homeworkCount =
      lessonEntries.filter((e) => Boolean(e.homework)).length +
      freeEntries.filter((e) => Boolean(e.entry.homework?.trim())).length;

    const progress = computeProgress(state, curriculum, cls.id);

    classSummaries.push({
      classId: cls.id,
      className: cls.nom,
      lessonCount: lessonEntries.length,
      doneHours,
      freeCount: freeEntries.length,
      freeHours,
      evalCount: evalEntries.length,
      diagCount: diagEntries.length,
      homeworkCount,
      overallProgressPct: progress.pct,
      entries: classEntries,
    });

    allEntries.push(...classEntries);
  }

  allEntries.sort(
    (a, b) => a.date.localeCompare(b.date) || a.className.localeCompare(b.className)
  );

  const activeDays = new Set(allEntries.map((e) => e.date));

  return {
    fromDate: from,
    toDate: to,
    classFilter,
    totalActivities: allEntries.length,
    totalLessonItems: classSummaries.reduce((a, c) => a + c.lessonCount, 0),
    totalHours: classSummaries.reduce((a, c) => a + c.doneHours + c.freeHours, 0),
    totalFreeSessions: classSummaries.reduce((a, c) => a + c.freeCount, 0),
    totalEvals: classSummaries.reduce((a, c) => a + c.evalCount, 0),
    totalDiagnostics: classSummaries.reduce((a, c) => a + c.diagCount, 0),
    activeDaysCount: activeDays.size,
    classSummaries,
    chronologicalEntries: allEntries,
  };
}

/**
 * Generates clean, well-structured copyable plain text summarizing weekly activities.
 */
export function buildWeeklyReportPlainText(
  report: WeeklyReportSummary,
  state: SemesterState,
  curriculum: BuiltCurriculum,
  langMode: LangMode,
  weeklyTeacherNote = ''
): string {
  const c = state.config;
  const lines: string[] = [];

  lines.push('══════════════════════════════════════════');
  lines.push('التقرير الأسبوعي لأنشطة الحصص المنجزة — مادة الرياضيات');
  lines.push(`المؤسسة: ${c.lycee}`);
  lines.push(`الأستاذ: ${c.prof} | الموسم: ${c.annee}`);
  lines.push(`المستوى: ${curriculum.level.name}`);
  lines.push(
    `الفترة: من ${formatDateFR(report.fromDate)} إلى ${formatDateFR(report.toDate)}`
  );
  lines.push('══════════════════════════════════════════');
  lines.push('');
  lines.push(
    `ملخص عام: ${report.totalActivities} نشاطاً موثقاً خلال ${report.activeDaysCount} أيام | الحجم الساعي: ${report.totalHours.toFixed(1)} س (${report.totalLessonItems} فقرة درس، ${report.totalFreeSessions} حصة مستقلة، ${report.totalEvals} محطة تقويم).`
  );

  if (report.totalActivities === 0) {
    lines.push('');
    lines.push('لا توجد أنشطة منجزة أو مسجلة خلال هذه الفترة الزمنية.');
  }

  for (const clsSummary of report.classSummaries) {
    if (report.classFilter === 'ALL' && clsSummary.entries.length === 0) {
      continue;
    }

    lines.push('');
    lines.push(
      `■ القسم: ${clsSummary.className} (تقدم المقرر: ${clsSummary.overallProgressPct}% | الحصص الأسبوعية: ${(clsSummary.doneHours + clsSummary.freeHours).toFixed(1)} س)`
    );
    lines.push('──────────────────────────────────────────');

    if (clsSummary.entries.length === 0) {
      lines.push('  • لا توجد حصص مسجلة لهذا القسم خلال هذه الفترة.');
      continue;
    }

    // Group by date within class
    const byDate = new Map<string, WeeklyActivityEntry[]>();
    for (const entry of clsSummary.entries) {
      const list = byDate.get(entry.date) || [];
      list.push(entry);
      byDate.set(entry.date, list);
    }

    for (const [dateStr, dayEntries] of byDate.entries()) {
      lines.push(`• ${dayNameFor(dateStr)} ${formatDateFR(dateStr)}:`);
      for (const e of dayEntries) {
        if (e.kind === 'lesson') {
          const itemTitle =
            langMode === 'biof'
              ? cleanMathForPlainText(e.item.fr)
              : langMode === 'ar'
                ? cleanMathForPlainText(e.item.ar)
                : `${cleanMathForPlainText(e.item.ar)} (${cleanMathForPlainText(e.item.fr)})`;
          const statusTag = e.status === 'in_progress' ? ' [قيد الإنجاز]' : '';
          lines.push(
            `   - [الدرس ${e.chapterNumber}: ${e.chapterTitleAR}] (${e.item.badge} · ${formatSessionDurationAR(e.sessionHours)}) ${itemTitle}${statusTag}`
          );
          if (e.note) lines.push(`     تمارين القسم: ${e.note}`);
          if (e.homework) lines.push(`     الواجب المنزلي: ${e.homework}`);
        } else if (e.kind === 'free') {
          const chSuffix = e.chapterTitleAR ? ` — ${e.chapterTitleAR}` : '';
          lines.push(
            `   - [${e.entry.kind}] ${e.entry.title} (${e.entry.duration} س)${chSuffix}`
          );
          if (e.entry.homework) {
            lines.push(`     الواجب المنزلي: ${e.entry.homework}`);
          }
        } else if (e.kind === 'eval') {
          const evTitle = langMode === 'biof' ? e.labelFR : e.labelAR;
          const avgSuffix =
            e.avg !== undefined ? ` — معدل القسم: ${e.avg.toFixed(2)}/20` : '';
          lines.push(`   - [تقويم] ${evTitle}${avgSuffix}`);
        } else if (e.kind === 'diagnostic') {
          const diagTitle =
            langMode === 'biof'
              ? cleanMathForPlainText(e.titleFR)
              : cleanMathForPlainText(e.titleAR);
          lines.push(`   - [تقويم تشخيصي - ${e.badge}] ${diagTitle}`);
          if (e.note) lines.push(`     الدعم المنجز: ${e.note}`);
        }
      }
    }
  }

  if (weeklyTeacherNote.trim()) {
    lines.push('');
    lines.push('ملاحظات الأستاذ وخلاصة الأسبوع:');
    lines.push(weeklyTeacherNote.trim());
  }

  return lines.join('\n');
}
