import {
  ANNUAL_SOURCES,
  CURRICULA,
  DEFAULT_LEVEL_KEY,
  SEMESTER_CURRICULA,
  SEMESTER_TO_ANNUAL,
  getBuiltCurriculum,
  resolveLevelKey,
  type BuiltCurriculum,
} from '../data/curricula';
import { mergeSemesterStates } from './annualMigration';
import { sanitizeState } from './sanitize';
import { clearSnapshotStore, getSnapshotText, putSnapshotText } from './snapshotStore';
import { isTabReadOnly } from './tabLock';
import type { AppConfig, HolidayItem, SemesterState } from '../types';
import {
  DAYS_AR,
  computeProgress,
  detectDaySessionsForState,
  doSlotsOverlap,
  getDefaultSlots,
  getLogEntry,
  sortHolidaysByDate,
  type DetectedClassSession,
} from './schedule';
import {
  clearPaperStore,
  hydratePaperPages,
  isPaperStoreReady,
  persistPaperPages,
  stripPaperPages,
} from './paperStore';

const STORAGE_PREFIX = 'cdt-math-v2:';
const ACTIVE_LEVEL_KEY = 'cdt-math-v2:active-level';
const HIDDEN_LEVELS_KEY = 'cdt-math-v2:hidden-levels';
const LANG_MODE_KEY = 'cdt-math-v2:lang-mode';
const LANG_BY_LEVEL_KEY = 'cdt-math-v2:lang-by-level';
const PRINT_OPTIONS_KEY = 'cdt-math-v2:print-options';
const UI_TYPOGRAPHY_KEY = 'cdt-math-v2:ui-typography';
const ONBOARDING_COMPLETED_KEY = 'cdt-math-v2:onboarding-completed';

export const DEFAULT_HOLIDAYS_S1: HolidayItem[] = [
  { from: '2026-10-18', to: '2026-10-25', label: 'العطلة البينية الأولى (تقديري)' },
  { from: '2026-11-06', to: '2026-11-06', label: 'ذكرى المسيرة الخضراء المظفرة' },
  { from: '2026-11-18', to: '2026-11-18', label: 'عيد الاستقلال المجيد' },
  { from: '2026-12-06', to: '2026-12-13', label: 'العطلة البينية الثانية (تقديري)' },
  { from: '2027-01-01', to: '2027-01-01', label: 'فاتح السنة الميلادية' },
  { from: '2027-01-11', to: '2027-01-11', label: 'ذكرى تقديم وثيقة الاستقلال' },
  { from: '2027-01-14', to: '2027-01-14', label: 'رأس السنة الأمازيغية' },
];

export const DEFAULT_HOLIDAYS_S2: HolidayItem[] = [
  { from: '2027-03-14', to: '2027-03-21', label: 'العطلة البينية الثالثة (تقديري)' },
  { from: '2027-05-01', to: '2027-05-01', label: 'عيد الشغل' },
  { from: '2027-05-02', to: '2027-05-09', label: 'العطلة البينية الرابعة (تقديري)' },
];

/** فترة الانتقال بين الأسدسين في الدفتر السنوي (الامتحانات الموحدة وتسليم النقط) — قابلة للتعديل */
export const DEFAULT_HOLIDAYS_BETWEEN: HolidayItem[] = [
  { from: '2027-01-18', to: '2027-01-31', label: 'نهاية الأسدس الأول: الامتحانات وتسليم النقط (تقديري، يبدأ الأسدس الثاني 2027-02-01)' },
];

/**
 * مستويات أسدسها الأول 17 أسبوعا (العلوم الرياضية: 4 فروض محروسة في الأسدس، المذكرة 142-08):
 * فترة انتقال أقصر حتى يبقى الأسبوع 17 قبلها ويبدأ الأسدس الثاني في 2027-02-01.
 */
export const DEFAULT_HOLIDAYS_BETWEEN_LONG_S1: HolidayItem[] = [
  { from: '2027-01-25', to: '2027-01-31', label: 'نهاية الأسدس الأول: الامتحانات وتسليم النقط (تقديري، يبدأ الأسدس الثاني 2027-02-01)' },
];

/** سنة بداية الموسم من نص مثل «2027 / 2028» */
export function seasonStartYear(annee: string | undefined): number | null {
  const m = (annee || '').match(/(20\d{2})/);
  return m ? Number(m[1]) : null;
}

/** يضيف أياما إلى تاريخ YYYY-MM-DD (بالتوقيت العالمي حتى لا يزيحه التوقيت الصيفي) */
function addDaysIso(d: string, days: number): string {
  const t = Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
  return new Date(t + days * 86400000).toISOString().slice(0, 10);
}

/**
 * العطل الافتراضية لموسم «annee»: نفس قائمة 2026/2027 مُزاحة بعدد السنوات.
 * الأعياد الوطنية بتاريخ ثابت تبقى في يومها؛ العطل البينية وفترة الانتقال «تقديرية» فتُزاح بأسابيع كاملة
 * (أقرب يوم من نفس أيام الأسبوع) حتى تبقى من الأحد إلى الأحد ويبدأ الأسدس الثاني يوم الاثنين.
 * يجب مطابقتها بعد ذلك مع المقرر الوزاري.
 * لا تشمل الأعياد الدينية (تواريخها متغيرة) كما في القائمة الأصلية.
 */
export function buildSeasonDefaultHolidays(
  annee: string | undefined,
  levelKey: string
): HolidayItem[] | null {
  const year = seasonStartYear(annee);
  if (!year) return null;
  const offset = year - 2026;
  const cur = CURRICULA[levelKey] || SEMESTER_CURRICULA[levelKey];
  const isIso = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const shift = (d: string) => (isIso(d) ? `${Number(d.slice(0, 4)) + offset}${d.slice(4)}` : d);
  // إزاحة بأسابيع كاملة: نفس يوم الأسبوع، أقرب ما يكون إلى التاريخ المزاح بالسنوات
  const weekShiftDays = (d: string) => {
    if (!isIso(d) || offset === 0) return 0;
    const diff =
      (Date.UTC(Number(d.slice(0, 4)) + offset, Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) -
        Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)))) /
      86400000;
    return Math.round(diff / 7) * 7;
  };
  const base = [
    ...DEFAULT_HOLIDAYS_S1,
    ...((cur?.s2StartWeek ?? 0) > 17 ? DEFAULT_HOLIDAYS_BETWEEN_LONG_S1 : DEFAULT_HOLIDAYS_BETWEEN),
    ...DEFAULT_HOLIDAYS_S2,
  ];
  return sortHolidaysByDate(
    base.map((h) => {
      if (!h.label.includes('تقديري')) {
        return { from: shift(h.from), to: shift(h.to), label: h.label };
      }
      // نفس الإزاحة لكل تواريخ العطلة (بدايتها ونهايتها وتاريخ بداية الأسدس في التسمية) فتبقى مدتها كما هي
      const days = weekShiftDays(h.from);
      const move = (d: string) => (isIso(d) ? addDaysIso(d, days) : d);
      return {
        from: move(h.from),
        to: move(h.to),
        label: h.label.replace(/\d{4}-\d{2}-\d{2}/g, (m) => move(m)),
      };
    })
  );
}

