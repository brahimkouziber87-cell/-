import type { BuiltCurriculum } from '../data/curricula';
import type {
  ClassConfig,
  EvalRecord,
  GradeStats,
  IndexedItem,
  LessonLogEntry,
  SemesterState,
  StudentRecord,
  TimeSlot,
} from '../types';

export const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const DAYS_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const BIN_LABELS = ['[0;5[', '[5;8[', '[8;10[', '[10;12[', '[12;14[', '[14;16[', '[16;20]'];

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseIsoDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateFR(s?: string): string {
  if (!s) return '';
  const parts = s.split('-');
  if (parts.length !== 3) return s;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function mondayOf(s: string): Date {
  const d = parseIsoDate(s);
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d;
}

export const SHARED_EVAL_CLASS_KEY = '__SHARED__';

/**
 * Resolves shared exam metadata (subjectRef, coveragePct, l1Pct..l3Pct, compPoints, exercises, remediationDate)
 * from the dedicated __SHARED__ key, falling back to any existing class key for backward compatibility.
 */
export function getSharedEvalMeta(state: SemesterState, evalId: string): EvalRecord {
  const shared = state.ev[`${SHARED_EVAL_CLASS_KEY}|${evalId}`];
  const merged: EvalRecord = shared ? { ...shared } : {};
  const sharedKeys: Array<keyof EvalRecord> = [
    'subjectRef',
    'coveragePct',
    'l1Pct',
    'l2Pct',
    'l3Pct',
    'compPoints',
    'compExercises',
    'exercises',
    'remediationDate',
  ];

  const needsFallback = sharedKeys.some((k) => merged[k] === undefined);
  if (needsFallback) {
    for (const cls of state.config.classes) {
      const rec = state.ev[`${cls.id}|${evalId}`];
      if (!rec) continue;
      for (const k of sharedKeys) {
        if (merged[k] === undefined && rec[k] !== undefined) {
          (merged as Record<string, unknown>)[k] = rec[k];
        }
      }
    }
  }
  return merged;
}

export function slotToMinutes(h: string): number {
  const [hh, mm] = (h || '').split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return -1;
  return hh * 60 + mm;
}

export function doSlotsOverlap(a: TimeSlot, b: TimeSlot): boolean {
  if (a.d !== b.d) return false;
  const startA = slotToMinutes(a.h);
  const startB = slotToMinutes(b.h);
  if (startA < 0 || startB < 0) return a.h === b.h;
  const endA = startA + Math.max(1, Number(a.dur) || 1) * 60;
  const endB = startB + Math.max(1, Number(b.dur) || 1) * 60;
  return startA < endB && startB < endA;
}

export function isHoliday(state: SemesterState, dateStr: string): boolean {
  return state.config.holidays.some(
    (h) => h.from && dateStr >= h.from && dateStr <= (h.to || h.from)
  );
}

export interface ScheduledHourSlot {
  date: string;
  h: string;
  week: number;
}

export function computeClassSlots(
  state: SemesterState,
  classId: string
): ScheduledHourSlot[] {
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length || !state.config.week1) return [];

  const lostDates = new Set(
    state.freeSessions
      .filter((fs) => fs.classId === classId && fs.kind === 'تغيب / تعليق')
      .map((fs) => fs.date)
  );

  const out: ScheduledHourSlot[] = [];
  const mon = mondayOf(state.config.week1);
  let weekNum = 0;
  const sortedSlots = [...cls.slots].sort(
    (a, b) => a.d - b.d || a.h.localeCompare(b.h)
  );

  for (let guard = 0; guard < 45 && out.length < 180; guard++) {
    const wk: Array<{ date: string; h: string; dur: number }> = [];
    sortedSlots.forEach((s) => {
      const d = new Date(mon);
      d.setDate(d.getDate() + s.d - 1);
      const t = isoDate(d);
      if (!isHoliday(state, t) && !lostDates.has(t)) {
        wk.push({ date: t, h: s.h, dur: Number(s.dur) || 1 });
      }
    });
    if (wk.length) {
      weekNum++;
      wk.forEach((s) => {
        for (let i = 0; i < s.dur; i++) {
          out.push({ date: s.date, h: s.h, week: weekNum });
        }
      });
    }
    mon.setDate(mon.getDate() + 7);
  }
  return out;
}

export function getLogEntry(
  state: SemesterState,
  classId: string,
  itemId: string
): LessonLogEntry {
  return state.real[`${classId}|${itemId}`] || {};
}

export function isItemCompleted(entry: LessonLogEntry): boolean {
  return Boolean(entry.date) && entry.status !== 'in_progress';
}

