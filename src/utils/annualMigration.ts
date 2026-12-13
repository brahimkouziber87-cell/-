/**
 * ترحيل معطيات نظام الأسدسين إلى الدفتر السنوي.
 *
 * كان لكل مستوى دفتران مستقلان (مثلا 2BSE_S1 و 2BSE_S2). الدفتر السنوي (2BSE_Y) يجمع دروسهما في تسلسل واحد:
 * دروس الأسدس الأول تحتفظ بمعرفاتها، ودروس الأسدس الثاني وفروضه تُعاد ترقيمها (ANNUAL_SOURCES).
 * المعطيات القديمة لا تُحذف: تبقى في مفاتيحها الأصلية في localStorage.
 */
import { ANNUAL_SOURCES, type AnnualSource } from '../data/curricula';
import type { ChapterRaw, LessonPrepSheetData, SemesterState, StudentRecord } from '../types';

/** يحول معرف عنصر من الأسدس الثاني (L2.3) إلى معرفه السنوي (L8.3) */
function remapItemId(itemId: string, src: AnnualSource): string {
  const dot = itemId.indexOf('.');
  if (dot < 0) return src.chapterMap[itemId] ?? itemId;
  const ch = itemId.slice(0, dot);
  const mapped = src.chapterMap[ch];
  return mapped ? mapped + itemId.slice(dot) : itemId;
}

/** يحول مفتاحا من نوع `${classId}|${...}` بتحويل الجزء الثاني */
function remapPairKey(key: string, fn: (rest: string) => string): string {
  const bar = key.indexOf('|');
  if (bar < 0) return key;
  return key.slice(0, bar + 1) + fn(key.slice(bar + 1));
}

const remapEventKey = (k: string, src: AnnualSource) => src.eventMap[k] ?? k;

function remapS2Chapters(chapters: ChapterRaw[], src: AnnualSource, firstFreeIndex: number): ChapterRaw[] {
  let next = firstFreeIndex;
  const used = new Set(Object.values(src.chapterMap));
  return chapters.map((c) => {
    let id = src.chapterMap[c.id];
    if (!id) {
      // درس أضافه الأستاذ في الأسدس الثاني: معرف جديد غير مستعمل
      while (used.has(`L${next}`)) next++;
      id = `L${next++}`;
      used.add(id);
      src.chapterMap[c.id] = id;
    }
    return {
      ...c,
      id,
      semester: 2 as const,
      sections: c.sections.map((sec) => ({
        ...sec,
        items: sec.items.map((it) => (it.id ? { ...it, id: remapItemId(it.id, src) } : it)),
      })),
    };
  });
}

function mergeStudents(s1: StudentRecord[], s2: StudentRecord[], src: AnnualSource): StudentRecord[] {
  const out = s1.map((st) => ({ ...st, grades: { ...st.grades } }));
  const norm = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  s2.forEach((st) => {
    const grades: StudentRecord['grades'] = {};
    Object.entries(st.grades || {}).forEach(([k, v]) => {
      // الأنشطة (ACT) تبقى من الأسدس الأول
      if (k === 'ACT') return;
      grades[remapEventKey(k, src)] = v;
    });
    const match =
      out.find((o) => o.classId === st.classId && st.massarCode && o.massarCode === st.massarCode) ||
      out.find((o) => o.classId === st.classId && norm(o.fullName) === norm(st.fullName)) ||
      out.find((o) => o.id === st.id && o.classId === st.classId);
    if (match) {
      Object.entries(grades).forEach(([k, v]) => {
        if (v !== '' && v !== undefined) match.grades[k] = v;
      });
      if (!match.massarCode && st.massarCode) match.massarCode = st.massarCode;
      if (!match.internalId && st.internalId) match.internalId = st.internalId;
      if (!match.birthDate && st.birthDate) match.birthDate = st.birthDate;
    } else {
      out.push({ ...st, id: out.some((o) => o.id === st.id) ? `S2-${st.id}` : st.id, grades });
    }
  });
  return out;
}

/**
 * يدمج حالتي الأسدسين (المحمَّلتين ومعهما صفحات أوراق الفروض) في حالة الدفتر السنوي.
 * `s1Default` و `s2Default`: دروس البرنامج الافتراضي لكل أسدس (لبناء الدروس المخصصة عند الحاجة).
 */