function readStoredLevel(key: string): SemesterState | null {
  try {
    let raw = localStorage.getItem(STORAGE_PREFIX + key);
    const legacy = (CURRICULA[key] || SEMESTER_CURRICULA[key])?.legacyKey;
    if (!raw && legacy) raw = localStorage.getItem(legacy);
    if (!raw) return null;
    return hydratePaperPages(normalizeState(JSON.parse(raw), key), key);
  } catch {
    return null;
  }
}

/**
 * يبني الدفتر السنوي من معطيات الأسدسين المحفوظة بالنظام القديم (دون حذفها) ويحفظه.
 * يعيد null إن لم توجد معطيات قديمة لهذا المستوى.
 */
function migrateSemestersToAnnual(annualKey: string): SemesterState | null {
  const src = ANNUAL_SOURCES[annualKey];
  if (!src) return null;
  const annualCur = CURRICULA[annualKey];
  const betweenHolidays =
    (annualCur?.s2StartWeek ?? 0) > 17
      ? DEFAULT_HOLIDAYS_BETWEEN_LONG_S1
      : DEFAULT_HOLIDAYS_BETWEEN;
  const merged = mergeSemesterStates(annualKey, readStoredLevel(src.s1), readStoredLevel(src.s2), {
    s1Chapters: SEMESTER_CURRICULA[src.s1]?.chapters ?? [],
    s2Chapters: SEMESTER_CURRICULA[src.s2]?.chapters ?? [],
    defaultWeek1: '2026-09-14',
    s1DefaultHolidays: DEFAULT_HOLIDAYS_S1,
    betweenHolidays,
  });
  if (!merged) return null;
  const st = normalizeState(merged, annualKey);
  saveSemesterState(st);
  return st;
}

function hasStoredSemesterData(annualKey: string): boolean {
  const src = ANNUAL_SOURCES[annualKey];
  if (!src) return false;
  try {
    return [src.s1, src.s2].some((k) => {
      if (localStorage.getItem(STORAGE_PREFIX + k)) return true;
      const legacy = SEMESTER_CURRICULA[k]?.legacyKey;
      return Boolean(legacy && localStorage.getItem(legacy));
    });
  } catch {
    return false;
  }
}

export function createDefaultState(levelKey: string): SemesterState {
  const cur = CURRICULA[levelKey] || SEMESTER_CURRICULA[levelKey] || CURRICULA[DEFAULT_LEVEL_KEY];

  const baseConfig: AppConfig = {
    prof: '',
    profFR: '',
    lycee: '',
    lyceeFR: '',
    academie: '',
    direction: '',
    directionFR: '',
    annee: '2026 / 2027',
    ppr: '',
    cin: '',
    grade: 'أستاذ التعليم الثانوي التأهيلي',
    centreFormation: '',
    dateNomination: '',
    phone: '',
    email: '',
    scheduleSystem: 'standard',
    week1: '2026-09-14',
    activitiesWeight: 0,
    classes: cur.defaultClasses.map((nom, idx) => ({
      id: idx === 0 ? 'A' : 'B',
      nom,
      g: '',
      f: '',
      slots: getDefaultSlots(cur.weeklyHours, idx),
    })),
    // السنة الدراسية كاملة: عطل الأسدس الأول، فترة الانتقال، ثم عطل الأسدس الثاني مرتبة حسب التاريخ
    holidays: sortHolidaysByDate(
      [
        ...DEFAULT_HOLIDAYS_S1,
        ...((cur.s2StartWeek ?? 0) > 17 ? DEFAULT_HOLIDAYS_BETWEEN_LONG_S1 : DEFAULT_HOLIDAYS_BETWEEN),
        ...DEFAULT_HOLIDAYS_S2,
      ].map((h) => ({ ...h }))
    ),
  };

  return {
    version: 2,
    levelKey: cur.key,
    config: baseConfig,
    real: {},
    freeSessions: [],
    ev: {},
    diagnostic: {
      dates: {},
      notes: {},
      tiers: {},
    },
    students: [],
    meetings: [
      { id: 'M1', date: '', type: 'المجلس التعليمي لمادة الرياضيات', agenda: '', decisions: '' },
      { id: 'M2', date: '', type: `مجلس القسم (${cur.defaultClasses[0]})`, agenda: '', decisions: '' },
      { id: 'M3', date: '', type: 'لقاء تربوي / زيارة السيد المفتش', agenda: '', decisions: '' },
    ],
    absences: [],
    bilanSummary: '',
  };
}

/**
 * Normalizes any loaded or imported JSON (including legacy v1 standalone HTML exports)
 * into a full v2 SemesterState.
 */
/**
 * يحوّل معطيات محفوظة أو مستوردة إلى حالة سليمة للمستوى المستهدف: كل حقل يُفحص نوعه
 * (انظر utils/sanitize.ts)، فملف تالف أو معدَّل لا يُعطِّل التطبيق.
 */
export function normalizeState(raw: unknown, targetLevelKey: string): SemesterState {
  const st = sanitizeState(raw, createDefaultState(targetLevelKey));
  // المذكرة 142-08: المراقبة المستمرة = معدل الفروض المحروسة وحدها (لا وزن للأنشطة)
  st.config.activitiesWeight = 0;
  return st;
}

const SHARED_PROFILE_FIELDS: Array<keyof AppConfig> = [
  'prof',
  'profFR',
  'lycee',
  'lyceeFR',
  'academie',
  'direction',
  'directionFR',
  'annee',
  'ppr',
  'cin',
  'grade',
  'centreFormation',
  'dateNomination',
  'phone',
  'email',
  'scheduleSystem',
  'printPersonalData',
  'onboardingCompleted',
  'customLogo',
];

export function loadSemesterState(levelKey: string): SemesterState {
  // الدفتر السنوي: أول فتح يرحّل معطيات الأسدسين القديمة إن وجدت
  if (ANNUAL_SOURCES[levelKey]) {
    try {
      if (!localStorage.getItem(STORAGE_PREFIX + levelKey) && hasStoredSemesterData(levelKey)) {
        const migrated = migrateSemestersToAnnual(levelKey);
        if (migrated) return migrated;
      }
    } catch {
      // ignore
    }
  }
  try {
    const saved = localStorage.getItem(STORAGE_PREFIX + levelKey);
    if (saved) {
      return hydratePaperPages(normalizeState(JSON.parse(saved), levelKey), levelKey);
    }
    // Check legacy v1 localStorage key if present
    const cur = CURRICULA[levelKey];
    if (cur?.legacyKey) {
      const legacy = localStorage.getItem(cur.legacyKey);
      if (legacy) {
        return normalizeState(JSON.parse(legacy), levelKey);
      }
    }
  } catch {
    // ignore storage read error
  }

  // Inherit teacher/school profile from any configured level,
  // and reuse classes ONLY from another semester of the exact same track.
  const fresh = createDefaultState(levelKey);
  const targetTrack = CURRICULA[levelKey]?.trackCode;
  const lookup = (k: string) => CURRICULA[k] || SEMESTER_CURRICULA[k];
  try {
    let copiedProfile = false;
    let copiedSameTrackClasses = false;
    for (const k of [...Object.keys(CURRICULA), ...Object.keys(SEMESTER_CURRICULA)]) {
      if (k === levelKey) continue;
      const otherRaw = localStorage.getItem(STORAGE_PREFIX + k);
      if (!otherRaw) continue;
      // منقّاة: لا تُنسخ إلى المستوى الجديد إلا قيم سليمة النوع
      const other = normalizeState(JSON.parse(otherRaw), k);

      if (!copiedProfile) {
        SHARED_PROFILE_FIELDS.forEach((field) => {
          const val = other.config[field];
          if (val !== undefined && val !== '') {
            (fresh.config as unknown as Record<string, unknown>)[field] = val;
          }
        });
        copiedProfile = true;
      }

      if (
        !copiedSameTrackClasses &&
        targetTrack &&
        lookup(k)?.trackCode === targetTrack &&
        Array.isArray(other.config.classes) &&
        other.config.classes.length > 0
      ) {
        fresh.config.classes = other.config.classes.map((c) => ({
          ...c,
          slots: Array.isArray(c.slots) ? c.slots.map((s) => ({ ...s })) : [],
        }));
        copiedSameTrackClasses = true;
      }

      if (copiedProfile && copiedSameTrackClasses) break;
    }
  } catch {
    // ignore
  }
  return fresh;
}

