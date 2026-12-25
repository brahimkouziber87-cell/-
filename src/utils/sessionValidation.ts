import type { BuiltCurriculum } from '../data/curricula';
import type { SemesterState } from '../types';
import {
  DAYS_AR,
  detectClassSessionsOnDate,
  formatDateFR,
  getLogEntry,
  isJustifiedAbsenceDate,
  isoDate,
  lostSlotsByDate,
  parseIsoDate,
  type DetectedClassSession,
} from './schedule';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface HolidayConflictInfo {
  reason: 'holiday' | 'sunday';
  label: string;
  from: string;
  to: string;
  rangeLabel: string;
}

export interface SessionSlotChoice {
  startH: string;
  endH: string;
  rangeLabel: string;
  durationHours: number;
  status: DetectedClassSession['status'];
}

export interface NextValidSessionSuggestion {
  date: string;
  dayName: string;
  startH: string;
  endH: string;
  rangeLabel: string;
  durationHours: number;
  totalDayDurationHours: number;
  isFromTimetable: boolean;
}

export interface SessionDateEvaluation {
  date: string;
  dayName: string;
  /** true عند وقوع التاريخ في عطلة مسجلة أو يوم الأحد — منع صارم للتسجيل */
  isBlocked: boolean;
  holidayConflict: HolidayConflictInfo | null;
  scheduledSlots: SessionSlotChoice[];
  totalScheduledHours: number;
  scheduleStatus: 'blocked_holiday' | 'single_slot' | 'multiple_slots' | 'unscheduled_day';
  defaultSlot: SessionSlotChoice | null;
  nextValidSession: NextValidSessionSuggestion | null;
  blockMessage: string | null;
  hasConfiguredTimetable: boolean;
}

export interface LegacyHolidayViolation {
  kind: 'lesson' | 'free';
  classId: string;
  className: string;
  date: string;
  holiday: HolidayConflictInfo;
  nextValid: NextValidSessionSuggestion | null;
  /** itemId لفقرات الدرس، أو freeSession.id للحصص المستقلة */
  refId: string;
  title: string;
}

function toMinutes(h: string): number {
  const [hh, mm] = (h || '').split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return -1;
  return hh * 60 + mm;
}

