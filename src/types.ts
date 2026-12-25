export type LangMode = 'bilingual' | 'ar' | 'biof';

export type ItemBadge =
  | 'تذكير'
  | 'نشاط بنائي'
  | 'تعريف'
  | 'خاصية'
  | 'مبرهنة'
  | 'طريقة'
  | 'تطبيق'
  | 'TICE';

export type LogStatus = 'done' | 'in_progress';

export interface CurriculumItemRaw {
  id?: string; // Stable persistent ID so edits/reorders never shift progress logs
  badge: ItemBadge;
  ar: string;
  fr: string;
  weight?: number; // Relative didactic weight (default 1)
}

export interface CurriculumSectionRaw {
  ar: string;
  fr: string;
  items: CurriculumItemRaw[];
}

export interface ChapterRaw {
  id: string; // e.g. 'L1'
  ar: string;
  fr: string;
  h: number;
  w: string;
  capacities: string[];
  capacitiesFR: string[];
  sections: CurriculumSectionRaw[];
  /** الأسدس الذي يبدأ فيه الدرس في التوزيع الأصلي (الدفتر السنوي) */
  semester?: 1 | 2;
}

export interface EvalSpec {
  id: string; // 'DM1', 'DS1', etc.
  type: 'DM' | 'DS';
  n: number;
  g: string; // event key for giving/passing
  c: string; // event key for correction
  after: string; // chapter id
  ch: string;
  chFR: string;
  durationHours?: number; // Official duration (default: 2h for DS, 1h for DM correction)
  comp?: Array<[string, number]>;
  /** الأسدس الذي يُحتسب فيه الفرض في المراقبة المستمرة (المذكرة 142-08) */
  semester?: 1 | 2;
}

export interface DiagnosticItemRaw {
  id: string;
  badge: string;
  ar: string;
  fr: string;
}

export interface LevelCurriculum {
  key: string; // e.g., '2BSE_S1'
  legacyKey?: string; // e.g., 'cdt-2bacse-s1-v1'
  trackCode: string; // '2BSE', '2BSM', '1BSE', 'TCS', '2BECO'
  semester: 1 | 2;
  /** دفتر سنوي واحد يجمع الأسدسين: الدروس متصلة، والفروض موسومة بأسدسها */
  annual?: boolean;
  /** أول أسبوع من الأسدس الثاني في جدول الأسابيع السنوي */
  s2StartWeek?: number;
  name: string;
  nameFR: string;
  short: string;
  cover: string;
  coverFR: string;
  weeklyHours: number; // 7 for SM, 5 for SE/TCS/TCT, 4 for Eco, 2 for LSH
  coefficient?: number; // Official math coefficient
  dsCount?: number; // Official DS per semester (3 or 2); annual levels: whole year
  dsDurationHours?: number; // Official DS duration in hours (2 or 1)
  dmCount?: number; // Official DM per semester (3 or 2)
  file: string;
  defaultClasses: string[];
  diagnosticItems: DiagnosticItemRaw[];
  chapters: ChapterRaw[];
  weeks: Array<Array<[string, number]>>; // [event/chapter key, hours]
  evals: EvalSpec[];
}

export interface IndexedItem {
  id: string; // e.g. 'L1.3'
  ch: string; // 'L1'
  secIdx: number;
  badge: ItemBadge;
  ar: string;
  fr: string;
  weight: number;
  unit: number; // Planned hourly unit index
  hours: number; // Weighted hours within chapter
}

export interface IndexedChapter extends ChapterRaw {
  n: number;
  units: number[];
  items: IndexedItem[];
}

export interface TimeSlot {
  d: number; // 1=Mon ... 6=Sat
  h: string; // '08:00'
  dur: number; // 1, 2, 3
}

export interface ClassConfig {
  id: string;
  nom: string;
  g?: number | '';
  f?: number | '';
  slots: TimeSlot[];
}

export interface HolidayItem {
  from: string;
  to: string;
  label: string;
}