export function getLastDoneItem(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string
): IndexedItem | null {
  let last: IndexedItem | null = null;
  curriculum.items.forEach((it) => {
    const entry = getLogEntry(state, classId, it.id);
    if (isItemCompleted(entry)) last = it;
  });
  return last;
}

export function computeShift(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  slots?: ScheduledHourSlot[]
): number {
  const sl = slots ?? computeClassSlots(state, classId);
  const last = getLastDoneItem(state, curriculum, classId);
  if (!last || !sl.length) return 0;
  const d = getLogEntry(state, classId, last.id).date!;
  const sameDayIndices = sl
    .map((s, idx) => (s.date === d ? idx : -1))
    .filter((idx) => idx >= 0);

  if (sameDayIndices.length) {
    const closest = sameDayIndices.reduce((best, idx) =>
      Math.abs(idx - last.unit) < Math.abs(best - last.unit) ? idx : best
    );
    return closest - last.unit;
  }
  const firstOnOrAfter = sl.findIndex((s) => s.date >= d);
  return (firstOnOrAfter < 0 ? sl.length : firstOnOrAfter) - last.unit;
}

export function suggestedDateForUnit(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  unit: number,
  slots?: ScheduledHourSlot[]
): string {
  const sl = slots ?? computeClassSlots(state, classId);
  if (!sl.length) return '';
  const sh = computeShift(state, curriculum, classId, sl);
  const idx = Math.max(0, Math.min(unit + sh, sl.length - 1));
  return sl[idx]?.date || '';
}

export function suggestedItemDate(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  item: IndexedItem,
  slots?: ScheduledHourSlot[]
): string {
  return suggestedDateForUnit(state, curriculum, classId, item.unit, slots);
}

export function suggestedEvalDate(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  evKey: string,
  slots?: ScheduledHourSlot[]
): string {
  const u = curriculum.evUnit[evKey];
  if (u === undefined) return '';
  return suggestedDateForUnit(state, curriculum, classId, u, slots);
}

export interface ClassProgress {
  doneCount: number;
  inProgressCount: number;
  totalItems: number;
  hours: number;
  totalHours: number;
  pct: number;
  delayHours: number;
  nextItem: IndexedItem | null;
  currentWeek?: number;
}

export function computeProgress(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string
): ClassProgress {
  const doneItems = curriculum.items.filter((it) =>
    isItemCompleted(getLogEntry(state, classId, it.id))
  );
  const inProgressItems = curriculum.items.filter(
    (it) => getLogEntry(state, classId, it.id).status === 'in_progress'
  );
  const hours =
    doneItems.reduce((acc, it) => acc + it.hours, 0) +
    inProgressItems.reduce((acc, it) => acc + it.hours * 0.5, 0);

  const sl = computeClassSlots(state, classId);
  const today = isoDate(new Date());
  // لا يُحتسب ما بعد آخر ساعة مبرمجة في التوزيع (وإلا تضخم «التأخر» بعد نهاية الأسدس)
  const elapsedUnits = Math.min(
    sl.filter((s) => s.date < today).length,
    curriculum.units.length
  );
  const nextItem =
    curriculum.items.find((it) => !isItemCompleted(getLogEntry(state, classId, it.id))) || null;

  let delayHours = 0;
  if (nextItem && elapsedUnits > 0) {
    delayHours = elapsedUnits - nextItem.unit;
  }

  return {
    doneCount: doneItems.length,
    inProgressCount: inProgressItems.length,
    totalItems: curriculum.items.length,
    hours,
    totalHours: curriculum.totalResourceHours,
    pct: Math.min(100, Math.round((100 * hours) / (curriculum.totalResourceHours || 1))),
    delayHours,
    nextItem,
    currentWeek: sl.find((s) => s.date >= today)?.week,
  };
}

export function weekRangeLabel(
  state: SemesterState,
  classId: string,
  weekNum: number
): string {
  const sl = computeClassSlots(state, classId).filter((s) => s.week === weekNum);
  if (!sl.length) return '—';
  const first = formatDateFR(sl[0].date);
  const last = formatDateFR(sl[sl.length - 1].date);
  return first === last ? first : `${first} → ${last}`;
}