export function saveSemesterState(state: SemesterState): boolean {
  try {
    // صفحات أوراق الفروض تُحفظ في IndexedDB (paperStore) ولا تُثقل localStorage
    localStorage.setItem(
      STORAGE_PREFIX + state.levelKey,
      JSON.stringify(stripPaperPages(state, state.levelKey))
    );
    return true;
  } catch {
    return false;
  }
}

export function loadHiddenLevelKeys(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_LEVELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const strs = parsed.filter((k): k is string => typeof k === 'string');
    const hiddenSet = new Set(strs);
    // مستوى سنوي مخفي إن أُخفي هو نفسه، أو أُخفي أسدساه معا في النظام القديم
    const valid = Array.from(
      new Set(
        strs
          .map((k) => resolveLevelKey(k))
          .filter((k): k is string => Boolean(k))
          .filter((k) => {
            const src = ANNUAL_SOURCES[k];
            return !src || hiddenSet.has(k) || (hiddenSet.has(src.s1) && hiddenSet.has(src.s2));
          })
      )
    );
    const allKeys = Object.keys(CURRICULA);
    if (valid.length >= allKeys.length) {
      return valid.filter((k) => k !== (allKeys[0] || DEFAULT_LEVEL_KEY));
    }
    return valid;
  } catch {
    return [];
  }
}

function saveHiddenLevelKeys(keys: string[]): string[] {
  const allKeys = Object.keys(CURRICULA);
  const uniqueValid = Array.from(
    new Set(keys.filter((k) => Boolean(CURRICULA[k])))
  );
  // Guarantee at least 1 level stays visible
  const safeHidden =
    uniqueValid.length >= allKeys.length
      ? uniqueValid.filter((k) => k !== (allKeys[0] || DEFAULT_LEVEL_KEY))
      : uniqueValid;
  try {
    localStorage.setItem(HIDDEN_LEVELS_KEY, JSON.stringify(safeHidden));
  } catch {
    // ignore
  }
  return safeHidden;
}

export function restoreHiddenLevelKeys(keysToRestore: string[]): string[] {
  const restoreSet = new Set(keysToRestore);
  const current = loadHiddenLevelKeys();
  return saveHiddenLevelKeys(current.filter((k) => !restoreSet.has(k)));
}

export function hasSavedLevelData(levelKey: string): boolean {
  try {
    if (localStorage.getItem(STORAGE_PREFIX + levelKey)) return true;
    if (hasStoredSemesterData(levelKey)) return true;
    const cur = CURRICULA[levelKey];
    if (cur?.legacyKey && localStorage.getItem(cur.legacyKey)) return true;
  } catch {
    // ignore
  }
  return false;
}

export function loadActiveLevelKey(): string {
  const hidden = new Set(loadHiddenLevelKeys());
  try {
    const k = resolveLevelKey(localStorage.getItem(ACTIVE_LEVEL_KEY));
    if (k && CURRICULA[k] && !hidden.has(k)) return k;
  } catch {
    // ignore
  }
  const visibleSaved = Object.keys(CURRICULA).find(
    (k) => !hidden.has(k) && hasSavedLevelData(k)
  );
  if (visibleSaved) return visibleSaved;
  const firstVisible = Object.keys(CURRICULA).find((k) => !hidden.has(k));
  return firstVisible || DEFAULT_LEVEL_KEY;
}

export function saveActiveLevelKey(key: string): void {
  try {
    localStorage.setItem(ACTIVE_LEVEL_KEY, key);
  } catch {
    // ignore
  }
}

export function loadLangMode(): 'bilingual' | 'ar' | 'biof' {
  try {
    const v = localStorage.getItem(LANG_MODE_KEY);
    if (v === 'bilingual' || v === 'ar' || v === 'biof') return v;
  } catch {
    // ignore
  }
  return 'bilingual';
}

