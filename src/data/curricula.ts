import type {
  ChapterRaw,
  IndexedChapter,
  IndexedItem,
  LevelCurriculum,
} from '../types';
import { CURRICULA_1BAC_TC } from './curricula_1bac_tc';
import { CURRICULA_2BAC } from './curricula_2bac';
import { CURRICULA_EXTRA } from './curricula_extra';
import { CURRICULA_LSH } from './curricula_lsh';
import { getTrackNorm } from './norms';

const BASE_RAW_CURRICULA: Record<string, LevelCurriculum> = {
  ...CURRICULA_2BAC,
  ...CURRICULA_1BAC_TC,
  // TCLSH_S1 و 1BLSH_S1 حسب التوزيع الدوري الرسمي (5 دروس و 4 دروس)
  ...CURRICULA_LSH,
  // 2BLSH و 1BECO
  ...CURRICULA_EXTRA,
};

function deriveSharedTrackSemesters(
  base: Record<string, LevelCurriculum>,
  sourceTrack: string,
  target: {
    trackCode: string;
    nameAR: string;
    nameFR: string;
    short: string;
    cover: string;
    coverFR: string;
    coefficient: number;
    filePrefix: string;
    defaultClasses: string[];
  }
): Record<string, LevelCurriculum> {
  const out: Record<string, LevelCurriculum> = {};
  ([1, 2] as const).forEach((sem) => {
    const src = base[`${sourceTrack}_S${sem}`];
    if (!src) return;
    const semAR = sem === 1 ? 'الأسدس الأول' : 'الأسدس الثاني';
    const semFR = sem === 1 ? 'Semestre I' : 'Semestre II';
    const key = `${target.trackCode}_S${sem}`;
    out[key] = {
      ...src,
      key,
      legacyKey: undefined,
      trackCode: target.trackCode,
      name: `${target.nameAR} — ${semAR}`,
      nameFR: `${target.nameFR} — ${semFR}`,
      short: `${target.short} · S${sem}`,
      cover: target.cover,
      coverFR: target.coverFR,
      coefficient: target.coefficient,
      file: `${target.filePrefix}_S${sem}`,
      defaultClasses: [...target.defaultClasses],
    };
  });
  return out;
}

const RAW_CURRICULA: Record<string, LevelCurriculum> = {
  ...BASE_RAW_CURRICULA,
  ...deriveSharedTrackSemesters(BASE_RAW_CURRICULA, '2BECO', {
    trackCode: '2BSGC',
    nameAR: 'الثانية باكالوريا علوم التدبير المحاسباتي',
    nameFR: '2ème Bac Sciences de Gestion Comptable',
    short: '2BAC SGC',
    cover: 'السنة الثانية من سلك الباكالوريا — مسلك علوم التدبير المحاسباتي',
    coverFR: String.raw`2\textsuperscript{ème} Bac Sciences de Gestion Comptable`,
    coefficient: 4,
    filePrefix: 'cahier_textes_2BAC_SGC',
    defaultClasses: ['2BAC SGC1', '2BAC SGC2'],
  }),
  ...deriveSharedTrackSemesters(BASE_RAW_CURRICULA, '2BSE', {
    trackCode: '2BSTE',
    nameAR: 'الثانية باكالوريا علوم وتكنولوجيات كهربائية وميكانيكية',
    nameFR: '2ème Bac Sciences et Technologies (STE / STM)',
    short: '2BAC STE/STM',
    cover: 'السنة الثانية من سلك الباكالوريا — شعبة العلوم والتكنولوجيات (STE / STM)',
    coverFR: String.raw`2\textsuperscript{ème} Bac Sciences et Technologies (STE / STM)`,
    coefficient: 7,
    filePrefix: 'cahier_textes_2BAC_STE',
    defaultClasses: ['2BAC STE1', '2BAC STM1'],
  }),
  ...deriveSharedTrackSemesters(BASE_RAW_CURRICULA, '1BSE', {
    trackCode: '1BSTE',
    nameAR: 'الأولى باكالوريا علوم وتكنولوجيات كهربائية وميكانيكية',
    nameFR: '1ère Bac Sciences et Technologies (STE / STM)',
    short: '1BAC STE/STM',
    cover: 'السنة الأولى من سلك الباكالوريا — شعبة العلوم والتكنولوجيات (STE / STM)',
    coverFR: String.raw`1\textsuperscript{ère} Bac Sciences et Technologies (STE / STM)`,
    coefficient: 6,
    filePrefix: 'cahier_textes_1BAC_STE',
    defaultClasses: ['1BAC STE1', '1BAC STM1'],
  }),
  ...deriveSharedTrackSemesters(BASE_RAW_CURRICULA, 'TCLSH', {
    trackCode: 'TCO',
    nameAR: 'جذع مشترك التعليم الأصيل',
    nameFR: "Tronc Commun de l'Enseignement Originel",
    short: 'TCO',
    cover: 'الجذع المشترك للتعليم الأصيل',
    coverFR: "Tronc Commun de l'Enseignement Originel",
    coefficient: 2,
    filePrefix: 'cahier_textes_TCO',
    defaultClasses: ['TCO1', 'TCO2'],
  }),
};

