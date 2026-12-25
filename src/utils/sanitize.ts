/**
 * تنقية المعطيات القادمة من خارج التطبيق (نسخة JSON احتياطية، أرشيف، نقطة أمان، أو localStorage قديم).
 * الهدف: ملف تالف أو معدَّل لا يُعطِّل التطبيق ولا يُدخل قيما خطيرة:
 *  - مفاتيح __proto__ / constructor / prototype تُحذف (تلويث النموذج الأولي).
 *  - كل حقل يُعرض كنص يبقى نصا، وكل رقم يبقى رقما محدودا.
 *  - الصور (شعار المؤسسة، صفحات الفروض) لا تقبل إلا data:image/... (لا روابط خارجية تُحمَّل دون علم الأستاذ).
 */
import type {
  AbsenceRecord,
  AppConfig,
  ChapterRaw,
  ClassConfig,
  DiagMastery,
  EvalAbsentStudent,
  EvalPaperAttachment,
  EvalRecord,
  FreeSessionEntry,
  LostSessionReason,
  HolidayItem,
  LessonLogEntry,
  LessonPrepSheetData,
  MeetingRecord,
  SemesterState,
  StudentRecord,
  TimeSlot,
} from '../types';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DEPTH = 14;

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** نسخة عميقة من معطيات JSON دون المفاتيح الخطيرة ودون تعشيش مفرط */
export function cleanJson(v: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return undefined;
  if (Array.isArray(v)) return v.map((x) => cleanJson(x, depth + 1)).filter((x) => x !== undefined);
  if (isPlainObject(v)) {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      const c = cleanJson(val, depth + 1);
      if (c !== undefined) out[k] = c;
    }
    return out;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string' || typeof v === 'boolean' || v === null) return v;
  return undefined;
}