export function mergeSemesterStates(
  annualKey: string,
  s1: SemesterState | null,
  s2: SemesterState | null,
  defaults: {
    s1Chapters: ChapterRaw[];
    s2Chapters: ChapterRaw[];
    defaultWeek1?: string;
    s1DefaultHolidays?: SemesterState['config']['holidays'];
    betweenHolidays?: SemesterState['config']['holidays'];
  }
): SemesterState | null {
  const baseSrc = ANNUAL_SOURCES[annualKey];
  if (!baseSrc || (!s1 && !s2)) return null;
  // نسخة قابلة للتعديل (قد تُضاف معرفات دروس مخصصة)
  const src: AnnualSource = { ...baseSrc, chapterMap: { ...baseSrc.chapterMap }, eventMap: { ...baseSrc.eventMap } };
  const base = (s1 ?? s2)!;

  // الدروس المخصصة: إن عدّل الأستاذ دروس أحد الأسدسين نبني لائحة سنوية كاملة
  let customChapters: ChapterRaw[] | undefined;
  if (s1?.customChapters?.length || s2?.customChapters?.length) {
    const c1 = (s1?.customChapters?.length ? s1.customChapters : defaults.s1Chapters).map((c) => ({
      ...c,
      semester: 1 as const,
    }));
    const maxS1 = c1.reduce((m, c) => Math.max(m, Number(c.id.replace(/^\D+/, '')) || 0), 0);
    const c2 = remapS2Chapters(
      s2?.customChapters?.length ? s2.customChapters : defaults.s2Chapters,
      src,
      Math.max(maxS1 + 1, c1.length + 1)
    );
    customChapters = [...c1, ...c2];
  }

  const real: SemesterState['real'] = { ...(s1?.real ?? {}) };
  Object.entries(s2?.real ?? {}).forEach(([k, v]) => {
    real[remapPairKey(k, (rest) => remapItemId(rest, src))] = v;
  });

  const ev: SemesterState['ev'] = { ...(s1?.ev ?? {}) };
  Object.entries(s2?.ev ?? {}).forEach(([k, v]) => {
    ev[remapPairKey(k, (rest) => remapEventKey(rest, src))] = v;
  });

  const freeSessions = [
    ...(s1?.freeSessions ?? []),
    ...(s2?.freeSessions ?? []).map((f) => ({
      ...f,
      id: `S2-${f.id}`,
      chapterId: f.chapterId ? (src.chapterMap[f.chapterId] ?? f.chapterId) : f.chapterId,
    })),
  ];

  const lessonSheets: Record<string, LessonPrepSheetData> = { ...(s1?.lessonSheets ?? {}) };
  Object.entries(s2?.lessonSheets ?? {}).forEach(([k, sheet]) => {
    const bar = k.indexOf('|');
    const ch = bar < 0 ? k : k.slice(0, bar);
    const mapped = src.chapterMap[ch] ?? ch;
    lessonSheets[mapped + (bar < 0 ? '' : k.slice(bar))] = { ...sheet, chapterId: src.chapterMap[sheet.chapterId] ?? sheet.chapterId };
  });

  // الأقسام: أقسام الأسدس الأول، مع إضافة أي قسم لا يوجد إلا في الأسدس الثاني
  const classes = [...base.config.classes];
  (s2?.config.classes ?? []).forEach((c) => {
    if (!classes.some((x) => x.id === c.id)) classes.push(c);
  });
  const holidays = [...(s1 ? s1.config.holidays : (defaults.s1DefaultHolidays ?? []))];
  const pushUniqueHoliday = (h: SemesterState['config']['holidays'][number]) => {
    if (!holidays.some((x) => x.from === h.from && x.to === h.to)) holidays.push(h);
  };
  (defaults.betweenHolidays ?? []).forEach(pushUniqueHoliday);
  (s2?.config.holidays ?? []).forEach(pushUniqueHoliday);
  holidays.sort((a, b) => a.from.localeCompare(b.from));

  return {
    ...base,
    levelKey: annualKey,
    config: {
      ...base.config,
      week1: s1?.config.week1 || defaults.defaultWeek1 || base.config.week1,
      classes,
      holidays,
    },
    real,
    ev,
    freeSessions,
    diagnostic: s1?.diagnostic ?? base.diagnostic,
    students: mergeStudents(s1?.students ?? [], s2?.students ?? [], src),
    meetings: [
      ...(s1?.meetings ?? []),
      ...(s2?.meetings ?? []).filter((m) => m.date || m.agenda || m.decisions).map((m) => ({ ...m, id: `S2-${m.id}` })),
    ],
    absences: [...(s1?.absences ?? []), ...(s2?.absences ?? []).map((a) => ({ ...a, id: `S2-${a.id}` }))],
    bilanSummary: [s1?.bilanSummary, s2?.bilanSummary].filter((t) => t && t.trim()).join('\n\n'),
    ...(customChapters ? { customChapters } : { customChapters: undefined }),
    ...(Object.keys(lessonSheets).length ? { lessonSheets } : {}),
  };
}