/**
 * الأسدس الذي تطبَّق عليه قاعدة الفرض المحروس الأخير (قرار الأستاذ، وفق المذكرة 142-08):
 * S1 (15 أسبوعا): الفرض الأخير في الأسبوع 15 بعد حصة مراجعة ودعم، وتصحيحه في الأسبوع 16.
 * S2 (14 أسبوعا): الفرض الأخير في الأسبوع 14 بعد حصة مراجعة ودعم، وتصحيحه في الأسبوع 15.
 */
export const LAST_DS_RULE_SEMESTERS: Array<1 | 2> = [1, 2];

type WeekEntry = [string, number];

/**
 * يعيد بناء نهاية التوزيع الأسبوعي: تُزال مدة الفرض الأخير وتصحيحه من آخر الأسابيع،
 * وتتقدم ساعات الدروس لملء الفراغ دون المساس بمحطات أخرى (إعطاء/تصحيح الفروض المنزلية)،
 * ثم يُضاف في الأسبوع الأخير: حصة مراجعة (بمدة التصحيح) + الفرض، ويُضاف أسبوع للتصحيح.
 */
function applyLastDsRule(lv: LevelCurriculum): LevelCurriculum {
  const ds = lv.evals.filter((e) => e.type === 'DS').at(-1);
  if (!ds || lv.weeks.some((w) => w.some(([k]) => k === 'RV'))) return lv;
  const weeks: WeekEntry[][] = lv.weeks.map((w) => w.map(([k, h]) => [k, h] as WeekEntry));
  const wg = weeks.findIndex((w) => w.some(([k]) => k === ds.g));
  const wc = weeks.findIndex((w) => w.some(([k]) => k === ds.c));
  const last = weeks.length - 1;
  if (wg < 0 || wc !== last) return lv;
  const hoursOf = (key: string) =>
    weeks.flat().find(([k]) => k === key)?.[1] ?? (ds.type === 'DS' ? lv.dsDurationHours ?? 2 : 1);
  const dh = hoursOf(ds.g);
  const ch = hoursOf(ds.c);
  const rv = ch;
  const W = lv.weeklyHours;

  const queue: WeekEntry[] = [];
  const pinned: WeekEntry[][] = [];
  for (let i = wg; i <= last; i++) {
    pinned.push(weeks[i].filter(([k]) => !k.startsWith('L') && k !== ds.g && k !== ds.c));
    weeks[i]
      .filter(([k]) => k.startsWith('L'))
      .forEach(([k, h]) => {
        const tail = queue[queue.length - 1];
        if (tail && tail[0] === k) tail[1] += h;
        else queue.push([k, h]);
      });
  }

  for (let i = wg; i <= last; i++) {
    const pin = pinned[i - wg];
    const used = pin.reduce((a, [, h]) => a + h, 0);
    let cap = W - used - (i === last ? dh + rv : 0);
    const wk: WeekEntry[] = [...pin];
    while (cap > 0 && queue.length) {
      const head = queue[0];
      const take = Math.min(cap, head[1]);
      wk.push([head[0], take]);
      head[1] -= take;
      cap -= take;
      if (head[1] <= 0) queue.shift();
    }
    if (i === last) {
      // أي ساعات متبقية (حالة استثنائية) تبقى في الأسبوع الأخير قبل المراجعة
      queue.forEach((q) => wk.push([q[0], q[1]]));
      queue.length = 0;
      wk.push(['RV', rv], [ds.g, dh]);
    }
    weeks[i] = wk;
  }
  weeks.push([[ds.c, ch]]);

  return { ...lv, weeks, chapters: recomputeChapterWeeks(lv, weeks) };
}