function computeEndHHMM(startH: string, durHours: number): string {
  const startMin = toMinutes(startH);
  if (startMin < 0) return startH;
  const endMin = Math.max(0, startMin + Math.max(1, Number(durHours) || 1) * 60);
  const hh = Math.floor(endMin / 60) % 24;
  const mm = endMin % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function normSlotStart(h: string): string {
  const m = (h || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : (h || '').trim();
}

/**
 * يفحص التاريخ المختار ضد لائحة العطل المعتمدة في الموسم الدراسي وضد يوم الأحد.
 * يعيد معلومات العطلة (الاسم والنطاق) أو null إذا كان اليوم صالحاً للدراسة.
 */
export function getHolidayConflict(
  state: SemesterState,
  dateStr?: string
): HolidayConflictInfo | null {
  const clean = (dateStr || '').trim();
  if (!ISO_DATE_RE.test(clean)) return null;

  for (const h of state.config.holidays || []) {
    const from = (h.from || '').trim();
    if (!ISO_DATE_RE.test(from)) continue;
    const rawTo = (h.to || '').trim();
    const to = ISO_DATE_RE.test(rawTo) && rawTo >= from ? rawTo : from;
    if (clean >= from && clean <= to) {
      const label = (h.label || '').trim() || 'عطلة رسمية / مدرسية';
      const rangeLabel =
        from === to ? formatDateFR(from) : `${formatDateFR(from)} ← ${formatDateFR(to)}`;
      return {
        reason: 'holiday',
        label,
        from,
        to,
        rangeLabel,
      };
    }
  }

  if (parseIsoDate(clean).getDay() === 0) {
    return {
      reason: 'sunday',
      label: 'عطلة نهاية الأسبوع (الأحد)',
      from: clean,
      to: clean,
      rangeLabel: formatDateFR(clean),
    };
  }

  return null;
}

export function isBlockedHolidayDate(state: SemesterState, dateStr?: string): boolean {
  return getHolidayConflict(state, dateStr) !== null;
}

/**
 * يبحث عن أقرب موعد صالح للقسم بعد (أو ابتداءً من) تاريخ معين، مع التخطي الصارم لأيام العطل ويوم الأحد
 * ورخص التغيب المبررة والحصص الضائعة، وإرجاع التاريخ والساعة والمدة من استعمال الزمن الخاص بالقسم.
 */
export function findNextValidClassSession(
  state: SemesterState,
  classId: string,
  fromDateStr: string,
  options?: { includeFromDate?: boolean; maxDays?: number; preferredDurationHours?: number }
): NextValidSessionSuggestion | null {
  const clean = (fromDateStr || '').trim();
  if (!ISO_DATE_RE.test(clean)) return null;

  const cls = state.config.classes.find((c) => c.id === classId);
  const startOffset = options?.includeFromDate ? 0 : 1;
  const maxDays = options?.maxDays ?? 90;
  const preferredDur = options?.preferredDurationHours;
  const base = parseIsoDate(clean);

  if (cls && cls.slots.length > 0) {
    const lost = lostSlotsByDate(state, classId);

    for (let offset = startOffset; offset <= maxDays; offset++) {
      const d = new Date(base);
      d.setDate(d.getDate() + offset);
      const iso = isoDate(d);
      if (getHolidayConflict(state, iso)) continue;
      if (isJustifiedAbsenceDate(state, iso)) continue;
      const lostDay = lost.get(iso);
      if (lostDay === 'all') continue;

      const daySlots = cls.slots
        .filter((s) => {
          if (Number(s.d) !== d.getDay()) return false;
          if (lostDay instanceof Set && lostDay.has(normSlotStart(s.h))) return false;
          return true;
        })
        .sort((a, b) => toMinutes(a.h) - toMinutes(b.h));

      if (daySlots.length > 0) {
        const picked =
          (preferredDur && preferredDur >= 2
            ? daySlots.find((s) => Math.max(1, Number(s.dur) || 1) >= preferredDur)
            : undefined) || daySlots[0];
        const pickedDur = Math.max(1, Number(picked.dur) || 1);
        const pickedEnd = computeEndHHMM(picked.h, pickedDur);
        const totalDur = daySlots.reduce(
          (acc, s) => acc + Math.max(1, Number(s.dur) || 1),
          0
        );
        return {
          date: iso,
          dayName: DAYS_AR[d.getDay()],
          startH: picked.h,
          endH: pickedEnd,
          rangeLabel: `${picked.h} – ${pickedEnd}`,
          durationHours: pickedDur,
          totalDayDurationHours: totalDur,
          isFromTimetable: true,
        };
      }
    }
  }

  // بديل آمن عند غياب استعمال زمن مضبوط للقسم: أقرب يوم عمل غير عطلة وغير أحد
  for (let offset = startOffset; offset <= maxDays; offset++) {
    const d = new Date(base);
    d.setDate(d.getDate() + offset);
    const iso = isoDate(d);
    if (getHolidayConflict(state, iso)) continue;
    if (isJustifiedAbsenceDate(state, iso)) continue;
    return {
      date: iso,
      dayName: DAYS_AR[d.getDay()],
      startH: '08:00',
      endH: '09:00',
      rangeLabel: '08:00 – 09:00',
      durationHours: 1,
      totalDayDurationHours: 1,
      isFromTimetable: false,
    };
  }

  return null;
}

/**
 * المصدر الموحد للتحقق من تاريخ الحصة ومواءمتها مع استعمال الزمن الخاص بالقسم.
 */
export function evaluateSessionDate(
  state: SemesterState,
  classId: string,
  dateStr: string,
  now: Date = new Date()
): SessionDateEvaluation {
  const clean = (dateStr || '').trim();
  const validIso = ISO_DATE_RE.test(clean);
  const dayName = validIso ? DAYS_AR[parseIsoDate(clean).getDay()] : '';
  const cls = state.config.classes.find((c) => c.id === classId);
  const hasConfiguredTimetable = Boolean(cls && cls.slots.length > 0);

  if (!validIso) {
    return {
      date: clean,
      dayName: '',
      isBlocked: false,
      holidayConflict: null,
      scheduledSlots: [],
      totalScheduledHours: 0,
      scheduleStatus: 'unscheduled_day',
      defaultSlot: null,
      nextValidSession: null,
      blockMessage: null,
      hasConfiguredTimetable,
    };
  }

  const holidayConflict = getHolidayConflict(state, clean);
  if (holidayConflict) {
    const nextValidSession = findNextValidClassSession(state, classId, clean, {
      includeFromDate: false,
    });
    const blockMessage =
      holidayConflict.reason === 'sunday'
        ? 'ممنوع تسجيل حصة: يصادف يوم الأحد (عطلة أسبوعية).'
        : `ممنوع تسجيل حصة: يصادف عطلة «${holidayConflict.label}» (${holidayConflict.rangeLabel}).`;
    return {
      date: clean,
      dayName,
      isBlocked: true,
      holidayConflict,
      scheduledSlots: [],
      totalScheduledHours: 0,
      scheduleStatus: 'blocked_holiday',
      defaultSlot: null,
      nextValidSession,
      blockMessage,
      hasConfiguredTimetable,
    };
  }

  const detected = detectClassSessionsOnDate(state, classId, clean, now);
  const scheduledSlots: SessionSlotChoice[] = detected.map((s) => ({
    startH: s.startH,
    endH: s.endH,
    rangeLabel: s.rangeLabel,
    durationHours: s.durationHours,
    status: s.status,
  }));

  const totalScheduledHours = scheduledSlots.reduce((acc, s) => acc + s.durationHours, 0);
  const nextValidSession = findNextValidClassSession(state, classId, clean, {
    includeFromDate: false,
  });

  if (scheduledSlots.length === 1) {
    return {
      date: clean,
      dayName,
      isBlocked: false,
      holidayConflict: null,
      scheduledSlots,
      totalScheduledHours,
      scheduleStatus: 'single_slot',
      defaultSlot: scheduledSlots[0],
      nextValidSession,
      blockMessage: null,
      hasConfiguredTimetable,
    };
  }

  if (scheduledSlots.length > 1) {
    return {
      date: clean,
      dayName,
      isBlocked: false,
      holidayConflict: null,
      scheduledSlots,
      totalScheduledHours,
      scheduleStatus: 'multiple_slots',
      defaultSlot: scheduledSlots[0],
      nextValidSession,
      blockMessage: null,
      hasConfiguredTimetable,
    };
  }

  return {
    date: clean,
    dayName,
    isBlocked: false,
    holidayConflict: null,
    scheduledSlots: [],
    totalScheduledHours: 0,
    scheduleStatus: 'unscheduled_day',
    defaultSlot: null,
    nextValidSession,
    blockMessage: null,
    hasConfiguredTimetable,
  };
}

/**
 * يرصد الحصص المسجلة مسبقاً في البيانات القديمة والتي تصادف يوم عطلة أو يوم الأحد
 * دون حذفها، مع اقتراح أقرب موعد صالح بعد العطلة لترحيلها بضغطة زر.
 */
export function findLegacyHolidayViolations(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  filterClassId?: string
): LegacyHolidayViolation[] {
  const violations: LegacyHolidayViolation[] = [];
  const nextValidCache = new Map<string, NextValidSessionSuggestion | null>();

  const getCachedNext = (classId: string, date: string) => {
    const key = `${classId}|${date}`;
    if (!nextValidCache.has(key)) {
      nextValidCache.set(
        key,
        findNextValidClassSession(state, classId, date, { includeFromDate: false })
      );
    }
    return nextValidCache.get(key) ?? null;
  };

  const targetClasses = filterClassId
    ? state.config.classes.filter((c) => c.id === filterClassId)
    : state.config.classes;

  for (const cls of targetClasses) {
    for (const it of curriculum.items) {
      const log = getLogEntry(state, cls.id, it.id);
      if (!log.date) continue;
      const holiday = getHolidayConflict(state, log.date);
      if (!holiday) continue;
      violations.push({
        kind: 'lesson',
        classId: cls.id,
        className: cls.nom,
        date: log.date,
        holiday,
        nextValid: getCachedNext(cls.id, log.date),
        refId: it.id,
        title: it.ar,
      });
    }
  }

  const classMap = new Map(state.config.classes.map((c) => [c.id, c.nom]));
  for (const fs of state.freeSessions) {
    if (filterClassId && fs.classId !== filterClassId) continue;
    if (!classMap.has(fs.classId)) continue;
    const holiday = getHolidayConflict(state, fs.date);
    if (!holiday) continue;
    violations.push({
      kind: 'free',
      classId: fs.classId,
      className: classMap.get(fs.classId) || fs.classId,
      date: fs.date,
      holiday,
      nextValid: getCachedNext(fs.classId, fs.date),
      refId: fs.id,
      title: fs.title || fs.kind,
    });
  }

  return violations.sort((a, b) => a.date.localeCompare(b.date));
}

export type EvalDateRole = 'exam' | 'correction';

export interface EvalDateValidationOptions {
  role: EvalDateRole;
  /** تاريخ إجراء الفرض — يُعتمد للتحقق من التسلسل الزمني لحصة التصحيح (تاريخ التصحيح > تاريخ الفرض) */
  examDate?: string;
  /** المدة الرسمية للفرض (مثلاً 2 لفرض محروس من ساعتين، 1 لحصة التصحيح) */
  preferredDurationHours?: number;
  now?: Date;
}

export interface EvalDateEvaluation extends SessionDateEvaluation {
  role: EvalDateRole;
  /** true إذا كان تاريخ التصحيح سابقاً أو مطابقاً لتاريخ الفرض */
  isChronologyInvalid: boolean;
  chronologyMessage: string | null;
  /** true إذا كان الحفظ ممنوعاً بشكل صارم (عطلة/أحد أو خلل زمني) */
  isStrictlyBlocked: boolean;
  /** الحصة الافتراضية المفضلة (تُعطى الأولوية لحصة الساعتين للفرض ذي الساعتين) */
  preferredSlot: SessionSlotChoice | null;
  /** أقرب حصة صالحة للتصحيح أو الترحيل بعد العطلة/الفرض */
  suggestedValidSession: NextValidSessionSuggestion | null;
}

export interface LegacyEvalViolation {
  evalId: string;
  evalType: 'DS' | 'DM';
  evalNumber: number;
  role: EvalDateRole;
  eventKey: string;
  classId: string;
  className: string;
  date: string;
  reason: 'holiday' | 'sunday' | 'chronology';
  message: string;
  holiday: HolidayConflictInfo | null;
  examDate?: string;
  nextValid: NextValidSessionSuggestion | null;
}

/**
 * يختار الحصة الافتراضية المناسبة لفرض أو حصة تصحيح في يوم متعدد الحصص:
 * يُعطي الأولوية لحصة الساعتين (أو المدة المطلوبة) إن وُجدت، وإلا الحصة الأولى.
 */
export function pickPreferredEvalSlot(
  slots: SessionSlotChoice[],
  preferredDurationHours?: number
): SessionSlotChoice | null {
  if (!slots.length) return null;
  if (preferredDurationHours && preferredDurationHours >= 2) {
    const exactOrLarger = slots.find((s) => s.durationHours >= preferredDurationHours);
    if (exactOrLarger) return exactOrLarger;
  }
  return slots[0];
}

/**
 * يحسب أقرب حصة صالحة للتصحيح بعد تاريخ إجراء الفرض (بما يتخطى العطل والأحد ويطابق استعمال الزمن).
 */
export function findNextValidCorrectionSession(
  state: SemesterState,
  classId: string,
  examDate: string,
  options?: { minGapDays?: number; preferredDurationHours?: number; maxDays?: number }
): NextValidSessionSuggestion | null {
  const clean = (examDate || '').trim();
  if (!ISO_DATE_RE.test(clean)) return null;
  const minGap = Math.max(0, options?.minGapDays ?? 0);
  let anchor = clean;
  if (minGap > 0) {
    const d = parseIsoDate(clean);
    d.setDate(d.getDate() + minGap);
    anchor = isoDate(d);
  }
  return findNextValidClassSession(state, classId, anchor, {
    includeFromDate: minGap > 0,
    maxDays: options?.maxDays ?? 90,
    preferredDurationHours: options?.preferredDurationHours ?? 1,
  });
}

/**
 * المصدر الموحّد للتحقق من تاريخ الفرض المحروس أو المنزلي أو حصة تصحيحه ومواءمته مع استعمال الزمن والعطل.
 */
export function evaluateEvalDate(
  state: SemesterState,
  classId: string,
  dateStr: string,
  options: EvalDateValidationOptions
): EvalDateEvaluation {
  const clean = (dateStr || '').trim();
  const cleanExam = (options.examDate || '').trim();
  const base = evaluateSessionDate(state, classId, clean, options.now);
  const preferredSlot = pickPreferredEvalSlot(
    base.scheduledSlots,
    options.preferredDurationHours
  );

  const hasValidDate = ISO_DATE_RE.test(clean);
  const hasValidExam = ISO_DATE_RE.test(cleanExam);

  let isChronologyInvalid = false;
  let chronologyMessage: string | null = null;
  if (options.role === 'correction' && hasValidDate && hasValidExam && clean <= cleanExam) {
    isChronologyInvalid = true;
    chronologyMessage =
      clean === cleanExam
        ? `ممنوع تسجيل حصة التصحيح في نفس تاريخ إجراء الفرض (${formatDateFR(cleanExam)}) — يجب أن يكون تاريخ التصحيح لاحقاً لتاريخ الفرض.`
        : `ممنوع تسجيل حصة التصحيح قبل تاريخ إجراء الفرض (${formatDateFR(cleanExam)}) — يجب أن يكون تاريخ التصحيح بعد تاريخ الفرض.`;
  }

  let suggestedValidSession: NextValidSessionSuggestion | null = null;
  if (options.role === 'correction' && hasValidExam) {
    const anchor = hasValidDate && clean > cleanExam ? clean : cleanExam;
    suggestedValidSession = findNextValidClassSession(state, classId, anchor, {
      includeFromDate: false,
      preferredDurationHours: options.preferredDurationHours ?? 1,
    });
  } else if (hasValidDate) {
    suggestedValidSession = findNextValidClassSession(state, classId, clean, {
      includeFromDate: false,
      preferredDurationHours: options.preferredDurationHours,
    });
  }

  const isStrictlyBlocked = base.isBlocked || isChronologyInvalid;

  return {
    ...base,
    role: options.role,
    isChronologyInvalid,
    chronologyMessage,
    isStrictlyBlocked,
    preferredSlot,
    suggestedValidSession,
  };
}

/**
 * يرصد تواريخ الفروض المحروسة/المنزلية وحصص تصحيحها المحفوظة مسبقاً والتي تصادف عطلة/أحد
 * أو تخالف التسلسل الزمني (تصحيح <= فرض)، دون حذفها أو تعديلها تلقائياً.
 */
export function findLegacyEvalViolations(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  filterEvalId?: string
): LegacyEvalViolation[] {
  const violations: LegacyEvalViolation[] = [];
  const evals = filterEvalId
    ? curriculum.level.evals.filter((e) => e.id === filterEvalId)
    : curriculum.level.evals;

  for (const ev of evals) {
    const dsDur =
      ev.type === 'DS' ? (ev.durationHours ?? curriculum.level.dsDurationHours ?? 2) : 1;

    for (const cls of state.config.classes) {
      const gDate = (state.ev[`${cls.id}|${ev.g}`]?.date || '').trim();
      const cDate = (state.ev[`${cls.id}|${ev.c}`]?.date || '').trim();

      if (gDate && ISO_DATE_RE.test(gDate)) {
        const gHoliday = getHolidayConflict(state, gDate);
        if (gHoliday) {
          violations.push({
            evalId: ev.id,
            evalType: ev.type,
            evalNumber: ev.n,
            role: 'exam',
            eventKey: ev.g,
            classId: cls.id,
            className: cls.nom,
            date: gDate,
            reason: gHoliday.reason,
            message:
              gHoliday.reason === 'sunday'
                ? `تاريخ ${ev.id} (${formatDateFR(gDate)}) يصادف يوم الأحد (عطلة أسبوعية).`
                : `تاريخ ${ev.id} (${formatDateFR(gDate)}) يصادف عطلة «${gHoliday.label}».`,
            holiday: gHoliday,
            nextValid: findNextValidClassSession(state, cls.id, gDate, {
              includeFromDate: false,
              preferredDurationHours: dsDur,
            }),
          });
        }
      }

      if (cDate && ISO_DATE_RE.test(cDate)) {
        const cHoliday = getHolidayConflict(state, cDate);
        const chronoInvalid = Boolean(gDate && ISO_DATE_RE.test(gDate) && cDate <= gDate);
        if (cHoliday) {
          const anchor = gDate && ISO_DATE_RE.test(gDate) && gDate > cDate ? gDate : cDate;
          violations.push({
            evalId: ev.id,
            evalType: ev.type,
            evalNumber: ev.n,
            role: 'correction',
            eventKey: ev.c,
            classId: cls.id,
            className: cls.nom,
            date: cDate,
            reason: cHoliday.reason,
            message:
              cHoliday.reason === 'sunday'
                ? `تاريخ تصحيح ${ev.id} (${formatDateFR(cDate)}) يصادف يوم الأحد (عطلة أسبوعية).`
                : `تاريخ تصحيح ${ev.id} (${formatDateFR(cDate)}) يصادف عطلة «${cHoliday.label}».`,
            holiday: cHoliday,
            examDate: gDate || undefined,
            nextValid: findNextValidClassSession(state, cls.id, anchor, {
              includeFromDate: false,
              preferredDurationHours: 1,
            }),
          });
        } else if (chronoInvalid) {
          violations.push({
            evalId: ev.id,
            evalType: ev.type,
            evalNumber: ev.n,
            role: 'correction',
            eventKey: ev.c,
            classId: cls.id,
            className: cls.nom,
            date: cDate,
            reason: 'chronology',
            message: `تاريخ تصحيح ${ev.id} (${formatDateFR(cDate)}) سابق أو مطابق لتاريخ الإنجاز (${formatDateFR(gDate)}).`,
            holiday: null,
            examDate: gDate,
            nextValid: findNextValidCorrectionSession(state, cls.id, gDate, {
              preferredDurationHours: 1,
            }),
          });
        }
      }
    }
  }

  return violations.sort((a, b) => a.date.localeCompare(b.date));
}