export function computeStatsFromNumbers(nums: number[]): GradeStats | null {
  const valid = nums.filter((x) => Number.isFinite(x) && x >= 0 && x <= 20);
  if (!valid.length) return null;
  const ranges: Array<[number, number]> = [
    [0, 5],
    [5, 8],
    [8, 10],
    [10, 12],
    [12, 14],
    [14, 16],
    [16, 20.01],
  ];
  return {
    n: valid.length,
    max: Math.max(...valid),
    min: Math.min(...valid),
    moy: valid.reduce((a, b) => a + b, 0) / valid.length,
    succ: (100 * valid.filter((x) => x >= 10).length) / valid.length,
    bins: ranges.map(([lo, hi]) => valid.filter((x) => x >= lo && x < hi).length),
  };
}

export function parseRawGrades(txt?: string): number[] {
  return String(txt || '')
    .split(/[\s,;،]+/)
    .map((x) => parseFloat(x.replace(',', '.')))
    .filter((x) => !Number.isNaN(x) && x >= 0 && x <= 20);
}

/**
 * Returns grades for an evaluation (DS1..DS3, DM1..DM3, ACT) for a class,
 * prioritizing linked student roster grades if present, otherwise falling back to pasted notes.
 */
export function getEvalGradesForClass(
  state: SemesterState,
  classId: string,
  evalId: string
): { nums: number[]; source: 'students' | 'pasted' | 'none' } {
  const studentGrades = state.students
    .filter((st) => st.classId === classId)
    .map((st) => st.grades[evalId])
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v) && v >= 0 && v <= 20);

  if (studentGrades.length > 0) {
    return { nums: studentGrades, source: 'students' };
  }

  const pasted = parseRawGrades(state.ev[`${classId}|${evalId}`]?.notes);
  if (pasted.length > 0) {
    return { nums: pasted, source: 'pasted' };
  }
  return { nums: [], source: 'none' };
}

export function computeEvalStats(
  state: SemesterState,
  classId: string,
  evalId: string
): (GradeStats & { source: 'students' | 'pasted' }) | null {
  const { nums, source } = getEvalGradesForClass(state, classId, evalId);
  if (source === 'none') return null;
  const st = computeStatsFromNumbers(nums);
  return st ? { ...st, source } : null;
}

/**
 * Computes individual continuous assessment average (Note 142-08):
 * DS average carries (100 - activitiesWeight)%, integrated activities (DM + ACT) carry activitiesWeight%.
 * If activitiesWeight is 0 or no DM/ACT grades exist, uses DS average (or available grades).
 */
export function computeStudentCCAverage(
  student: StudentRecord,
  activitiesWeightPct: number,
  evalIds?: string[]
): number | null {
  const dsKeys = evalIds
    ? evalIds.filter((k) => k.startsWith('DS'))
    : ['DS1', 'DS2', 'DS3', 'DS4'];
  const dmKeys = evalIds
    ? evalIds.filter((k) => k.startsWith('DM'))
    : ['DM1', 'DM2', 'DM3', 'DM4'];

  const dsGrades = dsKeys
    .map((k) => student.grades[k])
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));

  const actGrades = [...dmKeys, 'ACT']
    .map((k) => student.grades[k])
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));

  if (!dsGrades.length && !actGrades.length) return null;

  const dsAvg = dsGrades.length
    ? dsGrades.reduce((a, b) => a + b, 0) / dsGrades.length
    : null;
  const actAvg = actGrades.length
    ? actGrades.reduce((a, b) => a + b, 0) / actGrades.length
    : null;

  const wAct = Math.max(0, Math.min(50, activitiesWeightPct)) / 100;
  if (dsAvg !== null && actAvg !== null && wAct > 0) {
    return dsAvg * (1 - wAct) + actAvg * wAct;
  }
  if (dsAvg !== null) return dsAvg;
  return actAvg;
}

export function computeClassCCAverage(
  state: SemesterState,
  classId: string,
  evalIds?: string[]
): number | null {
  const clsStudents = state.students.filter((s) => s.classId === classId);
  const avgs = clsStudents
    .map((st) => computeStudentCCAverage(st, state.config.activitiesWeight, evalIds))
    .filter((v): v is number => v !== null);

  if (avgs.length > 0) {
    return avgs.reduce((a, b) => a + b, 0) / avgs.length;
  }

  const dsKeys = evalIds
    ? evalIds.filter((k) => k.startsWith('DS'))
    : ['DS1', 'DS2', 'DS3', 'DS4'];
  const dmKeys = evalIds
    ? evalIds.filter((k) => k.startsWith('DM'))
    : ['DM1', 'DM2', 'DM3', 'DM4'];

  // Fallback to DS/DM pasted averages
  const dsMoys = dsKeys
    .map((id) => computeEvalStats(state, classId, id)?.moy)
    .filter((v): v is number => typeof v === 'number');
  if (!dsMoys.length) return null;

  const dmMoys = dmKeys
    .map((id) => computeEvalStats(state, classId, id)?.moy)
    .filter((v): v is number => typeof v === 'number');

  const dsAvg = dsMoys.reduce((a, b) => a + b, 0) / dsMoys.length;
  const wAct = Math.max(0, Math.min(50, state.config.activitiesWeight)) / 100;
  if (dmMoys.length && wAct > 0) {
    const dmAvg = dmMoys.reduce((a, b) => a + b, 0) / dmMoys.length;
    return dsAvg * (1 - wAct) + dmAvg * wAct;
  }
  return dsAvg;
}