const str = (v: unknown, fallback = ''): string =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : fallback;
const optStr = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const num = (v: unknown, fallback: number, min = -Infinity, max = Infinity): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
/** رقم محدود أو '' (خانة فارغة) */
const numOrEmpty = (v: unknown, min = -Infinity, max = Infinity): number | '' => {
  if (v === '' || v === null || v === undefined) return '';
  const n = num(v, NaN, min, max);
  return Number.isFinite(n) ? n : '';
};
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isoDate = (v: unknown, fallback = ''): string => (typeof v === 'string' && ISO_DATE.test(v) ? v : fallback);
const optIsoDate = (v: unknown): string | undefined => (typeof v === 'string' && ISO_DATE.test(v) ? v : undefined);
const strArray = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const objects = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(isPlainObject) : []);
let idSeq = 0;
const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${(idSeq++).toString(36)}`;

/** صورة مضمَّنة آمنة فقط: لا روابط http(s) ولا javascript: */
const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/;
export const isSafeImageSrc = (v: unknown): v is string => typeof v === 'string' && SAFE_IMAGE_DATA_URL.test(v);

function sanitizeSlot(raw: Record<string, unknown>): TimeSlot | null {
  const rawD =
    typeof raw.d === 'number'
      ? raw.d
      : typeof raw.d === 'string' && raw.d.trim() !== ''
        ? Number(raw.d)
        : NaN;
  const d = Number.isInteger(rawD) && rawD >= 1 && rawD <= 6 ? rawD : NaN;
  const h = typeof raw.h === 'string' && /^\d{1,2}:\d{2}$/.test(raw.h) ? raw.h : null;
  if (!Number.isInteger(d) || !h) return null;
  return { d, h, dur: Math.round(num(raw.dur, 1, 1, 4)) };
}

function sanitizeClasses(v: unknown): ClassConfig[] {
  const seen = new Set<string>();
  return objects(v)
    .map((c) => {
      let id = str(c.id).trim() || newId('c');
      while (seen.has(id)) id = newId('c');
      seen.add(id);
      const g = numOrEmpty(c.g, 0, 200);
      const f = numOrEmpty(c.f, 0, 200);
      return {
        id,
        nom: str(c.nom, id),
        ...(c.g !== undefined ? { g } : {}),
        ...(c.f !== undefined ? { f } : {}),
        slots: objects(c.slots)
          .map(sanitizeSlot)
          .filter((s): s is TimeSlot => s !== null),
      };
    })
    .slice(0, 40);
}

const sanitizeHolidays = (v: unknown): HolidayItem[] =>
  objects(v)
    .map((h) => ({ from: isoDate(h.from), to: isoDate(h.to), label: str(h.label) }))
    .filter((h) => h.from && h.to)
    .sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));

export function sanitizeConfig(raw: unknown, def: AppConfig): AppConfig {
  const r = isPlainObject(raw) ? raw : {};
  const out = { ...def } as AppConfig & Record<string, unknown>;
  // الحقول البسيطة: تُقبل القيمة فقط إذا كانت من نوع القيمة الافتراضية
  (Object.keys(def) as Array<keyof AppConfig>).forEach((k) => {
    const dv = def[k];
    const rv = r[k as string];
    if (rv === undefined) return;
    if (typeof dv === 'string' && typeof rv === 'string') (out as Record<string, unknown>)[k] = rv;
    else if (typeof dv === 'number' && typeof rv === 'number' && Number.isFinite(rv)) (out as Record<string, unknown>)[k] = rv;
    else if (typeof dv === 'boolean' && typeof rv === 'boolean') (out as Record<string, unknown>)[k] = rv;
  });
  out.week1 = isoDate(r.week1, def.week1);
  out.scheduleSystem =
    r.scheduleSystem === 'standard' || r.scheduleSystem === 'continuous' || r.scheduleSystem === 'custom'
      ? r.scheduleSystem
      : def.scheduleSystem;
  if (typeof r.printPersonalData === 'boolean') out.printPersonalData = r.printPersonalData;
  if (typeof r.onboardingCompleted === 'boolean') out.onboardingCompleted = r.onboardingCompleted;
  if (typeof r.preferredTextbook === 'string') {
    const tb = r.preferredTextbook.trim();
    if (tb) out.preferredTextbook = tb;
    else delete out.preferredTextbook;
  }
  // الشعار: صورة مضمَّنة، أو NONE (بدون شعار)
  if (r.customLogo === 'NONE' || isSafeImageSrc(r.customLogo)) out.customLogo = r.customLogo as string;
  else delete out.customLogo;
  const classes = sanitizeClasses(r.classes);
  out.classes = classes.length > 0 ? classes : def.classes;
  out.holidays = Array.isArray(r.holidays) ? sanitizeHolidays(r.holidays) : def.holidays;
  return out;
}

function sanitizeLog(v: Record<string, unknown>): LessonLogEntry {
  const e: LessonLogEntry = {};
  const date = optIsoDate(v.date);
  if (date) e.date = date;
  if (v.status === 'done' || v.status === 'in_progress') e.status = v.status;
  if (v.actualHours !== undefined) {
    const h = num(v.actualHours, NaN, 0, 12);
    if (Number.isFinite(h)) e.actualHours = h;
  }
  if (v.sessionHours !== undefined) {
    const sh = num(v.sessionHours, NaN, 0, 12);
    if (Number.isFinite(sh) && sh > 0) e.sessionHours = sh;
  }
  if (typeof v.slotStart === 'string' && /^\d{1,2}:\d{2}$/.test(v.slotStart)) {
    e.slotStart = v.slotStart;
  }
  const note = optStr(v.note);
  if (note !== undefined) e.note = note;
  const hw = optStr(v.homework);
  if (hw !== undefined) e.homework = hw;
  return e;
}

function sanitizePaper(v: unknown): EvalPaperAttachment | undefined {
  if (!isPlainObject(v)) return undefined;
  const kind = v.kind === 'image' || v.kind === 'pdf' || v.kind === 'text' ? v.kind : 'text';
  const pages = strArray(v.pages).filter(isSafeImageSrc);
  const stored = num(v.storedPages, NaN, 0, 500);
  return {
    fileName: str(v.fileName, 'document'),
    kind,
    pages,
    ...(Number.isInteger(stored) ? { storedPages: stored } : {}),
    ...(typeof v.textContent === 'string' ? { textContent: v.textContent } : {}),
    includeInPrint: v.includeInPrint !== false,
    importedAt: str(v.importedAt),
  };
}

const EV_DATE_FIELDS = ['date', 'notifyDate', 'adminDate', 'remediationDate', 'returnDate'] as const;
const EV_NUM_FIELDS = [
  'absentJustified',
  'absentUnjustified',
  'makeupCount',
  'dmNotSubmitted',
  'l1Pct',
  'l2Pct',
  'l3Pct',
  'coveragePct',
] as const;
const EV_STR_FIELDS = ['subjectRef', 'notes', 'remarks'] as const;

function sanitizeEval(v: Record<string, unknown>): EvalRecord {
  const e: EvalRecord = {};
  EV_DATE_FIELDS.forEach((k) => {
    const d = optIsoDate(v[k]);
    if (d) e[k] = d;
  });
  if (typeof v.slotStart === 'string' && /^\d{1,2}:\d{2}$/.test(v.slotStart)) {
    e.slotStart = v.slotStart;
  }
  if (v.durationHours !== undefined) {
    const dh = num(v.durationHours, NaN, 1, 6);
    if (Number.isFinite(dh)) e.durationHours = Math.round(dh);
  }
  if (typeof v.outsideTimetable === 'boolean') {
    e.outsideTimetable = v.outsideTimetable;
  }
  EV_NUM_FIELDS.forEach((k) => {
    if (v[k] !== undefined) e[k] = numOrEmpty(v[k], 0, 1000);
  });
  EV_STR_FIELDS.forEach((k) => {
    const s = optStr(v[k]);
    if (s !== undefined) e[k] = s;
  });
  if (isPlainObject(v.compPoints)) {
    e.compPoints = {};
    Object.entries(v.compPoints).forEach(([k, p]) => {
      e.compPoints![k] = numOrEmpty(p, 0, 100);
    });
  }
  if (isPlainObject(v.compExercises)) {
    e.compExercises = {};
    Object.entries(v.compExercises).forEach(([k, s]) => {
      if (typeof s === 'string') e.compExercises![k] = s;
    });
  }
  const paper = sanitizePaper(v.subjectPaper);
  if (paper) e.subjectPaper = paper;
  if (Array.isArray(v.exercises)) {
    e.exercises = objects(v.exercises).map((x, i) => ({
      ex: num(x.ex, i + 1, 0, 100),
      difficulties: str(x.difficulties),
      remediation: str(x.remediation),
    }));
  }
  if (Array.isArray(v.absentStudents)) {
    const seenAbsIds = new Set<string>();
    const cleanAbsent: EvalAbsentStudent[] = [];
    for (const x of objects(v.absentStudents).slice(0, 100)) {
      const fullName = str(x.fullName).trim();
      if (!fullName) continue;
      let studentId = str(x.studentId).trim() || newId('ab');
      if (seenAbsIds.has(studentId)) continue;
      seenAbsIds.add(studentId);
      const massarCode = optStr(x.massarCode)?.trim();
      const makeupDate = optIsoDate(x.makeupDate);
      cleanAbsent.push({
        studentId,
        fullName,
        ...(massarCode ? { massarCode } : {}),
        justified: Boolean(x.justified),
        ...(typeof x.makeupDone === 'boolean' ? { makeupDone: x.makeupDone } : {}),
        ...(makeupDate ? { makeupDate } : {}),
      });
    }
    if (cleanAbsent.length > 0) e.absentStudents = cleanAbsent;
  }
  return e;
}

function sanitizeRecord<T>(v: unknown, fn: (x: Record<string, unknown>) => T): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isPlainObject(v)) return out;
  Object.entries(v).forEach(([k, x]) => {
    if (isPlainObject(x)) out[k] = fn(x);
  });
  return out;
}

function sanitizeStudents(v: unknown): StudentRecord[] {
  const seen = new Set<string>();
  return objects(v).map((s) => {
    let id = str(s.id).trim() || newId('s');
    while (seen.has(id)) id = newId('s');
    seen.add(id);
    const grades: Record<string, number | ''> = {};
    if (isPlainObject(s.grades)) {
      Object.entries(s.grades).forEach(([k, g]) => {
        grades[k] = numOrEmpty(g, 0, 20);
      });
    }
    return {
      id,
      classId: str(s.classId),
      massarCode: str(s.massarCode),
      fullName: str(s.fullName),
      ...(typeof s.internalId === 'string' ? { internalId: s.internalId } : {}),
      ...(typeof s.birthDate === 'string' ? { birthDate: s.birthDate } : {}),
      grades,
      ...(typeof s.note === 'string' ? { note: s.note } : {}),
    };
  });
}

const FREE_KINDS: FreeSessionEntry['kind'][] = [
  'تمارين ودعم',
  'تحضير للوطني',
  'نشاط TICE',
  'تعويض حصة',
  'تغيب / تعليق',
];

export const LOST_REASONS: LostSessionReason[] = [
  'إضراب',
  'امتحان أو فرض موحد',
  'نشاط أو مجلس بالمؤسسة',
  'تغيب الأستاذ',
  'غياب جماعي للتلاميذ',
  'ظرف طارئ',
  'سبب آخر',
];

const sanitizeFreeSessions = (v: unknown): FreeSessionEntry[] =>
  objects(v)
    .map((f) => ({
      id: str(f.id) || newId('f'),
      classId: str(f.classId),
      date: isoDate(f.date),
      ...(typeof f.chapterId === 'string' ? { chapterId: f.chapterId } : {}),
      kind: FREE_KINDS.includes(f.kind as FreeSessionEntry['kind'])
        ? (f.kind as FreeSessionEntry['kind'])
        : FREE_KINDS[0],
      duration: num(f.duration, 1, 0, 8),
      title: str(f.title),
      ...(typeof f.homework === 'string' ? { homework: f.homework } : {}),
      ...(LOST_REASONS.includes(f.lostReason as LostSessionReason)
        ? { lostReason: f.lostReason as LostSessionReason }
        : {}),
      ...(typeof f.slotStart === 'string' && /^\d{1,2}:\d{2}$/.test(f.slotStart)
        ? { slotStart: f.slotStart }
        : {}),
      ...(typeof f.compensatesId === 'string' && f.compensatesId ? { compensatesId: f.compensatesId } : {}),
    }))
    .filter((f) => f.classId && f.date);

const sanitizeMeetings = (v: unknown): MeetingRecord[] =>
  objects(v).map((m) => ({
    id: str(m.id) || newId('m'),
    date: str(m.date),
    type: str(m.type),
    agenda: str(m.agenda),
    decisions: str(m.decisions),
  }));

const sanitizeAbsences = (v: unknown): AbsenceRecord[] =>
  objects(v).map((a) => ({
    id: str(a.id) || newId('a'),
    type: str(a.type),
    from: str(a.from),
    to: str(a.to),
    days: numOrEmpty(a.days, 0, 400),
    reference: str(a.reference),
  }));

/** دروس مخصصة: تُقبل فقط إذا كانت سليمة البنية كلها، وإلا يُعتمد المقرر الرسمي */
function sanitizeCustomChapters(v: unknown): ChapterRaw[] | undefined {
  if (!Array.isArray(v) || v.length === 0) return undefined;
  const chapters = objects(v);
  if (chapters.length !== v.length) return undefined;
  const ok = chapters.every(
    (c) =>
      typeof c.id === 'string' &&
      typeof c.ar === 'string' &&
      Array.isArray(c.sections) &&
      objects(c.sections).every((s) => Array.isArray(s.items) && objects(s.items).every((it) => typeof it.ar === 'string'))
  );
  if (!ok) return undefined;
  return chapters.map((c) => ({
    id: str(c.id),
    ar: str(c.ar),
    fr: str(c.fr),
    h: num(c.h, 1, 0, 200),
    w: str(c.w),
    capacities: strArray(c.capacities),
    capacitiesFR: strArray(c.capacitiesFR),
    sections: objects(c.sections).map((s) => ({
      ar: str(s.ar),
      fr: str(s.fr),
      items: objects(s.items).map((it) => ({
        ...(typeof it.id === 'string' ? { id: it.id } : {}),
        badge: str(it.badge, 'تطبيق') as ChapterRaw['sections'][number]['items'][number]['badge'],
        ar: str(it.ar),
        fr: str(it.fr),
        ...(it.weight !== undefined ? { weight: num(it.weight, 1, 0.1, 20) } : {}),
      })),
    })),
    ...(c.semester === 1 || c.semester === 2 ? { semester: c.semester } : {}),
  }));
}

function sanitizeLessonSheets(v: unknown): Record<string, LessonPrepSheetData> | undefined {
  if (!isPlainObject(v)) return undefined;
  const out: Record<string, LessonPrepSheetData> = {};
  Object.entries(v).forEach(([k, s]) => {
    if (!isPlainObject(s) || typeof s.chapterId !== 'string') return;
    out[k] = {
      chapterId: s.chapterId,
      sectionScope: str(s.sectionScope, 'ALL'),
      sheetNumber: str(s.sheetNumber),
      prepDate: str(s.prepDate),
      langVariant: s.langVariant === 'ar' || s.langVariant === 'biof' ? s.langVariant : 'bilingual',
      titleAR: str(s.titleAR),
      titleFR: str(s.titleFR),
      durationLabel: str(s.durationLabel),
      tools: str(s.tools),
      prerequisites: str(s.prerequisites),
      extensions: str(s.extensions),
      capacities: strArray(s.capacities),
      orientations: str(s.orientations),
      phases: objects(s.phases).map((p) => ({
        id: str(p.id) || newId('p'),
        phase: str(p.phase),
        content: str(p.content),
        teacherRole: str(p.teacherRole),
        studentRole: str(p.studentRole),
        durationMin: num(p.durationMin, 0, 0, 600),
        evalNotes: str(p.evalNotes),
      })),
      difficultiesRemediation: str(s.difficultiesRemediation),
      exercisesHomework: str(s.exercisesHomework),
    };
  });
  return out;
}

/** تنقية حالة مستوى كاملة؛ def هي الحالة الافتراضية للمستوى المستهدف */
export function sanitizeState(raw: unknown, def: SemesterState): SemesterState {
  const obj = cleanJson(raw);
  if (!isPlainObject(obj)) return def;
  const diag = isPlainObject(obj.diagnostic) ? obj.diagnostic : {};
  const strRecord = (v: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (isPlainObject(v)) Object.entries(v).forEach(([k, s]) => typeof s === 'string' && (out[k] = s));
    return out;
  };
  const grid: Record<string, DiagMastery> = {};
  if (isPlainObject(diag.grid)) {
    Object.entries(diag.grid).forEach(([k, val]) => {
      if (val === 'M' || val === 'P' || val === 'N') grid[k] = val;
    });
  }
  const customChapters = sanitizeCustomChapters(obj.customChapters);
  const lessonSheets = sanitizeLessonSheets(obj.lessonSheets);
  return {
    version: 2,
    levelKey: def.levelKey,
    config: sanitizeConfig(obj.config, def.config),
    real: sanitizeRecord(obj.real, sanitizeLog),
    freeSessions: sanitizeFreeSessions(obj.freeSessions),
    ev: sanitizeRecord(obj.ev, sanitizeEval),
    diagnostic: {
      dates: strRecord(diag.dates),
      notes: strRecord(diag.notes),
      tiers: sanitizeRecord(diag.tiers, (t) => ({
        mastered: numOrEmpty(t.mastered, 0, 200),
        developing: numOrEmpty(t.developing, 0, 200),
        struggling: numOrEmpty(t.struggling, 0, 200),
        plan: str(t.plan),
      })),
      ...(Object.keys(grid).length > 0 ? { grid } : {}),
    },
    students: sanitizeStudents(obj.students),
    meetings: Array.isArray(obj.meetings) ? sanitizeMeetings(obj.meetings) : def.meetings,
    absences: sanitizeAbsences(obj.absences),
    bilanSummary: str(obj.bilanSummary),
    ...(customChapters ? { customChapters } : {}),
    ...(lessonSheets ? { lessonSheets } : {}),
  };
}