export interface LessonLogEntry {
  date?: string;
  status?: LogStatus;
  actualHours?: number;
  sessionHours?: number;
  /** بداية الحصة المختارة من استعمال الزمن (اختياري، متوافق مع البيانات القديمة) */
  slotStart?: string;
  note?: string; // Exercises done in class
  homework?: string; // Homework for next session
}

/** سبب الحصة الضائعة («تغيب / تعليق») — قائمة ثابتة لجدول الساعات الضائعة الذي يطلبه المفتش */
export type LostSessionReason =
  | 'إضراب'
  | 'امتحان أو فرض موحد'
  | 'نشاط أو مجلس بالمؤسسة'
  | 'تغيب الأستاذ'
  | 'غياب جماعي للتلاميذ'
  | 'ظرف طارئ'
  | 'سبب آخر';

export interface FreeSessionEntry {
  id: string;
  classId: string;
  date: string;
  chapterId?: string;
  kind: 'تمارين ودعم' | 'تحضير للوطني' | 'نشاط TICE' | 'تعويض حصة' | 'تغيب / تعليق';
  duration: number;
  title: string;
  homework?: string;
  /** «تغيب / تعليق»: السبب (اختياري؛ المعطيات القديمة بلا سبب) */
  lostReason?: LostSessionReason;
  /**
   * «تغيب / تعليق»: بداية الحصة الضائعة وحدها (مثلا '08:00'). بدونها (المعطيات القديمة)
   * يُعدّ اليوم كله ضائعا لهذا القسم كما كان.
   */
  slotStart?: string;
  /** «تعويض حصة»: معرّف الحصة الضائعة التي تعوّضها */
  compensatesId?: string;
}

export type DiagMastery = 'M' | 'P' | 'N';

export interface DiagnosticRecord {
  dates: Record<string, string>; // key: `${classId}|${diagId}` -> date
  notes: Record<string, string>; // key: `${classId}|${diagId}` -> note
  tiers: Record<
    string,
    {
      mastered: number | '';
      developing: number | '';
      struggling: number | '';
      plan: string;
    }
  >; // key: classId
  grid?: Record<string, DiagMastery>; // key: `${studentId}|${diagId}` -> M/P/N
}

export interface ExerciseDiagnosis {
  ex: number;
  difficulties: string;
  remediation: string;
}

export interface EvalPaperAttachment {
  fileName: string;
  kind: 'image' | 'pdf' | 'text';
  pages: string[]; // Data URLs of imported/rendered exam pages (for PDF & images)
  /** عدد الصفحات المحفوظة في IndexedDB (تُنزع من JSON في localStorage) */
  storedPages?: number;
  textContent?: string; // Imported or pasted math/LaTeX/text content
  includeInPrint: boolean;
  importedAt: string;
}

export interface EvalAbsentStudent {
  studentId: string;
  fullName: string;
  massarCode?: string;
  justified: boolean;
  makeupDone?: boolean;
  makeupDate?: string;
}

export interface EvalRecord {
  date?: string; // for event keys like DS1, DS1c, DM1g, DM1c
  /** بداية الحصة المختارة من استعمال الزمن (اختياري، متوافق مع البيانات القديمة) */
  slotStart?: string;
  /** مدة الحصة بالساعات (اختياري، متوافق مع البيانات القديمة) */
  durationHours?: number;
  /** true عند تسجيل الفرض/التصحيح كحصة استثنائية خارج استعمال الزمن */
  outsideTimetable?: boolean;
  notifyDate?: string; // تاريخ إخبار التلاميذ
  adminDate?: string; // تاريخ تسليم النقط للإدارة
  remediationDate?: string; // تاريخ حصة الدعم
  returnDate?: string; // تاريخ إرجاع الأوراق للتلاميذ / التصحيح الجماعي في القسم (اختياري)
  absentJustified?: number | '';
  absentUnjustified?: number | '';
  makeupCount?: number | '';
  absentStudents?: EvalAbsentStudent[];
  dmNotSubmitted?: number | '';
  l1Pct?: number | '';
  l2Pct?: number | '';
  l3Pct?: number | '';
  coveragePct?: number | '';
  compPoints?: Record<string, number | ''>;
  compExercises?: Record<string, string>;
  subjectRef?: string; // File name or URL/reference for the exam paper & barème
  subjectPaper?: EvalPaperAttachment;
  notes?: string; // Raw pasted grades fallback
  remarks?: string;
  exercises?: ExerciseDiagnosis[];
}

