/**
 * اختبارات الحفظ والتوزيع والاستنساخ (Sprint 3.5). تعمل في Node بمحاكاة localStorage.
 * لا تمس أي ملف: كل شيء في الذاكرة.
 */
import assert from 'node:assert/strict';

// محاكاة localStorage / sessionStorage قبل تحميل وحدات التخزين
class MemStorage {
  private m = new Map<string, string>();
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.has(k) ? (this.m.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
  clear() {
    this.m.clear();
  }
}
const g = globalThis as unknown as Record<string, unknown>;
g.localStorage = new MemStorage();
g.sessionStorage = new MemStorage();

const { getBuiltCurriculum } = await import('../src/data/curricula');
const {
  buildSeasonDefaultHolidays,
  createDefaultState,
  createSafetySnapshot,
  getSafetySnapshotInfo,
  loadSemesterState,
  saveSemesterState,
  seasonStartYear,
} = await import('../src/utils/storage');
const {
  computeClassSlots,
  computeProgressCurve,
  detectClassSessionsOnDate,
  findDateForClassSlot,
  findNextScheduledClassSession,
  freeSessionDetail,
  getOfficialClassDateHours,
  isoDate,
  parseIsoDate,
  prepareClonedFreeSessions,
} = await import('../src/utils/schedule');
const { sanitizeConfig } = await import('../src/utils/sanitize');
const {
  evaluateEvalDate,
  evaluateSessionDate,
  findLegacyEvalViolations,
  findLegacyHolidayViolations,
  findNextValidClassSession,
  findNextValidCorrectionSession,
  getHolidayConflict,
  isBlockedHolidayDate,
} = await import('../src/utils/sessionValidation');
const { buildDsScheduleRows } = await import('../src/utils/dsSchedule');
type FreeSessionEntry = import('../src/types').FreeSessionEntry;

const LEVEL = '2BSE_Y';
const base = createDefaultState(LEVEL);
const cls = base.config.classes[0];
assert.ok(cls, 'default state has a class');

// يوم فيه حصتان منفصلتان لهذا القسم
cls.slots = [
  { d: 1, h: '08:00', dur: 1 },
  { d: 1, h: '15:00', dur: 1 },
  { d: 3, h: '10:00', dur: 2 },
];
const slots0 = computeClassSlots(base, cls.id);
assert.ok(slots0.length > 0, 'class has scheduled slots');
const monday = slots0.find((s) => parseIsoDate(s.date).getDay() === 1)!.date;

// 1. الحفظ والتحميل: الحقول الجديدة الاختيارية تبقى، والمعطيات القديمة تُقرأ كما هي
{
  const st = structuredClone(base);
  st.freeSessions = [
    { id: 'L1', classId: cls.id, date: monday, kind: 'تغيب / تعليق', duration: 1, title: 'حصة ضائعة', lostReason: 'إضراب', slotStart: '15:00' },
    { id: 'C1', classId: cls.id, date: monday, kind: 'تعويض حصة', duration: 1, title: 'تعويض', compensatesId: 'L1' },
    { id: 'OLD', classId: cls.id, date: monday, kind: 'تمارين ودعم', duration: 1, title: 'قديمة' },
  ];
  st.ev[`${cls.id}|DS1`] = { returnDate: '2026-11-02' };
  (st.freeSessions[2] as unknown as Record<string, unknown>).junk = 'x';
  (st.freeSessions[0] as unknown as Record<string, unknown>).lostReason = 'إضراب';
  assert.equal(saveSemesterState(st), true, 'save succeeds');
  const loaded = loadSemesterState(LEVEL);
  const lost = loaded.freeSessions.find((f) => f.id === 'L1')!;
  assert.equal(lost.lostReason, 'إضراب');
  assert.equal(lost.slotStart, '15:00');
  assert.equal(loaded.freeSessions.find((f) => f.id === 'C1')!.compensatesId, 'L1');
  const old = loaded.freeSessions.find((f) => f.id === 'OLD')!;
  assert.equal(old.lostReason, undefined);
  assert.equal((old as unknown as Record<string, unknown>).junk, undefined, 'unknown fields dropped');
  assert.equal(loaded.ev[`${cls.id}|DS1`]?.returnDate, '2026-11-02');

  // قيم غير صالحة تُحذف دون كسر التحميل
  const raw = JSON.parse(localStorage.getItem(`cdt-math-v2:${LEVEL}`)!);
  raw.freeSessions[0].lostReason = 'سبب غير معروف';
  raw.freeSessions[0].slotStart = 'abc';
  localStorage.setItem(`cdt-math-v2:${LEVEL}`, JSON.stringify(raw));
  const reloaded = loadSemesterState(LEVEL);
  assert.equal(reloaded.freeSessions[0].lostReason, undefined);
  assert.equal(reloaded.freeSessions[0].slotStart, undefined);
}

// 2. التوزيع: حصة ضائعة محددة تحذف تلك الحصة وحدها؛ الصيغة القديمة تحذف اليوم كله
{
  const countOn = (st: typeof base) => computeClassSlots(st, cls.id).filter((s) => s.date === monday).length;
  assert.equal(countOn(base), 2, 'two slots on monday');
  const oneLost = structuredClone(base);
  oneLost.freeSessions = [
    { id: 'a', classId: cls.id, date: monday, kind: 'تغيب / تعليق', duration: 1, title: 'x', slotStart: '15:00' },
  ];
  assert.equal(countOn(oneLost), 1, 'only the 15:00 slot is lost');
  const remaining = computeClassSlots(oneLost, cls.id).find((s) => s.date === monday)!;
  assert.equal(remaining.h, '08:00');
  const now = parseIsoDate(monday);
  assert.equal(detectClassSessionsOnDate(oneLost, cls.id, monday, now).length, 1);

  const legacy = structuredClone(base);
  legacy.freeSessions = [{ id: 'b', classId: cls.id, date: monday, kind: 'تغيب / تعليق', duration: 2, title: 'x' }];
  assert.equal(countOn(legacy), 0, 'legacy lost session drops the whole day');
  assert.equal(detectClassSessionsOnDate(legacy, cls.id, monday, now).length, 0);

  // ساعات اليوم الرسمية: الحصة الضائعة المحددة لا تُحسب؛ اليوم الضائع كله (قديم) بلا تغيير
  assert.equal(getOfficialClassDateHours(base, cls.id, monday), 2);
  assert.equal(getOfficialClassDateHours(oneLost, cls.id, monday), 1, 'lost slot excluded from day hours');
  assert.equal(getOfficialClassDateHours(legacy, cls.id, monday), 2, 'legacy behaviour unchanged');
}

// 3. الاستنساخ: لا تكرار عند الضغط مرتين، ولا نقل للروابط الخاصة بالقسم الأصلي
{
  const src: FreeSessionEntry[] = [
    { id: 's1', classId: 'A', date: monday, kind: 'تعويض حصة', duration: 2, title: 'تعويض', compensatesId: 'LOST_A' },
    { id: 's2', classId: 'A', date: monday, kind: 'تغيب / تعليق', duration: 1, title: 'ضائعة', slotStart: '15:00', lostReason: 'إضراب' },
  ];
  let n = 0;
  const first = prepareClonedFreeSessions(src, [], 'B', '2026-12-21', () => `N${++n}`, (d) => (d === 2 ? 1 : d));
  assert.equal(first.length, 2);
  assert.ok(first.every((f) => f.classId === 'B' && f.date === '2026-12-21'));
  assert.equal(first[0].compensatesId, undefined, 'compensation link not cloned');
  assert.equal(first[1].slotStart, undefined, 'lost slot time not cloned');
  assert.equal(first[1].lostReason, 'إضراب', 'reason is kept');
  assert.equal(first[0].duration, 1, 'duration adapted to target schedule');
  assert.equal(new Set(first.map((f) => f.id)).size, 2);
  const second = prepareClonedFreeSessions(src, first, 'B', '2026-12-21', () => `N${++n}`, (d) => (d === 2 ? 1 : d));
  assert.equal(second.length, 0, 'cloning twice adds nothing');
}

// 4. تفاصيل الحصة في الدفتر والطباعة: فارغة للمعطيات القديمة
{
  const lost: FreeSessionEntry = { id: 'L', classId: 'A', date: '2026-12-19', kind: 'تغيب / تعليق', duration: 1, title: 'x', lostReason: 'إضراب', slotStart: '15:00' };
  const comp: FreeSessionEntry = { id: 'C', classId: 'A', date: '2026-12-21', kind: 'تعويض حصة', duration: 1, title: 'y', compensatesId: 'L' };
  const old: FreeSessionEntry = { id: 'O', classId: 'A', date: '2026-12-21', kind: 'تغيب / تعليق', duration: 1, title: 'z' };
  assert.equal(freeSessionDetail(lost, [lost, comp]), 'السبب: إضراب · حصة 15:00');
  assert.equal(freeSessionDetail(comp, [lost, comp]), 'تعويضا لحصة 19/12/2026 (إضراب)');
  assert.equal(freeSessionDetail(old, [old]), '');
}

// 5. منحنى الإنجاز: المخطط تصاعدي ولا يتجاوز مجموع الساعات؛ الفعلي يتبع التسجيل
{
  const cur = getBuiltCurriculum(LEVEL);
  const st = structuredClone(base);
  st.real = {};
  const firstItem = cur.items[0];
  st.real[`${cls.id}|${firstItem.id}`] = { date: slots0[0].date, status: 'done' };
  const lastSlotDate = slots0[slots0.length - 1].date;
  const curve = computeProgressCurve(st, cur, cls.id, isoDate(new Date(parseIsoDate(lastSlotDate).getTime() + 86400000)));
  assert.ok(curve.length > 0);
  for (let i = 1; i < curve.length; i++) {
    assert.ok(curve[i].planned >= curve[i - 1].planned, 'planned is non-decreasing');
  }
  assert.ok(curve[curve.length - 1].planned <= cur.units.length);
  assert.ok((curve[0].actual ?? 0) > 0, 'logged item counted in its week');
  assert.equal(curve[curve.length - 1].actual, curve[0].actual, 'actual stays flat without new logs');
  const early = computeProgressCurve(st, cur, cls.id, slots0[0].date);
  assert.equal(early[early.length - 1].actual, null, 'no actual value after the current week');
}

// 6. عطل الموسم: تُزاح حسب «الموسم الدراسي»
{
  assert.equal(seasonStartYear('2027 / 2028'), 2027);
  assert.equal(seasonStartYear(''), null);
  const h2026 = buildSeasonDefaultHolidays('2026 / 2027', LEVEL)!;
  const h2027 = buildSeasonDefaultHolidays('2027 / 2028', LEVEL)!;
  assert.equal(h2026.length, h2027.length);
  const dow = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
  const dayNum = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86400000;
  for (const season of ['2027 / 2028', '2028 / 2029', '2031 / 2032']) {
    const hs = buildSeasonDefaultHolidays(season, LEVEL)!;
    const offset = Number(season.slice(0, 4)) - 2026;
    assert.equal(hs.length, h2026.length);
    hs.forEach((h) => {
      const src = h2026.find((o) => o.label.split(' (')[0] === h.label.split(' (')[0])!;
      assert.ok(src, `holiday ${h.label} comes from the base list`);
      if (src.label.includes('تقديري')) {
        // تقديرية: نفس يوم الأسبوع ونفس المدة، وعلى بعد أقل من 4 أيام من التاريخ المزاح بالسنوات
        assert.equal(dow(h.from), dow(src.from), `${season} ${h.label} keeps its weekday`);
        assert.equal(dayNum(h.to) - dayNum(h.from), dayNum(src.to) - dayNum(src.from));
        const naive = `${Number(src.from.slice(0, 4)) + offset}${src.from.slice(4)}`;
        assert.ok(Math.abs(dayNum(h.from) - dayNum(naive)) <= 3);
        const s2 = h.label.match(/\d{4}-\d{2}-\d{2}/)?.[0];
        if (s2) assert.equal(dow(s2), 1, 'second semester starts on a Monday');
      } else {
        // أعياد وطنية: نفس اليوم والشهر
        assert.equal(Number(h.from.slice(0, 4)), Number(src.from.slice(0, 4)) + offset);
        assert.equal(h.from.slice(4), src.from.slice(4));
      }
    });
  }
  assert.equal(h2027.length, h2026.length);
  assert.equal(buildSeasonDefaultHolidays('بدون سنة', LEVEL), null);
}

// 7. نقطة الأمان: تُنشأ ومعلوماتها مقروءة (IndexedDB غير متوفرة في Node: تبقى النسخة الفورية)
{
  assert.equal(createSafetySnapshot('اختبار', LEVEL), true);
  const info = getSafetySnapshotInfo();
  assert.equal(info?.reason, 'اختبار');
  const raw = localStorage.getItem('cdt-math-v2:safety-snapshot')!;
  assert.ok(!raw.includes('\n  '), 'snapshot archive is compact (no pretty-print)');
}

// 8. التحقق الموحد للحصص: منع العطل والأحد + المواءمة مع استعمال الزمن + رصد المخالفات القديمة
{
  const cur = getBuiltCurriculum(LEVEL);
  const st = structuredClone(base);
  st.config.holidays = [
    { from: '2026-10-18', to: '2026-10-25', label: 'العطلة البينية الأولى' },
  ];
  // القسم لديه: الإثنين 08:00 (1س) و 15:00 (1س)، والأربعاء 10:00 (2س)
  const monDate = '2026-09-21'; // إثنين
  const tueDate = '2026-09-22'; // ثلاثاء (غير مبرمج)
  const wedDate = '2026-09-23'; // أربعاء
  const sunDate = '2026-09-20'; // أحد
  const holDate = '2026-10-19'; // إثنين داخل العطلة البينية الأولى

  // أ) يوم عطلة مسجل: منع صارم + اقتراح أول حصة صالحة بعد العطلة (الإثنين 2026-10-26 08:00 لمدة 1س)
  const holEval = evaluateSessionDate(st, cls.id, holDate, parseIsoDate(holDate));
  assert.equal(holEval.isBlocked, true, 'holiday date is strictly blocked');
  assert.equal(holEval.scheduleStatus, 'blocked_holiday');
  assert.equal(holEval.holidayConflict?.reason, 'holiday');
  assert.equal(holEval.holidayConflict?.label, 'العطلة البينية الأولى');
  assert.equal(isBlockedHolidayDate(st, holDate), true);
  assert.equal(holEval.nextValidSession?.date, '2026-10-26', 'suggests first valid Monday after holiday');
  assert.equal(holEval.nextValidSession?.startH, '08:00');
  assert.equal(holEval.nextValidSession?.durationHours, 1);

  // ب) يوم الأحد: منع صارم + اقتراح الإثنين الموالي
  const sunEval = evaluateSessionDate(st, cls.id, sunDate, parseIsoDate(sunDate));
  assert.equal(sunEval.isBlocked, true, 'Sunday is strictly blocked');
  assert.equal(sunEval.holidayConflict?.reason, 'sunday');
  assert.equal(getHolidayConflict(st, sunDate)?.reason, 'sunday');
  assert.equal(sunEval.nextValidSession?.date, monDate, 'suggests Monday after Sunday');
  assert.equal(sunEval.nextValidSession?.startH, '08:00');
  assert.equal(sunEval.nextValidSession?.durationHours, 1);

  // ج) يوم فيه حصتان في استعمال الزمن (الإثنين)
  const monEval = evaluateSessionDate(st, cls.id, monDate, parseIsoDate(monDate));
  assert.equal(monEval.isBlocked, false);
  assert.equal(monEval.scheduleStatus, 'multiple_slots');
  assert.equal(monEval.scheduledSlots.length, 2);
  assert.equal(monEval.defaultSlot?.startH, '08:00');
  assert.equal(monEval.defaultSlot?.durationHours, 1);
  assert.equal(monEval.totalScheduledHours, 2);

  // د) يوم فيه حصة واحدة في استعمال الزمن (الأربعاء)
  const wedEval = evaluateSessionDate(st, cls.id, wedDate, parseIsoDate(wedDate));
  assert.equal(wedEval.isBlocked, false);
  assert.equal(wedEval.scheduleStatus, 'single_slot');
  assert.equal(wedEval.scheduledSlots.length, 1);
  assert.equal(wedEval.defaultSlot?.startH, '10:00');
  assert.equal(wedEval.defaultSlot?.durationHours, 2);
  assert.equal(wedEval.totalScheduledHours, 2);

  // هـ) يوم غير مبرمج لهذا القسم وليس عطلة (الثلاثاء): ينبه ويقترح الأربعاء
  const tueEval = evaluateSessionDate(st, cls.id, tueDate, parseIsoDate(tueDate));
  assert.equal(tueEval.isBlocked, false);
  assert.equal(tueEval.scheduleStatus, 'unscheduled_day');
  assert.equal(tueEval.scheduledSlots.length, 0);
  assert.equal(tueEval.nextValidSession?.date, wedDate);
  assert.equal(tueEval.nextValidSession?.startH, '10:00');
  assert.equal(tueEval.nextValidSession?.durationHours, 2);

  // و) قسم بلا استعمال زمن مضبوط: يتخطى العطلة والأحد ويقترح أقرب يوم عمل آمن
  const noSlotsState = structuredClone(st);
  noSlotsState.config.classes[0].slots = [];
  const fallback = findNextValidClassSession(noSlotsState, cls.id, '2026-10-24');
  assert.equal(fallback?.date, '2026-10-26', 'skips holiday and Sunday when timetable is empty');
  assert.equal(fallback?.isFromTimetable, false);

  // ز) رصد المخالفات في البيانات القديمة دون حذفها + اقتراح موعد الترحيل الصالح
  const legacyState = structuredClone(st);
  const item0 = cur.items[0];
  legacyState.real[`${cls.id}|${item0.id}`] = { date: holDate, status: 'done' };
  legacyState.freeSessions = [
    { id: 'LEG_SUN', classId: cls.id, date: sunDate, kind: 'تمارين ودعم', duration: 1, title: 'دعم قديم في الأحد' },
  ];
  const violations = findLegacyHolidayViolations(legacyState, cur, cls.id);
  assert.equal(violations.length, 2, 'detects both legacy lesson and free session on holiday/Sunday');
  assert.equal(legacyState.real[`${cls.id}|${item0.id}`]?.date, holDate, 'does not auto-delete legacy lesson');
  assert.equal(legacyState.freeSessions.length, 1, 'does not auto-delete legacy free session');
  const sunV = violations.find((v) => v.kind === 'free')!;
  assert.equal(sunV.holiday.reason, 'sunday');
  assert.equal(sunV.nextValid?.date, monDate);
  const holV = violations.find((v) => v.kind === 'lesson')!;
  assert.equal(holV.holiday.reason, 'holiday');
  assert.equal(holV.nextValid?.date, '2026-10-26');
}

// 9. التحقق من الفروض المحروسة وحصص التصحيح + جدولة dsSchedule.ts
{
  const cur = getBuiltCurriculum(LEVEL);
  const st = structuredClone(base);
  st.config.holidays = [
    { from: '2026-10-18', to: '2026-10-25', label: 'العطلة البينية الأولى' },
    { from: '2026-11-06', to: '2026-11-06', label: 'ذكرى المسيرة الخضراء' },
  ];
  // القسم لديه الإثنين: حصة 1س (08:00) وحصة 2س (14:00)، والأربعاء: حصة 2س (10:00)
  st.config.classes[0].slots = [
    { d: 1, h: '08:00', dur: 1 },
    { d: 1, h: '14:00', dur: 2 },
    { d: 3, h: '10:00', dur: 2 },
  ];

  const monDate = '2026-09-21'; // إثنين (حصتان: 1س و 2س)
  const wedDate = '2026-09-23'; // أربعاء (حصة 2س)
  const sunDate = '2026-09-20'; // أحد
  const holDate = '2026-10-19'; // إثنين داخل العطلة البينية الأولى

  // أ) منع تسجيل فرض محروس في يوم عطلة أو يوم أحد + أولوية حصة الساعتين في الموعد المقترح
  const dsHol = evaluateEvalDate(st, cls.id, holDate, {
    role: 'exam',
    preferredDurationHours: 2,
    now: parseIsoDate(holDate),
  });
  assert.equal(dsHol.isBlocked, true, 'DS on holiday is strictly blocked');
  assert.equal(dsHol.isStrictlyBlocked, true);
  assert.equal(dsHol.holidayConflict?.reason, 'holiday');
  assert.equal(dsHol.suggestedValidSession?.date, '2026-10-26');
  assert.equal(dsHol.suggestedValidSession?.startH, '14:00', 'prioritizes 2h slot for 2h DS');
  assert.equal(dsHol.suggestedValidSession?.durationHours, 2);

  const dsSun = evaluateEvalDate(st, cls.id, sunDate, {
    role: 'exam',
    preferredDurationHours: 2,
    now: parseIsoDate(sunDate),
  });
  assert.equal(dsSun.isBlocked, true, 'DS on Sunday is strictly blocked');
  assert.equal(dsSun.isStrictlyBlocked, true);
  assert.equal(dsSun.holidayConflict?.reason, 'sunday');
  assert.equal(dsSun.suggestedValidSession?.date, monDate);
  assert.equal(dsSun.suggestedValidSession?.startH, '14:00');

  // ب) أولوية حصة الساعتين للفرض من ساعتين مقابل الحصة الأولى للتصحيح (1س) في نفس اليوم
  const monDs = evaluateEvalDate(st, cls.id, monDate, {
    role: 'exam',
    preferredDurationHours: 2,
    now: parseIsoDate(monDate),
  });
  assert.equal(monDs.isStrictlyBlocked, false);
  assert.equal(monDs.scheduleStatus, 'multiple_slots');
  assert.equal(monDs.preferredSlot?.startH, '14:00', '2h DS defaults to 2h slot on multi-slot day');
  assert.equal(monDs.preferredSlot?.durationHours, 2);

  const monCorr = evaluateEvalDate(st, cls.id, '2026-09-28', {
    role: 'correction',
    examDate: wedDate,
    preferredDurationHours: 1,
    now: parseIsoDate('2026-09-28'),
  });
  assert.equal(monCorr.isStrictlyBlocked, false);
  assert.equal(monCorr.preferredSlot?.startH, '08:00', '1h correction defaults to first slot');

  // ج) منع تسجيل حصة تصحيح في يوم عطلة أو قبل تاريخ الفرض أو في نفس يوم الفرض
  const corrHol = evaluateEvalDate(st, cls.id, holDate, {
    role: 'correction',
    examDate: '2026-10-12',
    preferredDurationHours: 1,
    now: parseIsoDate(holDate),
  });
  assert.equal(corrHol.isBlocked, true, 'correction on holiday is strictly blocked');
  assert.equal(corrHol.isStrictlyBlocked, true);
  assert.equal(corrHol.suggestedValidSession?.date, '2026-10-26');

  const corrBefore = evaluateEvalDate(st, cls.id, monDate, {
    role: 'correction',
    examDate: wedDate,
    preferredDurationHours: 1,
    now: parseIsoDate(monDate),
  });
  assert.equal(corrBefore.isBlocked, false);
  assert.equal(corrBefore.isChronologyInvalid, true, 'correction before exam is strictly blocked');
  assert.equal(corrBefore.isStrictlyBlocked, true);
  assert.ok(
    corrBefore.suggestedValidSession && corrBefore.suggestedValidSession.date > wedDate,
    'suggests valid correction slot strictly after exam date'
  );

  const corrSameDay = evaluateEvalDate(st, cls.id, wedDate, {
    role: 'correction',
    examDate: wedDate,
    preferredDurationHours: 1,
    now: parseIsoDate(wedDate),
  });
  assert.equal(corrSameDay.isChronologyInvalid, true, 'correction on same day as exam is blocked');
  assert.equal(corrSameDay.isStrictlyBlocked, true);
  assert.equal(corrSameDay.suggestedValidSession?.date, '2026-09-28');

  const nextCorrAfterHolExam = findNextValidCorrectionSession(st, cls.id, '2026-10-14');
  assert.ok(nextCorrAfterHolExam && !isBlockedHolidayDate(st, nextCorrAfterHolExam.date));
  assert.equal(nextCorrAfterHolExam?.date, '2026-10-26', 'correction search skips entire holiday week');

  // د) تخطي dsSchedule.ts لأيام العطل والأحد ومواءمته لاستعمال الزمن والتسلسل الزمني
  const schedState = structuredClone(st);
  schedState.ev = {};
  const rows = buildDsScheduleRows([{ state: schedState, curriculum: cur }], 'all');
  assert.ok(rows.length > 0, 'dsSchedule generates DS rows');
  const prevDsByClass = new Map<string, string>();
  for (const row of rows) {
    const rowCls = schedState.config.classes.find((c) => c.id === row.classId)!;
    const classWeekdays = new Set(rowCls.slots.map((s) => s.d));
    assert.ok(row.plannedDate, `${row.classId} ${row.evalId} has planned date`);
    assert.equal(isBlockedHolidayDate(schedState, row.plannedDate), false, `${row.evalId} exam skips holidays/Sundays`);
    if (classWeekdays.size > 0) {
      assert.ok(classWeekdays.has(parseIsoDate(row.plannedDate).getDay()), `${row.evalId} exam matches class timetable`);
      assert.ok(row.plannedSlotStart, `${row.evalId} exam has matched timetable slot`);
    }

    assert.ok(row.correctionDate, `${row.classId} ${row.evalId} has correction date`);
    assert.equal(isBlockedHolidayDate(schedState, row.correctionDate), false, `${row.evalId} correction skips holidays/Sundays`);
    if (classWeekdays.size > 0) {
      assert.ok(classWeekdays.has(parseIsoDate(row.correctionDate).getDay()), `${row.evalId} correction matches class timetable`);
    }
    assert.ok(row.correctionDate > row.plannedDate, `${row.evalId} correction is strictly after exam`);
    const prevDs = prevDsByClass.get(row.classId);
    if (prevDs) {
      assert.ok(row.plannedDate > prevDs, `${row.evalId} occurs strictly after previous DS`);
    }
    prevDsByClass.set(row.classId, row.plannedDate);
  }

  // هـ) فرض منجز متأخر عن التوزيع: dsSchedule يضبط التصحيح التوقعي تلقائياً بعد تاريخ الفرض المسجل
  const lateExamState = structuredClone(st);
  const firstDs = cur.level.evals.find((e) => e.type === 'DS')!;
  lateExamState.ev[`${cls.id}|${firstDs.g}`] = { date: '2026-11-04', slotStart: '10:00', durationHours: 2 };
  const lateRows = buildDsScheduleRows([{ state: lateExamState, curriculum: cur }], 'all');
  const ds1Row = lateRows.find((r) => r.evalId === firstDs.id)!;
  assert.equal(ds1Row.plannedDate, '2026-11-04');
  assert.ok(ds1Row.correctionDate > '2026-11-04', 'suggested correction shifts after late actual exam');
  assert.equal(isBlockedHolidayDate(lateExamState, ds1Row.correctionDate), false);

  // و) رصد الفروض القديمة المتعارضة دون حذفها والحفاظ على التقرير المرفق + توافق الحفظ في storage
  const legacyEvalState = structuredClone(st);
  legacyEvalState.ev[`${cls.id}|${firstDs.g}`] = { date: holDate, slotStart: '14:00', durationHours: 2 };
  legacyEvalState.ev[`${cls.id}|${firstDs.c}`] = { date: '2026-10-12' }; // سابق لتاريخ الفرض
  legacyEvalState.ev[`__SHARED__|${firstDs.id}`] = {
    subjectRef: 'DS1_report.pdf',
    subjectPaper: {
      fileName: 'DS1_report.pdf',
      kind: 'text',
      pages: [],
      textContent: 'موضوع الفرض المحروس',
      includeInPrint: true,
      importedAt: '2026-10-01T00:00:00.000Z',
    },
  };
  const evalViolations = findLegacyEvalViolations(legacyEvalState, cur);
  assert.equal(evalViolations.length, 2, 'detects both holiday exam and chronology-invalid correction');
  assert.equal(legacyEvalState.ev[`${cls.id}|${firstDs.g}`]?.date, holDate, 'legacy exam not deleted');
  assert.equal(
    legacyEvalState.ev[`__SHARED__|${firstDs.id}`]?.subjectPaper?.fileName,
    'DS1_report.pdf',
    'attached exam paper remains intact'
  );

  // توافق الحفظ والتحميل للحقول الاختيارية الجديدة
  legacyEvalState.ev[`${cls.id}|${firstDs.g}`]!.outsideTimetable = true;
  assert.equal(saveSemesterState(legacyEvalState), true);
  const reloadedEval = loadSemesterState(LEVEL);
  assert.equal(reloadedEval.ev[`${cls.id}|${firstDs.g}`]?.slotStart, '14:00');
  assert.equal(reloadedEval.ev[`${cls.id}|${firstDs.g}`]?.durationHours, 2);
  assert.equal(reloadedEval.ev[`${cls.id}|${firstDs.g}`]?.outsideTimetable, true);
  assert.equal(
    reloadedEval.ev[`__SHARED__|${firstDs.id}`]?.subjectPaper?.fileName,
    'DS1_report.pdf'
  );
}

// 10. استبعاد يوم الأحد في sanitizeSlot و schedule.ts وحفظ slotStart في LessonLogEntry
{
  const s10 = createDefaultState(LEVEL);
  const rawWithSunday = {
    ...s10.config,
    classes: [
      {
        id: 'c_sun',
        nom: '2BAC-TEST',
        slots: [
          { d: 7, h: '09:00', dur: 2 },
          { d: 0, h: '10:00', dur: 1 },
          { d: 1, h: '08:00', dur: 2 },
        ],
      },
    ],
  };
  const cleanedCfg = sanitizeConfig(rawWithSunday, s10.config);
  assert.equal(cleanedCfg.classes[0].slots.length, 1, 'Sunday slots (0 and 7) rejected on sanitize');
  assert.equal(cleanedCfg.classes[0].slots[0].d, 1, 'valid Monday slot preserved without clamping 7->6');

  // حتى لو وُجدت حصة أحد محقونة برمجياً، لا تعيد دوال schedule.ts يوم الأحد
  const injectedSunday = structuredClone(base);
  injectedSunday.config.classes[0].slots.push({ d: 7, h: '10:00', dur: 1 });
  assert.equal(
    detectClassSessionsOnDate(injectedSunday, cls.id, '2026-10-04').length,
    0,
    'detectClassSessionsOnDate always returns empty on Sunday'
  );
  assert.equal(
    findDateForClassSlot(injectedSunday, cls.id, 7, '2026-10-05'),
    null,
    'findDateForClassSlot returns null for Sunday weekday'
  );
  assert.equal(
    findDateForClassSlot(injectedSunday, cls.id, 0, '2026-10-05'),
    null,
    'findDateForClassSlot returns null for weekday 0'
  );

  // عند تغطية كل الأسابيع بعطلة طويلة لا يُرجع findDateForClassSlot تاريخاً محظوراً
  const allHolidayState = structuredClone(base);
  allHolidayState.config.holidays = [
    { from: '2026-09-01', to: '2028-09-01', label: 'عطلة اختبار ممتدة' },
  ];
  assert.equal(
    findDateForClassSlot(allHolidayState, cls.id, 1, '2026-10-05'),
    null,
    'findDateForClassSlot never falls back to a holiday date'
  );
  const nextScheduled = findNextScheduledClassSession(base, cls.id, '2026-10-03');
  assert.ok(nextScheduled, 'finds next valid scheduled session after Saturday');
  assert.notEqual(
    parseIsoDate(nextScheduled.date).getDay(),
    0,
    'findNextScheduledClassSession skips Sunday'
  );

  // حفظ وتحميل slotStart في LessonLogEntry
  const slotLogState = structuredClone(base);
  slotLogState.real[`${cls.id}|L1.1`] = {
    date: '2026-10-05',
    status: 'done',
    sessionHours: 1,
    slotStart: '15:00',
  };
  assert.equal(saveSemesterState(slotLogState), true);
  const reloadedSlotLog = loadSemesterState(LEVEL);
  assert.equal(
    reloadedSlotLog.real[`${cls.id}|L1.1`]?.slotStart,
    '15:00',
    'LessonLogEntry.slotStart persists cleanly across save/load'
  );
}

console.log('DATA_TESTS_OK');
