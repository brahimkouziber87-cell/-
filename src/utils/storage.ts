import {
  ANNUAL_SOURCES,
  CURRICULA,
  DEFAULT_LEVEL_KEY,
  SEMESTER_CURRICULA,
  SEMESTER_TO_ANNUAL,
  resolveLevelKey,
} from '../data/curricula';
import { mergeSemesterStates } from './annualMigration';
import type { AppConfig, HolidayItem, SemesterState, StudentRecord } from '../types';
import {
  detectDaySessionsForState,
  getDefaultSlots,
  type DetectedClassSession,
} from './schedule';
import {
  hydratePaperPages,
  isPaperStoreReady,
  persistPaperPages,
  stripPaperPages,
} from './paperStore';

const STORAGE_PREFIX = 'cdt-math-v2:';
const ACTIVE_LEVEL_KEY = 'cdt-math-v2:active-level';
const HIDDEN_LEVELS_KEY = 'cdt-math-v2:hidden-levels';
const LANG_MODE_KEY = 'cdt-math-v2:lang-mode';
const PRINT_OPTIONS_KEY = 'cdt-math-v2:print-options';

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
export function migrateSemestersToAnnual(annualKey: string): SemesterState | null {
  const src = ANNUAL_SOURCES[annualKey];
  if (!src) return null;
  const merged = mergeSemesterStates(annualKey, readStoredLevel(src.s1), readStoredLevel(src.s2), {
    s1Chapters: SEMESTER_CURRICULA[src.s1]?.chapters ?? [],
    s2Chapters: SEMESTER_CURRICULA[src.s2]?.chapters ?? [],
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
  const isS2 = !cur.annual && cur.semester === 2;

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
    week1: isS2 ? '2027-02-01' : '2026-09-14',
    activitiesWeight: 0,
    classes: cur.defaultClasses.map((nom, idx) => ({
      id: idx === 0 ? 'A' : 'B',
      nom,
      g: '',
      f: '',
      slots: getDefaultSlots(cur.weeklyHours, idx),
    })),
    holidays: cur.annual
      ? [...DEFAULT_HOLIDAYS_S1, ...DEFAULT_HOLIDAYS_BETWEEN, ...DEFAULT_HOLIDAYS_S2].map((h) => ({ ...h }))
      : isS2
        ? DEFAULT_HOLIDAYS_S2.map((h) => ({ ...h }))
        : DEFAULT_HOLIDAYS_S1.map((h) => ({ ...h })),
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
export function normalizeState(raw: unknown, targetLevelKey: string): SemesterState {
  const def = createDefaultState(targetLevelKey);
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  const rawCfg = (obj.config && typeof obj.config === 'object' ? obj.config : {}) as Partial<AppConfig>;

  const mergedConfig: AppConfig = {
    ...def.config,
    ...rawCfg,
    classes: Array.isArray(rawCfg.classes) && rawCfg.classes.length > 0 ? rawCfg.classes : def.config.classes,
    holidays: Array.isArray(rawCfg.holidays) ? rawCfg.holidays : def.config.holidays,
    // المذكرة 142-08: المراقبة المستمرة = معدل الفروض المحروسة وحدها (لا وزن للأنشطة)
    activitiesWeight: 0,
  };

  const rawDiag = (obj.diagnostic && typeof obj.diagnostic === 'object' ? obj.diagnostic : {}) as Partial<SemesterState['diagnostic']>;

  return {
    version: 2,
    levelKey: targetLevelKey,
    config: mergedConfig,
    real: (obj.real && typeof obj.real === 'object' ? obj.real : {}) as SemesterState['real'],
    freeSessions: Array.isArray(obj.freeSessions) ? (obj.freeSessions as SemesterState['freeSessions']) : [],
    ev: (obj.ev && typeof obj.ev === 'object' ? obj.ev : {}) as SemesterState['ev'],
    diagnostic: {
      dates: rawDiag.dates || {},
      notes: rawDiag.notes || {},
      tiers: rawDiag.tiers || {},
    },
    students: Array.isArray(obj.students) ? (obj.students as SemesterState['students']) : [],
    meetings: Array.isArray(obj.meetings) ? (obj.meetings as SemesterState['meetings']) : def.meetings,
    absences: Array.isArray(obj.absences) ? (obj.absences as SemesterState['absences']) : [],
    bilanSummary: typeof obj.bilanSummary === 'string' ? obj.bilanSummary : '',
    ...(Array.isArray(obj.customChapters) && obj.customChapters.length > 0
      ? { customChapters: obj.customChapters as SemesterState['customChapters'] }
      : {}),
    ...(obj.lessonSheets && typeof obj.lessonSheets === 'object'
      ? { lessonSheets: obj.lessonSheets as SemesterState['lessonSheets'] }
      : {}),
  };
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
      const other = JSON.parse(otherRaw) as SemesterState;
      if (!other?.config) continue;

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

export function saveHiddenLevelKeys(keys: string[]): string[] {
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

export function loadSavedPrintOptions<T extends object>(fallback: T): T {
  try {
    const raw = localStorage.getItem(PRINT_OPTIONS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T> & { sections?: Record<string, boolean> };
    const fallbackSections = (fallback as unknown as { sections?: Record<string, boolean> })
      .sections;
    return {
      ...fallback,
      ...parsed,
      ...(fallbackSections
        ? {
            sections: {
              ...fallbackSections,
              ...(parsed.sections && typeof parsed.sections === 'object' ? parsed.sections : {}),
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
  hideFromSidebar = true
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
  createSafetySnapshot(`قبل حذف المستوى (${labels || validTargets[0]})`, validTargets[0]);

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
  const activeCur = CURRICULA[activeState.levelKey];
  const preferredSem = activeCur?.semester ?? 1;
  const savedKeys = getSavedLevelKeys(activeState.levelKey);

  // One representative semester per track (prefer active levelKey, then matching semester)
  const trackChosen = new Map<string, string>();
  savedKeys.forEach((k) => {
    const cur = CURRICULA[k];
    if (!cur) return;
    const prev = trackChosen.get(cur.trackCode);
    if (!prev) {
      trackChosen.set(cur.trackCode, k);
    } else if (k === activeState.levelKey) {
      trackChosen.set(cur.trackCode, k);
    } else if (prev !== activeState.levelKey && !cur.annual && cur.semester === preferredSem) {
      trackChosen.set(cur.trackCode, k);
    }
  });

  const results: SavedLevelSessionMatch[] = [];
  trackChosen.forEach((k) => {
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

export function syncClassStudentsToLevel(
  targetLevelKey: string,
  sourceClassId: string,
  sourceClassName: string,
  sourceStudents: StudentRecord[]
): {
  targetLevelKey: string;
  added: number;
  updatedCodes: number;
  matchedClassId: string;
} {
  const targetState = loadSemesterState(targetLevelKey);
  const targetCur = CURRICULA[targetLevelKey];
  createSafetySnapshot(
    `قبل نسخ لائحة التلاميذ إلى ${targetCur?.short || targetLevelKey}`,
    targetLevelKey
  );

  const normalizedSourceName = sourceClassName.trim().toLowerCase();
  const matchedClass =
    targetState.config.classes.find((c) => c.id === sourceClassId) ||
    targetState.config.classes.find(
      (c) => c.nom.trim().toLowerCase() === normalizedSourceName
    ) ||
    targetState.config.classes[0];

  const matchedClassId = matchedClass?.id || sourceClassId;
  const existingInTarget = targetState.students.filter(
    (s) => s.classId === matchedClassId
  );

  const byCode = new Map<string, number>();
  const byName = new Map<string, number>();
  const nextStudents = targetState.students.map((st, idx) => {
    if (st.classId === matchedClassId) {
      if (st.massarCode.trim()) byCode.set(st.massarCode.trim().toLowerCase(), idx);
      if (st.fullName.trim()) byName.set(st.fullName.trim().toLowerCase(), idx);
    }
    return st;
  });

  let added = 0;
  let updatedCodes = 0;

  sourceStudents.forEach((src, i) => {
    const codeKey = src.massarCode.trim().toLowerCase();
    const nameKey = src.fullName.trim().toLowerCase();
    if (!codeKey && !nameKey) return;

    const existingIdx =
      (codeKey ? byCode.get(codeKey) : undefined) ??
      (nameKey ? byName.get(nameKey) : undefined);

    if (existingIdx !== undefined) {
      const prevStudent = nextStudents[existingIdx];
      let patched = false;
      const updatedRec = { ...prevStudent };
      if (!prevStudent.massarCode.trim() && src.massarCode.trim()) {
        updatedRec.massarCode = src.massarCode.trim();
        patched = true;
      }
      if (!prevStudent.internalId && src.internalId) {
        updatedRec.internalId = src.internalId;
        patched = true;
      }
      if (!prevStudent.birthDate && src.birthDate) {
        updatedRec.birthDate = src.birthDate;
        patched = true;
      }
      if (patched) {
        nextStudents[existingIdx] = updatedRec;
        updatedCodes++;
      }
      return;
    }

    const fresh: StudentRecord = {
      id: `ST_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      classId: matchedClassId,
      massarCode: src.massarCode.trim(),
      fullName: src.fullName.trim(),
      ...(src.internalId ? { internalId: src.internalId } : {}),
      ...(src.birthDate ? { birthDate: src.birthDate } : {}),
      grades: {},
      note: '',
    };
    const newIndex = nextStudents.length;
    nextStudents.push(fresh);
    if (codeKey) byCode.set(codeKey, newIndex);
    if (nameKey) byName.set(nameKey, newIndex);
    added++;
  });

  if (added > 0 || updatedCodes > 0 || existingInTarget.length === 0) {
    saveSemesterState({
      ...targetState,
      students: nextStudents,
    });
  }

  return {
    targetLevelKey,
    added,
    updatedCodes,
    matchedClassId,
  };
}

/**
 * أرشيف JSON لكل المستويات. includePapers: إدراج صفحات أوراق الفروض (من IndexedDB) حتى تكون النسخة
 * الاحتياطية كاملة؛ نسخة الأمان الداخلية لا تحتاجها لأن الصفحات لا تُحذف من IndexedDB.
 */
export function exportAllLevelsArchive(includePapers = true): string {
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
    2
  );
}

const SAFETY_SNAPSHOT_KEY = 'cdt-math-v2:safety-snapshot';

export interface SafetySnapshotInfo {
  timestamp: string;
  reason: string;
  levelKey: string;
}

interface StoredSafetySnapshot extends SafetySnapshotInfo {
  archiveJson: string;
}

export function createSafetySnapshot(reason: string, activeLevelKey?: string): boolean {
  try {
    const payload: StoredSafetySnapshot = {
      timestamp: new Date().toISOString(),
      reason,
      levelKey: activeLevelKey || loadActiveLevelKey(),
      archiveJson: exportAllLevelsArchive(false),
    };
    localStorage.setItem(SAFETY_SNAPSHOT_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function getSafetySnapshotInfo(): SafetySnapshotInfo | null {
  try {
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

export function restoreSafetySnapshot(currentLevelKey: string): SemesterState | null {
  try {
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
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

export function mapLegacyLevelCode(code?: string): string | null {
  if (!code) return null;
  if (CURRICULA[code]) return code;
  if (SEMESTER_CURRICULA[code]) return code;
  const legacyMap: Record<string, string> = {
    '2BSE': '2BSE_S1',
    '1BSE': '1BSE_S1',
    TCS: 'TCS_S1',
  };
  return legacyMap[code] || null;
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