/** يعيد حساب أسابيع الدروس (حقل w) من التوزيع الأسبوعي. */
function recomputeChapterWeeks(lv: LevelCurriculum, weeks: WeekEntry[][]): LevelCurriculum['chapters'] {
  return lv.chapters.map((c) => {
    const idx = weeks
      .map((w, i) => (w.some(([k, h]) => k === c.id && h > 0) ? i + 1 : 0))
      .filter(Boolean);
    if (!idx.length) return c;
    const a = idx[0];
    const b = idx[idx.length - 1];
    return { ...c, w: a === b ? String(a) : `${a} – ${b}` };
  });
}

/**
 * قاموس بلا نموذج أولي (prototype): مفتاح قادم من ملف مستورد أو من التخزين مثل "constructor" أو "toString"
 * لا يُعَدّ مستوى موجودا، فكل اختبارات CURRICULA[k] تبقى صحيحة.
 */
export function nullProtoRecord<T>(entries: Iterable<readonly [string, T]> = []): Record<string, T> {
  const out = Object.create(null) as Record<string, T>;
  for (const [k, v] of entries) out[k] = v;
  return out;
}

/** برامج الأسدسين كما في التوزيع الرسمي (تُستعمل لبناء الدفتر السنوي ولترحيل المعطيات القديمة) */
export const SEMESTER_CURRICULA: Record<string, LevelCurriculum> = nullProtoRecord(
  Object.entries(RAW_CURRICULA).map(([k, raw]) => {
    // مواضع الفروض المحروسة كما في التوزيع الدوري الرسمي (قد يقع فرض وسط درس).
    const lv = LAST_DS_RULE_SEMESTERS.includes(raw.semester) ? applyLastDsRule(raw) : raw;
    const norm = getTrackNorm(lv.trackCode);
    const dsList = lv.evals.filter((e) => e.type === 'DS');
    const dmList = lv.evals.filter((e) => e.type === 'DM');
    return [
      k,
      {
        ...lv,
        coefficient: lv.coefficient ?? norm?.mathCoefficient,
        dsCount: lv.dsCount ?? norm?.dsCount ?? dsList.length,
        dsDurationHours:
          lv.dsDurationHours ??
          norm?.dsDurationHours ??
          dsList[0]?.durationHours ??
          2,
        dmCount: lv.dmCount ?? norm?.dmCount ?? dmList.length,
      },
    ];
  })
);

export interface AnnualSource {
  s1: string;
  s2: string;
  /** معرف درس الأسدس الثاني ← معرفه في الدفتر السنوي */
  chapterMap: Record<string, string>;
  /** مفاتيح فروض الأسدس الثاني (DS1, DS1c, DM1g...) ← مفاتيحها في الدفتر السنوي */
  eventMap: Record<string, string>;
}