export function saveLangMode(mode: 'bilingual' | 'ar' | 'biof'): void {
  try {
    localStorage.setItem(LANG_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadLevelLangMode(levelKey: string): 'bilingual' | 'ar' | 'biof' | null {
  try {
    const raw = localStorage.getItem(LANG_BY_LEVEL_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, unknown>;
    const v = Object.hasOwn(map, levelKey) ? map[levelKey] : null;
    if (v === 'bilingual' || v === 'ar' || v === 'biof') return v;
  } catch {
    // ignore
  }
  return null;
}

export function saveLevelLangMode(levelKey: string, mode: 'bilingual' | 'ar' | 'biof'): void {
  try {
    const raw = localStorage.getItem(LANG_BY_LEVEL_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[levelKey] = mode;
    localStorage.setItem(LANG_BY_LEVEL_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export type UiFontFamily = 'ibm_plex' | 'amiri';
export type UiFontSize = 'sm' | 'md' | 'lg';
export type SidebarColorTheme =
  | 'teal_light'
  | 'royal_navy'
  | 'warm_sand'
  | 'emerald_dark'
  | 'slate_dark'
  | 'indigo_dusk';

export interface UiTypographyPrefs {
  fontFamily: UiFontFamily;
  fontSize: UiFontSize;
  sidebarTheme: SidebarColorTheme;
}

export const DEFAULT_UI_TYPOGRAPHY: UiTypographyPrefs = {
  fontFamily: 'ibm_plex',
  fontSize: 'md',
  sidebarTheme: 'teal_light',
};

const VALID_SIDEBAR_THEMES: ReadonlySet<SidebarColorTheme> = new Set([
  'teal_light',
  'royal_navy',
  'warm_sand',
  'emerald_dark',
  'slate_dark',
  'indigo_dusk',
]);

export function loadUiTypography(): UiTypographyPrefs {
  try {
    const raw = localStorage.getItem(UI_TYPOGRAPHY_KEY);
    if (!raw) return DEFAULT_UI_TYPOGRAPHY;
    const parsed = JSON.parse(raw) as Partial<UiTypographyPrefs>;
    const validFont =
      parsed.fontFamily === 'ibm_plex' || parsed.fontFamily === 'amiri'
        ? parsed.fontFamily
        : DEFAULT_UI_TYPOGRAPHY.fontFamily;
    const validSize =
      parsed.fontSize === 'sm' || parsed.fontSize === 'md' || parsed.fontSize === 'lg'
        ? parsed.fontSize
        : DEFAULT_UI_TYPOGRAPHY.fontSize;
    const validTheme =
      parsed.sidebarTheme && VALID_SIDEBAR_THEMES.has(parsed.sidebarTheme)
        ? parsed.sidebarTheme
        : DEFAULT_UI_TYPOGRAPHY.sidebarTheme;
    return { fontFamily: validFont, fontSize: validSize, sidebarTheme: validTheme };
  } catch {
    return DEFAULT_UI_TYPOGRAPHY;
  }
}

export function saveUiTypography(prefs: UiTypographyPrefs): void {
  try {
    localStorage.setItem(UI_TYPOGRAPHY_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadSavedPrintOptions<T extends object>(fallback: T): T {
  try {
    const raw = localStorage.getItem(PRINT_OPTIONS_KEY);
    if (!raw) return fallback;
    const stored: unknown = JSON.parse(raw);
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return fallback;
    // لا تُقبل إلا الخيارات المعروفة وبنفس نوع القيمة الافتراضية
    const fb = fallback as unknown as Record<string, unknown>;
    const parsed = Object.fromEntries(
      Object.entries(stored as Record<string, unknown>).filter(
        ([k, v]) => k in fb && k !== '__proto__' && typeof v === typeof fb[k]
      )
    ) as Partial<T> & { sections?: Record<string, boolean> };
    const fallbackSections = (fallback as unknown as { sections?: Record<string, boolean> })
      .sections;
    return {
      ...fallback,
      ...parsed,
      ...(fallbackSections
        ? {
            sections: {
              ...fallbackSections,
              ...Object.fromEntries(
                Object.entries(parsed.sections ?? {}).filter(
                  ([k, v]) => k in fallbackSections && typeof v === 'boolean'
                )
              ),
            },
          }
        : {}),
    };
  } catch {
    return fallback;
  }
}

export function savePrintOptions(options: unknown): void {
  try {
    localStorage.setItem(PRINT_OPTIONS_KEY, JSON.stringify(options));
  } catch {
    // ignore
  }
}

export function getSavedLevelKeys(alwaysIncludeKey?: string): string[] {
  const hidden = new Set(loadHiddenLevelKeys());
  const found: string[] = [];
  for (const key of Object.keys(CURRICULA)) {
    if (hidden.has(key) && key !== alwaysIncludeKey) continue;
    try {
      if (hasSavedLevelData(key)) found.push(key);
    } catch {
      // ignore
    }
  }
  if (alwaysIncludeKey && CURRICULA[alwaysIncludeKey] && !found.includes(alwaysIncludeKey)) {
    found.unshift(alwaysIncludeKey);
  }
  return found;
}

export function deleteLevelFromWorkspace(
  levelKeysToDelete: string[],
  hideFromSidebar = true,
  /** أنشأ المستدعي نقطة الأمان مسبقا (ensureSafetySnapshot) */
  snapshotTaken = false
): { deletedCount: number; hiddenKeys: string[]; nextActiveKey: string } {
  const validTargets = Array.from(
    new Set(levelKeysToDelete.filter((k) => Boolean(CURRICULA[k])))
  );
  if (validTargets.length === 0) {
    return {
      deletedCount: 0,
      hiddenKeys: loadHiddenLevelKeys(),
      nextActiveKey: loadActiveLevelKey(),
    };
  }

  // Create automatic safety snapshot before deleting any saved level data
  const labels = validTargets
    .map((k) => CURRICULA[k]?.short)
    .filter(Boolean)
    .slice(0, 3)
    .join('، ');
  if (!snapshotTaken) {
    createSafetySnapshot(`قبل حذف المستوى (${labels || validTargets[0]})`, validTargets[0]);
  }

  let deletedCount = 0;
  validTargets.forEach((key) => {
    try {
      if (localStorage.getItem(STORAGE_PREFIX + key) !== null) {
        deletedCount++;
      }
      localStorage.removeItem(STORAGE_PREFIX + key);
      const legacyKey = CURRICULA[key]?.legacyKey;
      if (legacyKey) {
        localStorage.removeItem(legacyKey);
      }
      // معطيات الأسدسين القديمة لهذا المستوى (وإلا أُعيد بناء الدفتر منها عند الفتح)؛ محفوظة في نقطة الأمان
      const src = ANNUAL_SOURCES[key];
      if (src) {
        [src.s1, src.s2].forEach((k) => {
          if (localStorage.getItem(STORAGE_PREFIX + k) !== null) deletedCount++;
          localStorage.removeItem(STORAGE_PREFIX + k);
          const lk = SEMESTER_CURRICULA[k]?.legacyKey;
          if (lk) localStorage.removeItem(lk);
        });
      }
    } catch {
      // ignore
    }
  });

  let hiddenKeys = loadHiddenLevelKeys();
  if (hideFromSidebar) {
    hiddenKeys = saveHiddenLevelKeys([...hiddenKeys, ...validTargets]);
  }

  const targetSet = new Set(validTargets);
  const currentActive = (() => {
    try {
      return localStorage.getItem(ACTIVE_LEVEL_KEY);
    } catch {
      return null;
    }
  })();

  if (currentActive && targetSet.has(currentActive)) {
    try {
      localStorage.removeItem(ACTIVE_LEVEL_KEY);
    } catch {
      // ignore
    }
  }

  const nextActiveKey = loadActiveLevelKey();
  saveActiveLevelKey(nextActiveKey);

  return {
    deletedCount,
    hiddenKeys,
    nextActiveKey,
  };
}

export interface SavedLevelSessionMatch {
  levelKey: string;
  levelShort: string;
  levelName: string;
  semester: 1 | 2;
  session: DetectedClassSession;
}

export function detectAllSavedLevelsDaySessions(
  dateStr: string,
  activeState: SemesterState,
  now: Date = new Date()
): SavedLevelSessionMatch[] {
  const savedKeys = getSavedLevelKeys(activeState.levelKey);

  // دفتر سنوي واحد لكل مسلك
  const results: SavedLevelSessionMatch[] = [];
  savedKeys.forEach((k) => {
    const cur = CURRICULA[k];
    if (!cur) return;
    const st = k === activeState.levelKey ? activeState : loadSemesterState(k);
    const sessions = detectDaySessionsForState(st, dateStr, now);
    sessions.forEach((session) => {
      results.push({
        levelKey: k,
        levelShort: cur.short,
        levelName: cur.name,
        semester: cur.semester,
        session,
      });
    });
  });

  return results.sort(
    (a, b) =>
      a.session.startMinutes - b.session.startMinutes ||
      a.session.className.localeCompare(b.session.className)
  );
}

export function syncInstitutionProfileAcrossSavedLevels(
  patch: Partial<
    Pick<
      AppConfig,
      | 'lycee'
      | 'lyceeFR'
      | 'academie'
      | 'direction'
      | 'directionFR'
      | 'prof'
      | 'profFR'
      | 'annee'
      | 'customLogo'
      | 'ppr'
      | 'cin'
      | 'grade'
      | 'centreFormation'
      | 'dateNomination'
      | 'phone'
      | 'email'
      | 'printPersonalData'
      | 'onboardingCompleted'
    >
  >,
  excludeKey?: string
): number {
  let updated = 0;
  for (const key of Object.keys(CURRICULA)) {
    if (key === excludeKey) continue;
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      if (!raw) continue;
      const parsed = normalizeState(JSON.parse(raw), key);
      const next: SemesterState = {
        ...parsed,
        config: {
          ...parsed.config,
          ...patch,
        },
      };
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(next));
      updated++;
    } catch {
      // ignore
    }
  }
  return updated;
}


/**
 * أرشيف JSON لكل المستويات. includePapers: إدراج صفحات أوراق الفروض (من IndexedDB) حتى تكون النسخة
 * الاحتياطية كاملة؛ نسخة الأمان الداخلية لا تحتاجها لأن الصفحات لا تُحذف من IndexedDB.
 */
export function exportAllLevelsArchive(includePapers = true, pretty = true): string {
  const archive: Record<string, SemesterState> = {};
  for (const key of [...Object.keys(CURRICULA), ...Object.keys(SEMESTER_CURRICULA)]) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      if (raw) {
        const parsed = JSON.parse(raw);
        archive[key] = includePapers ? hydratePaperPages(parsed, key) : parsed;
      }
    } catch {
      // ignore
    }
  }
  return JSON.stringify(
    {
      archiveVersion: 2,
      exportedAt: new Date().toISOString(),
      levels: archive,
    },
    null,
    pretty ? 2 : undefined
  );
}

/**
 * نقطة الأمان: النسخة الدائمة في IndexedDB مضغوطة (snapshotStore). المفتاح القديم في localStorage
 * يُستعمل نسخةً فورية متزامنة عابرة، ويُحذف بعد نجاح كتابة IndexedDB حتى لا يتضاعف حجم المعطيات.
 * معلومات النقطة (التاريخ والسبب) في مفتاح صغير مستقل لتبقى قراءتها متزامنة.
 * نقاط الأمان القديمة (في localStorage فقط) تبقى مقروءة وقابلة للاسترجاع.
 */
const SAFETY_SNAPSHOT_KEY = 'cdt-math-v2:safety-snapshot';
const SAFETY_SNAPSHOT_INFO_KEY = 'cdt-math-v2:safety-snapshot-info';
let snapshotSeq = 0;

export interface SafetySnapshotInfo {
  timestamp: string;
  reason: string;
  levelKey: string;
}

interface StoredSafetySnapshot extends SafetySnapshotInfo {
  archiveJson: string;
}

/** ينشئ نقطة الأمان ويعيد نتيجة النسخة المتزامنة، ووعدا بنتيجة النسخة الدائمة (IndexedDB). */
function writeSafetySnapshot(
  reason: string,
  activeLevelKey?: string
): { syncOk: boolean; durable: Promise<boolean> } {
  let text: string;
  let info: SafetySnapshotInfo;
  try {
    info = {
      timestamp: new Date().toISOString(),
      reason,
      levelKey: activeLevelKey || loadActiveLevelKey(),
    };
    const payload: StoredSafetySnapshot = { ...info, archiveJson: exportAllLevelsArchive(false, false) };
    text = JSON.stringify(payload);
  } catch {
    return { syncOk: false, durable: Promise.resolve(false) };
  }
  const writeInfo = () => {
    try {
      localStorage.setItem(SAFETY_SNAPSHOT_INFO_KEY, JSON.stringify(info));
    } catch {
      // ignore
    }
  };

  let syncOk = false;
  try {
    localStorage.setItem(SAFETY_SNAPSHOT_KEY, text);
    syncOk = true;
  } catch {
    // المساحة ممتلئة: تُحرَّر النسخة القديمة ثم إعادة المحاولة مرة واحدة
    try {
      localStorage.removeItem(SAFETY_SNAPSHOT_KEY);
      localStorage.setItem(SAFETY_SNAPSHOT_KEY, text);
      syncOk = true;
    } catch {
      syncOk = false;
    }
  }
  if (syncOk) writeInfo();

  const seq = ++snapshotSeq;
  const durable = putSnapshotText(text).then((ok) => {
    if (ok) {
      if (!syncOk) writeInfo();
      // النسخة الدائمة جاهزة: تُحذف النسخة العابرة (إلا إذا أُنشئت نقطة أحدث في الأثناء)
      if (seq === snapshotSeq) {
        try {
          localStorage.removeItem(SAFETY_SNAPSHOT_KEY);
        } catch {
          // ignore
        }
      }
    }
    return ok;
  });
  return { syncOk, durable };
}

/** نسخة متزامنة (للاستعمال داخل دوال متزامنة). تعيد false إذا تعذرت النسخة الفورية. */
export function createSafetySnapshot(reason: string, activeLevelKey?: string): boolean {
  return writeSafetySnapshot(reason, activeLevelKey).syncOk;
}

/** تنتظر النسخة الدائمة أيضا: true إذا حُفظت نقطة الأمان في أحد الموضعين على الأقل. */
export async function createSafetySnapshotAsync(
  reason: string,
  activeLevelKey?: string
): Promise<boolean> {
  const { syncOk, durable } = writeSafetySnapshot(reason, activeLevelKey);
  const ok = await durable;
  return syncOk || ok;
}

export const SNAPSHOT_FAILED_CONFIRM =
  'تعذر إنشاء نقطة أمان قبل هذه العملية (مساحة التخزين في المتصفح غير كافية على الأرجح).\n' +
  'إن تابعت فلن يمكن التراجع عنها. يُنصح بتصدير نسخة احتياطية JSON أولا.\n\nهل تريد المتابعة رغم ذلك؟';

/**
 * قبل عملية خطرة: ينشئ نقطة الأمان، وإن فشل يسأل الأستاذ. يعيد true للمتابعة، false للإيقاف.
 */
export async function ensureSafetySnapshot(reason: string, activeLevelKey?: string): Promise<boolean> {
  // تبويب للقراءة فقط لا يبدأ أي عملية كتابة (المستدعي يعرض التنبيه)
  if (isTabReadOnly()) return false;
  if (await createSafetySnapshotAsync(reason, activeLevelKey)) return true;
  return typeof window !== 'undefined' && window.confirm(SNAPSHOT_FAILED_CONFIRM);
}

export function getSafetySnapshotInfo(): SafetySnapshotInfo | null {
  try {
    const infoRaw = localStorage.getItem(SAFETY_SNAPSHOT_INFO_KEY);
    if (infoRaw) {
      const info = JSON.parse(infoRaw) as SafetySnapshotInfo;
      if (info?.timestamp) return info;
    }
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSafetySnapshot;
    if (!parsed?.timestamp || !parsed?.archiveJson) return null;
    return {
      timestamp: parsed.timestamp,
      reason: parsed.reason,
      levelKey: parsed.levelKey,
    };
  } catch {
    return null;
  }
}

export async function restoreSafetySnapshot(currentLevelKey: string): Promise<SemesterState | null> {
  try {
    // النسخة العابرة في localStorage (إن وُجدت) هي الأحدث، وإلا فالنسخة الدائمة في IndexedDB
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
    } catch {
      raw = null;
    }
    if (!raw) raw = await getSnapshotText();
    if (!raw) return null;
    const snap = JSON.parse(raw) as StoredSafetySnapshot;
    const parsedArchive = JSON.parse(snap.archiveJson) as {
      levels?: Record<string, unknown>;
    };
    const levels = parsedArchive?.levels;
    if (!levels || typeof levels !== 'object') return null;

    const restoredKeys = storeImportedLevels(levels as Record<string, unknown>).saved;

    if (restoredKeys.length > 0) {
      restoreHiddenLevelKeys(restoredKeys);
    }

    if (levels[currentLevelKey]) {
      return hydratePaperPages(
        normalizeState(levels[currentLevelKey], currentLevelKey),
        currentLevelKey
      );
    }
    return loadSemesterState(currentLevelKey);
  } catch {
    return null;
  }
}

/**
 * يحفظ مستويات مستوردة (نسخة احتياطية أو نقطة أمان). مستويات النظام القديم (أسدس) تُحفظ في مفاتيحها
 * ثم يُعاد بناء دفترها السنوي، إلا إذا تضمّن الاستيراد الدفتر السنوي نفسه. يعيد مفاتيح الدفاتر المحدَّثة.
 */
export function storeImportedLevels(levels: Record<string, unknown>): { saved: string[]; failed: number } {
  const saved = new Set<string>();
  let failed = 0;
  const rebuild = new Set<string>();
  const entries = Object.entries(levels).map(([k, v]) => [mapLegacyLevelCode(k) || k, v] as const);
  const annualIncluded = new Set(entries.map(([k]) => k).filter((k) => CURRICULA[k]));
  entries.forEach(([k, val]) => {
    if (CURRICULA[k]) {
      if (saveSemesterState(normalizeState(val, k))) saved.add(k);
      else failed++;
    } else if (SEMESTER_CURRICULA[k]) {
      try {
        const st = normalizeState(val, k);
        localStorage.setItem(STORAGE_PREFIX + k, JSON.stringify(stripPaperPages(st, k)));
        const annual = SEMESTER_TO_ANNUAL[k];
        if (annual && !annualIncluded.has(annual)) rebuild.add(annual);
        else if (annual) saved.add(annual);
      } catch {
        failed++;
      }
    }
  });
  rebuild.forEach((annual) => {
    try {
      localStorage.removeItem(STORAGE_PREFIX + annual);
    } catch {
      // ignore
    }
    if (migrateSemestersToAnnual(annual)) saved.add(annual);
    else failed++;
  });
  return { saved: Array.from(saved), failed };
}

const LEGACY_LEVEL_CODES: Readonly<Record<string, string>> = {
  '2BSE': '2BSE_S1',
  '1BSE': '1BSE_S1',
  TCS: 'TCS_S1',
};

export function mapLegacyLevelCode(code?: unknown): string | null {
  if (typeof code !== 'string' || !code) return null;
  if (CURRICULA[code]) return code;
  if (SEMESTER_CURRICULA[code]) return code;
  // Object.hasOwn: «constructor» أو «toString» ليسا رمزي مستوى
  return Object.hasOwn(LEGACY_LEVEL_CODES, code) ? LEGACY_LEVEL_CODES[code] : null;
}

/**
 * ترحيل: الحالات المحفوظة بنسخ سابقة كانت تضم صفحات أوراق الفروض داخل localStorage.
 * تُكتب الصفحات في IndexedDB أولا (مع انتظار اكتمال الكتابة)، ثم تُنزع من localStorage.
 * يُستدعى مرة عند البدء.
 */
export async function migrateEmbeddedPaperPages(): Promise<number> {
  if (!isPaperStoreReady()) return 0;
  let migrated = 0;
  for (const key of Object.keys(CURRICULA)) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      if (!raw || !raw.includes('"pages":["data:')) continue;
      const st = loadSemesterState(key);
      if (!(await persistPaperPages(st, key))) continue;
      if (saveSemesterState(st)) migrated++;
    } catch {
      // ignore
    }
  }
  return migrated;
}

/** يولّد معرّفاً فريداً آمناً عبر crypto.randomUUID عند توفره */
export function makeUid(prefix: string): string {
  const raw =
    typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  return `${prefix}_${raw}`;
}

/** يطلب من المتصفح تثبيت التخزين المحلي لحماية IndexedDB من الحذف التلقائي */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // ignore
  }
  return false;
}

const LAST_BACKUP_KEY = 'cdt-math-v2:last-backup-at';

export function markBackupExported(): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
  } catch {
    // ignore
  }
}