export interface StudentRecord {
  id: string;
  classId: string;
  massarCode: string;
  fullName: string;
  internalId?: string;
  birthDate?: string;
  grades: Record<string, number | ''>; // keys: 'DM1','DS1','DM2','DS2','DM3','DS3','ACT' (الأنشطة المندمجة)
  note?: string;
}

export interface MeetingRecord {
  id: string;
  date: string;
  type: string;
  agenda: string;
  decisions: string;
}

export interface AbsenceRecord {
  id: string;
  type: string;
  from: string;
  to: string;
  days: number | '';
  reference: string;
}

export interface ProfProfile {
  prof: string;
  profFR: string;
  lycee: string;
  lyceeFR: string;
  direction: string;
  directionFR: string;
  academie: string;
  annee: string;
  ppr: string;
  cin: string;
  grade: string;
  centreFormation: string;
  dateNomination: string;
  phone: string;
  email: string;
  scheduleSystem: 'standard' | 'continuous' | 'custom';
  customLogo?: string; // Optional base64 data URL for custom school/teacher emblem
}

export interface AppConfig extends ProfProfile {
  week1: string;
  classes: ClassConfig[];
  holidays: HolidayItem[];
  /** طباعة رقم البطاقة الوطنية والهاتف والبريد في الدفتر (معطّل افتراضيا حماية للمعطيات الشخصية) */
  printPersonalData?: boolean;
  /** الكتاب المدرسي المعتمد من طرف الأستاذ لهذا المستوى (يعوّض المرجع المقترح في الجذاذات) */
  preferredTextbook?: string;
  /** هل أُكمل أو تُخطّي معالج الإعداد الأولي (حقل اختياري متوافق مع النسخ السابقة) */
  onboardingCompleted?: boolean;
  activitiesWeight: number; // % of الأنشطة المندمجة (default 0% = 100% DS per Note 142-08)
}

export interface LessonPrepPhaseRow {
  id: string;
  phase: string;
  content: string;
  teacherRole: string;
  studentRole: string;
  durationMin: number;
  evalNotes: string;
}

export interface LessonPrepSheetData {
  chapterId: string;
  sectionScope: string; // 'ALL' or String(secIdx)
  sheetNumber: string;
  prepDate: string;
  langVariant: LangMode;
  titleAR: string;
  titleFR: string;
  durationLabel: string;
  tools: string;
  prerequisites: string;
  extensions: string;
  capacities: string[];
  orientations: string;
  phases: LessonPrepPhaseRow[];
  difficultiesRemediation: string;
  exercisesHomework: string;
}

export interface SemesterState {
  version: number;
  levelKey: string;
  config: AppConfig;
  real: Record<string, LessonLogEntry>; // `${classId}|${itemId}`
  freeSessions: FreeSessionEntry[];
  ev: Record<string, EvalRecord>; // `${classId}|${eventOrEvalId}`
  diagnostic: DiagnosticRecord;
  students: StudentRecord[];
  meetings: MeetingRecord[];
  absences: AbsenceRecord[];
  bilanSummary: string;
  customChapters?: ChapterRaw[];
  lessonSheets?: Record<string, LessonPrepSheetData>;
}

export interface GradeStats {
  n: number;
  max: number;
  min: number;
  moy: number;
  succ: number;
  bins: number[];
}
