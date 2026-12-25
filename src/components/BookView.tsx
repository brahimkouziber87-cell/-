import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  Clock,
  CornerDownLeft,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type {
  ChapterRaw,
  CurriculumItemRaw,
  ItemBadge,
  LangMode,
  LogStatus,
  SemesterState,
} from '../types';
import {
  computeClassSlots,
  DAYS_AR,
  findMismatchedSessionHourKeys,
  formatDateFR,
  formatHoursLabel,
  freeSessionDetail,
  formatSessionDurationAR,
  getChapterFreeSessions,
  getLogEntry,
  getLoggedItemHours,
  getOfficialClassDateHours,
  getSessionDisplayHours,
  isItemCompleted,
  suggestedItemDate,
} from '../utils/schedule';
import {
  evaluateSessionDate,
  findLegacyHolidayViolations,
  type LegacyHolidayViolation,
  type SessionDateEvaluation,
} from '../utils/sessionValidation';
import { MathText } from './MathText';
import { getLessonDidactics } from '../data/lessonDidactics';
import { makeUid } from '../utils/storage';

interface BookViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode: LangMode;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onToast?: (msg: string) => void;
}

type FilterMode = 'all' | 'done' | 'pending' | 'in_progress' | 'tice';

const ITEM_BADGES: ItemBadge[] = [
  'نشاط بنائي',
  'تعريف',
  'خاصية',
  'مبرهنة',
  'طريقة',
  'تطبيق',
  'تذكير',
  'TICE',
];

function makeItemUid(chapterId: string): string {
  return makeUid(`${chapterId}.U`);
}

function cloneChapters(chapters: ChapterRaw[]): ChapterRaw[] {
  return chapters.map((ch) => {
    let rawIdx = 1;
    return {
      id: ch.id,
      ar: ch.ar,
      fr: ch.fr,
      h: ch.h,
      w: ch.w,
      capacities: [...ch.capacities],
      capacitiesFR: [...ch.capacitiesFR],
      sections: ch.sections.map((s) => ({
        ar: s.ar,
        fr: s.fr,
        items: s.items.map((it) => {
          const stableId = it.id || `${ch.id}.${rawIdx}`;
          rawIdx++;
          return { ...it, id: stableId };
        }),
      })),
    };
  });
}

