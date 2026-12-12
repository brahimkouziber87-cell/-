import type {
  ChapterRaw,
  IndexedChapter,
  IndexedItem,
  LevelCurriculum,
} from '../types';
import { CURRICULA_1BAC_TC } from './curricula_1bac_tc';
import { CURRICULA_2BAC } from './curricula_2bac';
import { getTrackNorm } from './norms';

const RAW_CURRICULA: Record<string, LevelCurriculum> = {
  ...CURRICULA_2BAC,
  ...CURRICULA_1BAC_TC,
};

export const CURRICULA: Record<string, LevelCurriculum> = Object.fromEntries(
  Object.entries(RAW_CURRICULA).map(([k, lv]) => {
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

export interface BuiltCurriculum {
  level: LevelCurriculum;
  chapters: IndexedChapter[];
  chapterMap: Record<string, IndexedChapter>;
  items: IndexedItem[];
  units: Array<{ k: string; week: number }>;
  evUnit: Record<string, number>;
  totalResourceHours: number;
  totalAllHours: number;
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

  const baseLevel = CURRICULA[levelKey] || CURRICULA['2BSE_S1'];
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

    const parsedNum = Number(ch.id.replace(/^\D+/, ''));
    return {
      ...ch,
      n: Number.isFinite(parsedNum) && parsedNum > 0 ? parsedNum : chIdx + 1,
      units: chUnits,
      items: chItems,
    };
  });

  const chapterMap = Object.fromEntries(chapters.map((c) => [c.id, c]));
  const totalResourceHours = chapters.reduce((acc, c) => acc + c.h, 0);
  const totalAllHours = units.length;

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
