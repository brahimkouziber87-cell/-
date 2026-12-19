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
  freeSessionDetail,
  getOfficialClassDateHours,
  isoDate,
  parseIsoDate,
  prepareClonedFreeSessions,
} = await import('../src/utils/schedule');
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

console.log('DATA_TESTS_OK');
