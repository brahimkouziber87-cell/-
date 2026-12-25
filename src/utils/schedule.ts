import type { BuiltCurriculum } from '../data/curricula';
import type {
  ClassConfig,
  EvalAbsentStudent,
  EvalRecord,
  FreeSessionEntry,
  GradeStats,
  HolidayItem,
  IndexedItem,
  LessonLogEntry,
  SemesterState,
  StudentRecord,
  TimeSlot,
} from '../types';

export const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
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

function mondayOf(s: string): Date {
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

function slotToMinutes(h: string): number {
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

export function sortHolidaysByDate(holidays: HolidayItem[]): HolidayItem[] {
  return [...holidays].sort((a, b) => {
    const aFrom = (a.from || '').trim();
    const bFrom = (b.from || '').trim();
    if (!aFrom && !bFrom) return 0;
    if (!aFrom) return 1;
    if (!bFrom) return -1;
    const cmpFrom = aFrom.localeCompare(bFrom);
    if (cmpFrom !== 0) return cmpFrom;
    const aTo = (a.to || aFrom).trim();
    const bTo = (b.to || bFrom).trim();
    return aTo.localeCompare(bTo);
  });
}

export function isHoliday(state: SemesterState, dateStr: string): boolean {
  return state.config.holidays.some(
    (h) => h.from && dateStr >= h.from && dateStr <= (h.to || h.from)
  );
}

const ISO_DATE_CHECK = /^\d{4}-\d{2}-\d{2}$/;

/**
 * يتحقق مما إذا كان التاريخ يقع ضمن رخصة إدارية / مرضية / تكوين مستمر مسجلة في السجلات الإدارية.
 */
export function isJustifiedAbsenceDate(state: SemesterState, dateStr: string): boolean {
  if (!ISO_DATE_CHECK.test(dateStr)) return false;
  return (state.absences || []).some((a) => {
    const from = (a.from || '').trim();
    if (!ISO_DATE_CHECK.test(from)) return false;
    const rawTo = (a.to || '').trim();
    const to = ISO_DATE_CHECK.test(rawTo) && rawTo >= from ? rawTo : from;
    return dateStr >= from && dateStr <= to;
  });
}

/**
 * يُلحق كل حصة مستقلة (freeSession) بدرس واحد حصراً في المقرر:
 * - إن كان لها chapterId صالح في المقرر الحالي تُنسب إليه.
 * - إن كانت بلا chapterId (دعم عام، تحضير وطني شامل، تغيب/تعليق...) تُنسب زمنياً إلى آخر درس سُجلت فيه حصة للقسم قبل أو في نفس تاريخها، وإلا لأول درس في المقرر.
 * وبذلك لا تسقط أي حصة مستقلة من العرض أو الطباعة الرسمية A4 أو تصدير XeLaTeX.
 */
export function getChapterFreeSessions(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  chapterId: string
): FreeSessionEntry[] {
  if (!state.freeSessions.length || !curriculum.chapters.length) return [];
  const activeClassIds = new Set(state.config.classes.map((c) => c.id));
  const fallbackFirstId = curriculum.chapters[0].id;

  const resolveEffectiveChapterId = (fs: FreeSessionEntry): string => {
    if (fs.chapterId && curriculum.chapterMap[fs.chapterId]) {
      return fs.chapterId;
    }
    let bestChapterId: string | null = null;
    let bestDate = '';
    for (const it of curriculum.items) {
      const log = state.real[`${fs.classId}|${it.id}`];
      if (log?.date && log.date <= fs.date && log.date >= bestDate) {
        bestDate = log.date;
        bestChapterId = it.ch;
      }
    }
    if (bestChapterId && curriculum.chapterMap[bestChapterId]) {
      return bestChapterId;
    }
    for (const it of curriculum.items) {
      for (const cls of state.config.classes) {
        const log = state.real[`${cls.id}|${it.id}`];
        if (log?.date && log.date <= fs.date && log.date >= bestDate) {
          bestDate = log.date;
          bestChapterId = it.ch;
        }
      }
    }
    return bestChapterId && curriculum.chapterMap[bestChapterId]
      ? bestChapterId
      : fallbackFirstId;
  };

  return state.freeSessions.filter(
    (fs) => activeClassIds.has(fs.classId) && resolveEffectiveChapterId(fs) === chapterId
  );
}

export interface ScheduledHourSlot {
  date: string;
  h: string;
  week: number;
}

/** نفس الحصة المستقلة (لمنع التكرار عند الاستنساخ) */
export function isSameFreeSession(a: FreeSessionEntry, b: FreeSessionEntry): boolean {
  return (
    a.classId === b.classId &&
    a.date === b.date &&
    a.kind === b.kind &&
    (a.title || '').trim() === (b.title || '').trim() &&
    (a.chapterId || '') === (b.chapterId || '')
  );
}

/**
 * يحضّر الحصص المستقلة المستنسخة إلى قسم آخر: تاريخ وقسم جديدان، دون الربط بحصة ضائعة ولا توقيتها
 * (خاصان بالقسم الأصلي)، ودون ما هو موجود مسبقا في القسم الهدف (الضغط مرتين لا يكرر شيئا).
 */
export function prepareClonedFreeSessions(
  toCopy: FreeSessionEntry[],
  existing: FreeSessionEntry[],
  targetClassId: string,
  targetDate: string,
  newId: () => string,
  adaptDuration: (d: number) => number = (d) => d
): FreeSessionEntry[] {
  return toCopy
    .map(({ compensatesId: _c, slotStart: _s, ...fs }) => ({
      ...fs,
      id: newId(),
      date: targetDate,
      classId: targetClassId,
      duration: adaptDuration(fs.duration),
    }))
    .filter((c) => !existing.some((e) => isSameFreeSession(e, c)));
}

/**
 * تفاصيل إضافية لحصة مستقلة تُعرض بعد موضوعها: سبب الضياع وحصته، أو الحصة التي يعوّضها التعويض.
 * فارغة للمعطيات القديمة (بلا حقول جديدة)، فلا يتغير عرضها.
 */
export function freeSessionDetail(
  fs: FreeSessionEntry,
  allFreeSessions: FreeSessionEntry[]
): string {
  if (fs.kind === 'تغيب / تعليق') {
    const parts: string[] = [];
    if (fs.lostReason) parts.push(`السبب: ${fs.lostReason}`);
    if (fs.slotStart) parts.push(`حصة ${fs.slotStart}`);
    return parts.join(' · ');
  }
  if (fs.kind === 'تعويض حصة' && fs.compensatesId) {
    const lost = allFreeSessions.find((x) => x.id === fs.compensatesId);
    if (!lost) return '';
    return `تعويضا لحصة ${formatDateFR(lost.date)}${lost.lostReason ? ` (${lost.lostReason})` : ''}`;
  }
  return '';
}

/**
 * الحصص الضائعة («تغيب / تعليق») لقسم، حسب التاريخ:
 * - 'all': اليوم كله ضائع (الصيغة القديمة بلا slotStart، أو حصة ضائعة بلا تحديد)
 * - مجموعة بدايات الحصص الضائعة وحدها (حصة من يوم فيه حصتان منفصلتان)
 */
function normSlotStart(h: string): string {
  const m = h.trim().match(/^(\d{1,2}):(\d{2})$/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : h.trim();
}

export function lostSlotsByDate(
  state: SemesterState,
  classId: string
): Map<string, 'all' | Set<string>> {
  const map = new Map<string, 'all' | Set<string>>();
  state.freeSessions.forEach((fs) => {
    if (fs.classId !== classId || fs.kind !== 'تغيب / تعليق') return;
    const cur = map.get(fs.date);
    if (!fs.slotStart) {
      map.set(fs.date, 'all');
      return;
    }
    if (cur === 'all') return;
    const set = cur ?? new Set<string>();
    set.add(normSlotStart(fs.slotStart));
    map.set(fs.date, set);
  });
  return map;
}

function isLostSlot(map: Map<string, 'all' | Set<string>>, date: string, h: string): boolean {
  const v = map.get(date);
  return v === 'all' || (v instanceof Set && v.has(normSlotStart(h)));
}

function isWholeDayLost(map: Map<string, 'all' | Set<string>>, date: string): boolean {
  return map.get(date) === 'all';
}

export function computeClassSlots(
  state: SemesterState,
  classId: string
): ScheduledHourSlot[] {
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length || !state.config.week1) return [];

  const lost = lostSlotsByDate(state, classId);

  const out: ScheduledHourSlot[] = [];
  const mon = mondayOf(state.config.week1);
  let weekNum = 0;
  const sortedSlots = [...cls.slots].sort(
    (a, b) => a.d - b.d || a.h.localeCompare(b.h)
  );

  // سنة دراسية كاملة (الدفتر السنوي): حتى 52 أسبوعا تقويميا
  for (let guard = 0; guard < 52 && out.length < 420; guard++) {
    const wk: Array<{ date: string; h: string; dur: number }> = [];
    sortedSlots.forEach((s) => {
      const d = new Date(mon);
      d.setDate(d.getDate() + s.d - 1);
      const t = isoDate(d);
      if (
        d.getDay() !== 0 &&
        !isHoliday(state, t) &&
        !isJustifiedAbsenceDate(state, t) &&
        !isLostSlot(lost, t, s.h)
      ) {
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

function getLastDoneItem(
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

function computeShift(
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

function suggestedDateForUnit(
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

export function formatHoursLabel(h: number): string {
  if (!Number.isFinite(h)) return '0';
  const rounded = Math.round(h * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(Number(rounded.toFixed(2)));
}

/**
 * مدد الحصص الرسمية للقسم في تاريخ معين (مرتبة زمنياً).
 */
export function getOfficialClassDateSlotDurations(
  state: SemesterState,
  classId: string,
  dateStr?: string
): number[] {
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length || !dateStr) return [];
  const dayIndex = parseIsoDate(dateStr).getDay();
  const daySlots = cls.slots
    .filter((s) => Number(s.d) === dayIndex)
    .sort((a, b) => slotToMinutes(a.h) - slotToMinutes(b.h));
  // حصة ضائعة محددة (slotStart) لا تُحسب في ساعات اليوم. اليوم الضائع كله (الصيغة القديمة)
  // يبقى كما كان: تُعاد كل الحصص حتى لا يتغير سلوك المعطيات القديمة.
  const lost = lostSlotsByDate(state, classId).get(dateStr);
  const kept =
    lost instanceof Set ? daySlots.filter((s) => !lost.has(normSlotStart(s.h))) : daySlots;
  return (kept.length ? kept : daySlots).map((s) => Math.max(1, Number(s.dur) || 1));
}

/**
 * المدة الرسمية لحصة القسم في تاريخ معين (مجموع مدد الحصص المبرمجة في جدول الحصص لذلك اليوم).
 */
export function getOfficialClassDateHours(
  state: SemesterState,
  classId: string,
  dateStr?: string
): number | null {
  const durations = getOfficialClassDateSlotDurations(state, classId, dateStr);
  if (!durations.length) return null;
  return durations.reduce((acc, d) => acc + d, 0);
}

/**
 * يجد أقرب تاريخ لحصة مبرمجة في يوم أسبوعي معين انطلاقاً من أسبوع التاريخ المرجعي.
 */
export function findDateForClassSlot(
  state: SemesterState,
  classId: string,
  slotWeekday: number,
  referenceDateStr: string
): string | null {
  const normalizedDay = Number(slotWeekday);
  if (!Number.isInteger(normalizedDay) || normalizedDay < 1 || normalizedDay > 6) {
    return null;
  }
  const mon = mondayOf(referenceDateStr);
  const targetOffset = (normalizedDay + 6) % 7;
  const candidate = new Date(mon);
  candidate.setDate(candidate.getDate() + targetOffset);
  const lost = lostSlotsByDate(state, classId);
  const isAllowed = (d: Date, iso: string) =>
    d.getDay() !== 0 &&
    !isHoliday(state, iso) &&
    !isJustifiedAbsenceDate(state, iso) &&
    !isWholeDayLost(lost, iso);

  const candidateIso = isoDate(candidate);
  if (isAllowed(candidate, candidateIso)) {
    return candidateIso;
  }
  for (let weekShift = 1; weekShift <= 40; weekShift++) {
    const next = new Date(candidate);
    next.setDate(next.getDate() + weekShift * 7);
    const nextIso = isoDate(next);
    if (isAllowed(next, nextIso)) return nextIso;
  }
  return null;
}

/**
 * المدة الرسمية الاعتيادية لحصة القسم انطلاقا من جدوله الأسبوعي (الأكثر تكرارا، وعند التساوي الأكبر مدة).
 */
export function getOfficialClassDefaultSessionHours(
  state: SemesterState,
  classId: string
): number | null {
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length) return null;
  const counts = new Map<number, number>();
  cls.slots.forEach((s) => {
    const dur = Math.max(1, Number(s.dur) || 1);
    counts.set(dur, (counts.get(dur) || 0) + 1);
  });
  let bestDur = Math.max(1, Number(cls.slots[0].dur) || 1);
  let bestCount = -1;
  counts.forEach((cnt, dur) => {
    if (cnt > bestCount || (cnt === bestCount && dur > bestDur)) {
      bestCount = cnt;
      bestDur = dur;
    }
  });
  return bestDur;
}

/**
 * صياغة مدة الحصة الرسمية باللغة العربية بدقة بدون فواصل عشرية (ساعة واحدة / ساعتان / 3 ساعات...).
 */
export function formatSessionDurationAR(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return 'ساعة واحدة';
  const whole =
    Math.abs(hours - Math.round(hours)) < 0.05
      ? Math.round(hours)
      : Math.round(hours * 100) / 100;
  if (whole === 1) return 'ساعة واحدة';
  if (whole === 2) return 'ساعتان';
  if (Number.isInteger(whole) && whole >= 3 && whole <= 10) return `${whole} ساعات`;
  return `${whole} س`;
}

/**
 * مدة الحصة الظاهرة تحت تاريخ الإنجاز في دفتر النصوص:
 * تعكس المدة الفعلية/الرسمية الكاملة للحصة (مثلاً ساعتان أو ساعة واحدة) بدل تجزئتها بفواصل بين فقرات الحصة الواحدة.
 */
export function getSessionDisplayHours(
  item: IndexedItem,
  log: LessonLogEntry,
  state?: SemesterState,
  classId?: string,
  siblingItems?: IndexedItem[]
): number {
  if (
    typeof log.sessionHours === 'number' &&
    Number.isFinite(log.sessionHours) &&
    log.sessionHours > 0
  ) {
    return Math.abs(log.sessionHours - Math.round(log.sessionHours)) < 0.05
      ? Math.round(log.sessionHours)
      : Math.round(log.sessionHours * 100) / 100;
  }

  if (state && classId && log.date) {
    const slotDurations = getOfficialClassDateSlotDurations(state, classId, log.date);
    const sameDateItems =
      siblingItems && siblingItems.length > 0
        ? siblingItems.filter(
            (other) => getLogEntry(state, classId, other.id).date === log.date
          )
        : [item];

    if (slotDurations.length === 1) {
      const officialDur = slotDurations[0];
      if (
        sameDateItems.length <= 1 &&
        typeof log.actualHours === 'number' &&
        Number.isInteger(log.actualHours) &&
        log.actualHours >= 1
      ) {
        return log.actualHours;
      }
      return officialDur;
    }

    if (slotDurations.length > 1) {
      if (
        typeof log.actualHours === 'number' &&
        Number.isInteger(log.actualHours) &&
        slotDurations.includes(log.actualHours)
      ) {
        return log.actualHours;
      }
      const explicitSum = sameDateItems.reduce((acc, other) => {
        const oLog = getLogEntry(state, classId, other.id);
        return typeof oLog.actualHours === 'number' && oLog.actualHours > 0
          ? acc + oLog.actualHours
          : acc;
      }, 0);
      if (explicitSum > 0) {
        const matchedSlot = slotDurations.find((d) => Math.abs(explicitSum - d) < 0.08);
        if (matchedSlot) return matchedSlot;
      }
      return slotDurations.reduce((acc, d) => acc + d, 0);
    }

    // تاريخ غير مدرج في أيام الجدول الرسمي (حصة تعويض / استدراك)
    if (
      typeof log.actualHours === 'number' &&
      Number.isInteger(log.actualHours) &&
      log.actualHours >= 1
    ) {
      return log.actualHours;
    }
    const explicitSum = sameDateItems.reduce((acc, other) => {
      const oLog = getLogEntry(state, classId, other.id);
      return typeof oLog.actualHours === 'number' && oLog.actualHours > 0
        ? acc + oLog.actualHours
        : acc;
    }, 0);
    if (
      explicitSum >= 1 &&
      Math.abs(explicitSum - Math.round(explicitSum)) < 0.08
    ) {
      return Math.round(explicitSum);
    }

    const defHours = getOfficialClassDefaultSessionHours(state, classId);
    if (defHours !== null && defHours > 0) return defHours;
  }

  if (
    typeof log.actualHours === 'number' &&
    Number.isInteger(log.actualHours) &&
    log.actualHours >= 1
  ) {
    return log.actualHours;
  }

  return Math.max(1, Math.round(item.hours || 1));
}

export function getLoggedItemHours(
  item: IndexedItem,
  log: LessonLogEntry,
  state?: SemesterState,
  classId?: string,
  siblingItems?: IndexedItem[]
): number {
  if (
    typeof log.actualHours === 'number' &&
    Number.isFinite(log.actualHours) &&
    log.actualHours > 0
  ) {
    return log.actualHours;
  }

  if (state && classId && log.date) {
    const slotHours =
      getOfficialClassDateHours(state, classId, log.date) ??
      getOfficialClassDefaultSessionHours(state, classId);

    if (slotHours !== null && slotHours > 0) {
      if (siblingItems && siblingItems.length > 0) {
        const sameDateItems = siblingItems.filter(
          (other) => getLogEntry(state, classId, other.id).date === log.date
        );
        let explicitOnDate = 0;
        const unexplicitItems: IndexedItem[] = [];
        sameDateItems.forEach((other) => {
          const oLog = getLogEntry(state, classId, other.id);
          if (
            typeof oLog.actualHours === 'number' &&
            Number.isFinite(oLog.actualHours) &&
            oLog.actualHours > 0
          ) {
            explicitOnDate += oLog.actualHours;
          } else {
            unexplicitItems.push(other);
          }
        });

        const myIdx = unexplicitItems.findIndex((other) => other.id === item.id);
        if (myIdx >= 0) {
          const freeOnDate = state.freeSessions
            .filter(
              (fs) =>
                fs.classId === classId &&
                fs.date === log.date &&
                fs.kind !== 'تغيب / تعليق'
            )
            .reduce((acc, fs) => acc + (Number(fs.duration) || 0), 0);
          const available = slotHours - explicitOnDate - freeOnDate;
          const targetPool = available > 0.24 ? available : slotHours;
          const minShare = targetPool / unexplicitItems.length >= 0.25 ? 0.25 : 0.05;
          const weights = unexplicitItems.map((other) => {
            const oLog = getLogEntry(state, classId, other.id);
            return oLog.status === 'in_progress'
              ? Math.max(0.25, other.hours * 0.5)
              : Math.max(0.25, other.hours);
          });
          const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
          let allocatedBeforeMe = 0;
          for (let k = 0; k < unexplicitItems.length - 1; k++) {
            const share = Math.max(
              minShare,
              Math.round(((targetPool * weights[k]) / totalWeight) * 100) / 100
            );
            if (k === myIdx) return share;
            allocatedBeforeMe += share;
          }
          return Math.max(
            minShare,
            Math.round((targetPool - allocatedBeforeMe) * 100) / 100
          );
        }
      }
      return slotHours;
    }
  }

  return log.status === 'in_progress'
    ? Math.max(0.25, Number((item.hours * 0.5).toFixed(2)))
    : item.hours;
}

/**
 * يحصي مفاتيح العناصر المسجلة التي تحمل قيمة actualHours يدوية تخالف المدة الرسمية ليوم الحصة في جدول القسم.
 */
export function findMismatchedSessionHourKeys(
  state: SemesterState,
  curriculum: BuiltCurriculum
): string[] {
  const mismatchedKeys: string[] = [];

  state.config.classes.forEach((cls) => {
    const byDate = new Map<string, IndexedItem[]>();
    curriculum.items.forEach((it) => {
      const log = getLogEntry(state, cls.id, it.id);
      if (log.date) {
        const list = byDate.get(log.date) || [];
        list.push(it);
        byDate.set(log.date, list);
      }
    });

    byDate.forEach((itemsOnDate, dateStr) => {
      const officialHours =
        getOfficialClassDateHours(state, cls.id, dateStr) ??
        getOfficialClassDefaultSessionHours(state, cls.id);
      if (officialHours === null || officialHours <= 0) return;

      const explicitItems = itemsOnDate.filter((it) => {
        const log = getLogEntry(state, cls.id, it.id);
        return (
          typeof log.actualHours === 'number' &&
          Number.isFinite(log.actualHours) &&
          log.actualHours > 0
        );
      });
      if (!explicitItems.length) return;

      const slotDurations = getOfficialClassDateSlotDurations(state, cls.id, dateStr);
      const validSlotTargets = new Set<number>();
      if (slotDurations.length > 0) {
        let sums = [0];
        slotDurations.forEach((d) => {
          sums = [...sums, ...sums.map((x) => x + d)];
        });
        sums.filter((x) => x > 0).forEach((x) => validSlotTargets.add(x));
      } else {
        const defH = getOfficialClassDefaultSessionHours(state, cls.id);
        if (defH !== null && defH > 0) validSlotTargets.add(defH);
      }
      if (!validSlotTargets.size) return;

      const freeOnDate = state.freeSessions
        .filter(
          (fs) =>
            fs.classId === cls.id &&
            fs.date === dateStr &&
            fs.kind !== 'تغيب / تعليق'
        )
        .reduce((acc, fs) => acc + (Number(fs.duration) || 0), 0);
      const recordedTotal = itemsOnDate.reduce(
        (acc, it) =>
          acc +
          getLoggedItemHours(
            it,
            getLogEntry(state, cls.id, it.id),
            state,
            cls.id,
            curriculum.items
          ),
        0
      );

      const matchesAnyOfficialTarget = Array.from(validSlotTargets).some((target) => {
        const expected = Math.max(0.25, target - freeOnDate);
        return (
          Math.abs(recordedTotal - expected) <= 0.05 ||
          Math.abs(recordedTotal - target) <= 0.05
        );
      });

      if (!matchesAnyOfficialTarget) {
        explicitItems.forEach((it) => {
          mismatchedKeys.push(`${cls.id}|${it.id}`);
        });
      }
    });
  });

  return mismatchedKeys;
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
    doneItems.reduce(
      (acc, it) =>
        acc +
        getLoggedItemHours(
          it,
          getLogEntry(state, classId, it.id),
          state,
          classId,
          curriculum.items
        ),
      0
    ) +
    inProgressItems.reduce(
      (acc, it) =>
        acc +
        getLoggedItemHours(
          it,
          getLogEntry(state, classId, it.id),
          state,
          classId,
          curriculum.items
        ),
      0
    );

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

/**
 * منحنى «الإنجاز الفعلي مقابل المخطط» لقسم، بالأسابيع الدراسية (ساعات تراكمية لفقرات الدروس):
 * - المخطط: ساعات الدروس في التوزيع الرسمي المقابلة لساعات جدول القسم المنقضية حتى نهاية كل أسبوع
 *   (نفس منطق حساب التأخر في computeProgress).
 * - الفعلي: ساعات الفقرات المسجلة (منجزة أو قيد الإنجاز) حسب أسبوع تاريخ تسجيلها؛ لا قيمة بعد الأسبوع الحالي.
 */
export function computeProgressCurve(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string,
  todayIso: string = isoDate(new Date())
): Array<{ week: number; planned: number; actual: number | null }> {
  const slots = computeClassSlots(state, classId);
  if (!slots.length) return [];
  const lastWeek = slots[slots.length - 1].week;
  const isLesson = curriculum.units.map((u) => u.k.startsWith('L'));
  const lessonPrefix: number[] = [0];
  isLesson.forEach((l, i) => lessonPrefix.push(lessonPrefix[i] + (l ? 1 : 0)));

  const slotsUpToWeek = new Array<number>(lastWeek + 1).fill(0);
  slots.forEach((s) => {
    slotsUpToWeek[s.week] += 1;
  });
  for (let w = 1; w <= lastWeek; w++) slotsUpToWeek[w] += slotsUpToWeek[w - 1];

  const actualByWeek = new Array<number>(lastWeek + 1).fill(0);
  curriculum.items.forEach((it) => {
    const log = getLogEntry(state, classId, it.id);
    if (!log.date || (log.status !== 'in_progress' && !isItemCompleted(log))) return;
    const week = slots.find((s) => s.date >= log.date!)?.week ?? lastWeek;
    actualByWeek[week] += getLoggedItemHours(it, log, state, classId, curriculum.items);
  });

  const currentWeek = slots.find((s) => s.date >= todayIso)?.week ?? lastWeek + 1;
  const out: Array<{ week: number; planned: number; actual: number | null }> = [];
  let acc = 0;
  for (let w = 1; w <= lastWeek; w++) {
    acc += actualByWeek[w];
    const n = Math.min(slotsUpToWeek[w], curriculum.units.length);
    out.push({
      week: w,
      planned: lessonPrefix[n],
      actual: w <= currentWeek ? Math.round(acc * 10) / 10 : null,
    });
  }
  return out;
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

function computeStatsFromNumbers(nums: number[]): GradeStats | null {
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

function parseRawGrades(txt?: string): number[] {
  return String(txt || '')
    .split(/[\s,;،]+/)
    .map((x) => parseFloat(x.replace(',', '.')))
    .filter((x) => !Number.isNaN(x) && x >= 0 && x <= 20);
}

/**
 * Returns grades for an evaluation (DS1..DS3, DM1..DM3, ACT) for a class,
 * prioritizing linked student roster grades if present, otherwise falling back to pasted notes.
 */
function getEvalGradesForClass(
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

export function computeEvalAbsenceSummary(rec?: EvalRecord): {
  justified: number;
  unjustified: number;
  makeup: number;
  named: EvalAbsentStudent[];
} {
  const named = Array.isArray(rec?.absentStudents) ? rec.absentStudents : [];
  if (named.length > 0) {
    let justified = 0;
    let unjustified = 0;
    let makeup = 0;
    for (const a of named) {
      if (a.justified) {
        justified++;
        if (a.makeupDone) makeup++;
      } else {
        unjustified++;
      }
    }
    return { justified, unjustified, makeup, named };
  }
  return {
    justified: Number(rec?.absentJustified) || 0,
    unjustified: Number(rec?.absentUnjustified) || 0,
    makeup: Number(rec?.makeupCount) || 0,
    named: [],
  };
}

/** معرّفات الفروض المحروسة من قائمة فروض المستوى (DS1، DS2 [، DS3]). */
function dsIdsFrom(evalIds?: string[]): ((k: string) => boolean) {
  const own = (evalIds || []).filter((k) => /^DS\d+$/.test(k));
  if (own.length) {
    const allowed = new Set(own);
    return (k) => allowed.has(k);
  }
  return (k) => /^DS\d+$/.test(k);
}

/**
 * معدل المراقبة المستمرة للتلميذ = المعدل الحسابي لنقط الفروض المحروسة وحدها (المذكرة 142-08).
 * نقط الفروض المنزلية والأنشطة (ACT) تُسجَّل للتتبع ولا تدخل في الحساب.
 * evalIds: فروض المستوى؛ تُتجاهل نقطة أي فرض غير مبرمج (مثلا DS3 مستوردة في مستوى بفرضين).
 * المعامل الثاني محفوظ للتوافق مع النسخ السابقة ولا أثر له.
 */
export function computeStudentCCAverage(
  student: StudentRecord,
  _activitiesWeightPct?: number,
  evalIds?: string[]
): number | null {
  const isDs = dsIdsFrom(evalIds);
  const dsGrades = Object.keys(student.grades)
    .filter(isDs)
    .map((k) => student.grades[k])
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (!dsGrades.length) return null;
  return dsGrades.reduce((a, b) => a + b, 0) / dsGrades.length;
}

export function computeClassCCAverage(
  state: SemesterState,
  classId: string,
  evalIds?: string[]
): number | null {
  const avgs = state.students
    .filter((s) => s.classId === classId)
    .map((st) => computeStudentCCAverage(st, 0, evalIds))
    .filter((v): v is number => v !== null);
  if (avgs.length > 0) {
    return avgs.reduce((a, b) => a + b, 0) / avgs.length;
  }
  // في غياب لائحة التلاميذ: معدل معدلات الفروض المحروسة الملصقة
  const dsKeys = (evalIds || []).filter((k) => /^DS\d+$/.test(k));
  const keys = dsKeys.length ? dsKeys : ['DS1', 'DS2', 'DS3'];
  const dsMoys = keys
    .map((id) => computeEvalStats(state, classId, id)?.moy)
    .filter((v): v is number => typeof v === 'number');
  if (!dsMoys.length) return null;
  return dsMoys.reduce((a, b) => a + b, 0) / dsMoys.length;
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

function formatMinutesAsHHMM(totalMinutes: number): string {
  const safe = Math.max(0, totalMinutes);
  const hh = Math.floor(safe / 60) % 24;
  const mm = safe % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function computeEndTime(startH: string, durHours: number): string {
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
  const dayIndex = parseIsoDate(dateStr).getDay();
  if (dayIndex === 0 || isHoliday(state, dateStr) || isJustifiedAbsenceDate(state, dateStr)) return [];
  const cls = state.config.classes.find((c) => c.id === classId);
  if (!cls || !cls.slots.length) return [];

  const lost = lostSlotsByDate(state, classId);
  if (isWholeDayLost(lost, dateStr)) return [];

  const matchingSlots = cls.slots
    .filter((s) => Number(s.d) === dayIndex && !isLostSlot(lost, dateStr, s.h))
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

  const lost = lostSlotsByDate(state, classId);

  const base = parseIsoDate(fromDateStr);
  for (let offset = 1; offset <= 21; offset++) {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    const iso = isoDate(d);
    if (
      d.getDay() === 0 ||
      isHoliday(state, iso) ||
      isJustifiedAbsenceDate(state, iso) ||
      isWholeDayLost(lost, iso)
    ) {
      continue;
    }
    const daySlots = cls.slots
      .filter((s) => Number(s.d) === d.getDay() && !isLostSlot(lost, iso, s.h))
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