/**
 * Finds pending homework assigned on the most recent logged lesson before `currentDate` for a class.
 */
export function getPendingHomeworkReminder(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  currentDate: string
): Array<{ date: string; source: string; homework: string }> {
  const entries: Array<{ date: string; source: string; homework: string }> = [];

  curriculum.items.forEach((it) => {
    const log = getLogEntry(state, classId, it.id);
    if (log.date && log.date < currentDate && log.homework?.trim()) {
      entries.push({
        date: log.date,
        source: curriculum.chapterMap[it.ch]?.ar || it.ch,
        homework: log.homework.trim(),
      });
    }
  });

  state.freeSessions
    .filter((fs) => fs.classId === classId && fs.date < currentDate && fs.homework?.trim())
    .forEach((fs) => {
      entries.push({
        date: fs.date,
        source: fs.title || fs.kind,
        homework: fs.homework!.trim(),
      });
    });

  entries.sort((a, b) => b.date.localeCompare(a.date));
  if (!entries.length) return [];
  const latestDate = entries[0].date;
  return entries.filter((e) => e.date === latestDate);
}

export function getDefaultSlots(weeklyHours: number, classIndex: number): ClassConfig['slots'] {
  if (weeklyHours === 7) {
    return classIndex % 2 === 0
      ? [
          { d: 1, h: '08:00', dur: 2 },
          { d: 2, h: '10:00', dur: 2 },
          { d: 4, h: '08:00', dur: 2 },
          { d: 6, h: '08:00', dur: 1 },
        ]
      : [
          { d: 1, h: '14:00', dur: 2 },
          { d: 3, h: '08:00', dur: 2 },
          { d: 5, h: '08:00', dur: 2 },
          { d: 6, h: '10:00', dur: 1 },
        ];
  }
  if (weeklyHours === 2) {
    return classIndex % 2 === 0
      ? [
          { d: 1, h: '08:00', dur: 1 },
          { d: 4, h: '08:00', dur: 1 },
        ]
      : [
          { d: 2, h: '14:00', dur: 1 },
          { d: 5, h: '14:00', dur: 1 },
        ];
  }
  if (weeklyHours === 4) {
    return classIndex % 2 === 0
      ? [
          { d: 1, h: '08:00', dur: 2 },
          { d: 4, h: '10:00', dur: 2 },
        ]
      : [
          { d: 2, h: '08:00', dur: 2 },
          { d: 5, h: '14:00', dur: 2 },
        ];
  }
  return classIndex % 2 === 0
    ? [
        { d: 1, h: '08:00', dur: 2 },
        { d: 3, h: '10:00', dur: 2 },
        { d: 5, h: '08:00', dur: 1 },
      ]
    : [
        { d: 2, h: '08:00', dur: 2 },
        { d: 4, h: '14:00', dur: 2 },
        { d: 6, h: '08:00', dur: 1 },
      ];
}

export interface DetectedClassSession {
  classId: string;
  className: string;
  dayIndex: number; // 0=Sun..6=Sat
  startH: string;
  endH: string;
  rangeLabel: string;
  durationHours: number;
  startMinutes: number;
  endMinutes: number;
  status: 'live' | 'upcoming' | 'finished' | 'scheduled';
  weekNumber?: number;
}