/** مصدر كل دفتر سنوي: الأسدسان وجداول تحويل معرفات الأسدس الثاني */
export const ANNUAL_SOURCES: Record<string, AnnualSource> = nullProtoRecord();
/** مفتاح أسدس قديم ← مفتاح الدفتر السنوي */
export const SEMESTER_TO_ANNUAL: Record<string, string> = nullProtoRecord();

const stripSemester = (t: string) =>
  t
    .replace(/\s*[—–-]\s*الأسدس (?:الأول|الثاني)\s*$/, '')
    .replace(/\s*[—–-]\s*Semestre (?:I|II|1|2)\s*$/i, '')
    .replace(/\s*·\s*S[12]\s*$/, '');

function buildAnnual(s1: LevelCurriculum, s2: LevelCurriculum): { level: LevelCurriculum; source: AnnualSource } {
  const key = `${s1.trackCode}_Y`;
  const chapterMap: Record<string, string> = {};
  s2.chapters.forEach((c, i) => {
    chapterMap[c.id] = `L${s1.chapters.length + i + 1}`;
  });
  const eventMap: Record<string, string> = {};
  const countS1 = (t: 'DS' | 'DM') => s1.evals.filter((e) => e.type === t).length;
  const s2Evals = s2.evals.map((e) => {
    const n = e.n + countS1(e.type);
    const id = `${e.type}${n}`;
    const swap = (k: string) => (k.startsWith(e.id) ? id + k.slice(e.id.length) : k);
    eventMap[e.id] = id;
    eventMap[e.g] = swap(e.g);
    eventMap[e.c] = swap(e.c);
    return { ...e, id, n, g: swap(e.g), c: swap(e.c), after: chapterMap[e.after] ?? e.after, semester: 2 as const };
  });
  const remapKey = (k: string) => chapterMap[k] ?? eventMap[k] ?? k;
  const level: LevelCurriculum = {
    ...s1,
    key,
    legacyKey: undefined,
    annual: true,
    s2StartWeek: s1.weeks.length + 1,
    name: stripSemester(s1.name),
    nameFR: stripSemester(s1.nameFR),
    short: stripSemester(s1.short),
    file: s1.file.replace(/_S1$/i, ''),
    dsCount: (s1.dsCount ?? 0) + (s2.dsCount ?? 0),
    dmCount: (s1.dmCount ?? 0) + (s2.dmCount ?? 0),
    chapters: [
      ...s1.chapters.map((c) => ({ ...c, semester: 1 as const })),
      ...s2.chapters.map((c) => ({ ...c, id: chapterMap[c.id], semester: 2 as const })),
    ],
    weeks: [...s1.weeks, ...s2.weeks.map((w) => w.map(([k, h]) => [remapKey(k), h] as [string, number]))],
    evals: [...s1.evals.map((e) => ({ ...e, semester: 1 as const })), ...s2Evals],
  };
  level.chapters = recomputeChapterWeeks(level, level.weeks);
  return { level, source: { s1: s1.key, s2: s2.key, chapterMap, eventMap } };
}

/**
 * دفتر سنوي واحد لكل مستوى: دروس الأسدس الأول ثم الثاني في تسلسل واحد، حتى يُتمَّم درسٌ بدأ في الأسدس الأول
 * خلال الأسدس الثاني. الفروض تحتفظ بأسدسها لحساب معدل المراقبة المستمرة لكل أسدس.
 */
export const CURRICULA: Record<string, LevelCurriculum> = (() => {
  const out: Record<string, LevelCurriculum> = nullProtoRecord();
  const byTrack = new Map<string, { s1?: LevelCurriculum; s2?: LevelCurriculum }>();
  Object.values(SEMESTER_CURRICULA).forEach((lv) => {
    const e = byTrack.get(lv.trackCode) ?? {};
    if (lv.semester === 1) e.s1 = lv;
    else e.s2 = lv;
    byTrack.set(lv.trackCode, e);
  });
  byTrack.forEach(({ s1, s2 }) => {
    if (s1 && s2) {
      const { level, source } = buildAnnual(s1, s2);
      out[level.key] = level;
      ANNUAL_SOURCES[level.key] = source;
      SEMESTER_TO_ANNUAL[s1.key] = level.key;
      SEMESTER_TO_ANNUAL[s2.key] = level.key;
    } else {
      // مستوى بأسدس واحد في المعطيات: يبقى كما هو
      const lv = (s1 ?? s2)!;
      out[lv.key] = lv;
    }
  });
  return out;
})();