export const BookView: React.FC<BookViewProps> = ({
  state,
  curriculum,
  langMode,
  onUpdateState,
  onToast,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [editMode, setEditMode] = useState(false);
  // مطوية افتراضيا: أول درس يظهر دون تمرير طويل؛ تُفتح بزر «إظهار» أو باختيار قسم
  const [showRosterPanel, setShowRosterPanel] = useState(false);
  const [rosterClassId, setRosterClassId] = useState<string>(state.config.classes[0]?.id || '');
  const [studentQuery, setStudentQuery] = useState('');
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(curriculum.chapters.map((c, idx) => [c.id, idx === 0]))
  );

  // Add new chapter form state
  const [showNewChapter, setShowNewChapter] = useState(false);
  const [newChAr, setNewChAr] = useState('');
  const [newChFr, setNewChFr] = useState('');
  const [newChHours, setNewChHours] = useState(6);
  const [newChWeeks, setNewChWeeks] = useState('14 – 15');

  // Edit chapter header inline state
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [chDraft, setChDraft] = useState<{ ar: string; fr: string; h: number; w: string }>({
    ar: '',
    fr: '',
    h: 6,
    w: '',
  });

  // Add capacity state per chapter
  const [newCapByCh, setNewCapByCh] = useState<Record<string, { ar: string; fr: string }>>({});

  // Add section state per chapter
  const [newSecByCh, setNewSecByCh] = useState<Record<string, { ar: string; fr: string }>>({});

  // Edit section title inline
  const [editingSectionKey, setEditingSectionKey] = useState<string | null>(null);
  const [secDraft, setSecDraft] = useState<{ ar: string; fr: string }>({ ar: '', fr: '' });

  // Add item form state keyed by `${chId}|${secIdx}`
  const [addingItemKey, setAddingItemKey] = useState<string | null>(null);
  const [newItemDraft, setNewItemDraft] = useState<CurriculumItemRaw>({
    badge: 'تعريف',
    ar: '',
    fr: '',
    weight: 1,
  });

  // Edit existing item inline keyed by item.id
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemDraft, setItemDraft] = useState<CurriculumItemRaw>({
    badge: 'تعريف',
    ar: '',
    fr: '',
    weight: 1,
  });

  const isCustomized = Boolean(state.customChapters && state.customChapters.length > 0);

  const slotsByClass = useMemo(
    () =>
      Object.fromEntries(
        state.config.classes.map((c) => [c.id, computeClassSlots(state, c.id)])
      ),
    [state]
  );

  const [pendingDateWarningByCell, setPendingDateWarningByCell] = useState<
    Record<string, { attemptedDate: string; evaluation: SessionDateEvaluation }>
  >({});

  const mismatchedHourKeys = useMemo(
    () => findMismatchedSessionHourKeys(state, curriculum),
    [state, curriculum]
  );

  const legacyHolidayViolations = useMemo(
    () => findLegacyHolidayViolations(state, curriculum),
    [state, curriculum]
  );

  const legacyLessonViolationMap = useMemo(() => {
    const map = new Map<string, LegacyHolidayViolation>();
    legacyHolidayViolations.forEach((v) => {
      if (v.kind === 'lesson') map.set(`${v.classId}|${v.refId}`, v);
    });
    return map;
  }, [legacyHolidayViolations]);

  const legacyFreeViolationMap = useMemo(() => {
    const map = new Map<string, LegacyHolidayViolation>();
    legacyHolidayViolations.forEach((v) => {
      if (v.kind === 'free') map.set(v.refId, v);
    });
    return map;
  }, [legacyHolidayViolations]);

  const handleMigrateLegacyViolation = (v: LegacyHolidayViolation) => {
    if (!v.nextValid) {
      onToast?.('تعذر العثور على موعد صالح بعد العطلة لهذا القسم');
      return;
    }
    const target = v.nextValid;
    onUpdateState((prev) => {
      if (v.kind === 'lesson') {
        const key = `${v.classId}|${v.refId}`;
        const existing = prev.real[key];
        if (!existing) return prev;
        const copy = { ...existing, date: target.date };
        delete copy.actualHours;
        delete copy.sessionHours;
        return { ...prev, real: { ...prev.real, [key]: copy } };
      }
      return {
        ...prev,
        freeSessions: prev.freeSessions.map((fs) =>
          fs.id === v.refId
            ? { ...fs, date: target.date, duration: target.durationHours }
            : fs
        ),
      };
    });
    onToast?.(
      `تم ترحيل الحصة إلى ${target.dayName} ${formatDateFR(target.date)} (${target.rangeLabel})`
    );
  };

  const handleMigrateAllLegacyViolations = () => {
    const migratable = legacyHolidayViolations.filter((v) => Boolean(v.nextValid));
    if (!migratable.length) return;
    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      const freeTargetMap = new Map<string, NonNullable<LegacyHolidayViolation['nextValid']>>();
      for (const v of migratable) {
        if (!v.nextValid) continue;
        if (v.kind === 'lesson') {
          const key = `${v.classId}|${v.refId}`;
          const existing = nextReal[key];
          if (existing) {
            const copy = { ...existing, date: v.nextValid.date };
            delete copy.actualHours;
            delete copy.sessionHours;
            nextReal[key] = copy;
          }
        } else {
          freeTargetMap.set(v.refId, v.nextValid);
        }
      }
      return {
        ...prev,
        real: nextReal,
        freeSessions: freeTargetMap.size
          ? prev.freeSessions.map((fs) => {
              const tgt = freeTargetMap.get(fs.id);
              return tgt ? { ...fs, date: tgt.date, duration: tgt.durationHours } : fs;
            })
          : prev.freeSessions,
      };
    });
    onToast?.(`تم ترحيل ${migratable.length} سجل إلى أقرب حصص صالحة بعد العطل`);
  };

  const handleSyncHoursToOfficial = () => {
    if (!mismatchedHourKeys.length) return;
    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      mismatchedHourKeys.forEach((key) => {
        const cur = nextReal[key];
        if (!cur) return;
        const copy = { ...cur };
        delete copy.actualHours;
        delete copy.sessionHours;
        nextReal[key] = copy;
      });
      return { ...prev, real: nextReal };
    });
    onToast?.(`تمت مطابقة مدد الحصص (${mismatchedHourKeys.length} سجل) مع الجدول الرسمي للأقسام`);
  };

  const toggleChapter = (id: string) => {
    setOpenChapters((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = (open: boolean) => {
    setOpenChapters(Object.fromEntries(curriculum.chapters.map((c) => [c.id, open])));
  };

  const mutateChapters = (fn: (chapters: ChapterRaw[]) => ChapterRaw[]) => {
    onUpdateState((prev) => {
      const base = cloneChapters(
        prev.customChapters && prev.customChapters.length > 0
          ? prev.customChapters
          : curriculum.level.chapters
      );
      const nextChapters = fn(base);
      return {
        ...prev,
        customChapters: nextChapters,
      };
    });
  };

  const handleResetOfficial = () => {
    onUpdateState((prev) => {
      const copy = { ...prev };
      delete copy.customChapters;
      return copy;
    });
    setEditingChapterId(null);
    setEditingItemId(null);
    setEditingSectionKey(null);
    onToast?.('تمت استعادة المحاور والفقرات الرسمية للبرنامج');
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChAr.trim()) return;
    const maxNum = curriculum.chapters.reduce((acc, c) => {
      const num = Number(c.id.replace(/^\D+/, ''));
      return Number.isFinite(num) ? Math.max(acc, num) : acc;
    }, curriculum.chapters.length);
    const nextId = `L${maxNum + 1}`;
    const nextChapter: ChapterRaw = {
      id: nextId,
      ar: newChAr.trim(),
      fr: newChFr.trim() || newChAr.trim(),
      h: Math.max(1, Number(newChHours) || 4),
      w: newChWeeks.trim() || '—',
      capacities: [],
      capacitiesFR: [],
      sections: [
        {
          ar: 'I. المحور الأول',
          fr: 'I. Première partie',
          items: [
            {
              id: makeItemUid(nextId),
              badge: 'نشاط بنائي',
              ar: 'نشاط تمهيدي لبناء المفهوم',
              fr: 'Activité préparatoire',
              weight: 1,
            },
          ],
        },
      ],
    };
    mutateChapters((chs) => [...chs, nextChapter]);
    setOpenChapters((prev) => ({ ...prev, [nextId]: true }));
    setNewChAr('');
    setNewChFr('');
    setShowNewChapter(false);
    onToast?.('تمت إضافة الدرس الجديد إلى البرنامج');
  };

  const updateCell = (
    classId: string,
    itemId: string,
    field: 'date' | 'note' | 'homework' | 'status' | 'actualHours' | 'sessionHours',
    value: string
  ) => {
    onUpdateState((prev) => {
      const key = `${classId}|${itemId}`;
      const existing = prev.real[key] || {};
      const updated = { ...existing };

      if (field === 'sessionHours') {
        const trimmed = value.trim();
        if (!trimmed) {
          delete updated.sessionHours;
          delete updated.actualHours;
        } else {
          const parsed = Number(trimmed);
          if (Number.isFinite(parsed) && parsed > 0) {
            const whole = Math.min(12, Math.max(1, Math.round(parsed)));
            updated.sessionHours = whole;
            const targetDate = updated.date;
            const sameDateSiblings = targetDate
              ? curriculum.items.filter(
                  (other) =>
                    other.id !== itemId &&
                    prev.real[`${classId}|${other.id}`]?.date === targetDate
                ).length
              : 0;
            if (sameDateSiblings === 0) {
              updated.actualHours = whole;
            } else {
              delete updated.actualHours;
            }
          }
        }
      } else if (field === 'actualHours') {
        const trimmed = value.trim();
        if (!trimmed) {
          delete updated.actualHours;
        } else {
          const parsed = Number(trimmed);
          if (Number.isFinite(parsed) && parsed > 0) {
            updated.actualHours = Math.min(12, Math.max(0.25, Math.round(parsed * 100) / 100));
          }
        }
      } else {
        (updated as Record<string, unknown>)[field] = value || undefined;
        if (field === 'date' && value && !updated.status) {
          updated.status = 'done' as LogStatus;
        }
        if (field === 'date' && !value) {
          delete updated.slotStart;
        }
      }

      const nextReal = { ...prev.real };
      if (
        !updated.date &&
        !updated.note &&
        !updated.homework &&
        updated.actualHours === undefined &&
        updated.sessionHours === undefined
      ) {
        delete nextReal[key];
      } else {
        nextReal[key] = updated;
      }
      return { ...prev, real: nextReal };
    });
  };

  const handleCellDateChange = (
    classId: string,
    itemId: string,
    nextDate: string,
    options?: {
      allowUnscheduled?: boolean;
      explicitSessionHours?: number;
      explicitSlotStart?: string;
    }
  ) => {
    const cellKey = `${classId}|${itemId}`;
    const clean = nextDate.trim();
    if (!clean) {
      setPendingDateWarningByCell((prev) => {
        if (!(cellKey in prev)) return prev;
        const copy = { ...prev };
        delete copy[cellKey];
        return copy;
      });
      updateCell(classId, itemId, 'date', '');
      return;
    }

    const evalRes = evaluateSessionDate(state, classId, clean);
    if (evalRes.isBlocked) {
      setPendingDateWarningByCell((prev) => ({
        ...prev,
        [cellKey]: { attemptedDate: clean, evaluation: evalRes },
      }));
      onToast?.(evalRes.blockMessage || 'ممنوع تسجيل حصة في يوم عطلة');
      return;
    }

    if (
      evalRes.scheduleStatus === 'unscheduled_day' &&
      evalRes.hasConfiguredTimetable &&
      !options?.allowUnscheduled
    ) {
      setPendingDateWarningByCell((prev) => ({
        ...prev,
        [cellKey]: { attemptedDate: clean, evaluation: evalRes },
      }));
      return;
    }

    setPendingDateWarningByCell((prev) => {
      if (!(cellKey in prev)) return prev;
      const copy = { ...prev };
      delete copy[cellKey];
      return copy;
    });

    onUpdateState((prev) => {
      const existing = prev.real[cellKey] || {};
      const dateChanged = existing.date !== clean;
      const updated = {
        ...existing,
        date: clean,
        status: existing.status || ('done' as LogStatus),
      };

      if (options?.explicitSlotStart !== undefined) {
        if (options.explicitSlotStart) updated.slotStart = options.explicitSlotStart;
        else delete updated.slotStart;
      } else if (dateChanged) {
        if (evalRes.scheduleStatus === 'single_slot' && evalRes.scheduledSlots[0]) {
          updated.slotStart = evalRes.scheduledSlots[0].startH;
        } else if (evalRes.scheduleStatus === 'multiple_slots' && evalRes.defaultSlot) {
          updated.slotStart = evalRes.defaultSlot.startH;
        } else {
          delete updated.slotStart;
        }
      }

      if (options?.explicitSessionHours !== undefined) {
        const whole = Math.min(12, Math.max(1, Math.round(options.explicitSessionHours)));
        updated.sessionHours = whole;
        const sameDateSiblings = curriculum.items.filter(
          (other) => other.id !== itemId && prev.real[`${classId}|${other.id}`]?.date === clean
        ).length;
        if (sameDateSiblings === 0) {
          updated.actualHours = whole;
        } else {
          delete updated.actualHours;
        }
      } else if (dateChanged) {
        if (evalRes.scheduleStatus === 'single_slot') {
          delete updated.actualHours;
          delete updated.sessionHours;
        } else if (evalRes.scheduleStatus === 'multiple_slots' && evalRes.defaultSlot) {
          const whole = Math.min(12, Math.max(1, Math.round(evalRes.defaultSlot.durationHours)));
          updated.sessionHours = whole;
          const sameDateSiblings = curriculum.items.filter(
            (other) => other.id !== itemId && prev.real[`${classId}|${other.id}`]?.date === clean
          ).length;
          if (sameDateSiblings === 0) {
            updated.actualHours = whole;
          } else {
            delete updated.actualHours;
          }
        }
      }

      return {
        ...prev,
        real: {
          ...prev.real,
          [cellKey]: updated,
        },
      };
    });
  };

  const normalizedQuery = query.trim().toLowerCase();

  const activeRosterClass = useMemo(
    () =>
      state.config.classes.find((c) => c.id === rosterClassId) ??
      state.config.classes[0] ??
      null,
    [state.config.classes, rosterClassId]
  );

  const classStudents = useMemo(() => {
    if (!activeRosterClass) return [];
    return state.students
      .filter((st) => st.classId === activeRosterClass.id)
      .map((st, idx) => ({ ...st, orderNum: idx + 1 }));
  }, [state.students, activeRosterClass]);

  const hasRosterBirthDates = useMemo(
    () => classStudents.some((st) => Boolean(st.birthDate?.trim())),
    [classStudents]
  );

  const filteredClassStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return classStudents;
    return classStudents.filter(
      (st) =>
        st.fullName.toLowerCase().includes(q) ||
        st.massarCode.toLowerCase().includes(q) ||
        String(st.orderNum) === q ||
        (st.internalId && st.internalId.toLowerCase().includes(q))
    );
  }, [classStudents, studentQuery]);

  return (
    <div className="space-y-5">
      {/* Search, Filter & Curriculum Customization Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث في فقرات الدروس، المصطلحات أو الملاحظات..."
              className="w-full pr-9 pl-3 py-1.5 text-xs border border-slate-200 bg-slate-50/70 focus:bg-white rounded-lg focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg text-xs">
              {(
                [
                  ['all', 'الكل'],
                  ['done', 'المنجز'],
                  ['pending', 'المتبقي'],
                  ['in_progress', 'قيد الإنجاز'],
                  ['tice', 'TICE'],
                ] as Array<[FilterMode, string]>
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                    filter === k
                      ? 'bg-white text-teal-950 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => expandAll(true)}
                className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 whitespace-nowrap transition-colors"
              >
                فتح الكل
              </button>
              <button
                type="button"
                onClick={() => expandAll(false)}
                className="px-2.5 py-1 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-50 whitespace-nowrap transition-colors"
              >
                طيّ الكل
              </button>
            </div>
          </div>
        </div>

        {/* Customization Action Row */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border transition-colors ${
                editMode
                  ? 'bg-teal-900 text-white border-teal-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-teal-950'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editMode ? 'إنهاء تعديل المحاور' : 'تعديل المحاور والفقرات'}
            </button>

            {editMode && (
              <button
                type="button"
                onClick={() => setShowNewChapter((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-teal-900 text-white hover:bg-teal-950 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة درس جديد
              </button>
            )}

            {mismatchedHourKeys.length > 0 && (
              <button
                type="button"
                onClick={handleSyncHoursToOfficial}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-800/25 text-teal-950 bg-teal-50/70 hover:bg-teal-100/80 font-semibold transition-colors"
                title="تصحيح السجلات ذات المدة اليدوية المخالفة لتتطابق تلقائياً مع جدول الحصص الرسمي لكل قسم"
              >
                <RotateCcw className="w-3.5 h-3.5 text-teal-800" />
                مطابقة مدد الحصص ({mismatchedHourKeys.length})
              </button>
            )}

            {legacyHolidayViolations.length > 0 && (
              <button
                type="button"
                onClick={handleMigrateAllLegacyViolations}
                className="no-print print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 text-red-900 bg-red-50 hover:bg-red-100/80 font-semibold transition-colors"
                title="ترحيل الحصص المسجلة سابقاً في أيام العطل إلى أقرب حصة صالحة دون حذفها"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-700" />
                ترحيل حصص صادفت عطلة ({legacyHolidayViolations.length})
              </button>
            )}

            {isCustomized && (
              <button
                type="button"
                onClick={handleResetOfficial}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300/80 text-amber-900 bg-amber-50/70 hover:bg-amber-100/80 font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                استعادة البرنامج الرسمي
              </button>
            )}
          </div>

          {isCustomized && (
            <span className="text-slate-500 tabular-nums">
              نسخة مخصّصة · {curriculum.chapters.length} دروس · {curriculum.items.length} فقرة
            </span>
          )}
        </div>

        {/* New Chapter Creation Form */}
        {editMode && showNewChapter && (
          <form
            onSubmit={handleAddChapter}
            className="mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs"
          >
            <input
              type="text"
              required
              value={newChAr}
              onChange={(e) => setNewChAr(e.target.value)}
              placeholder="عنوان الدرس بالعربية..."
              className="border border-slate-300 rounded-md px-2.5 py-1.5 bg-white"
            />
            <input
              type="text"
              value={newChFr}
              onChange={(e) => setNewChFr(e.target.value)}
              placeholder="Titre en français..."
              className="ltr-inline border border-slate-300 rounded-md px-2.5 py-1.5 bg-white"
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={40}
                value={newChHours}
                onChange={(e) => setNewChHours(Number(e.target.value))}
                placeholder="الساعات"
                className="w-20 border border-slate-300 rounded-md px-2 py-1.5 bg-white tabular-nums"
              />
              <input
                type="text"
                value={newChWeeks}
                onChange={(e) => setNewChWeeks(e.target.value)}
                placeholder="الأسابيع"
                className="flex-1 border border-slate-300 rounded-md px-2 py-1.5 bg-white"
              />
            </div>
            <div className="flex items-center gap-2 justify-end">
              <button
                type="submit"
                className="px-3 py-1.5 bg-teal-900 text-white rounded-md font-semibold hover:bg-teal-950"
              >
                حفظ الدرس
              </button>
              <button
                type="button"
                onClick={() => setShowNewChapter(false)}
                className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-700"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Nominal Student Roster Card inside Cahier de Textes */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <Users className="w-4 h-4 text-teal-800 shrink-0" />
            <h3 className="font-bold text-sm text-slate-900">
              لائحة التلاميذ المسجلين في دفتر النصوص
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {activeRosterClass ? (
                <>
                  <span className="ltr-inline font-semibold text-slate-700">
                    {activeRosterClass.nom}
                  </span>
                  <span aria-hidden="true"> · </span>
                  {classStudents.length} تلميذ
                  {state.config.classes.length > 1 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      الإجمالي: {state.students.length}
                    </>
                  )}
                </>
              ) : (
                'لا توجد أقسام مضافة'
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {state.config.classes.length > 1 && (
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-xs">
                {state.config.classes.map((cls) => {
                  const active = activeRosterClass?.id === cls.id;
                  const count = state.students.filter((st) => st.classId === cls.id).length;
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => {
                        setRosterClassId(cls.id);
                        setShowRosterPanel(true);
                      }}
                      className={`px-2.5 py-1 rounded-md ltr-inline whitespace-nowrap transition-colors tabular-nums ${
                        active
                          ? 'bg-white text-teal-950 font-bold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cls.nom} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowRosterPanel((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 bg-white text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {showRosterPanel ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  إخفاء الجدول
                </>
              ) : (
                <>
                  <ChevronLeft className="w-3.5 h-3.5" />
                  عرض الجدول
                </>
              )}
            </button>
          </div>
        </div>

        {showRosterPanel && (
          <div>
            {classStudents.length === 0 ? (
              <div className="px-4 sm:px-5 py-5 text-xs text-slate-600 text-center">
                لا توجد لائحة تلاميذ مسجلة{' '}
                {activeRosterClass ? (
                  <>
                    لقسم <strong className="ltr-inline text-slate-800">{activeRosterClass.nom}</strong>
                  </>
                ) : (
                  'لهذا المستوى'
                )}{' '}
                بعد. يمكنك استيراد اللوائح الرسمية مباشرة من ملف مسار (NotesCC) أو إضافتها من تبويب «التلاميذ ومسار».
              </div>
            ) : (
              <>
                <div className="px-4 sm:px-5 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="تصفية بالاسم، الرقم الترتيبي أو رقم مسار..."
                      className="w-full pr-8 pl-7 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:border-teal-700"
                    />
                    {studentQuery && (
                      <button
                        type="button"
                        onClick={() => setStudentQuery('')}
                        aria-label="مسح البحث"
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    المعروض: {filteredClassStudents.length} من {classStudents.length}
                  </span>
                </div>

                <div className="max-h-[340px] overflow-y-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead className="sticky top-0 z-10 bg-teal-900 text-white">
                      <tr>
                        <th className="py-2 px-3 border-b border-teal-800 w-24 text-center font-semibold">
                          الرقم الترتيبي
                        </th>
                        <th className="py-2 px-3 border-b border-teal-800 w-36 text-center font-semibold">
                          رقم مسار
                        </th>
                        <th className="py-2 px-3 border-b border-teal-800 text-right font-semibold">
                          الاسم الكامل
                        </th>
                        {hasRosterBirthDates && (
                          <th className="py-2 px-3 border-b border-teal-800 w-28 text-center font-semibold">
                            تاريخ الازدياد
                          </th>
                        )}
                        <th className="py-2 px-3 border-b border-teal-800 text-right font-semibold">
                          ملاحظات
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredClassStudents.length === 0 ? (
                        <tr>
                          <td
                            colSpan={hasRosterBirthDates ? 5 : 4}
                            className="py-5 px-3 text-center text-slate-500"
                          >
                            لا يوجد تلميذ مطابق لعبارة البحث.
                          </td>
                        </tr>
                      ) : (
                        filteredClassStudents.map((st, rowIdx) => (
                          <tr
                            key={st.id}
                            className={rowIdx % 2 === 1 ? 'bg-slate-50/70 hover:bg-teal-50/40' : 'bg-white hover:bg-teal-50/40'}
                          >
                            <td className="py-2 px-3 text-center font-mono-num tabular-nums font-semibold text-teal-950">
                              {st.orderNum}
                            </td>
                            <td className="py-2 px-3 text-center ltr-inline font-mono-num tabular-nums text-slate-700">
                              {st.massarCode || '—'}
                            </td>
                            <td className="py-2 px-3 font-medium text-slate-900">
                              {st.fullName}
                              {st.internalId && (
                                <span className="mr-2 text-2xs font-normal text-slate-500 font-mono-num tabular-nums">
                                  #{st.internalId}
                                </span>
                              )}
                            </td>
                            {hasRosterBirthDates && (
                              <td className="py-2 px-3 text-center ltr-inline font-mono-num tabular-nums text-slate-600">
                                {st.birthDate || '—'}
                              </td>
                            )}
                            <td className="py-2 px-3 text-slate-600">
                              {st.note || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Chapters Accordion */}
      <div className="space-y-4">
        {curriculum.chapters.map((chapter, chapterIdx) => {
          const matchingItems = chapter.items.filter((it) => {
            if (normalizedQuery) {
              const hay = `${it.ar} ${it.fr} ${it.badge} ${chapter.ar} ${chapter.fr}`.toLowerCase();
              if (!hay.includes(normalizedQuery)) return false;
            }
            if (filter === 'tice') {
              return it.badge === 'TICE' || it.badge === 'نشاط بنائي';
            }
            if (filter === 'done') {
              return state.config.classes.some((c) =>
                isItemCompleted(getLogEntry(state, c.id, it.id))
              );
            }
            if (filter === 'in_progress') {
              return state.config.classes.some(
                (c) => getLogEntry(state, c.id, it.id).status === 'in_progress'
              );
            }
            if (filter === 'pending') {
              return state.config.classes.some(
                (c) => !isItemCompleted(getLogEntry(state, c.id, it.id))
              );
            }
            return true;
          });

          if ((normalizedQuery || filter !== 'all') && matchingItems.length === 0) {
            return null;
          }

          const isOpen = Boolean(openChapters[chapter.id] || normalizedQuery || filter !== 'all');
          const firstClass = state.config.classes[0];
          const firstClassId = firstClass?.id;
          const doneInFirst = firstClassId
            ? chapter.items.filter((it) =>
                isItemCompleted(getLogEntry(state, firstClassId, it.id))
              ).length
            : 0;
          const chapterFreeSessions = getChapterFreeSessions(
            state,
            curriculum,
            chapter.id
          );

          const isEditingThisChapter = editingChapterId === chapter.id;

          return (
            <div
              key={chapter.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="bg-teal-900 text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleChapter(chapter.id)}
                  className="flex items-center gap-2.5 min-w-0 text-right flex-1 hover:opacity-95"
                >
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <ChevronLeft className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  <span className="font-bold text-base">
                    الدرس {chapter.n}: {langMode === 'biof' ? chapter.fr : chapter.ar}
                  </span>
                  {langMode === 'bilingual' && (
                    <span className="text-xs text-teal-200 ltr-inline hidden sm:inline">
                      — {chapter.fr}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-3 text-xs text-teal-100 tabular-nums">
                  <span>الأسابيع {chapter.w}</span>
                  <span aria-hidden="true">·</span>
                  <span>{chapter.h} س</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {doneInFirst}/{chapter.items.length} منجز
                    {firstClass && state.config.classes.length > 1 ? ` (${firstClass.nom})` : ''}
                  </span>
                  {editMode && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChapterId(chapter.id);
                          setChDraft({
                            ar: chapter.ar,
                            fr: chapter.fr,
                            h: chapter.h,
                            w: chapter.w,
                          });
                          setOpenChapters((prev) => ({ ...prev, [chapter.id]: true }));
                        }}
                        title="تعديل بيانات الدرس"
                        className="p-1 rounded hover:bg-teal-800 text-amber-200"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {curriculum.chapters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (editingChapterId === chapter.id) setEditingChapterId(null);
                            mutateChapters((chs) => chs.filter((_, i) => i !== chapterIdx));
                            onToast?.('تم حذف الدرس');
                          }}
                          title="حذف الدرس"
                          className="p-1 rounded hover:bg-red-800 text-red-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {isOpen && (
                <div>
                  {/* Per-Class Chapter Completion Overview Bar */}
                  {state.config.classes.length > 0 && (
                    <div className="px-4 sm:px-5 py-2 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs">
                      {state.config.classes.map((cls) => {
                        const doneCnt = chapter.items.filter((it) =>
                          isItemCompleted(getLogEntry(state, cls.id, it.id))
                        ).length;
                        const loggedHours =
                          chapter.items.reduce((acc, it) => {
                            const log = getLogEntry(state, cls.id, it.id);
                            return log.date
                              ? acc + getLoggedItemHours(it, log, state, cls.id, curriculum.items)
                              : acc;
                          }, 0) +
                          chapterFreeSessions
                            .filter((fs) => fs.classId === cls.id && fs.kind !== 'تغيب / تعليق')
                            .reduce((acc, fs) => acc + (Number(fs.duration) || 0), 0);
                        const pct = chapter.items.length
                          ? Math.round((100 * doneCnt) / chapter.items.length)
                          : 0;
                        return (
                          <div key={cls.id} className="flex items-center gap-2 min-w-[165px]">
                            <span className="ltr-inline font-semibold text-slate-800">{cls.nom}</span>
                            <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct === 100 ? 'bg-emerald-600' : 'bg-teal-700'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono-num text-2xs text-slate-600 tabular-nums">
                              {doneCnt}/{chapter.items.length} · {formatHoursLabel(loggedHours)} س
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Edit Chapter Metadata Panel */}
                  {editMode && isEditingThisChapter && (
                    <div className="p-4 bg-amber-50/60 border-b border-amber-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                      <input
                        type="text"
                        value={chDraft.ar}
                        onChange={(e) => setChDraft((d) => ({ ...d, ar: e.target.value }))}
                        placeholder="عنوان الدرس (عربية)"
                        className="border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                      />
                      <input
                        type="text"
                        value={chDraft.fr}
                        onChange={(e) => setChDraft((d) => ({ ...d, fr: e.target.value }))}
                        placeholder="Titre (français)"
                        className="ltr-inline border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={chDraft.h}
                          onChange={(e) => setChDraft((d) => ({ ...d, h: Number(e.target.value) }))}
                          className="w-20 border border-slate-300 rounded px-2 py-1.5 bg-white tabular-nums"
                        />
                        <input
                          type="text"
                          value={chDraft.w}
                          onChange={(e) => setChDraft((d) => ({ ...d, w: e.target.value }))}
                          placeholder="الأسابيع"
                          className="flex-1 border border-slate-300 rounded px-2 py-1.5 bg-white"
                        />
                      </div>
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            mutateChapters((chs) =>
                              chs.map((c, i) =>
                                i === chapterIdx
                                  ? {
                                      ...c,
                                      ar: chDraft.ar.trim() || c.ar,
                                      fr: chDraft.fr.trim() || c.fr,
                                      h: Math.max(1, chDraft.h || c.h),
                                      w: chDraft.w.trim() || c.w,
                                    }
                                  : c
                              )
                            );
                            setEditingChapterId(null);
                            onToast?.('تم تحديث بيانات الدرس');
                          }}
                          className="px-3 py-1.5 bg-teal-900 text-white rounded font-semibold"
                        >
                          حفظ
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChapterId(null)}
                          className="px-2.5 py-1.5 border border-slate-300 bg-white rounded text-slate-700"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Capacités Attendues (القدرات المنتظرة) */}
                  {(chapter.capacities.length > 0 || editMode) && (
                    <div className="px-4 sm:px-5 py-3 bg-teal-50/40 border-b border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900">
                          <Target className="w-3.5 h-3.5" />
                          <span>
                            {langMode === 'biof'
                              ? 'Capacités attendues (Orientations pédagogiques)'
                              : 'القدرات المنتظرة (التوجيهات التربوية والأطر المرجعية)'}
                          </span>
                        </div>
                      </div>
                      {chapter.capacities.length > 0 && (
                        <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
                          {(langMode === 'biof' ? chapter.capacitiesFR : chapter.capacities).map(
                            (cap, i) => (
                              <li
                                key={i}
                                className={`flex items-start justify-between gap-2 ${
                                  langMode === 'biof' ? 'ltr-inline text-left' : ''
                                }`}
                              >
                                <span className="flex-1">
                                  • <MathText text={cap} />
                                </span>
                                {editMode && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      mutateChapters((chs) =>
                                        chs.map((c, ci) =>
                                          ci === chapterIdx
                                            ? {
                                                ...c,
                                                capacities: c.capacities.filter((_, idx) => idx !== i),
                                                capacitiesFR: c.capacitiesFR.filter((_, idx) => idx !== i),
                                              }
                                            : c
                                        )
                                      )
                                    }
                                    className="text-red-600 hover:text-red-800 p-0.5 shrink-0"
                                    title="حذف القدرة"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </li>
                            )
                          )}
                        </ul>
                      )}

                      {editMode && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={newCapByCh[chapter.id]?.ar || ''}
                            onChange={(e) =>
                              setNewCapByCh((prev) => ({
                                ...prev,
                                [chapter.id]: { ar: e.target.value, fr: prev[chapter.id]?.fr || '' },
                              }))
                            }
                            placeholder="إضافة قدرة منتظرة جديدة بالعربية..."
                            className="flex-1 min-w-[200px] text-xs border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                          />
                          <input
                            type="text"
                            value={newCapByCh[chapter.id]?.fr || ''}
                            onChange={(e) =>
                              setNewCapByCh((prev) => ({
                                ...prev,
                                [chapter.id]: { ar: prev[chapter.id]?.ar || '', fr: e.target.value },
                              }))
                            }
                            placeholder="Capacité en français (اختياري)..."
                            className="flex-1 min-w-[180px] ltr-inline text-xs border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const draft = newCapByCh[chapter.id];
                              if (!draft?.ar.trim()) return;
                              mutateChapters((chs) =>
                                chs.map((c, ci) =>
                                  ci === chapterIdx
                                    ? {
                                        ...c,
                                        capacities: [...c.capacities, draft.ar.trim()],
                                        capacitiesFR: [
                                          ...c.capacitiesFR,
                                          draft.fr.trim() || draft.ar.trim(),
                                        ],
                                      }
                                    : c
                                )
                              );
                              setNewCapByCh((prev) => ({ ...prev, [chapter.id]: { ar: '', fr: '' } }));
                            }}
                            className="px-2.5 py-1.5 text-xs font-semibold bg-teal-900 text-white rounded hover:bg-teal-950"
                          >
                            + قدرة
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* إغناء محتوى الدرس: معطيات ديدكتيكية من التوجيهات التربوية */}
                  {(() => {
                    const did = getLessonDidactics(curriculum.level.key, chapter.id);
                    if (!did) return null;
                    const groups: Array<[string, string[]]> = [
                      ['المكتسبات القبلية', did.prerequisites],
                      ['توجيهات تربوية خاصة بالدرس', did.orientations],
                      ['الامتدادات', did.extensions],
                      ['الصعوبات المتوقعة', did.difficulties],
                      ['سبل المعالجة والدعم', did.remediation],
                    ];
                    return (
                      <details className="px-4 sm:px-5 py-2.5 bg-amber-50/40 border-b border-slate-200 group">
                        <summary className="cursor-pointer text-xs font-bold text-amber-900 select-none">
                          المعطيات الديدكتيكية للدرس (التوجيهات التربوية) — تُدرج تلقائيا في بطاقة التحضير
                        </summary>
                        <div className="grid gap-3 md:grid-cols-2 mt-2.5">
                          {groups.map(([title, list]) => (
                            <div key={title}>
                              <div className="text-xs font-bold text-slate-800 mb-1">{title}</div>
                              <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                                {list.map((t, i) => (
                                  <li key={i}><MathText text={t} /></li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </details>
                    );
                  })()}

                  {/* Lesson Matrix Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                          <th className="py-2.5 px-4 text-right font-semibold min-w-[300px]">
                            فقرات وعناصر الدرس
                          </th>
                          {state.config.classes.map((cls) => {
                            const slotSummary = [...(cls.slots || [])]
                              .sort(
                                (a, b) =>
                                  Number(a.d) - Number(b.d) || (a.h || '').localeCompare(b.h || '')
                              )
                              .map(
                                (s) =>
                                  `${DAYS_AR[Number(s.d)] || ''} ${Math.max(1, Number(s.dur) || 1)}س`
                              )
                              .filter(Boolean)
                              .join(' · ');
                            return (
                              <th
                                key={cls.id}
                                className="py-2.5 px-3 text-right font-semibold min-w-[210px] border-r border-slate-200"
                              >
                                <div>
                                  <span className="ltr-inline">{cls.nom}</span> · التاريخ والملاحظات
                                </div>
                                {slotSummary && (
                                  <div className="mt-0.5 text-2xs font-normal text-slate-500 font-mono-num">
                                    استعمال الزمن: {slotSummary}
                                  </div>
                                )}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {chapter.sections.map((sec, secIdx) => {
                          const secItems = matchingItems.filter((it) => it.secIdx === secIdx);
                          if (!secItems.length && !editMode) return null;

                          const secKey = `${chapter.id}|${secIdx}`;
                          const isEditingSec = editingSectionKey === secKey;
                          const isAddingHere = addingItemKey === secKey;

                          return (
                            <React.Fragment key={secIdx}>
                              <tr className="bg-slate-100/70 border-y border-slate-200">
                                <td
                                  colSpan={state.config.classes.length + 1}
                                  className="py-2 px-4 text-xs font-bold text-teal-900"
                                >
                                  {editMode && isEditingSec ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <input
                                        type="text"
                                        value={secDraft.ar}
                                        onChange={(e) =>
                                          setSecDraft((d) => ({ ...d, ar: e.target.value }))
                                        }
                                        className="flex-1 min-w-[180px] border border-slate-300 rounded px-2 py-1 bg-white font-normal text-slate-900"
                                      />
                                      <input
                                        type="text"
                                        value={secDraft.fr}
                                        onChange={(e) =>
                                          setSecDraft((d) => ({ ...d, fr: e.target.value }))
                                        }
                                        className="flex-1 min-w-[180px] ltr-inline border border-slate-300 rounded px-2 py-1 bg-white font-normal text-slate-900"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          mutateChapters((chs) =>
                                            chs.map((c, ci) =>
                                              ci === chapterIdx
                                                ? {
                                                    ...c,
                                                    sections: c.sections.map((s, si) =>
                                                      si === secIdx
                                                        ? {
                                                            ...s,
                                                            ar: secDraft.ar.trim() || s.ar,
                                                            fr: secDraft.fr.trim() || s.fr,
                                                          }
                                                        : s
                                                    ),
                                                  }
                                                : c
                                            )
                                          );
                                          setEditingSectionKey(null);
                                        }}
                                        className="px-2.5 py-1 bg-teal-900 text-white rounded"
                                      >
                                        حفظ
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingSectionKey(null)}
                                        className="px-2 py-1 border border-slate-300 bg-white rounded text-slate-700"
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span
                                        dir={langMode === 'biof' ? 'ltr' : 'rtl'}
                                        className={langMode === 'biof' ? 'text-left' : ''}
                                      >
                                        <MathText text={langMode === 'biof' ? sec.fr : sec.ar} />
                                      </span>
                                      <div className="flex items-center gap-2">
                                        {langMode === 'bilingual' && (
                                          <span className="ltr-inline text-slate-500 font-normal">
                                            <MathText text={sec.fr} />
                                          </span>
                                        )}
                                        {editMode && (
                                          <div className="flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setAddingItemKey(
                                                  isAddingHere ? null : secKey
                                                );
                                                setNewItemDraft({
                                                  badge: 'تعريف',
                                                  ar: '',
                                                  fr: '',
                                                  weight: 1,
                                                });
                                              }}
                                              className="px-2 py-0.5 rounded bg-teal-900 text-white font-normal hover:bg-teal-950"
                                            >
                                              + فقرة
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingSectionKey(secKey);
                                                setSecDraft({ ar: sec.ar, fr: sec.fr });
                                              }}
                                              title="تعديل عنوان المحور الفرعي"
                                              className="p-1 text-slate-600 hover:text-teal-900"
                                            >
                                              <Edit3 className="w-3.5 h-3.5" />
                                            </button>
                                            {chapter.sections.length > 1 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  mutateChapters((chs) =>
                                                    chs.map((c, ci) =>
                                                      ci === chapterIdx
                                                        ? {
                                                            ...c,
                                                            sections: c.sections.filter(
                                                              (_, si) => si !== secIdx
                                                            ),
                                                          }
                                                        : c
                                                    )
                                                  );
                                                  onToast?.('تم حذف المحور الفرعي');
                                                }}
                                                title="حذف المحور الفرعي"
                                                className="p-1 text-red-600 hover:text-red-800"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </td>
                              </tr>

                              {/* Inline Add Paragraph Form */}
                              {editMode && isAddingHere && (
                                <tr className="bg-emerald-50/40 border-b border-emerald-200">
                                  <td
                                    colSpan={state.config.classes.length + 1}
                                    className="p-3 text-xs"
                                  >
                                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                      <select
                                        value={newItemDraft.badge}
                                        onChange={(e) =>
                                          setNewItemDraft((d) => ({
                                            ...d,
                                            badge: e.target.value as ItemBadge,
                                          }))
                                        }
                                        className="sm:col-span-2 border border-slate-300 rounded px-2 py-1.5 bg-white"
                                      >
                                        {ITEM_BADGES.map((b) => (
                                          <option key={b} value={b}>
                                            {b}
                                          </option>
                                        ))}
                                      </select>
                                      <input
                                        type="text"
                                        value={newItemDraft.ar}
                                        onChange={(e) =>
                                          setNewItemDraft((d) => ({ ...d, ar: e.target.value }))
                                        }
                                        placeholder="نص الفقرة بالعربية (يدعم $LaTeX$)..."
                                        className="sm:col-span-4 border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                                      />
                                      <input
                                        type="text"
                                        value={newItemDraft.fr}
                                        onChange={(e) =>
                                          setNewItemDraft((d) => ({ ...d, fr: e.target.value }))
                                        }
                                        placeholder="En français..."
                                        className="sm:col-span-3 ltr-inline border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                                      />
                                      <input
                                        type="number"
                                        step={0.25}
                                        min={0.25}
                                        value={newItemDraft.weight ?? 1}
                                        onChange={(e) =>
                                          setNewItemDraft((d) => ({
                                            ...d,
                                            weight: Number(e.target.value) || 1,
                                          }))
                                        }
                                        title="الوزن البيداغوجي للفقرة"
                                        className="sm:col-span-1 border border-slate-300 rounded px-2 py-1.5 bg-white tabular-nums"
                                      />
                                      <div className="sm:col-span-2 flex items-center gap-1.5 justify-end">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (!newItemDraft.ar.trim()) return;
                                            mutateChapters((chs) =>
                                              chs.map((c, ci) =>
                                                ci === chapterIdx
                                                  ? {
                                                      ...c,
                                                      sections: c.sections.map((s, si) =>
                                                        si === secIdx
                                                          ? {
                                                              ...s,
                                                              items: [
                                                                ...s.items,
                                                                {
                                                                  id: makeItemUid(chapter.id),
                                                                  badge: newItemDraft.badge,
                                                                  ar: newItemDraft.ar.trim(),
                                                                  fr:
                                                                    newItemDraft.fr.trim() ||
                                                                    newItemDraft.ar.trim(),
                                                                  weight: newItemDraft.weight || 1,
                                                                },
                                                              ],
                                                            }
                                                          : s
                                                      ),
                                                    }
                                                  : c
                                              )
                                            );
                                            setAddingItemKey(null);
                                            onToast?.('تمت إضافة الفقرة');
                                          }}
                                          className="px-2.5 py-1.5 bg-teal-900 text-white rounded font-semibold"
                                        >
                                          إضافة
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setAddingItemKey(null)}
                                          className="px-2 py-1.5 border border-slate-300 bg-white rounded text-slate-700"
                                        >
                                          إلغاء
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}

                              {secItems.map((it) => {
                                // Locate exact index inside chapter.sections[secIdx].items
                                const rawSecItems = chapter.sections[secIdx]?.items || [];
                                const itemIdxInSec = chapter.items
                                  .filter((x) => x.secIdx === secIdx)
                                  .findIndex((x) => x.id === it.id);
                                const isEditingThisItem = editingItemId === it.id;

                                return (
                                  <tr
                                    key={it.id}
                                    className="border-b border-slate-100 hover:bg-slate-50/40"
                                  >
                                    <td className="py-2.5 px-4 align-top">
                                      {editMode && isEditingThisItem ? (
                                        <div className="space-y-2 text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg">
                                          <div className="flex items-center gap-2">
                                            <select
                                              value={itemDraft.badge}
                                              onChange={(e) =>
                                                setItemDraft((d) => ({
                                                  ...d,
                                                  badge: e.target.value as ItemBadge,
                                                }))
                                              }
                                              className="border border-slate-300 rounded px-2 py-1 bg-white"
                                            >
                                              {ITEM_BADGES.map((b) => (
                                                <option key={b} value={b}>
                                                  {b}
                                                </option>
                                              ))}
                                            </select>
                                            <label className="text-slate-600">الوزن:</label>
                                            <input
                                              type="number"
                                              step={0.25}
                                              min={0.25}
                                              value={itemDraft.weight ?? 1}
                                              onChange={(e) =>
                                                setItemDraft((d) => ({
                                                  ...d,
                                                  weight: Number(e.target.value) || 1,
                                                }))
                                              }
                                              className="w-16 border border-slate-300 rounded px-2 py-1 bg-white tabular-nums"
                                            />
                                          </div>
                                          <input
                                            type="text"
                                            value={itemDraft.ar}
                                            onChange={(e) =>
                                              setItemDraft((d) => ({ ...d, ar: e.target.value }))
                                            }
                                            className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                                          />
                                          <input
                                            type="text"
                                            value={itemDraft.fr}
                                            onChange={(e) =>
                                              setItemDraft((d) => ({ ...d, fr: e.target.value }))
                                            }
                                            className="w-full ltr-inline border border-slate-300 rounded px-2 py-1 bg-white"
                                          />
                                          <div className="flex items-center gap-1.5 justify-end">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                mutateChapters((chs) =>
                                                  chs.map((c, ci) =>
                                                    ci === chapterIdx
                                                      ? {
                                                          ...c,
                                                          sections: c.sections.map((s, si) =>
                                                            si === secIdx
                                                              ? {
                                                                  ...s,
                                                                    items: s.items.map((x, xi) =>
                                                                      xi === itemIdxInSec
                                                                        ? {
                                                                            id: x.id,
                                                                            badge: itemDraft.badge,
                                                                            ar:
                                                                              itemDraft.ar.trim() ||
                                                                              x.ar,
                                                                            fr:
                                                                              itemDraft.fr.trim() ||
                                                                              x.fr,
                                                                            weight:
                                                                              itemDraft.weight || 1,
                                                                          }
                                                                        : x
                                                                    ),
                                                                }
                                                              : s
                                                          ),
                                                        }
                                                      : c
                                                  )
                                                );
                                                setEditingItemId(null);
                                                onToast?.('تم تعديل الفقرة');
                                              }}
                                              className="px-2.5 py-1 bg-teal-900 text-white rounded font-semibold"
                                            >
                                              حفظ
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => setEditingItemId(null)}
                                              className="px-2 py-1 border border-slate-300 bg-white rounded"
                                            >
                                              إلغاء
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-0.5">
                                            <div className="flex items-center gap-2">
                                              <span className="font-semibold text-sky-800">
                                                {it.badge}
                                              </span>
                                              <span aria-hidden="true">·</span>
                                              <span className="tabular-nums">
                                                {it.hours.toFixed(1)} س
                                              </span>
                                            </div>
                                            {editMode && itemIdxInSec >= 0 && (
                                              <div className="flex items-center gap-0.5">
                                                <button
                                                  type="button"
                                                  disabled={itemIdxInSec === 0}
                                                  onClick={() =>
                                                    mutateChapters((chs) =>
                                                      chs.map((c, ci) => {
                                                        if (ci !== chapterIdx) return c;
                                                        return {
                                                          ...c,
                                                          sections: c.sections.map((s, si) => {
                                                            if (si !== secIdx) return s;
                                                            const arr = [...s.items];
                                                            const tmp = arr[itemIdxInSec - 1];
                                                            arr[itemIdxInSec - 1] =
                                                              arr[itemIdxInSec];
                                                            arr[itemIdxInSec] = tmp;
                                                            return { ...s, items: arr };
                                                          }),
                                                        };
                                                      })
                                                    )
                                                  }
                                                  title="تحريك للأعلى"
                                                  className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                                                >
                                                  <ArrowUp className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  disabled={itemIdxInSec >= rawSecItems.length - 1}
                                                  onClick={() =>
                                                    mutateChapters((chs) =>
                                                      chs.map((c, ci) => {
                                                        if (ci !== chapterIdx) return c;
                                                        return {
                                                          ...c,
                                                          sections: c.sections.map((s, si) => {
                                                            if (si !== secIdx) return s;
                                                            const arr = [...s.items];
                                                            const tmp = arr[itemIdxInSec + 1];
                                                            arr[itemIdxInSec + 1] =
                                                              arr[itemIdxInSec];
                                                            arr[itemIdxInSec] = tmp;
                                                            return { ...s, items: arr };
                                                          }),
                                                        };
                                                      })
                                                    )
                                                  }
                                                  title="تحريك للأسفل"
                                                  className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                                                >
                                                  <ArrowDown className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setEditingItemId(it.id);
                                                    setItemDraft({
                                                      badge: it.badge,
                                                      ar: it.ar,
                                                      fr: it.fr,
                                                      weight: it.weight,
                                                    });
                                                  }}
                                                  title="تعديل الفقرة"
                                                  className="p-1 text-slate-600 hover:text-teal-900"
                                                >
                                                  <Edit3 className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    mutateChapters((chs) =>
                                                      chs.map((c, ci) =>
                                                        ci === chapterIdx
                                                          ? {
                                                              ...c,
                                                              sections: c.sections.map((s, si) =>
                                                                si === secIdx
                                                                  ? {
                                                                      ...s,
                                                                      items: s.items.filter(
                                                                        (_, xi) =>
                                                                          xi !== itemIdxInSec
                                                                      ),
                                                                    }
                                                                  : s
                                                              ),
                                                            }
                                                          : c
                                                      )
                                                    );
                                                    onToast?.('تم حذف الفقرة');
                                                  }}
                                                  title="حذف الفقرة"
                                                  className="p-1 text-red-600 hover:text-red-800"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                          {langMode !== 'biof' && (
                                            <div className="text-slate-900 leading-relaxed">
                                              <MathText text={it.ar} />
                                            </div>
                                          )}
                                          {langMode !== 'ar' && (
                                            <div
                                              className={`ltr-inline text-left ${
                                                langMode === 'biof'
                                                  ? 'text-slate-900'
                                                  : 'text-xs text-slate-500 mt-0.5'
                                              }`}
                                            >
                                              <MathText text={it.fr} />
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </td>

                                    {state.config.classes.map((cls) => {
                                      const cellKey = `${cls.id}|${it.id}`;
                                      const v = getLogEntry(state, cls.id, it.id);
                                      const sug = suggestedItemDate(
                                        state,
                                        curriculum,
                                        cls.id,
                                        it,
                                        slotsByClass[cls.id]
                                      );
                                      const pendingWarn = pendingDateWarningByCell[cellKey];
                                      const legacyViolation = legacyLessonViolationMap.get(cellKey);
                                      const savedDateEval = v.date
                                        ? evaluateSessionDate(state, cls.id, v.date)
                                        : null;
                                      const bgState = legacyViolation
                                        ? 'bg-red-50/45'
                                        : v.status === 'in_progress'
                                          ? 'bg-amber-50/40'
                                          : v.date
                                            ? 'bg-emerald-50/35'
                                            : '';

                                      return (
                                        <td
                                          key={cls.id}
                                          className={`py-2 px-3 align-top border-r border-slate-200 space-y-1.5 ${bgState}`}
                                        >
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              type="date"
                                              value={v.date || ''}
                                              onChange={(e) =>
                                                handleCellDateChange(cls.id, it.id, e.target.value)
                                              }
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter' && pendingWarn?.evaluation.isBlocked) {
                                                  e.preventDefault();
                                                }
                                              }}
                                              className={`ltr-inline font-mono-num text-xs border rounded px-2 py-1 bg-white flex-1 min-w-0 ${
                                                pendingWarn?.evaluation.isBlocked || legacyViolation
                                                  ? 'border-red-400 focus:border-red-600'
                                                  : 'border-slate-300'
                                              }`}
                                            />
                                            {!v.date && sug && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleCellDateChange(cls.id, it.id, sug)
                                                }
                                                title={`اعتماد التاريخ المقترح ${formatDateFR(sug)}`}
                                                className="p-1 text-teal-800 hover:bg-teal-50 border border-slate-200 rounded"
                                              >
                                                <CornerDownLeft className="w-3.5 h-3.5" />
                                              </button>
                                            )}
                                          </div>

                                          {pendingWarn && (
                                            <div
                                              role="alert"
                                              className={`no-print print:hidden rounded-md border p-2 text-2xs space-y-1.5 ${
                                                pendingWarn.evaluation.isBlocked
                                                  ? 'border-red-300 bg-red-50 text-red-950'
                                                  : 'border-amber-300 bg-amber-50 text-amber-950'
                                              }`}
                                            >
                                              <div className="flex items-start justify-between gap-1.5">
                                                <span className="font-semibold leading-snug">
                                                  {pendingWarn.evaluation.isBlocked
                                                    ? pendingWarn.evaluation.holidayConflict?.reason === 'sunday'
                                                      ? 'ممنوع: يصادف يوم الأحد (عطلة أسبوعية)'
                                                      : `ممنوع: يصادف عطلة «${pendingWarn.evaluation.holidayConflict?.label}»`
                                                    : `القسم لا يدرس يوم ${pendingWarn.evaluation.dayName} (${formatDateFR(pendingWarn.attemptedDate)})`}
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setPendingDateWarningByCell((prev) => {
                                                      const copy = { ...prev };
                                                      delete copy[cellKey];
                                                      return copy;
                                                    })
                                                  }
                                                  aria-label="إغلاق التنبيه"
                                                  className="opacity-65 hover:opacity-100 shrink-0"
                                                >
                                                  <X className="w-3 h-3" />
                                                </button>
                                              </div>
                                              <div className="flex flex-wrap items-center gap-1">
                                                {pendingWarn.evaluation.nextValidSession && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleCellDateChange(
                                                        cls.id,
                                                        it.id,
                                                        pendingWarn.evaluation.nextValidSession!.date,
                                                        {
                                                          explicitSessionHours:
                                                            pendingWarn.evaluation.nextValidSession!
                                                              .durationHours,
                                                          explicitSlotStart:
                                                            pendingWarn.evaluation.nextValidSession!
                                                              .startH,
                                                        }
                                                      )
                                                    }
                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold text-white ${
                                                      pendingWarn.evaluation.isBlocked
                                                        ? 'bg-red-700 hover:bg-red-800'
                                                        : 'bg-teal-900 hover:bg-teal-950'
                                                    }`}
                                                  >
                                                    <ArrowLeft className="w-3 h-3" />
                                                    <span>
                                                      {formatDateFR(
                                                        pendingWarn.evaluation.nextValidSession.date
                                                      )}{' '}
                                                      ·{' '}
                                                      <span className="ltr-inline font-mono-num">
                                                        {pendingWarn.evaluation.nextValidSession.startH}
                                                      </span>
                                                    </span>
                                                  </button>
                                                )}
                                                {!pendingWarn.evaluation.isBlocked && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleCellDateChange(
                                                        cls.id,
                                                        it.id,
                                                        pendingWarn.attemptedDate,
                                                        { allowUnscheduled: true }
                                                      )
                                                    }
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400 bg-white text-amber-950 font-semibold hover:bg-amber-100"
                                                  >
                                                    <Sparkles className="w-3 h-3 text-amber-700" />
                                                    حصة استدراك/دعم
                                                  </button>
                                                )}
                                              </div>
                                            </div>
                                          )}

                                          {legacyViolation && (
                                            <div className="no-print print:hidden rounded-md border border-red-300 bg-red-50 px-2 py-1.5 text-2xs text-red-950 space-y-1">
                                              <div className="flex items-center gap-1 font-semibold">
                                                <AlertTriangle className="w-3 h-3 text-red-700 shrink-0" />
                                                <span className="truncate">
                                                  تاريخ قديم يصادف: {legacyViolation.holiday.label}
                                                </span>
                                              </div>
                                              {legacyViolation.nextValid && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleMigrateLegacyViolation(legacyViolation)
                                                  }
                                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800"
                                                >
                                                  <ArrowLeft className="w-3 h-3" />
                                                  ترحيل إلى {formatDateFR(legacyViolation.nextValid.date)}
                                                </button>
                                              )}
                                            </div>
                                          )}

                                          {!v.date && sug && (
                                            <div className="text-2xs text-slate-500 font-mono-num">
                                              مقترح: <span className="ltr-inline">{formatDateFR(sug)}</span>
                                            </div>
                                          )}

                                          {v.date &&
                                            savedDateEval &&
                                            !savedDateEval.isBlocked &&
                                            savedDateEval.scheduledSlots.length === 1 && (
                                              <div className="inline-flex items-center gap-1 text-2xs text-teal-800 font-mono-num">
                                                <Clock className="w-3 h-3 shrink-0" />
                                                <span className="ltr-inline">
                                                  {savedDateEval.scheduledSlots[0].rangeLabel}
                                                </span>
                                              </div>
                                            )}

                                          {v.date &&
                                            savedDateEval &&
                                            savedDateEval.scheduleStatus === 'multiple_slots' && (
                                              <div className="no-print print:hidden flex flex-wrap items-center gap-1">
                                                {savedDateEval.scheduledSlots.map((slot) => {
                                                  const active = v.slotStart
                                                    ? v.slotStart === slot.startH
                                                    : v.sessionHours === slot.durationHours ||
                                                      (v.sessionHours === undefined &&
                                                        savedDateEval.defaultSlot?.startH ===
                                                          slot.startH);
                                                  return (
                                                    <button
                                                      key={slot.startH}
                                                      type="button"
                                                      onClick={() =>
                                                        handleCellDateChange(
                                                          cls.id,
                                                          it.id,
                                                          v.date!,
                                                          {
                                                            explicitSessionHours:
                                                              slot.durationHours,
                                                            explicitSlotStart: slot.startH,
                                                          }
                                                        )
                                                      }
                                                      className={`px-1.5 py-0.5 rounded border text-2xs font-mono-num transition-colors ${
                                                        active
                                                          ? 'bg-teal-800 text-white border-teal-800 font-semibold'
                                                          : 'bg-white text-teal-900 border-teal-200 hover:bg-teal-50'
                                                      }`}
                                                    >
                                                      <span className="ltr-inline">{slot.startH}</span> (
                                                      {slot.durationHours}س)
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            )}

                                          {v.date && (() => {
                                            const officialDayHours = getOfficialClassDateHours(
                                              state,
                                              cls.id,
                                              v.date
                                            );
                                            const resolvedSessionHours = getSessionDisplayHours(
                                              it,
                                              v,
                                              state,
                                              cls.id,
                                              curriculum.items
                                            );
                                            const isCustomOverride = v.sessionHours !== undefined;
                                            return (
                                              <div className="flex items-center gap-1.5">
                                                <select
                                                  value={v.status || 'done'}
                                                  onChange={(e) =>
                                                    updateCell(cls.id, it.id, 'status', e.target.value)
                                                  }
                                                  className="flex-1 min-w-0 text-2xs border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700"
                                                >
                                                  <option value="done">منجز بالكامل</option>
                                                  <option value="in_progress">قيد الإنجاز</option>
                                                </select>
                                                <select
                                                  value={isCustomOverride ? v.sessionHours : ''}
                                                  onChange={(e) =>
                                                    updateCell(
                                                      cls.id,
                                                      it.id,
                                                      'sessionHours',
                                                      e.target.value
                                                    )
                                                  }
                                                  aria-label={`مدة الحصة — ${cls.nom}`}
                                                  title={
                                                    officialDayHours !== null
                                                      ? `المدة الرسمية لحصة ${cls.nom} في هذا اليوم: ${formatSessionDurationAR(officialDayHours)}`
                                                      : 'مدة الحصة الفعلية'
                                                  }
                                                  className="text-2xs font-semibold text-teal-900 bg-teal-50/70 border border-teal-200 rounded px-1.5 py-0.5 shrink-0 focus:outline-none focus:border-teal-700"
                                                >
                                                  <option value="">
                                                    {formatSessionDurationAR(resolvedSessionHours)}
                                                    {officialDayHours !== null && !isCustomOverride
                                                      ? ' (رسمي)'
                                                      : ''}
                                                  </option>
                                                  <option value={1}>ساعة واحدة</option>
                                                  <option value={2}>ساعتان</option>
                                                  <option value={3}>3 ساعات</option>
                                                  <option value={4}>4 ساعات</option>
                                                </select>
                                                {(isCustomOverride || v.actualHours !== undefined) && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      updateCell(cls.id, it.id, 'sessionHours', '')
                                                    }
                                                    title="الاعتماد التلقائي حسب جدول الحصص الرسمي للقسم"
                                                    className="p-0.5 text-slate-500 hover:text-teal-800 rounded"
                                                  >
                                                    <RotateCcw className="w-3 h-3" />
                                                  </button>
                                                )}
                                              </div>
                                            );
                                          })()}

                                          <input
                                            type="text"
                                            value={v.note || ''}
                                            onChange={(e) =>
                                              updateCell(cls.id, it.id, 'note', e.target.value)
                                            }
                                            placeholder="تمارين القسم..."
                                            className="w-full text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                                          />
                                          <input
                                            type="text"
                                            value={v.homework || ''}
                                            onChange={(e) =>
                                              updateCell(cls.id, it.id, 'homework', e.target.value)
                                            }
                                            placeholder="واجب منزلي..."
                                            className="w-full text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                                          />
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              })}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Add New Section Bar inside Chapter (Edit Mode) */}
                  {editMode && (
                    <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-700">إضافة محور فرعي جديد للدرس:</span>
                      <input
                        type="text"
                        value={newSecByCh[chapter.id]?.ar || ''}
                        onChange={(e) =>
                          setNewSecByCh((prev) => ({
                            ...prev,
                            [chapter.id]: { ar: e.target.value, fr: prev[chapter.id]?.fr || '' },
                          }))
                        }
                        placeholder="عنوان المحور الفرعي بالعربية..."
                        className="flex-1 min-w-[180px] border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                      />
                      <input
                        type="text"
                        value={newSecByCh[chapter.id]?.fr || ''}
                        onChange={(e) =>
                          setNewSecByCh((prev) => ({
                            ...prev,
                            [chapter.id]: { ar: prev[chapter.id]?.ar || '', fr: e.target.value },
                          }))
                        }
                        placeholder="Sous-titre (FR)..."
                        className="flex-1 min-w-[160px] ltr-inline border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const draft = newSecByCh[chapter.id];
                          if (!draft?.ar.trim()) return;
                          mutateChapters((chs) =>
                            chs.map((c, ci) =>
                              ci === chapterIdx
                                ? {
                                    ...c,
                                    sections: [
                                      ...c.sections,
                                      {
                                        ar: draft.ar.trim(),
                                        fr: draft.fr.trim() || draft.ar.trim(),
                                        items: [
                                          {
                                            id: makeItemUid(chapter.id),
                                            badge: 'تعريف',
                                            ar: 'فقرة جديدة',
                                            fr: 'Nouveau paragraphe',
                                            weight: 1,
                                          },
                                        ],
                                      },
                                    ],
                                  }
                                : c
                            )
                          );
                          setNewSecByCh((prev) => ({ ...prev, [chapter.id]: { ar: '', fr: '' } }));
                          onToast?.('تمت إضافة المحور الفرعي');
                        }}
                        className="px-3 py-1.5 bg-teal-900 text-white rounded font-semibold hover:bg-teal-950"
                      >
                        + محور فرعي
                      </button>
                    </div>
                  )}

                  {/* Chapter-linked Free Sessions */}
                  {chapterFreeSessions.length > 0 && (
                    <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200">
                      <div className="text-xs font-bold text-slate-700 mb-2">
                        الحصص المستقلة المرتبطة بهذا الدرس (دعم / تمارين / تحضير)
                      </div>
                      <div className="space-y-1.5">
                        {chapterFreeSessions.map((fs) => {
                          const clsName =
                            state.config.classes.find((c) => c.id === fs.classId)?.nom || fs.classId;
                          const fsViolation = legacyFreeViolationMap.get(fs.id);
                          return (
                            <div
                              key={fs.id}
                              className={`flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg px-3 py-2 border ${
                                fsViolation
                                  ? 'bg-red-50/60 border-red-300'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-semibold text-teal-800">{fs.kind}</span>
                                <span aria-hidden="true">·</span>
                                <span className="ltr-inline font-semibold text-slate-800">
                                  {clsName}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num text-slate-500 ltr-inline">
                                  {formatDateFR(fs.date)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num font-semibold text-teal-900">
                                  {formatHoursLabel(fs.duration)} س
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-900">{fs.title}</span>
                                {freeSessionDetail(fs, state.freeSessions) && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-slate-600">
                                      {freeSessionDetail(fs, state.freeSessions)}
                                    </span>
                                  </>
                                )}
                                {fsViolation && (
                                  <span className="inline-flex items-center gap-1 text-2xs font-semibold text-red-800 bg-red-100 border border-red-200 rounded px-1.5 py-0.5">
                                    <AlertTriangle className="w-3 h-3" />
                                    يصادف عطلة: {fsViolation.holiday.label}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {fsViolation?.nextValid && (
                                  <button
                                    type="button"
                                    onClick={() => handleMigrateLegacyViolation(fsViolation)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-red-700 text-white text-2xs font-semibold hover:bg-red-800"
                                  >
                                    <ArrowLeft className="w-3 h-3" />
                                    ترحيل ({formatDateFR(fsViolation.nextValid.date)})
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateState((prev) => ({
                                      ...prev,
                                      freeSessions: prev.freeSessions.filter((x) => x.id !== fs.id),
                                    }))
                                  }
                                  className="text-red-600 hover:text-red-800 p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