export function formatMinutesAsHHMM(totalMinutes: number): string {
  const safe = Math.max(0, totalMinutes);
  const hh = Math.floor(safe / 60) % 24;
  const mm = safe % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function computeEndTime(startH: string, durHours: number): string {
  const startMin = slotToMinutes(startH);
  if (startMin < 0) return startH;
  return formatMinutesAsHHMM(startMin + Math.max(1, Number(durHours) || 1) * 60);
}

export function detectClassSessionsOnDate(
  state: SemesterState,
  classId: string,
  dateStr: string,
  now: Date = new Date(),
  precomputedSlots?: ScheduledHourSlot[]
): DetectedClassSession[] {
  if (isHoliday(state, dateStr)) return [];
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length) return [];

  const isLost = state.freeSessions.some(
    (fs) => fs.classId === classId && fs.date === dateStr && fs.kind === 'تغيب / تعليق'
  );
  if (isLost) return [];

  const dayIndex = parseIsoDate(dateStr).getDay();
  const matchingSlots = cls.slots
    .filter((s) => Number(s.d) === dayIndex)
    .sort((a, b) => slotToMinutes(a.h) - slotToMinutes(b.h));

  if (!matchingSlots.length) return [];

  const slots = precomputedSlots ?? computeClassSlots(state, classId);
  const weekNumber = slots.find((s) => s.date === dateStr)?.week;
  const isToday = dateStr === isoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  return matchingSlots.map((s) => {
    const dur = Math.max(1, Number(s.dur) || 1);
    const startMin = slotToMinutes(s.h);
    const endMin = startMin >= 0 ? startMin + dur * 60 : -1;
    const endH = computeEndTime(s.h, dur);

    let status: DetectedClassSession['status'] = 'scheduled';
    if (isToday && startMin >= 0 && endMin > startMin) {
      if (nowMinutes >= startMin && nowMinutes < endMin) status = 'live';
      else if (nowMinutes < startMin) status = 'upcoming';
      else status = 'finished';
    }

    return {
      classId: cls.id,
      className: cls.nom,
      dayIndex,
      startH: s.h,
      endH,
      rangeLabel: `${s.h} – ${endH}`,
      durationHours: dur,
      startMinutes: startMin,
      endMinutes: endMin,
      status,
      weekNumber,
    };
  });
}

export function detectDaySessionsForState(
  state: SemesterState,
  dateStr: string,
  now: Date = new Date()
): DetectedClassSession[] {
  const all: DetectedClassSession[] = [];
  state.config.classes.forEach((cls) => {
    all.push(...detectClassSessionsOnDate(state, cls.id, dateStr, now));
  });
  return all.sort(
    (a, b) => a.startMinutes - b.startMinutes || a.className.localeCompare(b.className)
  );
}

export function pickAutoActiveSession(
  sessions: DetectedClassSession[]
): DetectedClassSession | null {
  if (!sessions.length) return null;
  const live = sessions.find((s) => s.status === 'live');
  if (live) return live;
  const upcoming = sessions.find((s) => s.status === 'upcoming');
  if (upcoming) return upcoming;
  const finished = [...sessions].reverse().find((s) => s.status === 'finished');
  if (finished) return finished;
  return sessions[0];
}

export interface NextScheduledSessionInfo {
  date: string;
  dayName: string;
  startH: string;
  endH: string;
  rangeLabel: string;
  durationHours: number;
}

export function findNextScheduledClassSession(
  state: SemesterState,
  classId: string,
  fromDateStr: string
): NextScheduledSessionInfo | null {
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length) return null;

  const base = parseIsoDate(fromDateStr);
  for (let offset = 1; offset <= 21; offset++) {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    const iso = isoDate(d);
    if (isHoliday(state, iso)) continue;
    const daySlots = cls.slots
      .filter((s) => Number(s.d) === d.getDay())
      .sort((a, b) => slotToMinutes(a.h) - slotToMinutes(b.h));
    if (daySlots.length > 0) {
      const totalDur = daySlots.reduce((acc, s) => acc + Math.max(1, Number(s.dur) || 1), 0);
      const first = daySlots[0];
      const last = daySlots[daySlots.length - 1];
      const firstEnd = computeEndTime(first.h, first.dur);
      const lastEnd = computeEndTime(last.h, last.dur);
      return {
        date: iso,
        dayName: DAYS_AR[d.getDay()],
        startH: first.h,
        endH: daySlots.length === 1 ? firstEnd : lastEnd,
        rangeLabel:
          daySlots.length === 1
            ? `${first.h} – ${firstEnd}`
            : daySlots.map((s) => `${s.h}–${computeEndTime(s.h, s.dur)}`).join(' و '),
        durationHours: totalDur,
      };
    }
  }
  return null;
}

export function autoPickItemsForHours(
  pendingItems: IndexedItem[],
  targetHours: number
): IndexedItem[] {
  if (!pendingItems.length || targetHours <= 0) return [];
  const picked: IndexedItem[] = [];
  let sum = 0;
  for (const item of pendingItems) {
    const h = Math.max(0.25, Number(item.hours) || 0.5);
    if (picked.length > 0 && sum + h > targetHours + 0.35) break;
    picked.push(item);
    sum += h;
    if (sum >= targetHours - 0.1) break;
  }
  return picked;
}