export const DEFAULT_LEVEL_KEY = CURRICULA['2BSE_Y'] ? '2BSE_Y' : Object.keys(CURRICULA)[0];

/** يحول مفتاح أسدس قديم (2BSE_S1...) إلى مفتاح الدفتر السنوي */
export function resolveLevelKey(key: string | null | undefined): string | null {
  if (!key) return null;
  if (CURRICULA[key]) return key;
  return SEMESTER_TO_ANNUAL[key] ?? null;
}

/** تسمية الفترة: «السنة الدراسية» للدفتر السنوي، وإلا الأسدس */
export function levelPeriodLabel(lv: LevelCurriculum, lang: 'ar' | 'fr' | 'short' = 'ar'): string {
  if (lv.annual) return lang === 'fr' ? 'Année scolaire' : lang === 'short' ? 'سنوي' : 'السنة الدراسية';
  if (lang === 'fr') return lv.semester === 1 ? 'Semestre I' : 'Semestre II';
  if (lang === 'short') return lv.semester === 1 ? 'س1' : 'س2';
  return lv.semester === 1 ? 'الأسدس الأول' : 'الأسدس الثاني';
}

export function semesterLabel(sem: 1 | 2 | undefined, lang: 'ar' | 'fr' = 'ar'): string {
  if (lang === 'fr') return sem === 2 ? 'Semestre II' : 'Semestre I';
  return sem === 2 ? 'الأسدس الثاني' : 'الأسدس الأول';
}

export interface BuiltCurriculum {
  level: LevelCurriculum;
  chapters: IndexedChapter[];
  chapterMap: Record<string, IndexedChapter>;
  items: IndexedItem[];
  units: Array<{ k: string; week: number }>;
  evUnit: Record<string, number>;
  totalResourceHours: number;
  totalAllHours: number;
  /** ساعات حصص المراجعة والدعم (RV) قبل الفرض المحروس الأخير */
  reviewHours: number;
  order: Array<['L', number] | ['E', string]>;
}

const builtCache: Record<string, BuiltCurriculum> = {};