export function getLastBackupTimestamp(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export interface UnifiedWeeklySlot {
  levelKey: string;
  levelShort: string;
  trackCode: string;
  classId: string;
  className: string;
  dayIndex: number;
  startH: string;
  endH: string;
  rangeLabel: string;
  durationHours: number;
  startMinutes: number;
  pct: number;
  delayHours: number;
  nextItemAr: string;
  nextItemFr: string;
  loggedOnDateCount: number;
}

export interface UnifiedDaySessionItem {
  levelKey: string;
  levelShort: string;
  trackCode: string;
  session: DetectedClassSession;
  pct: number;
  delayHours: number;
  nextItemAr: string;
  nextItemFr: string;
  loggedOnDateCount: number;
}

export interface UnifiedScheduleConflict {
  dayIndex: number;
  dayName: string;
  a: UnifiedWeeklySlot;
  b: UnifiedWeeklySlot;
}

export interface UnifiedClassRow {
  levelKey: string;
  levelShort: string;
  trackCode: string;
  classId: string;
  className: string;
  label: string;
  pct: number;
  hours: number;
  totalHours: number;
  delayHours: number;
  lostHours: number;
  remediationHours: number;
  studentsCount: number;
  weeklyHours: number;
  nextItemAr: string;
  nextItemFr: string;
  loggedOnDateCount: number;
}

export interface UnifiedHomeSummary {
  classRows: UnifiedClassRow[];
  weeklySlotsByDay: Record<number, UnifiedWeeklySlot[]>;
  daySessions: UnifiedDaySessionItem[];
  conflicts: UnifiedScheduleConflict[];
}

function parseSlotTimeMinutes(h: string): number {
  const [hh, mm] = (h || '').split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return 0;
  return hh * 60 + mm;
}

function formatSlotEndHHMM(startH: string, durHours: number): string {
  const start = parseSlotTimeMinutes(startH);
  const end = start + Math.max(1, Number(durHours) || 1) * 60;
  return `${String(Math.floor(end / 60) % 24).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
}

export function getUnifiedHomeSummary(
  dateStr: string,
  activeState: SemesterState,
  activeCurriculum: BuiltCurriculum,
  now: Date = new Date()
): UnifiedHomeSummary {
  const keys = getSavedLevelKeys(activeState.levelKey);
  const classRows: UnifiedClassRow[] = [];
  const weeklySlotsByDay: Record<number, UnifiedWeeklySlot[]> = {
    1: [],
    2: [],
    3: [],
    4: [],
    5: [],
    6: [],
  };
  const daySessions: UnifiedDaySessionItem[] = [];

  interface RawSlotCheck {
    slot: UnifiedWeeklySlot;
    raw: { d: number; h: string; dur: number };
  }
  const slotsForOverlap: RawSlotCheck[] = [];

  for (const key of keys) {
    const st = key === activeState.levelKey ? activeState : loadSemesterState(key);
    const cur =
      key === activeState.levelKey
        ? activeCurriculum
        : getBuiltCurriculum(key, st.customChapters);

    const progressByClass = new Map<string, ReturnType<typeof computeProgress>>();
    const loggedCountByClass = new Map<string, number>();

    for (const cls of st.config.classes) {
      const prog = computeProgress(st, cur, cls.id);
      progressByClass.set(cls.id, prog);

      let loggedToday = 0;
      for (const it of cur.items) {
        if (getLogEntry(st, cls.id, it.id).date === dateStr) {
          loggedToday++;
        }
      }
      for (const fs of st.freeSessions) {
        if (fs.classId === cls.id && fs.date === dateStr) {
          loggedToday++;
        }
      }
      loggedCountByClass.set(cls.id, loggedToday);

      const clsFree = st.freeSessions.filter((fs) => fs.classId === cls.id);
      const lostHours = clsFree
        .filter((fs) => fs.kind === 'تغيب / تعليق')
        .reduce((a, f) => a + (Number(f.duration) || 0), 0);
      const remediationHours = clsFree
        .filter((fs) => fs.kind === 'تمارين ودعم' || fs.kind === 'تعويض حصة')
        .reduce((a, f) => a + (Number(f.duration) || 0), 0);
      const studentsCount = st.students.filter((s) => s.classId === cls.id).length;
      const weeklyHours = (cls.slots || []).reduce(
        (acc, s) => acc + Math.max(1, Number(s.dur) || 1),
        0
      );

      const nextItemAr = prog.nextItem ? prog.nextItem.ar : 'منجز بالكامل';
      const nextItemFr = prog.nextItem ? prog.nextItem.fr : 'Programme achevé';

      classRows.push({
        levelKey: key,
        levelShort: cur.level.short,
        trackCode: cur.level.trackCode,
        classId: cls.id,
        className: cls.nom,
        label: `${cur.level.short} · ${cls.nom}`,
        pct: prog.pct,
        hours: prog.hours,
        totalHours: prog.totalHours,
        delayHours: prog.delayHours,
        lostHours,
        remediationHours,
        studentsCount,
        weeklyHours,
        nextItemAr,
        nextItemFr,
        loggedOnDateCount: loggedToday,
      });

      for (const rawSlot of cls.slots || []) {
        const d = Number(rawSlot.d);
        if (d < 1 || d > 6) continue;
        const dur = Math.max(1, Number(rawSlot.dur) || 1);
        const startH = rawSlot.h || '08:00';
        const endH = formatSlotEndHHMM(startH, dur);
        const startMinutes = parseSlotTimeMinutes(startH);
        const unifiedSlot: UnifiedWeeklySlot = {
          levelKey: key,
          levelShort: cur.level.short,
          trackCode: cur.level.trackCode,
          classId: cls.id,
          className: cls.nom,
          dayIndex: d,
          startH,
          endH,
          rangeLabel: `${startH}–${endH}`,
          durationHours: dur,
          startMinutes,
          pct: prog.pct,
          delayHours: prog.delayHours,
          nextItemAr,
          nextItemFr,
          loggedOnDateCount: loggedToday,
        };
        if (!weeklySlotsByDay[d]) weeklySlotsByDay[d] = [];
        weeklySlotsByDay[d].push(unifiedSlot);
        slotsForOverlap.push({
          slot: unifiedSlot,
          raw: { d, h: startH, dur },
        });
      }
    }

    const sessionsOnDate = detectDaySessionsForState(st, dateStr, now);
    for (const session of sessionsOnDate) {
      const prog = progressByClass.get(session.classId);
      daySessions.push({
        levelKey: key,
        levelShort: cur.level.short,
        trackCode: cur.level.trackCode,
        session,
        pct: prog?.pct ?? 0,
        delayHours: prog?.delayHours ?? 0,
        nextItemAr: prog?.nextItem ? prog.nextItem.ar : 'منجز بالكامل',
        nextItemFr: prog?.nextItem ? prog.nextItem.fr : 'Programme achevé',
        loggedOnDateCount: loggedCountByClass.get(session.classId) ?? 0,
      });
    }
  }

  for (const d of Object.keys(weeklySlotsByDay)) {
    weeklySlotsByDay[Number(d)].sort(
      (a, b) =>
        a.startMinutes - b.startMinutes || a.className.localeCompare(b.className)
    );
  }

  daySessions.sort(
    (a, b) =>
      a.session.startMinutes - b.session.startMinutes ||
      a.session.className.localeCompare(b.session.className)
  );

  const conflicts: UnifiedScheduleConflict[] = [];
  for (let i = 0; i < slotsForOverlap.length; i++) {
    for (let j = i + 1; j < slotsForOverlap.length; j++) {
      const first = slotsForOverlap[i];
      const second = slotsForOverlap[j];
      if (first.raw.d !== second.raw.d) continue;
      if (doSlotsOverlap(first.raw, second.raw)) {
        conflicts.push({
          dayIndex: first.raw.d,
          dayName: DAYS_AR[first.raw.d] || '',
          a: first.slot,
          b: second.slot,
        });
      }
    }
  }

  return {
    classRows,
    weeklySlotsByDay,
    daySessions,
    conflicts,
  };
}

export interface ApplyAssignedClassesInputItem {
  className: string;
  levelKey: string;
}

export interface ApplyAssignedClassesResult {
  recognizedKeys: string[];
  primaryLevelKey: string;
  primaryClassId: string;
  hiddenKeys: string[];
  totalClasses: number;
  preservedDataClasses: number;
}

function classHasAnySavedData(st: SemesterState, classId: string): boolean {
  const prefix = `${classId}|`;
  if (Object.keys(st.real).some((k) => k.startsWith(prefix))) return true;
  if (Object.keys(st.ev).some((k) => k.startsWith(prefix))) return true;
  if (st.students.some((s) => s.classId === classId)) return true;
  if (st.freeSessions.some((fs) => fs.classId === classId)) return true;
  return false;
}

/**
 * يفعّل الأقسام المسندة والمستويات المعتمدة في مساحة العمل:
 * - يحفظ نقطة أمان تلقائية قبل التعديل.
 * - ينشئ/يحدّث أقسام كل مستوى مع الحفاظ التام على الأقسام التي تحتوي على معطيات مسجلة.
 * - يظهر المستويات المعتمدة ويخفي (اختيارياً) باقي المستويات غير المسندة.
 */
export function applyAssignedClassesToWorkspace(
  items: ApplyAssignedClassesInputItem[],
  options: {
    isolateToAssignedLevels: boolean;
    currentState?: SemesterState;
    /** أنشأ المستدعي نقطة الأمان مسبقا (ensureSafetySnapshot) */
    snapshotTaken?: boolean;
  }
): ApplyAssignedClassesResult | null {
  const grouped = new Map<string, string[]>();
  for (const item of items) {
    const cleanName = item.className.trim().replace(/\s+/g, ' ');
    if (!cleanName || !CURRICULA[item.levelKey]) continue;
    const list = grouped.get(item.levelKey) || [];
    if (!list.some((n) => n.toLowerCase() === cleanName.toLowerCase())) {
      list.push(cleanName);
    }
    grouped.set(item.levelKey, list);
  }

  const recognizedKeys = Array.from(grouped.keys());
  if (recognizedKeys.length === 0) return null;

  if (!options.snapshotTaken) {
    createSafetySnapshot(
      'قبل اعتماد الأقسام المسندة تلقائياً',
      options.currentState?.levelKey || recognizedKeys[0]
    );
  }

  let totalClasses = 0;
  let preservedDataClasses = 0;

  for (const lk of recognizedKeys) {
    const targetNames = grouped.get(lk) || [];
    const baseState =
      options.currentState && options.currentState.levelKey === lk
        ? options.currentState
        : loadSemesterState(lk);
    const weeklyHours = CURRICULA[lk].weeklyHours;

    const remainingExisting = [...baseState.config.classes];
    const usedIds = new Set<string>();
    const nextClasses = targetNames.map((nom, idx) => {
      const matchIdx = remainingExisting.findIndex(
        (c) => c.nom.trim().replace(/\s+/g, ' ').toLowerCase() === nom.toLowerCase()
      );
      if (matchIdx >= 0) {
        const matched = remainingExisting.splice(matchIdx, 1)[0];
        usedIds.add(matched.id);
        return {
          ...matched,
          nom,
          slots:
            matched.slots && matched.slots.length > 0
              ? matched.slots
              : getDefaultSlots(weeklyHours, idx),
        };
      }
      return {
        id: makeUid('C'),
        nom,
        g: '' as const,
        f: '' as const,
        slots: getDefaultSlots(weeklyHours, idx),
      };
    });

    // احتفظ بأي قسم قديم يضم معطيات فعلية حتى لا يضيع أي سجل
    for (const leftover of remainingExisting) {
      if (!usedIds.has(leftover.id) && classHasAnySavedData(baseState, leftover.id)) {
        nextClasses.push(leftover);
        preservedDataClasses++;
      }
    }

    const updatedState: SemesterState = {
      ...baseState,
      config: {
        ...baseState.config,
        classes: nextClasses,
      },
    };
    saveSemesterState(updatedState);
    totalClasses += nextClasses.length;
  }

  let hiddenKeys: string[];
  if (options.isolateToAssignedLevels) {
    const recognizedSet = new Set(recognizedKeys);
    const unassigned = Object.keys(CURRICULA).filter((k) => !recognizedSet.has(k));
    hiddenKeys = saveHiddenLevelKeys(unassigned);
  } else {
    hiddenKeys = restoreHiddenLevelKeys(recognizedKeys);
  }

  const currentLevelKey = options.currentState?.levelKey;
  const primaryLevelKey =
    currentLevelKey && grouped.has(currentLevelKey)
      ? currentLevelKey
      : recognizedKeys[0];
  saveActiveLevelKey(primaryLevelKey);

  const primaryLoaded = loadSemesterState(primaryLevelKey);
  const primaryClassId = primaryLoaded.config.classes[0]?.id || 'A';

  return {
    recognizedKeys,
    primaryLevelKey,
    primaryClassId,
    hiddenKeys,
    totalClasses,
    preservedDataClasses,
  };
}

/**
 * تصفير شامل للتطبيق وحذف جميع المعطيات التجريبية والمحلية:
 * - يحذف كل مفاتيح التطبيق (cdt-math-v2:*، تفضيلات الشريط الجانبي، والمفاتيح القديمة v1) من localStorage
 * - يحذف مفاتيح الجلسة (sessionStorage) الخاصة بالتطبيق
 * - يفرغ قاعدتي IndexedDB لأوراق الفروض (daftar-annusus-papers) ونقاط الأمان (daftar-annusus-snapshots)
 */
export async function factoryResetApplication(): Promise<{ removedKeysCount: number }> {
  let removedKeysCount = 0;

  const legacyKeys = new Set<string>(['cdt-sidebar-mode-v1']);
  for (const cur of [...Object.values(CURRICULA), ...Object.values(SEMESTER_CURRICULA)]) {
    if (cur.legacyKey) legacyKeys.add(cur.legacyKey);
  }

  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith(STORAGE_PREFIX) || legacyKeys.has(k)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
      removedKeysCount++;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        sessionKeysToRemove.push(k);
      }
    }
    for (const k of sessionKeysToRemove) {
      sessionStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }

  await Promise.all([clearPaperStore(), clearSnapshotStore()]);

  return { removedKeysCount };
}

export function loadOnboardingCompleted(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_COMPLETED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveOnboardingCompleted(completed: boolean): void {
  try {
    if (completed) {
      localStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
    } else {
      localStorage.removeItem(ONBOARDING_COMPLETED_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function stateHasTeacherAndClasses(st: SemesterState | null | undefined): boolean {
  if (!st?.config) return false;
  const hasTeacher = Boolean(st.config.prof?.trim() || st.config.profFR?.trim());
  const hasClasses =
    Array.isArray(st.config.classes) &&
    st.config.classes.some((c) => Boolean(c?.nom?.trim()));
  return hasTeacher && hasClasses;
}

/**
 * يحدد بدقة إن كان يجب إظهار معالج الإعداد الأولي (First-Run Onboarding):
 * 1. إذا أُكمل أو تُخطّي الإعداد سابقاً (`onboardingCompleted === true`) -> لا يظهر.
 * 2. حماية المستخدمين الحاليين: إذا كانت البيانات المحفوظة مسبقاً تحتوي على اسم أستاذ
 *    وقسم واحد على الأقل (حتى دون حقل `onboardingCompleted`) -> يُسجَّل مكتملاً تلقائياً ولا يظهر.
 * 3. غير ذلك (أول دخول فارغ أو بعد تصفير التطبيق) -> يظهر المعالج.
 */
export function shouldShowOnboarding(activeState: SemesterState): boolean {
  if (loadOnboardingCompleted() || activeState.config.onboardingCompleted === true) {
    return false;
  }

  if (stateHasTeacherAndClasses(activeState)) {
    if (!isTabReadOnly()) saveOnboardingCompleted(true);
    return false;
  }

  // فحص باقي المستويات المحفوظة مسبقاً في المتصفح (حماية للنسخ القديمة والمستخدمين الحاليين)
  try {
    for (const key of [...Object.keys(CURRICULA), ...Object.keys(SEMESTER_CURRICULA)]) {
      if (key === activeState.levelKey) continue;
      const stored = readStoredLevel(key);
      if (!stored) continue;
      if (stored.config.onboardingCompleted === true || stateHasTeacherAndClasses(stored)) {
        if (!isTabReadOnly()) saveOnboardingCompleted(true);
        return false;
      }
    }
  } catch {
    // ignore storage read error
  }

  return true;
}