export function getBuiltCurriculum(
  levelKey: string,
  customChapters?: ChapterRaw[]
): BuiltCurriculum {
  const hasCustom = Array.isArray(customChapters) && customChapters.length > 0;
  if (!hasCustom && builtCache[levelKey]) {
    return builtCache[levelKey];
  }

  const baseLevel = CURRICULA[levelKey] || CURRICULA[DEFAULT_LEVEL_KEY];
  const effectiveChapters = hasCustom ? customChapters! : baseLevel.chapters;
  const level: LevelCurriculum = hasCustom
    ? { ...baseLevel, chapters: effectiveChapters }
    : baseLevel;

  const units: Array<{ k: string; week: number }> = [];
  const evUnit: Record<string, number> = {};

  level.weeks.forEach((wk, wi) => {
    wk.forEach(([k, h]) => {
      if (!(k in evUnit) && !k.startsWith('L')) {
        evUnit[k] = units.length;
      }
      for (let i = 0; i < h; i++) {
        units.push({ k, week: wi + 1 });
      }
    });
  });

  const items: IndexedItem[] = [];
  const chapters: IndexedChapter[] = effectiveChapters.map((ch, chIdx) => {
    let chUnits = units
      .map((u, idx) => (u.k === ch.id ? idx : -1))
      .filter((idx) => idx >= 0);

    if (chUnits.length === 0 && ch.w && units.length > 0) {
      const m = ch.w.match(/(\d+)(?:\s*[–-]\s*(\d+))?/);
      if (m) {
        const wStart = Number(m[1]);
        const wEnd = m[2] ? Number(m[2]) : wStart;
        chUnits = units
          .map((u, idx) => (u.week >= wStart && u.week <= wEnd ? idx : -1))
          .filter((idx) => idx >= 0);
      }
    }

    const rawItems: Array<{
      id?: string;
      secIdx: number;
      badge: IndexedItem['badge'];
      ar: string;
      fr: string;
      weight: number;
    }> = [];
    ch.sections.forEach((sec, secIdx) => {
      sec.items.forEach((it) => {
        rawItems.push({
          id: it.id,
          secIdx,
          badge: it.badge,
          ar: it.ar,
          fr: it.fr,
          weight: it.weight ?? 1,
        });
      });
    });

    const totalWeight = rawItems.reduce((acc, it) => acc + it.weight, 0) || 1;
    let cumWeight = 0;
    const fallbackUnit = units.length > 0 ? units.length - 1 : 0;

    const chItems: IndexedItem[] = rawItems.map((raw, idx) => {
      const frac = cumWeight / totalWeight;
      cumWeight += raw.weight;
      const unitIndex =
        chUnits.length > 0
          ? chUnits[Math.min(chUnits.length - 1, Math.floor(frac * chUnits.length))]
          : fallbackUnit;
      const hours = (ch.h * raw.weight) / totalWeight;
      const indexed: IndexedItem = {
        id: raw.id || `${ch.id}.${idx + 1}`,
        ch: ch.id,
        secIdx: raw.secIdx,
        badge: raw.badge,
        ar: raw.ar,
        fr: raw.fr,
        weight: raw.weight,
        unit: unitIndex,
        hours,
      };
      items.push(indexed);
      return indexed;
    });

    return {
      ...ch,
      // رقم الدرس حسب موضعه في الأسدس (المعرّف L… ثابت لحفظ السجلات ولا يدل على الترتيب)
      n: chIdx + 1,
      units: chUnits,
      items: chItems,
    };
  });

  const chapterMap = Object.fromEntries(chapters.map((c) => [c.id, c]));
  const totalResourceHours = chapters.reduce((acc, c) => acc + c.h, 0);
  const totalAllHours = units.length;
  const reviewHours = units.filter((u) => u.k === 'RV').length;

  const order: Array<['L', number] | ['E', string]> = [];
  chapters.forEach((c) => {
    order.push(['L', c.n]);
    level.evals
      .filter((e) => e.after === c.id)
      .forEach((e) => order.push(['E', e.id]));
  });

  const built: BuiltCurriculum = {
    level,
    chapters,
    chapterMap,
    items,
    units,
    evUnit,
    totalResourceHours,
    totalAllHours,
    reviewHours,
    order,
  };

  if (!hasCustom) {
    builtCache[levelKey] = built;
  }
  return built;
}

export function getEventName(
  level: LevelCurriculum,
  key: string,
  lang: 'ar' | 'fr' = 'ar'
): string {
  if (key === 'RV') {
    return lang === 'fr' ? 'Séance de révision et soutien' : 'حصة مراجعة ودعم';
  }
  const ev = level.evals.find((x) => key.startsWith(x.id));
  if (!ev) return key;
  if (lang === 'fr') {
    const label = ev.type === 'DS' ? `DS ${ev.n}` : `DM ${ev.n}`;
    if (key.endsWith('g')) return `Remise ${label}`;
    if (key.endsWith('c')) return `Correction ${label}`;
    return `Passation ${label}`;
  }
  const label = ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي';
  if (key.endsWith('g')) return `إعطاء ${label} ${ev.n}`;
  if (key.endsWith('c')) return `تصحيح ${label} ${ev.n}`;
  return `إنجاز ${label} ${ev.n}`;
}
