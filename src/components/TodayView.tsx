import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookCheck,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  FileCode2,
  PenLine,
  Plus,
  Radio,
  RotateCcw,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getEventName, type BuiltCurriculum } from '../data/curricula';
import type {
  FreeSessionEntry,
  IndexedItem,
  LangMode,
  LessonLogEntry,
  LogStatus,
  LostSessionReason,
  SemesterState,
} from '../types';
import {
  autoPickItemsForHours,
  computeClassSlots,
  computeProgress,
  DAYS_AR,
  detectClassSessionsOnDate,
  findDateForClassSlot,
  findNextScheduledClassSession,
  formatDateFR,
  formatHoursLabel,
  formatSessionDurationAR,
  getLogEntry,
  getOfficialClassDateHours,
  getOfficialClassDefaultSessionHours,
  getPendingHomeworkReminder,
  getSessionDisplayHours,
  isItemCompleted,
  isoDate,
  parseIsoDate,
  pickAutoActiveSession,
  suggestedEvalDate,
  suggestedItemDate,
  freeSessionDetail,
  isSameFreeSession,
  prepareClonedFreeSessions,
} from '../utils/schedule';
import {
  evaluateEvalDate,
  evaluateSessionDate,
  findLegacyHolidayViolations,
  findNextValidClassSession,
  getHolidayConflict,
  type LegacyHolidayViolation,
  type NextValidSessionSuggestion,
} from '../utils/sessionValidation';
import { LOST_REASONS } from '../utils/sanitize';
import { blockIfReadOnly, isTabReadOnly } from '../utils/tabLock';
import {
  detectAllSavedLevelsDaySessions,
  loadSemesterState,
  makeUid,
  type SavedLevelSessionMatch,
} from '../utils/storage';
import {
  buildSessionLessonLatex,
  type SessionLatexSource,
} from '../utils/sessionLatex';
import { MathText } from './MathText';
import { triggerDownload } from '../utils/download';
import { getOfficialTextbooksForTrack } from '../data/textbookRefs';
import { badgeLabelFR } from '../utils/lessonPrep';
import {
  buildMassarSessionCard,
  formatExerciseRef,
  formatMassarSessionCard,
  MATH_SNIPPETS,
  TEXTBOOK_REFS,
} from '../utils/massarText';

interface TodayViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  activeClassId: string;
  setActiveClassId: (id: string) => void;
  activeDate: string;
  setActiveDate: (d: string) => void;
  langMode: LangMode;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onSwitchToLevelClass?: (targetLevelKey: string, targetClassId: string) => void;
  onToast: (msg: string, action?: { label: string; run: () => void }) => void;
  onOpenWeeklyReport?: () => void;
}

/** حصة مستقلة مطابقة (نفس القسم والتاريخ والنوع والموضوع والمحور): لا تُستنسخ مرتين */
const FREE_KINDS: FreeSessionEntry['kind'][] = [
  'تمارين ودعم',
  'تحضير للوطني',
  'نشاط TICE',
  'تعويض حصة',
  'تغيب / تعليق',
];

export const TodayView: React.FC<TodayViewProps> = ({
  state,
  curriculum,
  activeClassId,
  setActiveClassId,
  activeDate,
  setActiveDate,
  langMode,
  onUpdateState,
  onSwitchToLevelClass,
  onToast,
  onOpenWeeklyReport,
}) => {
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [selectedItems, setSelectedItems] = useState<Record<string, LogStatus>>({});
  const [selectedEvals, setSelectedEvals] = useState<Record<string, boolean>>({});
  const [exerciseNote, setExerciseNote] = useState('');
  const [homeworkNote, setHomeworkNote] = useState('');
  const [showAllReminders, setShowAllReminders] = useState(false);

  /**
   * مسودة «التمارين» و«الواجب» تُحفظ آليا قبل التأكيد، فلا تضيع عند إغلاق الصفحة
   * أو الانتقال إلى تبويب آخر أو إعادة التحميل بعد تحديث. تُحذف عند «تأكيد وتسجيل الحصة».
   * مفتاح مستقل لكل مستوى، خارج حالة الدفتر (لا يمس هيكل المعطيات المحفوظة).
   */
  const draftKey = `cdt-math-v2:session-draft:${state.levelKey}`;
  const draftLoadedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (draftLoadedKeyRef.current === draftKey) return;
    draftLoadedKeyRef.current = draftKey;
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const d = JSON.parse(raw) as { exerciseNote?: unknown; homeworkNote?: unknown };
      const ex = typeof d.exerciseNote === 'string' ? d.exerciseNote : '';
      const hw = typeof d.homeworkNote === 'string' ? d.homeworkNote : '';
      if (!ex.trim() && !hw.trim()) return;
      setExerciseNote((cur) => (cur.trim() ? cur : ex));
      setHomeworkNote((cur) => (cur.trim() ? cur : hw));
      onToast('استُعيدت مسودة الحصة غير المؤكدة');
    } catch {
      // مسودة تالفة: تُتجاهل
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);
  useEffect(() => {
    if (draftLoadedKeyRef.current !== draftKey) return;
    // تبويب للقراءة فقط: لا يكتب فوق مسودة التبويب النشط (يبقى النص في الخانات)
    if (isTabReadOnly()) return;
    try {
      if (exerciseNote.trim() || homeworkNote.trim()) {
        localStorage.setItem(
          draftKey,
          JSON.stringify({ exerciseNote, homeworkNote, savedAt: new Date().toISOString() })
        );
      } else {
        localStorage.removeItem(draftKey);
      }
    } catch {
      // التخزين ممتلئ: المسودة اختيارية
    }
  }, [exerciseNote, homeworkNote, draftKey]);
  const [showFreeForm, setShowFreeForm] = useState(false);
  const [freeKind, setFreeKind] = useState<FreeSessionEntry['kind']>('تمارين ودعم');
  const [freeChapter, setFreeChapter] = useState(curriculum.chapters[0]?.id || '');
  const [freeDuration, setFreeDuration] = useState(1);
  const [freeTitle, setFreeTitle] = useState('');
  const [freeHw, setFreeHw] = useState('');
  // «تغيب / تعليق»: السبب والحصة الضائعة وحدها؛ «تعويض حصة»: الحصة الضائعة المعوَّضة (كلها اختيارية)
  const [freeLostReason, setFreeLostReason] = useState<LostSessionReason | ''>('');
  const [freeLostSlot, setFreeLostSlot] = useState('');
  const [freeCompensates, setFreeCompensates] = useState('');
  const [showLatexModal, setShowLatexModal] = useState(false);
  const [latexLang, setLatexLang] = useState<LangMode>(langMode);
  const [latexSource, setLatexSource] = useState<SessionLatexSource>('auto');
  const [copyDateByClass, setCopyDateByClass] = useState<Record<string, string>>({});
  // معاينة الاستنساخ: القسم الهدف وتاريخه، وما سيُنسخ (فقرات وحصص مستقلة)
  const [clonePreview, setClonePreview] = useState<{
    targetClassId: string;
    date: string;
    items: Record<string, boolean>;
    free: Record<string, boolean>;
  } | null>(null);
  useEffect(() => {
    setClonePreview(null);
  }, [activeClassId, activeDate]);
  const confirmRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        confirmRef.current?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Refresh live session clock every 60 seconds only when viewing today's date
  const isViewingToday = activeDate === isoDate(new Date());
  useEffect(() => {
    if (!isViewingToday) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [isViewingToday]);

  const nowDate = useMemo(() => new Date(nowTick), [nowTick]);

  const classSlots = useMemo(
    () => computeClassSlots(state, activeClassId),
    // computeClassSlots يعتمد فقط على الجدول والعطل والتغيبات المبررة والحصص الضائعة
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.config, state.freeSessions, state.absences, activeClassId]
  );

  const activeClassConfig = useMemo(
    () => state.config.classes.find((c) => c.id === activeClassId) || state.config.classes[0],
    [state.config.classes, activeClassId]
  );

  const sortedClassTimetableSlots = useMemo(() => {
    if (!activeClassConfig?.slots?.length) return [];
    const toMins = (h: string) => {
      const [hh, mm] = (h || '').split(':').map(Number);
      return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0);
    };
    const fmtEnd = (h: string, dur: number) => {
      const m = toMins(h) + Math.max(1, Number(dur) || 1) * 60;
      return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    };
    return [...activeClassConfig.slots]
      .sort((a, b) => Number(a.d) - Number(b.d) || toMins(a.h) - toMins(b.h))
      .map((s) => {
        const dur = Math.max(1, Number(s.dur) || 1);
        return {
          d: Number(s.d),
          h: s.h,
          dur,
          dayName: DAYS_AR[Number(s.d)] || '',
          rangeLabel: `${s.h}–${fmtEnd(s.h, dur)}`,
        };
      });
  }, [activeClassConfig]);

  // Automatic session detection for active class and across all saved levels on activeDate
  // كل حصص القسم في هذا اليوم حسب الجدول (حتى الضائعة منها)، لاختيار «الحصة الضائعة» وحدها
  const daySlotStarts = useMemo(() => {
    const cls = state.config.classes.find((c) => c.id === activeClassId);
    if (!cls) return [] as string[];
    const wd = parseIsoDate(activeDate).getDay();
    return [...new Set(cls.slots.filter((s) => Number(s.d) === wd).map((s) => s.h))].sort();
  }, [state.config.classes, activeClassId, activeDate]);

  // حصص ضائعة لهذا القسم لم يُربط بها تعويض بعد
  const uncompensatedLost = useMemo(
    () =>
      state.freeSessions
        .filter(
          (fs) =>
            fs.classId === activeClassId &&
            fs.kind === 'تغيب / تعليق' &&
            !state.freeSessions.some((x) => x.compensatesId === fs.id)
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.freeSessions, activeClassId]
  );

  // «تغيب / تعليق» في يوم فيه أكثر من حصة: اقتراح الحصة المختارة حاليا بدل اليوم كله
  useEffect(() => {
    if (freeKind !== 'تغيب / تعليق') return;
    setFreeLostSlot(
      daySlotStarts.length > 1 && selectedSlotKey && daySlotStarts.includes(selectedSlotKey)
        ? selectedSlotKey
        : ''
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freeKind, activeClassId, activeDate]);

  /** عدّ الأيام بالعربية: يوم واحد، يومان، 3 أيام، 11 يوما */
  const daysAr = (n: number, genitive = false) =>
    n === 1
      ? ' يوم واحد'
      : n === 2
        ? genitive
          ? ' يومين'
          : ' يومان'
        : n <= 10
          ? ` ${n} أيام`
          : ` ${n} يوما`;

  /**
   * أجل تصحيح الفروض المحروسة (10 أيام بعد الإنجاز، كما في «الجذاذات والمراقبة»):
   * تنبيه من اليوم الخامس لكل فرض أُنجز ولم يُسجَّل تاريخ تصحيحه.
   */
  const correctionDeadlines = useMemo(() => {
    const today = isoDate(new Date());
    const dayMs = 1000 * 3600 * 24;
    const out: Array<{ key: string; label: string; clsNom: string; days: number }> = [];
    curriculum.level.evals
      .filter((ev) => ev.type === 'DS')
      .forEach((ev) => {
        state.config.classes.forEach((cls) => {
          const gDate = state.ev[`${cls.id}|${ev.g}`]?.date;
          const cDate = state.ev[`${cls.id}|${ev.c}`]?.date;
          // تاريخ إرجاع الأوراق / التصحيح الجماعي يكفي أيضا
          const rDate = state.ev[`${cls.id}|${ev.id}`]?.returnDate;
          if (!gDate || cDate || rDate || gDate > today) return;
          const days = Math.round(
            (parseIsoDate(today).getTime() - parseIsoDate(gDate).getTime()) / dayMs
          );
          // من اليوم الخامس، وإلى 30 يوما فقط (فرض قديم بلا تاريخ تصحيح لا يبقى ظاهرا دائما)
          if (days < 5 || days > 30) return;
          out.push({
            key: `${cls.id}|${ev.id}`,
            label: `الفرض المحروس ${ev.n}${ev.semester ? ` (الأسدس ${ev.semester === 1 ? 'الأول' : 'الثاني'})` : ''}`,
            clsNom: cls.nom,
            days,
          });
        });
      });
    return out.sort((a, b) => b.days - a.days);
  }, [curriculum.level.evals, state.config.classes, state.ev]);

  const activeClassDaySessions = useMemo(
    () => detectClassSessionsOnDate(state, activeClassId, activeDate, nowDate, classSlots),
    [state, activeClassId, activeDate, nowDate, classSlots]
  );

  const fullDayOfficialHours = useMemo(
    () => activeClassDaySessions.reduce((acc, s) => acc + s.durationHours, 0),
    [activeClassDaySessions]
  );

  const autoActiveSlot = useMemo(
    () => pickAutoActiveSession(activeClassDaySessions),
    [activeClassDaySessions]
  );

  const [selectedSlotKey, setSelectedSlotKey] = useState<string | null>(null);
  const [allowUnscheduledManual, setAllowUnscheduledManual] = useState<boolean>(false);
  const pendingSlotStartRef = useRef<string | null>(null);
  const sessionLoggerRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollToLoggerRef = useRef<boolean>(false);

  const effectiveActiveSlot = useMemo(() => {
    if (!activeClassDaySessions.length) return null;
    if (selectedSlotKey && selectedSlotKey !== 'ALL') {
      return (
        activeClassDaySessions.find((s) => s.startH === selectedSlotKey) || autoActiveSlot
      );
    }
    return autoActiveSlot;
  }, [activeClassDaySessions, selectedSlotKey, autoActiveSlot]);

  const detectedSessionHours = useMemo(() => {
    if (!activeClassDaySessions.length) return 0;
    if (selectedSlotKey === 'ALL') return fullDayOfficialHours;
    return effectiveActiveSlot?.durationHours ?? fullDayOfficialHours;
  }, [activeClassDaySessions.length, selectedSlotKey, fullDayOfficialHours, effectiveActiveSlot]);

  const fallbackSessionHours = useMemo(
    () => getOfficialClassDefaultSessionHours(state, activeClassId) ?? 1,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.config.classes, activeClassId]
  );

  const [sessionHours, setSessionHours] = useState<number>(() =>
    detectedSessionHours > 0 ? detectedSessionHours : fallbackSessionHours
  );

  // توقيع مستقر لحصص القسم في هذا اليوم: يمنع مؤقت الساعة الدوري (كل 60 ثانية) من تصفير اختيارات الأستاذ أثناء التدوين
  const daySlotsSignature = useMemo(
    () => activeClassDaySessions.map((s) => `${s.startH}:${s.durationHours}`).join('|'),
    [activeClassDaySessions]
  );
  const autoSlotDurationRef = useRef<number>(
    autoActiveSlot?.durationHours ??
      (fullDayOfficialHours > 0 ? fullDayOfficialHours : fallbackSessionHours)
  );
  autoSlotDurationRef.current =
    autoActiveSlot?.durationHours ??
    (fullDayOfficialHours > 0 ? fullDayOfficialHours : fallbackSessionHours);
  const activeClassDaySessionsRef = useRef(activeClassDaySessions);
  activeClassDaySessionsRef.current = activeClassDaySessions;

  useEffect(() => {
    const scrollIfRequested = () => {
      if (!pendingScrollToLoggerRef.current) return;
      pendingScrollToLoggerRef.current = false;
      requestAnimationFrame(() => {
        sessionLoggerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    };

    setAllowUnscheduledManual(false);
    const pendingStart = pendingSlotStartRef.current;
    if (pendingStart) {
      pendingSlotStartRef.current = null;
      const matched = activeClassDaySessionsRef.current.find((s) => s.startH === pendingStart);
      if (matched) {
        setSelectedSlotKey(matched.startH);
        setSessionHours(matched.durationHours);
        setFreeDuration(Math.min(4, Math.max(1, matched.durationHours)));
        setSelectedItems({});
        scrollIfRequested();
        return;
      }
    }
    setSelectedSlotKey(null);
    const autoSlotDur = autoSlotDurationRef.current;
    setSessionHours(autoSlotDur);
    setFreeDuration(Math.min(4, Math.max(1, autoSlotDur)));
    setSelectedItems({});
    scrollIfRequested();
  }, [activeClassId, activeDate, daySlotsSignature, fallbackSessionHours]);

  const allDaySessions = useMemo(
    () => detectAllSavedLevelsDaySessions(activeDate, state, nowDate),
    // إعادة قراءة حصص كل المستويات فقط عند تغيّر التاريخ أو الجدول أو الساعة (وليس عند كل تعديل في real/ev)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeDate, state.levelKey, state.config, state.freeSessions, state.absences, nowDate]
  );

  const totalDayHours = useMemo(
    () => allDaySessions.reduce((acc, m) => acc + m.session.durationHours, 0),
    [allDaySessions]
  );

  const dateEval = useMemo(
    () => evaluateSessionDate(state, activeClassId, activeDate, nowDate),
    [state, activeClassId, activeDate, nowDate]
  );

  const nextScheduledSession = dateEval.nextValidSession;
  const holidayConflict = dateEval.holidayConflict;
  const isHolidayBlocked = dateEval.isBlocked;
  const isUnscheduledLocked =
    !isHolidayBlocked &&
    dateEval.scheduleStatus === 'unscheduled_day' &&
    dateEval.hasConfiguredTimetable &&
    !allowUnscheduledManual;
  const isSaveBlocked = isHolidayBlocked || isUnscheduledLocked;

  const activeClassLegacyViolations = useMemo(
    () => findLegacyHolidayViolations(state, curriculum, activeClassId),
    [state, curriculum, activeClassId]
  );

  const jumpToValidSuggestion = (suggestion: NextValidSessionSuggestion, customToast?: string) => {
    pendingSlotStartRef.current = suggestion.startH;
    setAllowUnscheduledManual(false);
    setActiveDate(suggestion.date);
    onToast(
      customToast ||
        `تم الضبط على أقرب حصة صالحة: ${suggestion.dayName} ${formatDateFR(suggestion.date)} (${suggestion.rangeLabel} · ${formatSessionDurationAR(suggestion.durationHours)})`
    );
  };

  const handleMigrateLegacyViolation = (violation: LegacyHolidayViolation) => {
    if (blockIfReadOnly(onToast)) return;
    const target = violation.nextValid;
    if (!target) {
      onToast('تعذر العثور على موعد صالح بعد العطلة لهذا القسم');
      return;
    }
    onUpdateState((prev) => {
      if (violation.kind === 'lesson') {
        const key = `${violation.classId}|${violation.refId}`;
        const existing = prev.real[key];
        if (!existing) return prev;
        const nextEntry = { ...existing, date: target.date };
        delete nextEntry.actualHours;
        delete nextEntry.sessionHours;
        return { ...prev, real: { ...prev.real, [key]: nextEntry } };
      }
      return {
        ...prev,
        freeSessions: prev.freeSessions.map((fs) =>
          fs.id === violation.refId
            ? { ...fs, date: target.date, duration: target.durationHours }
            : fs
        ),
      };
    });
    onToast(
      `تم ترحيل الحصة إلى ${target.dayName} ${formatDateFR(target.date)} (${target.rangeLabel})`
    );
  };

  const handleMigrateAllActiveViolations = () => {
    if (blockIfReadOnly(onToast)) return;
    const migratable = activeClassLegacyViolations.filter((v) => Boolean(v.nextValid));
    if (!migratable.length) return;
    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      const freeUpdates = new Map<string, NextValidSessionSuggestion>();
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
          freeUpdates.set(v.refId, v.nextValid);
        }
      }
      return {
        ...prev,
        real: nextReal,
        freeSessions: freeUpdates.size
          ? prev.freeSessions.map((fs) => {
              const tgt = freeUpdates.get(fs.id);
              return tgt ? { ...fs, date: tgt.date, duration: tgt.durationHours } : fs;
            })
          : prev.freeSessions,
      };
    });
    onToast(`تم ترحيل ${migratable.length} سجل إلى أقرب حصص صالحة بعد العطل`);
  };

  const shiftActiveDate = (deltaDays: number) => {
    const d = parseIsoDate(activeDate);
    d.setDate(d.getDate() + deltaDays);
    setActiveDate(isoDate(d));
  };

  const dayOfWeek = DAYS_AR[parseIsoDate(activeDate).getDay()];

  const pendingItems = useMemo(
    () =>
      curriculum.items.filter(
        (it) => !isItemCompleted(getLogEntry(state, activeClassId, it.id))
      ),
    [curriculum.items, state, activeClassId]
  );

  const { dueItems, lateItems, upcomingItems, dueEvals, isAutoFilledByHours } = useMemo(() => {
    const due: IndexedItem[] = [];
    const late: IndexedItem[] = [];
    const upcoming: IndexedItem[] = [];

    pendingItems.forEach((it) => {
      const sug = suggestedItemDate(state, curriculum, activeClassId, it, classSlots);
      if (sug === activeDate) due.push(it);
      else if (sug && sug < activeDate) late.push(it);
      else upcoming.push(it);
    });

    let autoFilled = false;
    let finalDue = due;
    let finalUpcoming = upcoming;

    // If a timetable session is detected on this date but no items match exact week1 pacing,
    // automatically propose pending items matching the detected session hours.
    if (finalDue.length === 0 && detectedSessionHours > 0 && pendingItems.length > 0) {
      const autoPicked = autoPickItemsForHours(pendingItems, sessionHours);
      const pickedIds = new Set(autoPicked.map((x) => x.id));
      finalDue = autoPicked;
      finalUpcoming = pendingItems.filter((it) => !pickedIds.has(it.id));
      autoFilled = true;
    }

    const evs = Object.keys(curriculum.evUnit).filter((k) => {
      const logged = state.ev[`${activeClassId}|${k}`]?.date;
      if (logged) return false;
      return suggestedEvalDate(state, curriculum, activeClassId, k, classSlots) === activeDate;
    });

    return {
      dueItems: finalDue,
      lateItems: late,
      upcomingItems: finalUpcoming.slice(0, 4),
      dueEvals: evs,
      isAutoFilledByHours: autoFilled,
    };
  }, [
    pendingItems,
    state,
    curriculum,
    activeClassId,
    activeDate,
    classSlots,
    detectedSessionHours,
    sessionHours,
  ]);

  const doneToday = useMemo(
    () =>
      curriculum.items.filter(
        (it) => getLogEntry(state, activeClassId, it.id).date === activeDate
      ),
    [curriculum.items, state, activeClassId, activeDate]
  );

  const freeSessionsToday = useMemo(
    () =>
      state.freeSessions.filter(
        (fs) => fs.classId === activeClassId && fs.date === activeDate
      ),
    [state.freeSessions, activeClassId, activeDate]
  );

  const homeworkReminders = useMemo(
    () => getPendingHomeworkReminder(state, curriculum, activeClassId, activeDate),
    [state, curriculum, activeClassId, activeDate]
  );

  // Sync default selections when due items change
  const getItemChoice = (itemId: string, isDue: boolean): LogStatus | null => {
    if (itemId in selectedItems) return selectedItems[itemId] || null;
    return isDue ? 'done' : null;
  };

  const selectedDraftHours = useMemo(() => {
    const candidateItems = [...dueItems, ...lateItems, ...upcomingItems];
    const seen = new Set<string>();
    let total = 0;
    candidateItems.forEach((it) => {
      if (seen.has(it.id)) return;
      seen.add(it.id);
      const isDue = dueItems.some((d) => d.id === it.id);
      const status =
        it.id in selectedItems ? selectedItems[it.id] || null : isDue ? 'done' : null;
      if (status === 'done') total += it.hours;
      else if (status === 'in_progress') total += it.hours * 0.5;
    });
    return total;
  }, [dueItems, lateItems, upcomingItems, selectedItems]);

  const handleAutoDetectNow = () => {
    const now = new Date();
    setNowTick(now.getTime());
    const todayIso = isoDate(now);
    setActiveDate(todayIso);

    const todayMatches = detectAllSavedLevelsDaySessions(todayIso, state, now);
    if (!todayMatches.length) {
      onToast(`لا توجد حصص مبرمجة اليوم (${DAYS_AR[now.getDay()]})`);
      return;
    }

    const best = pickAutoActiveSession(todayMatches.map((m) => m.session));
    const chosenMatch =
      todayMatches.find(
        (m) =>
          m.session.classId === best?.classId &&
          m.session.startH === best?.startH &&
          m.session.className === best?.className
      ) || todayMatches[0];

    pendingSlotStartRef.current = chosenMatch.session.startH;
    if (
      chosenMatch.levelKey === state.levelKey &&
      chosenMatch.session.classId === activeClassId
    ) {
      setSelectedSlotKey(chosenMatch.session.startH);
      setSessionHours(chosenMatch.session.durationHours);
      setFreeDuration(Math.min(4, Math.max(1, chosenMatch.session.durationHours)));
    } else if (onSwitchToLevelClass) {
      onSwitchToLevelClass(chosenMatch.levelKey, chosenMatch.session.classId);
    } else {
      setActiveClassId(chosenMatch.session.classId);
    }

    const statusText =
      chosenMatch.session.status === 'live'
        ? 'الحصة الجارية الآن'
        : chosenMatch.session.status === 'upcoming'
          ? 'الحصة القادمة اليوم'
          : 'حصة اليوم';
    onToast(
      `تم التعرف آلياً على ${statusText}: ${chosenMatch.session.className} (${chosenMatch.session.rangeLabel} · ${chosenMatch.session.durationHours} س)`
    );
  };

  // تجميع حصص اليوم (صباحاً ابتداءً من 08:00 / مساءً) مع تمييز الحصة الجارية والقادمة والحصص الاستثنائية (دعم/استدراك/فرض محروس)
  const dayScheduleOverview = useMemo(() => {
    const keyOf = (m: SavedLevelSessionMatch) =>
      `${m.levelKey}|${m.session.classId}|${m.session.startH}`;

    const levelStateCache = new Map<string, SemesterState>();
    levelStateCache.set(state.levelKey, state);
    for (const m of allDaySessions) {
      if (!levelStateCache.has(m.levelKey)) {
        levelStateCache.set(m.levelKey, loadSemesterState(m.levelKey));
      }
    }

    const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
    const firstUpcoming = allDaySessions.find((m) => m.session.status === 'upcoming') || null;
    const nextImmediateKey = firstUpcoming ? keyOf(firstUpcoming) : null;

    const formatCountdown = (startMinutes: number): string | null => {
      if (!isViewingToday || startMinutes < 0) return null;
      const diff = startMinutes - nowMinutes;
      if (diff <= 0) return null;
      if (diff < 60) return `بعد ${diff} د`;
      const h = Math.floor(diff / 60);
      const rem = diff % 60;
      return rem > 0 ? `بعد ${h} س ${rem} د` : `بعد ${h} س`;
    };

    type ExceptionalTag = { kind: 'ds' | 'eval' | 'support'; label: string };
    const metaByKey = new Map<
      string,
      {
        isLogged: boolean;
        isNextImmediate: boolean;
        countdownLabel: string | null;
        period: 'morning' | 'afternoon';
        exceptional: ExceptionalTag | null;
      }
    >();

    for (const m of allDaySessions) {
      const mk = keyOf(m);
      const st = levelStateCache.get(m.levelKey) || state;
      const clsPrefix = `${m.session.classId}|`;

      const hasLessonLog = Object.entries(st.real).some(
        ([k, v]) => k.startsWith(clsPrefix) && v?.date === activeDate
      );
      const classFreeToday = st.freeSessions.filter(
        (fs) => fs.classId === m.session.classId && fs.date === activeDate && fs.kind !== 'تغيب / تعليق'
      );
      const loggedEvalKeys = Object.entries(st.ev)
        .filter(([k, v]) => k.startsWith(clsPrefix) && v?.date === activeDate)
        .map(([k]) => k.slice(clsPrefix.length));

      const plannedEvalKeys =
        m.levelKey === state.levelKey && m.session.classId === activeClassId ? dueEvals : [];
      const allEvalKeys = Array.from(new Set([...loggedEvalKeys, ...plannedEvalKeys]));

      const dsKey = allEvalKeys.find((ek) => /^DS\d+$/i.test(ek));
      const evalCorrKey = allEvalKeys.find((ek) => /^(DS|DM)\d+c$/i.test(ek));
      const hasRemediation = Object.entries(st.ev).some(
        ([k, v]) =>
          (k.startsWith(clsPrefix) || k.startsWith('__SHARED__|')) &&
          v?.remediationDate === activeDate
      );

      let exceptional: ExceptionalTag | null = null;
      if (dsKey) {
        exceptional = { kind: 'ds', label: `فرض محروس · ${dsKey}` };
      } else if (evalCorrKey) {
        exceptional = { kind: 'eval', label: `تصحيح فرض · ${evalCorrKey}` };
      } else if (classFreeToday.length > 0) {
        exceptional = { kind: 'support', label: classFreeToday[0].kind };
      } else if (hasRemediation) {
        exceptional = { kind: 'support', label: 'دعم ومعالجة' };
      }

      const afternoonCutoffMinutes =
        state.config.scheduleSystem === 'continuous' ? 12 * 60 + 30 : 13 * 60;
      const isNextImmediate = mk === nextImmediateKey;
      metaByKey.set(mk, {
        isLogged: hasLessonLog || classFreeToday.length > 0 || loggedEvalKeys.length > 0,
        isNextImmediate,
        countdownLabel: isNextImmediate ? formatCountdown(m.session.startMinutes) : null,
        period: m.session.startMinutes >= afternoonCutoffMinutes ? 'afternoon' : 'morning',
        exceptional,
      });
    }

    const afternoonCutoffMinutes =
      state.config.scheduleSystem === 'continuous' ? 12 * 60 + 30 : 13 * 60;
    const morningSessions = allDaySessions.filter((m) => m.session.startMinutes < afternoonCutoffMinutes);
    const afternoonSessions = allDaySessions.filter((m) => m.session.startMinutes >= afternoonCutoffMinutes);

    // حصص استثنائية (دعم/تعويض/تحضير...) مسجلة في هذا اليوم لقسم ليست له حصة رسمية في استعمال الزمن اليوم
    const scheduledActiveLevelClassIds = new Set(
      allDaySessions
        .filter((m) => m.levelKey === state.levelKey)
        .map((m) => m.session.classId)
    );
    const standaloneExceptional = state.freeSessions
      .filter(
        (fs) =>
          fs.date === activeDate &&
          fs.kind !== 'تغيب / تعليق' &&
          !scheduledActiveLevelClassIds.has(fs.classId)
      )
      .map((fs) => ({
        entry: fs,
        className:
          state.config.classes.find((c) => c.id === fs.classId)?.nom || fs.classId,
      }));

    return {
      keyOf,
      metaByKey,
      morningSessions,
      afternoonSessions,
      standaloneExceptional,
    };
  }, [
    allDaySessions,
    state,
    activeDate,
    activeClassId,
    dueEvals,
    nowDate,
    isViewingToday,
  ]);

  const handleQuickLogSession = (
    match: SavedLevelSessionMatch,
    openExceptionalForm = false
  ) => {
    const isSameClass =
      match.levelKey === state.levelKey && match.session.classId === activeClassId;
    if (isSameClass) {
      setSelectedSlotKey(match.session.startH);
      setSessionHours(match.session.durationHours);
      setFreeDuration(Math.min(4, Math.max(1, match.session.durationHours)));
      setShowFreeForm(openExceptionalForm);
      if (openExceptionalForm) {
        setFreeKind('تمارين ودعم');
      }
      requestAnimationFrame(() => {
        sessionLoggerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      pendingSlotStartRef.current = match.session.startH;
      pendingScrollToLoggerRef.current = true;
      setShowFreeForm(openExceptionalForm);
      if (openExceptionalForm) {
        setFreeKind('تمارين ودعم');
      }
      if (onSwitchToLevelClass) {
        onSwitchToLevelClass(match.levelKey, match.session.classId);
      } else {
        setActiveClassId(match.session.classId);
      }
    }
    onToast(
      openExceptionalForm
        ? `نموذج الحصة الاستثنائية جاهز: ${match.session.className} (${match.session.durationHours} س)`
        : `نموذج التسجيل جاهز: ${match.session.className} · ${match.session.rangeLabel} (${match.session.durationHours} س)`
    );
  };

  const handleOpenExceptionalDrawer = () => {
    setFreeKind('تمارين ودعم');
    setFreeDuration(Math.min(4, Math.max(1, sessionHours || fallbackSessionHours)));
    if (!dateEval.isBlocked && dateEval.scheduleStatus === 'unscheduled_day') {
      setAllowUnscheduledManual(true);
    }
    setShowFreeForm(true);
    requestAnimationFrame(() => {
      sessionLoggerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleAutoFitBySessionHours = () => {
    const picked = autoPickItemsForHours(pendingItems, sessionHours);
    if (!picked.length) {
      onToast('لا توجد فقرات متبقية للاختيار الآلي');
      return;
    }
    const pickedIds = new Set(picked.map((x) => x.id));
    const next: Record<string, LogStatus> = {};
    const allVisible = [...dueItems, ...lateItems, ...upcomingItems];
    allVisible.forEach((it) => {
      next[it.id] = (pickedIds.has(it.id) ? 'done' : '') as LogStatus;
    });
    picked.forEach((it) => {
      next[it.id] = 'done';
    });
    setSelectedItems(next);
    onToast(`تم تحديد ${picked.length} فقرات بما يوافق مدة الحصة (${sessionHours} س)`);
  };

  const toggleItem = (itemId: string, isDue: boolean) => {
    const cur = getItemChoice(itemId, isDue);
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (!cur) next[itemId] = 'done';
      else if (cur === 'done') next[itemId] = 'in_progress';
      else next[itemId] = '' as unknown as LogStatus;
      return next;
    });
  };

  const setItemStatusExplicit = (itemId: string, status: LogStatus | null) => {
    setSelectedItems((prev) => ({
      ...prev,
      [itemId]: (status ?? '') as LogStatus,
    }));
  };

  const [refBook, setRefBook] = useState('Maxi Maths');
  const [refEx, setRefEx] = useState('');
  const [refPage, setRefPage] = useState('');
  const exerciseRef = useRef<HTMLTextAreaElement | null>(null);

  const insertAtCursor = (
    el: HTMLTextAreaElement | null,
    current: string,
    setter: (v: string) => void,
    snippet: string
  ) => {
    const start = el?.selectionStart ?? current.length;
    const end = el?.selectionEnd ?? current.length;
    setter(current.slice(0, start) + snippet + current.slice(end));
  };

  const handleCopyMassarCard = async () => {
    const candidateItems = [...dueItems, ...lateItems, ...upcomingItems];
    const picked = candidateItems.filter((it) => {
      const isDue = dueItems.some((d) => d.id === it.id);
      const st = it.id in selectedItems ? selectedItems[it.id] || null : isDue ? 'done' : null;
      return st === 'done' || st === 'in_progress';
    });
    const ch = picked[0] ? curriculum.chapterMap[picked[0].ch] : undefined;
    const next = findNextScheduledClassSession(state, activeClassId, activeDate);
    const card = buildMassarSessionCard({
      chapterTitle: ch ? `${ch.n} — ${ch.ar}` : '',
      items: picked,
      exercises: exerciseNote,
      homework: homeworkNote,
      nextDateLabel: next ? `${next.dayName} ${formatDateFR(next.date)}` : '',
    });
    const text = formatMassarSessionCard(card);
    try {
      await navigator.clipboard.writeText(text);
      onToast('تم نسخ بطاقة «مسار» (نوع الحصة + المضمون + الواجب) بصيغة نصية نظيفة');
    } catch {
      triggerDownload(`massar_${activeDate}.txt`, text);
      onToast('تعذر النسخ للحافظة؛ تم تنزيل البطاقة كملف نصي');
    }
  };

  const sessionLatexResult = useMemo(() => {
    if (!showLatexModal) return null;
    const candidateItems = [...dueItems, ...lateItems, ...upcomingItems];
    const draftSelectedItems: IndexedItem[] = [];
    const draftStatusById: Record<string, LogStatus> = {};
    candidateItems.forEach((it) => {
      const isDue = dueItems.some((d) => d.id === it.id);
      const status =
        it.id in selectedItems
          ? selectedItems[it.id] || null
          : isDue
            ? 'done'
            : null;
      if (status === 'done' || status === 'in_progress') {
        draftSelectedItems.push(it);
        draftStatusById[it.id] = status;
      }
    });

    return buildSessionLessonLatex({
      state,
      curriculum,
      activeClassId,
      activeDate,
      exportLang: latexLang,
      sourceMode: latexSource,
      draftSelectedItems,
      draftStatusById,
      draftExercises: exerciseNote,
      draftHomework: homeworkNote,
      freeSessionsToday,
    });
  }, [
    showLatexModal,
    state,
    curriculum,
    activeClassId,
    activeDate,
    latexLang,
    latexSource,
    dueItems,
    lateItems,
    upcomingItems,
    selectedItems,
    exerciseNote,
    homeworkNote,
    freeSessionsToday,
  ]);

  useEffect(() => {
    if (!showLatexModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLatexModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLatexModal]);

  const handleDownloadSessionTex = () => {
    if (!sessionLatexResult) return;
    triggerDownload(sessionLatexResult.filename, sessionLatexResult.tex, 'application/x-tex;charset=utf-8');
    onToast(`تم تنزيل ملف ${sessionLatexResult.filename}`);
  };

  const handleCopySessionTex = async () => {
    if (!sessionLatexResult) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(sessionLatexResult.tex);
      } else {
        const ta = document.createElement('textarea');
        ta.value = sessionLatexResult.tex;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      onToast('تم نسخ كود LaTeX (AMS) إلى الحافظة');
    } catch {
      onToast('تعذر النسخ التلقائي — يمكنك التحديد والنسخ من مربع المعاينة');
    }
  };

  const handleConfirmSession = () => {
    // يبقى النص المكتوب في الخانات ليُحفظ بعد «العمل في هذا التبويب»
    if (blockIfReadOnly(onToast)) return;
    if (dateEval.isBlocked) {
      onToast(dateEval.blockMessage || 'ممنوع تسجيل حصة في يوم عطلة');
      return;
    }
    if (isUnscheduledLocked) {
      onToast(
        'القسم لا يدرس في هذا اليوم — اضبط لأقرب حصة أو فعّل خيار «تسجيلها كحصة استدراك/دعم خارج استعمال الزمن»'
      );
      return;
    }
    const candidateItems = [...dueItems, ...lateItems, ...upcomingItems];
    const seen = new Set<string>();
    const picked: Array<{ id: string; status: LogStatus; weightHours: number }> = [];

    candidateItems.forEach((it) => {
      if (seen.has(it.id)) return;
      seen.add(it.id);
      const isDue = dueItems.some((d) => d.id === it.id);
      const status = getItemChoice(it.id, isDue);
      if (status === 'done' || status === 'in_progress') {
        picked.push({
          id: it.id,
          status,
          weightHours: status === 'in_progress' ? Math.max(0.25, it.hours * 0.5) : Math.max(0.25, it.hours),
        });
      }
    });

    const pickedEvals = dueEvals.filter((k) =>
      k in selectedEvals ? selectedEvals[k] : true
    );

    if (!picked.length && !pickedEvals.length) {
      onToast('حدد عنصرا واحدا على الأقل أو موعد تقويم قبل التأكيد');
      return;
    }

    const validatedEvalMeta = new Map<
      string,
      { slotStart?: string; durationHours: number; outsideTimetable?: boolean }
    >();
    for (const ek of pickedEvals) {
      const spec = curriculum.level.evals.find((e) => e.g === ek || e.c === ek);
      if (!spec) continue;
      const role = spec.c === ek ? 'correction' : 'exam';
      const examDate =
        role === 'correction'
          ? state.ev[`${activeClassId}|${spec.g}`]?.date ||
            (pickedEvals.includes(spec.g) ? activeDate : undefined)
          : undefined;
      const preferredDurationHours =
        role === 'exam'
          ? spec.type === 'DS'
            ? (spec.durationHours ?? curriculum.level.dsDurationHours ?? 2)
            : 1
          : 1;
      const evCheck = evaluateEvalDate(state, activeClassId, activeDate, {
        role,
        examDate,
        preferredDurationHours,
      });
      if (evCheck.isStrictlyBlocked) {
        onToast(
          evCheck.blockMessage ||
            'ممنوع تسجيل التصحيح قبل تاريخ الفرض أو في نفس يومه أو خلال عطلة'
        );
        return;
      }
      const chosenSlot =
        selectedSlotKey !== 'ALL' && effectiveActiveSlot
          ? effectiveActiveSlot
          : evCheck.preferredSlot;
      const isOutside =
        evCheck.scheduleStatus === 'unscheduled_day' &&
        evCheck.hasConfiguredTimetable &&
        allowUnscheduledManual;
      validatedEvalMeta.set(ek, {
        slotStart: chosenSlot?.startH,
        durationHours: Math.max(
          1,
          Math.round(chosenSlot?.durationHours ?? sessionHours ?? preferredDurationHours)
        ),
        ...(isOutside ? { outsideTimetable: true } : {}),
      });
    }

    const totalWeight = picked.reduce((acc, p) => acc + p.weightHours, 0) || 1;
    const matchesOfficialSlot =
      fullDayOfficialHours > 0 && Math.abs(sessionHours - fullDayOfficialHours) < 0.01;
    const activeLessonSlotStart =
      selectedSlotKey !== 'ALL' && effectiveActiveSlot
        ? effectiveActiveSlot.startH
        : dateEval.defaultSlot?.startH;

    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      let allocatedSoFar = 0;
      picked.forEach((p, idx) => {
        const key = `${activeClassId}|${p.id}`;
        const existing = nextReal[key] || {};
        const isLast = idx === picked.length - 1;
        let proportionalHours: number;
        if (isLast) {
          proportionalHours = Math.max(
            0.25,
            Math.round((sessionHours - allocatedSoFar) * 100) / 100
          );
        } else {
          proportionalHours = Math.max(
            0.25,
            Math.round(((sessionHours * p.weightHours) / totalWeight) * 100) / 100
          );
          allocatedSoFar += proportionalHours;
        }
        const updatedEntry: LessonLogEntry = {
          ...existing,
          date: activeDate,
          status: p.status,
          note:
            isLast && exerciseNote.trim()
              ? [existing.note, exerciseNote.trim()].filter(Boolean).join(' — ')
              : existing.note,
          homework:
            isLast && homeworkNote.trim()
              ? [existing.homework, homeworkNote.trim()].filter(Boolean).join(' — ')
              : existing.homework,
        };
        if (activeLessonSlotStart) {
          updatedEntry.slotStart = activeLessonSlotStart;
        } else {
          delete updatedEntry.slotStart;
        }
        if (matchesOfficialSlot) {
          delete updatedEntry.actualHours;
          delete updatedEntry.sessionHours;
        } else {
          updatedEntry.actualHours = proportionalHours;
          updatedEntry.sessionHours = sessionHours;
        }
        nextReal[key] = updatedEntry;
      });

      const nextEv = { ...prev.ev };
      pickedEvals.forEach((ek) => {
        const key = `${activeClassId}|${ek}`;
        const meta = validatedEvalMeta.get(ek);
        const nextRec = {
          ...(nextEv[key] || {}),
          date: activeDate,
          ...(meta?.slotStart ? { slotStart: meta.slotStart } : {}),
          ...(meta?.durationHours ? { durationHours: meta.durationHours } : {}),
        };
        if (meta?.outsideTimetable) {
          nextRec.outsideTimetable = true;
        } else {
          delete nextRec.outsideTimetable;
        }
        if (!meta?.slotStart) {
          delete nextRec.slotStart;
        }
        nextEv[key] = nextRec;
      });

      return { ...prev, real: nextReal, ev: nextEv };
    });

    setSelectedItems({});
    setSelectedEvals({});
    setExerciseNote('');
    setHomeworkNote('');
    onToast(`تم تسجيل الحصة بنجاح (${sessionHours} س)`);
  };
  confirmRef.current = handleConfirmSession;

  const handlePrefillSession = () => {
    const pool = dueItems.length > 0 ? dueItems : upcomingItems.slice(0, 2);
    if (pool.length === 0) {
      onToast('لا توجد فقرات متبقية للتعبئة المقترحة');
      return;
    }
    const nextSel: Record<string, LogStatus> = { ...selectedItems };
    pool.forEach((it) => {
      if (!nextSel[it.id]) nextSel[it.id] = 'done';
    });
    setSelectedItems(nextSel);

    // الحصة المماثلة في قسم موازٍ (نفس الفقرات، ملاحظة مسجلة): تُقترح صياغتها كما هي
    const siblingSource = pool
      .map((it) =>
        state.config.classes
          .filter((c) => c.id !== activeClassId)
          .map((c) => ({ cls: c, log: state.real[`${c.id}|${it.id}`] }))
          .find((x) => Boolean(x.log?.note?.trim()))
      )
      .find(Boolean);
    if (siblingSource?.log) {
      const sibNote = siblingSource.log.note?.trim() || '';
      const sibHw = siblingSource.log.homework?.trim() || '';
      if (!exerciseNote.trim() && sibNote) setExerciseNote(sibNote);
      if (!homeworkNote.trim() && sibHw) setHomeworkNote(sibHw);
      if (sibNote) {
        onToast(
          `تمت التعبئة من الحصة المماثلة في القسم ${siblingSource.cls.nom} (${pool.length} فقرة) — يمكنك التعديل ثم الحفظ`
        );
        return;
      }
    }

    const chId = pool[0].ch;
    const ch = curriculum.chapters.find((c) => c.id === chId);
    const textbook =
      state.config.preferredTextbook?.trim() ||
      getOfficialTextbooksForTrack(curriculum.level.trackCode, langMode);
    if (!exerciseNote.trim()) {
      const labels = pool
        .map((it) => (langMode === 'biof' ? it.fr : it.ar))
        .slice(0, 2)
        .join(' — ');
      setExerciseNote(
        langMode === 'biof'
          ? `Activités de cours et exercices d'application (${labels}) — ${textbook}`
          : `أنشطة الدرس وتمارين تطبيقية (${labels}) — ${textbook}`
      );
    }
    if (!homeworkNote.trim() && ch) {
      setHomeworkNote(
        langMode === 'biof'
          ? `Préparation des exercices d'application du chapitre « ${ch.fr} » pour la prochaine séance.`
          : `إنجاز تمارين تطبيقية من محور «${ch.ar}» استعداداً للحصة المقبلة.`
      );
    }
    onToast(`تمت التعبئة المقترحة (${pool.length} فقرة) — يمكنك التعديل ثم الحفظ`);
  };

  const handleCatchup = () => {
    const itemsToLog = pendingItems
      .map((it) => ({
        it,
        sug: suggestedItemDate(state, curriculum, activeClassId, it, classSlots),
      }))
      .filter((x) => x.sug && x.sug < activeDate && !getHolidayConflict(state, x.sug));

    const evalsToLog = Object.keys(curriculum.evUnit)
      .filter((k) => !state.ev[`${activeClassId}|${k}`]?.date)
      .map((k) => ({
        k,
        sug: suggestedEvalDate(state, curriculum, activeClassId, k, classSlots),
      }))
      .filter((x) => x.sug && x.sug < activeDate && !getHolidayConflict(state, x.sug));

    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      itemsToLog.forEach(({ it, sug }) => {
        nextReal[`${activeClassId}|${it.id}`] = {
          ...(nextReal[`${activeClassId}|${it.id}`] || {}),
          date: sug,
          status: 'done',
        };
      });
      const nextEv = { ...prev.ev };
      evalsToLog.forEach(({ k, sug }) => {
        nextEv[`${activeClassId}|${k}`] = {
          ...(nextEv[`${activeClassId}|${k}`] || {}),
          date: sug,
        };
      });
      return { ...prev, real: nextReal, ev: nextEv };
    });

    onToast(`تم استدراك ${itemsToLog.length} عنصرا و ${evalsToLog.length} موعد تقويم`);
  };

  const siblingClasses = useMemo(
    () => state.config.classes.filter((c) => c.id !== activeClassId),
    [state.config.classes, activeClassId]
  );

  const suggestedCopyDates = useMemo(() => {
    const map: Record<string, string> = {};
    siblingClasses.forEach((cls) => {
      const next = findNextValidClassSession(state, cls.id, activeDate, {
        includeFromDate: false,
      });
      map[cls.id] = next?.date || '';
    });
    return map;
  }, [siblingClasses, state, activeDate]);

  /**
   * selection: ما اختاره الأستاذ في معاينة الاستنساخ (والتعارضات معروضة فيها، فلا حاجة لتأكيد إضافي).
   * بدونها يُنسخ كل إنجاز اليوم مع تأكيد عند وجود تعارض.
   */
  const handleCopyTodayToClass = (
    targetClassId: string,
    customTargetDate?: string,
    selection?: { itemIds: Set<string>; freeIds: Set<string> }
  ) => {
    if (blockIfReadOnly(onToast)) return;
    const targetCls = state.config.classes.find((c) => c.id === targetClassId);
    if (!targetCls) return;
    const itemsToCopy = selection ? doneToday.filter((it) => selection.itemIds.has(it.id)) : doneToday;
    const freeToCopy = selection
      ? freeSessionsToday.filter((fs) => selection.freeIds.has(fs.id))
      : freeSessionsToday;
    if (!itemsToCopy.length && !freeToCopy.length) return;
    const targetDate = customTargetDate || suggestedCopyDates[targetClassId] || '';
    const targetEval = evaluateSessionDate(state, targetClassId, targetDate);
    if (!targetDate || targetEval.isBlocked) {
      onToast(
        targetEval.blockMessage ||
          'تعذر الاستنساخ: التاريخ المستهدف يصادف يوم عطلة — يرجى اختيار تاريخ حصة صالح'
      );
      return;
    }

    // فقرات سبق تسجيلها في القسم الهدف بمضمون أو تاريخ مختلف: تأكيد قبل الاستبدال
    const conflicts = itemsToCopy.filter((it) => {
      const src = state.real[`${activeClassId}|${it.id}`];
      const tgt = state.real[`${targetClassId}|${it.id}`];
      if (!src || !tgt) return false;
      return (
        (tgt.note || '') !== (src.note || '') ||
        (tgt.homework || '') !== (src.homework || '') ||
        (tgt.date || '') !== targetDate
      );
    });
    if (
      !selection &&
      conflicts.length > 0 &&
      !window.confirm(
        `سبق تسجيل ${conflicts.length} فقرة من هذه الفقرات في القسم ${targetCls.nom} بمضمون أو تاريخ مختلف.\n` +
          'هل تريد استبدال تسجيلها بتسجيل اليوم؟ (يمكن التراجع مباشرة بعد ذلك)'
      )
    ) {
      return;
    }

    // نسخة من تسجيلات القسم الهدف قبل الاستنساخ، لزر «تراجع»
    const previousTargetEntries: Array<[string, LessonLogEntry | undefined]> = itemsToCopy
      .filter((it) => Boolean(state.real[`${activeClassId}|${it.id}`]))
      .map((it) => {
        const key = `${targetClassId}|${it.id}`;
        return [key, state.real[key]];
      });
    const addedFreeIds = new Set<string>();

    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      const targetOfficialDateHours = getOfficialClassDateHours(
        prev,
        targetClassId,
        targetDate
      );
      const targetDefaultHours = getOfficialClassDefaultSessionHours(prev, targetClassId);
      const targetSlotHours = targetOfficialDateHours ?? targetDefaultHours;

      itemsToCopy.forEach((it) => {
        const srcLog = prev.real[`${activeClassId}|${it.id}`];
        if (!srcLog) return;
        const copied = {
          ...srcLog,
          date: targetDate,
        };
        if (targetSlotHours !== null) {
          delete copied.actualHours;
          delete copied.sessionHours;
        }
        nextReal[`${targetClassId}|${it.id}`] = copied;
      });

      const newFree = prepareClonedFreeSessions(
        freeToCopy,
        prev.freeSessions,
        targetClassId,
        targetDate,
        () => makeUid('FS'),
        (d) =>
          targetOfficialDateHours !== null && detectedSessionHours > 0 && d === detectedSessionHours
            ? targetOfficialDateHours
            : d
      );
      newFree.forEach((c) => addedFreeIds.add(c.id));

      return {
        ...prev,
        real: nextReal,
        freeSessions: newFree.length ? [...prev.freeSessions, ...newFree] : prev.freeSessions,
      };
    });

    const undoCopy = () => {
      if (blockIfReadOnly(onToast)) return;
      onUpdateState((prev) => {
        const real = { ...prev.real };
        previousTargetEntries.forEach(([key, entry]) => {
          if (entry === undefined) delete real[key];
          else real[key] = entry;
        });
        return {
          ...prev,
          real,
          freeSessions: prev.freeSessions.filter((fs) => !addedFreeIds.has(fs.id)),
        };
      });
      onToast(`تم التراجع عن الاستنساخ إلى القسم ${targetCls.nom}`);
    };

    onToast(
      `تم استنساخ إنجاز اليوم (${itemsToCopy.length} فقرة${
        freeToCopy.length ? ` + ${freeToCopy.length} حصة` : ''
      }) إلى القسم ${targetCls.nom} بتاريخ ${formatDateFR(targetDate)}`,
      { label: 'تراجع', run: undoCopy }
    );
  };

  const handleAddFreeSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (blockIfReadOnly(onToast)) return;
    if (dateEval.isBlocked) {
      onToast(dateEval.blockMessage || 'ممنوع تسجيل حصة في يوم عطلة');
      return;
    }
    if (isUnscheduledLocked) {
      onToast(
        'هذا اليوم غير مبرمج للقسم — اضبط لأقرب حصة أو فعّل خيار «حصة استدراك/دعم خارج استعمال الزمن» أولاً'
      );
      return;
    }
    const isLostKind = freeKind === 'تغيب / تعليق';
    // الحصة الضائعة: الموضوع اختياري، يُكتب السبب مكانه
    const title =
      freeTitle.trim() ||
      (isLostKind ? (freeLostReason ? `حصة ضائعة: ${freeLostReason}` : 'حصة ضائعة') : '');
    if (!title) {
      onToast('أدخل موضوع الحصة المستقلة');
      return;
    }
    const entry: FreeSessionEntry = {
      id: `FS_${Date.now().toString(36)}`,
      classId: activeClassId,
      date: activeDate,
      chapterId: freeChapter || undefined,
      kind: freeKind,
      duration: freeDuration,
      title,
      homework: freeHw.trim() || undefined,
      ...(isLostKind && freeLostReason ? { lostReason: freeLostReason } : {}),
      ...(isLostKind && freeLostSlot ? { slotStart: freeLostSlot } : {}),
      ...(freeKind === 'تعويض حصة' && freeCompensates ? { compensatesId: freeCompensates } : {}),
    };
    onUpdateState((prev) => ({
      ...prev,
      freeSessions: [entry, ...prev.freeSessions],
    }));
    setFreeTitle('');
    setFreeHw('');
    setFreeLostReason('');
    setFreeLostSlot('');
    setFreeCompensates('');
    setShowFreeForm(false);
    onToast('أُضيفت الحصة المستقلة إلى الدفتر');
  };

  const handleUndoItem = (itemId: string) => {
    if (blockIfReadOnly(onToast)) return;
    onUpdateState((prev) => {
      const nextReal = { ...prev.real };
      delete nextReal[`${activeClassId}|${itemId}`];
      return { ...prev, real: nextReal };
    });
    onToast('أُلغي تسجيل العنصر');
  };

  const handleDeleteFree = (id: string) => {
    if (blockIfReadOnly(onToast)) return;
    onUpdateState((prev) => ({
      ...prev,
      freeSessions: prev.freeSessions.filter((x) => x.id !== id),
    }));
    onToast('حُذفت الحصة المستقلة');
  };

  const renderItemRow = (it: IndexedItem, isDue: boolean) => {
    const choice = getItemChoice(it.id, isDue);
    const sug = suggestedItemDate(state, curriculum, activeClassId, it, classSlots);
    const existing = getLogEntry(state, activeClassId, it.id);

    return (
      <div
        key={it.id}
        className={`flex flex-col sm:flex-row sm:items-center gap-3 py-3 px-4 border-b border-slate-100 last:border-b-0 transition-colors ${
          choice ? 'bg-teal-50/40' : 'hover:bg-slate-50/70'
        }`}
      >
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => toggleItem(it.id, isDue)}
            aria-label="تحديد العنصر"
            className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
              choice === 'done'
                ? 'bg-teal-800 border-teal-800 text-white'
                : choice === 'in_progress'
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-white border-slate-300 hover:border-teal-600'
            }`}
          >
            {choice === 'done' && <Check className="w-3.5 h-3.5" />}
            {choice === 'in_progress' && <Clock className="w-3.5 h-3.5" />}
          </button>

          <div className="min-w-0 flex-1">
            <div
              dir={langMode === 'biof' ? 'ltr' : 'rtl'}
              className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-0.5"
            >
              <span className="font-semibold text-teal-800">
                {langMode === 'biof'
                  ? badgeLabelFR(it.badge)
                  : langMode === 'bilingual'
                    ? `${it.badge} · ${badgeLabelFR(it.badge)}`
                    : it.badge}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {langMode === 'biof'
                  ? curriculum.chapterMap[it.ch]?.fr || curriculum.chapterMap[it.ch]?.ar
                  : curriculum.chapterMap[it.ch]?.ar}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{it.hours.toFixed(1)} h</span>
              {existing.status === 'in_progress' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-medium">قيد الإنجاز سابقا</span>
                </>
              )}
            </div>

            {langMode !== 'biof' && (
              <div className="text-sm text-slate-900 font-medium leading-relaxed">
                <MathText text={it.ar} />
              </div>
            )}
            {langMode !== 'ar' && (
              <div
                className={`ltr-inline text-left ${
                  langMode === 'biof'
                    ? 'text-sm text-slate-900 font-medium'
                    : 'text-xs text-slate-500 mt-0.5'
                }`}
              >
                <MathText text={it.fr} />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <div className="inline-flex bg-slate-100 p-0.5 rounded-md text-xs">
            <button
              type="button"
              onClick={() => setItemStatusExplicit(it.id, choice === 'done' ? null : 'done')}
              className={`px-2 py-1 rounded whitespace-nowrap transition-colors ${
                choice === 'done'
                  ? 'bg-white text-teal-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {langMode === 'biof' ? 'Fait' : 'منجز'}
            </button>
            <button
              type="button"
              onClick={() =>
                setItemStatusExplicit(it.id, choice === 'in_progress' ? null : 'in_progress')
              }
              className={`px-2 py-1 rounded whitespace-nowrap transition-colors ${
                choice === 'in_progress'
                  ? 'bg-white text-amber-800 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {langMode === 'biof' ? 'En cours' : 'قيد الإنجاز'}
            </button>
          </div>
          <span className="font-mono-num text-xs text-slate-500 ltr-inline w-20 text-left">
            {formatDateFR(sug)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Unified Daily Command Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <Radio className="w-4 h-4 text-teal-800 shrink-0" />
            <span className="font-bold text-sm text-slate-900">
              حصص {dayOfWeek}
            </span>
            <input
              id="session-date"
              type="date"
              aria-label="تاريخ الحصة"
              value={activeDate}
              onChange={(e) => setActiveDate(e.target.value)}
              className="ltr-inline font-mono-num text-xs font-semibold text-slate-800 border border-slate-200 bg-slate-50/70 rounded-lg px-2.5 py-1 focus:bg-white focus:outline-none"
            />
            {allDaySessions.length > 0 && (
              <span className="text-slate-500 tabular-nums">
                {allDaySessions.length} حصة · {totalDayHours} س
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-100/70 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => shiftActiveDate(-1)}
                title="اليوم السابق"
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                السابق
              </button>
              <button
                type="button"
                onClick={() => setActiveDate(isoDate(new Date()))}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  activeDate === isoDate(new Date())
                    ? 'bg-white text-teal-950 shadow-xs'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                اليوم
              </button>
              <button
                type="button"
                onClick={() => shiftActiveDate(1)}
                title="اليوم التالي"
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-slate-700 hover:bg-white hover:shadow-xs transition-colors"
              >
                التالي
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAutoDetectNow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-teal-800/25 bg-teal-50/70 text-teal-950 hover:bg-teal-100/80 transition-colors whitespace-nowrap shrink-0"
            >
              <Clock className="w-3.5 h-3.5 text-teal-800" />
              حصة الآن
            </button>
            <button
              type="button"
              onClick={handleOpenExceptionalDrawer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50/70 text-amber-950 hover:bg-amber-100/80 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              حصة استثنائية
            </button>
          </div>
        </div>

        {isHolidayBlocked && holidayConflict ? (
          <div
            role="alert"
            className="no-print print:hidden rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-950 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold">
                  {holidayConflict.reason === 'sunday'
                    ? 'ممنوع تسجيل حصة: يصادف يوم الأحد (عطلة أسبوعية)'
                    : `ممنوع تسجيل حصة: يصادف عطلة «${holidayConflict.label}»`}
                </div>
                <div className="text-2xs text-red-800 font-mono-num">
                  النطاق المعتمد: <span className="ltr-inline">{holidayConflict.rangeLabel}</span> — تم تعطيل الحفظ تلقائياً في هذا التاريخ.
                </div>
              </div>
            </div>
            {nextScheduledSession && (
              <button
                type="button"
                onClick={() => jumpToValidSuggestion(nextScheduledSession)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  الانتقال لأقرب حصة بعد العطلة ({nextScheduledSession.dayName}{' '}
                  <span className="ltr-inline font-mono-num">
                    {formatDateFR(nextScheduledSession.date)}
                  </span>{' '}
                  ·{' '}
                  <span className="ltr-inline font-mono-num">
                    {nextScheduledSession.startH}–{nextScheduledSession.endH}
                  </span>
                  )
                </span>
              </button>
            )}
          </div>
        ) : allDaySessions.length === 0 && dayScheduleOverview.standaloneExceptional.length === 0 ? (
          <p className="text-xs text-slate-500">
            لا توجد حصص مبرمجة في جدول الحصص لهذا اليوم ({dayOfWeek}). يمكنك اختيار يوم آخر أو تسجيل حصة استثنائية (دعم/تعويض) من الزر أعلاه.
          </p>
        ) : (
          <div className="space-y-3.5">
            {(
              [
                {
                  id: 'morning',
                  label: 'الفترة الصباحية',
                  hint: 'ابتداءً من 08:00',
                  icon: Sun,
                  items: dayScheduleOverview.morningSessions,
                },
                {
                  id: 'afternoon',
                  label: 'الفترة المسائية',
                  hint:
                    state.config.scheduleSystem === 'continuous'
                      ? 'ابتداءً من 12:30'
                      : state.config.scheduleSystem === 'custom'
                        ? 'فترة ما بعد الزوال'
                        : 'ابتداءً من 14:00',
                  icon: Sunset,
                  items: dayScheduleOverview.afternoonSessions,
                },
              ] as const
            )
              .filter((periodGroup) => periodGroup.items.length > 0)
              .map((periodGroup) => {
                const PeriodIcon = periodGroup.icon;
                const periodHours = periodGroup.items.reduce(
                  (sum, m) => sum + m.session.durationHours,
                  0
                );
                return (
                  <div key={periodGroup.id} className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-2xs text-slate-600 pb-1 border-b border-slate-100">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                        <PeriodIcon
                          className={`w-3.5 h-3.5 shrink-0 ${
                            periodGroup.id === 'morning'
                              ? 'text-amber-600'
                              : 'text-indigo-600'
                          }`}
                        />
                        <span>{periodGroup.label}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-normal text-slate-500 ltr-inline">
                          {periodGroup.hint}
                        </span>
                      </div>
                      <span className="tabular-nums text-slate-500">
                        {periodGroup.items.length} حصة · {periodHours} س
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {periodGroup.items.map((match, idx) => {
                        const mk = dayScheduleOverview.keyOf(match);
                        const meta = dayScheduleOverview.metaByKey.get(mk);
                        const isCurrentSelection =
                          match.levelKey === state.levelKey &&
                          match.session.classId === activeClassId &&
                          (activeClassDaySessions.length <= 1 ||
                            selectedSlotKey === 'ALL' ||
                            effectiveActiveSlot?.startH === match.session.startH);
                        const isLive = match.session.status === 'live';
                        const isNextImmediate = Boolean(meta?.isNextImmediate);
                        const isUpcoming = match.session.status === 'upcoming';
                        const isFinished = match.session.status === 'finished';
                        const isLogged = Boolean(meta?.isLogged);
                        const exceptional = meta?.exceptional || null;

                        const cardSurface = isCurrentSelection
                          ? 'bg-teal-900 text-white border-teal-900'
                          : isLive
                            ? 'bg-emerald-50/75 text-slate-900 border-emerald-500'
                            : isNextImmediate
                              ? 'bg-sky-50/70 text-slate-900 border-sky-400'
                              : exceptional?.kind === 'ds' || exceptional?.kind === 'eval'
                                ? 'bg-violet-50/50 text-slate-900 border-violet-300 hover:border-violet-400'
                                : exceptional?.kind === 'support'
                                  ? 'bg-amber-50/55 text-slate-900 border-amber-300 hover:border-amber-400'
                                  : 'bg-white text-slate-900 border-slate-200 hover:border-teal-300';

                        return (
                          <div
                            key={`${mk}-${idx}`}
                            className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 transition-colors ${cardSurface}`}
                          >
                            {/* Top Row: Class Identity + Live/Next/Logged State */}
                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="ltr-inline font-bold text-sm truncate">
                                    {match.session.className}
                                  </span>
                                  {match.levelKey !== state.levelKey && (
                                    <span
                                      className={`ltr-inline text-2xs shrink-0 ${
                                        isCurrentSelection ? 'text-teal-200' : 'text-slate-500'
                                      }`}
                                    >
                                      ({match.levelShort})
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 text-2xs font-semibold whitespace-nowrap shrink-0">
                                  {isLive ? (
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        isCurrentSelection ? 'text-emerald-300' : 'text-emerald-800'
                                      }`}
                                    >
                                      <Radio className="w-3 h-3 shrink-0" />
                                      جارية الآن
                                    </span>
                                  ) : isNextImmediate ? (
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        isCurrentSelection ? 'text-sky-200' : 'text-sky-800'
                                      }`}
                                    >
                                      <Clock className="w-3 h-3 shrink-0" />
                                      القادمة
                                      {meta?.countdownLabel ? ` · ${meta.countdownLabel}` : ''}
                                    </span>
                                  ) : isUpcoming ? (
                                    <span
                                      className={
                                        isCurrentSelection ? 'text-teal-200' : 'text-slate-500'
                                      }
                                    >
                                      لاحقاً
                                    </span>
                                  ) : isFinished ? (
                                    <span
                                      className={
                                        isCurrentSelection ? 'text-teal-200/80' : 'text-slate-400'
                                      }
                                    >
                                      انتهت
                                    </span>
                                  ) : null}

                                  {isLogged && (
                                    <span
                                      className={`inline-flex items-center gap-0.5 ${
                                        isCurrentSelection ? 'text-amber-300' : 'text-teal-800'
                                      }`}
                                    >
                                      <Check className="w-3 h-3 shrink-0" />
                                      مسجّلة
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Time & Duration Row */}
                              <div
                                className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums ${
                                  isCurrentSelection ? 'text-teal-100' : 'text-slate-600'
                                }`}
                              >
                                <span className="ltr-inline font-mono-num font-semibold">
                                  {match.session.rangeLabel}
                                </span>
                                <span aria-hidden="true" className="opacity-40">·</span>
                                <span
                                  className={`font-mono-num font-bold ${
                                    isCurrentSelection ? 'text-amber-300' : 'text-teal-800'
                                  }`}
                                >
                                  {formatSessionDurationAR(match.session.durationHours)}
                                </span>
                              </div>

                              {/* Exceptional Session Indicator (DS Exam or Support/Remediation) */}
                              {exceptional && (
                                <div
                                  className={`inline-flex items-center gap-1 text-2xs font-semibold pt-0.5 ${
                                    isCurrentSelection
                                      ? 'text-amber-200'
                                      : exceptional.kind === 'ds' || exceptional.kind === 'eval'
                                        ? 'text-violet-800'
                                        : 'text-amber-800'
                                  }`}
                                >
                                  {exceptional.kind === 'ds' || exceptional.kind === 'eval' ? (
                                    <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>{exceptional.label}</span>
                                </div>
                              )}
                            </div>

                            {/* Quick Action Button: Pre-filled Session Logger */}
                            <div className="pt-1.5 border-t border-current/10 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleQuickLogSession(match, false)}
                                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                  isCurrentSelection
                                    ? 'bg-white text-teal-950 hover:bg-teal-50'
                                    : isLive
                                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                      : isNextImmediate
                                        ? 'bg-sky-700 text-white hover:bg-sky-800'
                                        : 'bg-teal-50 text-teal-950 border border-teal-200 hover:bg-teal-100'
                                }`}
                              >
                                <PenLine className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {isCurrentSelection
                                    ? 'متابعة تسجيل الحصة'
                                    : isLogged
                                      ? 'تعديل تسجيل الحصة'
                                      : 'تسجيل الحصة'}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            {/* Standalone Exceptional Sessions Logged Today (outside regular slots) */}
            {dayScheduleOverview.standaloneExceptional.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="inline-flex items-center gap-1.5 text-2xs font-semibold text-amber-900">
                  <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                  <span>حصص استثنائية مسجّلة في هذا اليوم (خارج التوقيت الاعتيادي)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {dayScheduleOverview.standaloneExceptional.map(({ entry, className }) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        setActiveClassId(entry.classId);
                        requestAnimationFrame(() => {
                          sessionLoggerRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                        });
                      }}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50/70 hover:bg-amber-100/70 text-xs text-amber-950 transition-colors"
                    >
                      <span className="ltr-inline font-bold">{className}</span>
                      <span aria-hidden="true" className="text-amber-400">·</span>
                      <span className="font-semibold">{entry.kind}</span>
                      <span aria-hidden="true" className="text-amber-400">·</span>
                      <span className="tabular-nums">{entry.duration} س</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Homework Reminder Banner from Previous Session */}
      {/* أجل تصحيح الفروض المحروسة */}
      {correctionDeadlines.length > 0 && (
        <div
          role="status"
          className={`no-print print:hidden rounded-xl p-3.5 flex items-start gap-3 border ${
            correctionDeadlines.some((d) => d.days > 10)
              ? 'bg-red-50/70 border-red-200'
              : 'bg-amber-50/70 border-amber-200'
          }`}
        >
          <AlertCircle
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              correctionDeadlines.some((d) => d.days > 10) ? 'text-red-700' : 'text-amber-700'
            }`}
          />
          <div className="text-sm">
            <div className="font-semibold text-slate-900">أجل تصحيح الفروض المحروسة (10 أيام)</div>
            <ul className="mt-1 space-y-0.5">
              {correctionDeadlines.map((d) => (
                <li key={d.key} className={d.days > 10 ? 'text-red-800' : 'text-amber-900'}>
                  {d.label} — القسم <span className="ltr-inline font-semibold">{d.clsNom}</span>:{' '}
                  {d.days > 10
                    ? `تجاوز الأجل بـ${daysAr(d.days - 10, true)}`
                    : d.days === 10
                      ? 'اليوم آخر أجل للتصحيح'
                      : `${10 - d.days >= 3 ? 'بقيت' : 'بقي'}${daysAr(10 - d.days)} على أجل التصحيح`}
                </li>
              ))}
            </ul>
            <div className="text-xs text-slate-600 mt-1">سجّل تاريخ التصحيح في «الفروض (142-08)».</div>
          </div>
        </div>
      )}

      {homeworkReminders.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <BookCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-amber-950">
              تذكير بواجب الحصة السابقة ({formatDateFR(homeworkReminders[0].date)})
            </div>
            <ul className="mt-1 space-y-1 text-amber-900">
              {(showAllReminders ? homeworkReminders : homeworkReminders.slice(0, 2)).map((rem, i) => (
                <li key={i}>
                  <span className="font-medium">{rem.source}:</span> {rem.homework}
                </li>
              ))}
            </ul>
            {homeworkReminders.length > 2 && (
              <button
                type="button"
                onClick={() => setShowAllReminders((v) => !v)}
                aria-expanded={showAllReminders}
                className="mt-1.5 text-xs font-semibold text-amber-800 hover:underline underline-offset-2"
              >
                {showAllReminders ? 'إخفاء' : `عرض الكل (${homeworkReminders.length})`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Daily Session Logger (overflow-clip بدل hidden: يسمح بتثبيت زر التأكيد أسفل شاشة الهاتف) */}
      <div
        id="daily-session-logger"
        ref={sessionLoggerRef}
        className="bg-white border border-slate-200 rounded-xl overflow-clip scroll-mt-4"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-teal-800 shrink-0" />
              <span className="font-bold text-sm text-slate-900 ltr-inline">
                {activeClassConfig?.nom}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              {activeClassDaySessions.length > 0 ? (
                <span className="inline-flex flex-wrap items-center gap-1.5 text-teal-900 font-semibold tabular-nums">
                  <span className="ltr-inline font-mono-num">
                    {selectedSlotKey === 'ALL'
                      ? activeClassDaySessions
                          .map((s) => `${s.rangeLabel} (${s.durationHours}س)`)
                          .join(' + ')
                      : effectiveActiveSlot
                        ? `${effectiveActiveSlot.rangeLabel} (${effectiveActiveSlot.durationHours}س)`
                        : ''}
                  </span>
                  {activeClassDaySessions[0].weekNumber && (
                    <span className="text-slate-500 font-normal">
                      · الأسبوع {activeClassDaySessions[0].weekNumber}
                    </span>
                  )}
                  {activeClassDaySessions.length > 1 && (
                    <span className="inline-flex items-center gap-1">
                      {activeClassDaySessions.map((s) => {
                        const active =
                          selectedSlotKey !== 'ALL' &&
                          effectiveActiveSlot?.startH === s.startH;
                        return (
                          <button
                            key={s.startH}
                            type="button"
                            onClick={() => {
                              setSelectedSlotKey(s.startH);
                              setSessionHours(s.durationHours);
                              setFreeDuration(Math.min(4, Math.max(1, s.durationHours)));
                            }}
                            className={`px-2 py-0.5 rounded border text-2xs font-mono-num transition-colors ${
                              active
                                ? 'bg-teal-800 text-white border-teal-800'
                                : 'bg-white text-teal-900 border-teal-200 hover:bg-teal-50'
                            }`}
                          >
                            {s.startH} ({s.durationHours}س)
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlotKey('ALL');
                          setSessionHours(fullDayOfficialHours);
                          setFreeDuration(Math.min(4, Math.max(1, fullDayOfficialHours)));
                        }}
                        className={`px-2 py-0.5 rounded border text-2xs font-mono-num transition-colors ${
                          selectedSlotKey === 'ALL'
                            ? 'bg-teal-800 text-white border-teal-800'
                            : 'bg-white text-teal-900 border-teal-200 hover:bg-teal-50'
                        }`}
                      >
                        كامل اليوم ({fullDayOfficialHours}س)
                      </button>
                    </span>
                  )}
                </span>
              ) : isHolidayBlocked && holidayConflict ? (
                <span className="text-red-700 font-bold">
                  {holidayConflict.reason === 'sunday'
                    ? 'عطلة أسبوعية (الأحد)'
                    : `عطلة: ${holidayConflict.label}`}
                </span>
              ) : (
                <span className="text-amber-800 font-medium">غير مبرمج في استعمال الزمن</span>
              )}
            </div>

            {nextScheduledSession && (
              <button
                type="button"
                onClick={() => jumpToValidSuggestion(nextScheduledSession)}
                className="inline-flex items-center gap-1 text-teal-800 font-medium hover:underline underline-offset-2 whitespace-nowrap"
              >
                <ArrowLeft className="w-3 h-3" />
                القادمة: {nextScheduledSession.dayName}{' '}
                <span className="ltr-inline font-mono-num">
                  {formatDateFR(nextScheduledSession.date)}
                </span>{' '}
                <span className="ltr-inline font-mono-num text-2xs text-slate-500">
                  ({nextScheduledSession.startH})
                </span>
              </button>
            )}

            {/* Session Duration Selector */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="session-hours-select" className="text-slate-500 whitespace-nowrap">
                المدة:
              </label>
              <select
                id="session-hours-select"
                disabled={isSaveBlocked}
                value={sessionHours}
                onChange={(e) => {
                  const nextH = Number(e.target.value);
                  setSessionHours(nextH);
                  setFreeDuration(Math.min(4, Math.max(1, nextH)));
                }}
                className="font-mono-num font-semibold text-slate-900 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50/70 focus:bg-white focus:outline-none disabled:opacity-55 disabled:cursor-not-allowed"
              >
                <option value={1}>ساعة واحدة</option>
                <option value={2}>ساعتان</option>
                <option value={3}>3 ساعات</option>
                <option value={4}>4 ساعات</option>
                {![1, 2, 3, 4].includes(sessionHours) && (
                  <option value={sessionHours}>{formatSessionDurationAR(sessionHours)}</option>
                )}
              </select>
              {detectedSessionHours > 0 ? (
                sessionHours === detectedSessionHours ? (
                  <span className="text-2xs text-emerald-700 font-medium whitespace-nowrap">
                    مطابقة للجدول
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSessionHours(detectedSessionHours);
                      setFreeDuration(Math.min(4, Math.max(1, detectedSessionHours)));
                    }}
                    className="text-2xs text-amber-800 hover:underline font-semibold whitespace-nowrap"
                  >
                    استرجاع ({formatHoursLabel(detectedSessionHours)} س)
                  </button>
                )
              ) : (
                <span className="text-2xs text-slate-400 whitespace-nowrap">
                  افتراضي ({formatHoursLabel(fallbackSessionHours)} س)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowFreeForm((v) => !v)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                showFreeForm
                  ? 'bg-teal-900 text-white border-teal-900'
                  : 'text-teal-900 border-teal-800/25 bg-teal-50/70 hover:bg-teal-100/80'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              حصة مستقلة
            </button>
            {onOpenWeeklyReport && (
              <button
                type="button"
                onClick={onOpenWeeklyReport}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarRange className="w-3.5 h-3.5 text-slate-500" />
                التقرير الأسبوعي
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLatexLang(langMode);
                setShowLatexModal(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileCode2 className="w-3.5 h-3.5 text-slate-500" />
              تصدير LaTeX
            </button>
          </div>
        </div>

        {/* Class Weekly Timetable Quick-Jump & Official Duration Strip */}
        {sortedClassTimetableSlots.length > 0 && (
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-2xs font-semibold text-slate-600 whitespace-nowrap">
              استعمال الزمن الأسبوعي للقسم{' '}
              <span className="ltr-inline text-slate-800">{activeClassConfig?.nom}</span>:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {sortedClassTimetableSlots.map((slot) => {
                const activeWeekday = parseIsoDate(activeDate).getDay();
                const isSameDay = slot.d === activeWeekday;
                const isActiveSlot =
                  isSameDay &&
                  activeClassDaySessions.length > 0 &&
                  (selectedSlotKey === 'ALL' || effectiveActiveSlot?.startH === slot.h);
                return (
                  <button
                    key={`${slot.d}-${slot.h}`}
                    type="button"
                    onClick={() => {
                      const targetDate = findDateForClassSlot(
                        state,
                        activeClassId,
                        slot.d,
                        activeDate
                      );
                      if (!targetDate) {
                        onToast('تعذر إيجاد تاريخ دراسي صالح لهذه الحصة ضمن الموسم الحالي');
                        return;
                      }
                      if (targetDate !== activeDate) {
                        pendingSlotStartRef.current = slot.h;
                        setActiveDate(targetDate);
                      } else {
                        setSelectedSlotKey(slot.h);
                        setSessionHours(slot.dur);
                        setFreeDuration(Math.min(4, Math.max(1, slot.dur)));
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-2xs transition-colors ${
                      isActiveSlot
                        ? 'bg-teal-900 text-white border-teal-900 font-semibold'
                        : isSameDay
                          ? 'bg-teal-50 text-teal-900 border-teal-300 font-semibold hover:bg-teal-100'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                    title={`الانتقال إلى حصة ${slot.dayName} (${slot.rangeLabel})`}
                  >
                    <span>{slot.dayName}</span>
                    <span className="ltr-inline font-mono-num opacity-90">{slot.rangeLabel}</span>
                    <span
                      className={`font-mono-num font-bold ${
                        isActiveSlot ? 'text-amber-300' : 'text-teal-800'
                      }`}
                    >
                      ({slot.dur}س)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Validation & Timetable Sync Strip inside Session Logger */}
        {isHolidayBlocked && holidayConflict && (
          <div
            role="alert"
            className="no-print print:hidden px-4 sm:px-5 py-3 bg-red-50 border-b border-red-200 text-xs text-red-950 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <span>
                <strong>
                  {holidayConflict.reason === 'sunday'
                    ? 'ممنوع تسجيل حصة يوم الأحد:'
                    : `ممنوع تسجيل حصة في عطلة «${holidayConflict.label}»:`}
                </strong>{' '}
                لا يمكن حفظ حصة دراسية أو مستقلة في أيام العطل.
              </span>
            </div>
            {nextScheduledSession && (
              <button
                type="button"
                onClick={() => jumpToValidSuggestion(nextScheduledSession)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                الانتقال لأقرب حصة بعد العطلة ({formatDateFR(nextScheduledSession.date)} ·{' '}
                <span className="ltr-inline font-mono-num">{nextScheduledSession.startH}</span>)
              </button>
            )}
          </div>
        )}

        {!isHolidayBlocked &&
          dateEval.scheduleStatus === 'unscheduled_day' &&
          dateEval.hasConfiguredTimetable && (
            <div
              role="status"
              className={`no-print print:hidden px-4 sm:px-5 py-3 border-b text-xs flex flex-wrap items-center justify-between gap-2.5 ${
                allowUnscheduledManual
                  ? 'bg-sky-50/80 border-sky-200 text-sky-950'
                  : 'bg-amber-50/90 border-amber-200 text-amber-950'
              }`}
            >
              {allowUnscheduledManual ? (
                <>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>
                      <strong>تم فتح الإدخال اليدوي:</strong> تسجيل حصة استدراك/دعم خارج استعمال الزمن ليوم{' '}
                      {dayOfWeek} ({formatDateFR(activeDate)}).
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {nextScheduledSession && (
                      <button
                        type="button"
                        onClick={() => jumpToValidSuggestion(nextScheduledSession)}
                        className="px-2.5 py-1 rounded-md border border-sky-300 bg-white text-sky-900 font-semibold hover:bg-sky-100/70 whitespace-nowrap"
                      >
                        الانتقال لأقرب حصة رسمية ({formatDateFR(nextScheduledSession.date)})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAllowUnscheduledManual(false)}
                      className="text-sky-800 hover:underline font-semibold whitespace-nowrap"
                    >
                      إلغاء الوضع اليدوي
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      القسم <strong className="ltr-inline">{activeClassConfig?.nom}</strong> لا يدرس يوم{' '}
                      <strong>{dayOfWeek}</strong> حسب استعمال الزمن.
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {nextScheduledSession && (
                      <button
                        type="button"
                        onClick={() => jumpToValidSuggestion(nextScheduledSession)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-900 text-white font-semibold hover:bg-teal-950 transition-colors whitespace-nowrap"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        ضبط لأقرب حصة في استعمال الزمن ({nextScheduledSession.dayName}{' '}
                        <span className="ltr-inline font-mono-num">
                          {formatDateFR(nextScheduledSession.date)}
                        </span>{' '}
                        ·{' '}
                        <span className="ltr-inline font-mono-num">
                          {nextScheduledSession.startH}
                        </span>
                        )
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAllowUnscheduledManual(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-400 bg-white text-amber-950 font-semibold hover:bg-amber-100/70 transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                      تسجيلها كحصة استدراك/دعم خارج استعمال الزمن
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

        {activeClassLegacyViolations.length > 0 && (
          <div
            role="status"
            className="no-print print:hidden px-4 sm:px-5 py-2.5 bg-red-50/70 border-b border-red-200 text-xs text-red-950 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
              <span>
                رُصدت{' '}
                <strong className="tabular-nums">{activeClassLegacyViolations.length}</strong> حصة
                مسجّلة سابقاً لهذا القسم تصادف يوم عطلة (لم تُحذف حفاظاً على معطياتك).
              </span>
            </div>
            <button
              type="button"
              onClick={handleMigrateAllActiveViolations}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              ترحيل الكل لأقرب حصص صالحة
            </button>
          </div>
        )}

        {/* Free Session Creator Drawer */}
        {showFreeForm && (
          <form
            onSubmit={handleAddFreeSession}
            className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                إضافة حصة مستقلة خارج فقرات الدرس
              </h3>
              <button
                type="button"
                onClick={() => setShowFreeForm(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                إغلاق
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">نوع الحصة</label>
                <select
                  value={freeKind}
                  onChange={(e) => setFreeKind(e.target.value as FreeSessionEntry['kind'])}
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  {FREE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">الدرس المرتبط</label>
                <select
                  value={freeChapter}
                  onChange={(e) => setFreeChapter(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="">عام / بدون درس محدد</option>
                  {curriculum.chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.n}. {c.ar}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">المدة (ساعات)</label>
                <select
                  value={freeDuration}
                  onChange={(e) => setFreeDuration(Number(e.target.value))}
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value={1}>1 ساعة</option>
                  <option value={2}>2 ساعتان</option>
                  <option value={3}>3 ساعات</option>
                  <option value={4}>4 ساعات</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">واجب للحصة القادمة</label>
                <input
                  type="text"
                  value={freeHw}
                  onChange={(e) => setFreeHw(e.target.value)}
                  placeholder="اختياري..."
                  className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                />
              </div>
            </div>
            {isHolidayBlocked && holidayConflict && (
              <div
                role="alert"
                className="no-print print:hidden rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900 flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {holidayConflict.reason === 'sunday'
                    ? 'ممنوع تسجيل حصة مستقلة يوم الأحد.'
                    : `ممنوع تسجيل حصة مستقلة: يصادف عطلة «${holidayConflict.label}».`}
                </span>
                {nextScheduledSession && (
                  <button
                    type="button"
                    onClick={() => jumpToValidSuggestion(nextScheduledSession)}
                    className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                  >
                    الانتقال إلى {formatDateFR(nextScheduledSession.date)} ({nextScheduledSession.startH})
                  </button>
                )}
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={freeTitle}
                onChange={(e) => setFreeTitle(e.target.value)}
                placeholder="مثال: تصحيح التمارين 4 و 5 من السلسلة 2 — أو: الاشتغال على موضوع الوطني 2024 الدورة العادية"
                className="flex-1 text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white"
              />
              <button
                type="submit"
                disabled={isSaveBlocked}
                className="px-4 py-2 text-sm font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              >
                حفظ الحصة المستقلة
              </button>
            </div>
            {freeKind === 'تغيب / تعليق' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">سبب ضياع الحصة</label>
                  <select
                    value={freeLostReason}
                    onChange={(e) => setFreeLostReason(e.target.value as LostSessionReason | '')}
                    className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="">— بدون تحديد —</option>
                    {LOST_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                {daySlotStarts.length > 1 && (
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">الحصة الضائعة</label>
                    <select
                      value={freeLostSlot}
                      onChange={(e) => setFreeLostSlot(e.target.value)}
                      className="w-full text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    >
                      <option value="">كل حصص اليوم</option>
                      {daySlotStarts.map((h) => (
                        <option key={h} value={h}>
                          حصة {h} وحدها
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
            {freeKind === 'تعويض حصة' && (
              <div>
                <label className="block text-xs text-slate-600 mb-1">الحصة الضائعة التي تعوّضها</label>
                {uncompensatedLost.length > 0 ? (
                  <select
                    value={freeCompensates}
                    onChange={(e) => setFreeCompensates(e.target.value)}
                    className="w-full sm:w-auto text-sm border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="">— غير مرتبطة بحصة ضائعة —</option>
                    {uncompensatedLost.map((fs) => (
                      <option key={fs.id} value={fs.id}>
                        {formatDateFR(fs.date)} · {fs.lostReason || 'بدون سبب محدد'} ({fs.duration} س)
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-slate-500">لا توجد حصص ضائعة غير معوَّضة لهذا القسم.</p>
                )}
              </div>
            )}
            {freeKind === 'تغيب / تعليق' && (
              <p className="text-xs text-amber-800">
                ملاحظة: تسجيل «تغيب / تعليق» لهذا اليوم يُزيح تلقائياً التواريخ المقترحة للبرنامج الدراسي كما لو كان عطلة.
              </p>
            )}
          </form>
        )}

        {/* Catch-up banner for unlogged past items */}
        {lateItems.length > 0 && (
          <div className="px-4 sm:px-5 py-3 bg-amber-50/50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-amber-950">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                يوجد <strong className="tabular-nums">{lateItems.length}</strong> عنصرا من حصص
                سابقة لم يُسجَّل بعد.
              </span>
            </div>
            <button
              type="button"
              onClick={handleCatchup}
              className="text-xs font-semibold bg-amber-700 text-white px-3 py-1.5 rounded-lg hover:bg-amber-800 whitespace-nowrap"
            >
              استدراك: اعتماد التواريخ المقترحة قبل {formatDateFR(activeDate)}
            </button>
          </div>
        )}

        {/* Suggested Items for Today */}
        <div>
          <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-700">
                العناصر المقترحة لهذه الحصة
                {isAutoFilledByHours ? ` (تعبئة آلية لـ ${sessionHours} س)` : ''}
              </span>
              {dueItems[0] && (
                <span className="text-teal-900 font-semibold">
                  · الدرس الجاري: {curriculum.chapterMap[dueItems[0].ch]?.ar}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono-num text-slate-700">
                المحدد:{' '}
                <strong
                  className={
                    selectedDraftHours > sessionHours + 0.5
                      ? 'text-amber-700'
                      : 'text-teal-900'
                  }
                >
                  {selectedDraftHours.toFixed(1)}
                </strong>{' '}
                / {sessionHours} س
              </span>
              {pendingItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoFitBySessionHours}
                  className="inline-flex items-center gap-1 text-teal-900 font-semibold hover:text-teal-950 border border-teal-200 bg-teal-50/70 hover:bg-teal-100/70 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5 text-teal-700" />
                  اختيار آلي لـ {sessionHours} س
                </button>
              )}
            </div>
          </div>
          {dueItems.length > 0 ? (
            dueItems.map((it) => renderItemRow(it, true))
          ) : (
            <p className="px-4 sm:px-5 py-4 text-sm text-slate-500">
              لا توجد عناصر مبرمجة آليا في هذا التاريخ؛ يمكنك الضغط على «اختيار آلي لـ {sessionHours} س» أو الاختيار من العناصر السابقة أو الموالية أدناه.
            </p>
          )}
        </div>

        {/* Scheduled Evaluations Due Today */}
        {dueEvals.length > 0 && (
          <div>
            <div className="px-4 sm:px-5 py-2.5 bg-amber-50/70 border-y border-slate-200 text-xs font-bold text-amber-900">
              محطات التقويم المبرمجة لهذا التاريخ
            </div>
            {dueEvals.map((ek) => {
              const checked = ek in selectedEvals ? selectedEvals[ek] : true;
              return (
                <label
                  key={ek}
                  className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-amber-50/30 border-b border-slate-100 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setSelectedEvals((prev) => ({ ...prev, [ek]: e.target.checked }))
                      }
                      className="w-4 h-4 accent-teal-800"
                    />
                    <span className="text-sm font-semibold text-slate-900">
                      {getEventName(curriculum.level, ek, langMode === 'biof' ? 'fr' : 'ar')}
                    </span>
                  </div>
                  <span className="font-mono-num text-xs text-slate-500 ltr-inline">
                    {formatDateFR(
                      suggestedEvalDate(state, curriculum, activeClassId, ek, classSlots)
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {/* Late items collapsible */}
        {lateItems.length > 0 && (
          <details className="border-t border-slate-200">
            <summary className="px-4 sm:px-5 py-2.5 text-xs font-semibold text-slate-600 bg-slate-50/70 cursor-pointer hover:text-slate-900">
              العناصر السابقة غير المسجلة ({lateItems.length})
            </summary>
            {lateItems.map((it) => renderItemRow(it, false))}
          </details>
        )}

        {/* Upcoming items */}
        {upcomingItems.length > 0 && (
          <div className="border-t border-slate-200">
            <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
              العناصر الموالية (لإضافتها إن أُنجزت في هذه الحصة)
            </div>
            {upcomingItems.map((it) => renderItemRow(it, false))}
          </div>
        )}

        {/* Exercises & Homework split inputs */}
        <div className="p-4 sm:p-5 bg-slate-50/50 border-t border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                التمارين والأنشطة المنجزة داخل القسم
              </label>
              <textarea
                rows={2}
                dir={langMode === 'biof' ? 'ltr' : 'rtl'}
                value={exerciseNote}
                ref={exerciseRef}
                onChange={(e) => setExerciseNote(e.target.value)}
                placeholder={
                  langMode === 'biof'
                    ? 'Ex : Exercices 2 et 3 série 1 — application au tableau'
                    : 'مثال: تمرين 2 و 3 من السلسلة 1 — نشاط تطبيقي على السبورة'
                }
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                الواجب المنزلي للحصة القادمة (يظهر كتذكير تلقائي)
              </label>
              <textarea
                rows={2}
                dir={langMode === 'biof' ? 'ltr' : 'rtl'}
                value={homeworkNote}
                onChange={(e) => setHomeworkNote(e.target.value)}
                placeholder={
                  langMode === 'biof'
                    ? 'Ex : Préparer exercice 5 p. 42 pour la prochaine séance'
                    : 'مثال: إعداد التمرين 5 ص 42 للحصة المقبلة'
                }
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-2xs">
            <span className="font-semibold text-slate-600">إدراج رياضي:</span>
            {MATH_SNIPPETS.map((m) => (
              <button
                key={m.tex}
                type="button"
                title={m.tex}
                onClick={() =>
                  insertAtCursor(exerciseRef.current, exerciseNote, setExerciseNote, `$${m.tex}$`)
                }
                className="px-2 py-0.5 border border-slate-300 bg-white rounded hover:bg-teal-50 ltr-inline font-mono-num"
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-2xs">
            <span className="font-semibold text-slate-600">مرجع تمرين:</span>
            <select
              value={refBook}
              onChange={(e) => setRefBook(e.target.value)}
              className="border border-slate-300 rounded px-1.5 py-0.5 bg-white"
            >
              {TEXTBOOK_REFS.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.refs.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <input
              value={refEx}
              onChange={(e) => setRefEx(e.target.value)}
              placeholder="رقم التمارين: 14, 17"
              className="w-32 border border-slate-300 rounded px-1.5 py-0.5"
            />
            <input
              value={refPage}
              onChange={(e) => setRefPage(e.target.value)}
              placeholder="ص"
              className="w-14 border border-slate-300 rounded px-1.5 py-0.5"
            />
            <button
              type="button"
              onClick={() => {
                const ref = formatExerciseRef(refBook, refEx, refPage);
                setExerciseNote((v) => (v.trim() ? `${v.trim()} ؛ ${ref}` : ref));
                setRefEx('');
              }}
              className="px-2 py-0.5 bg-teal-800 text-white rounded font-semibold hover:bg-teal-900"
            >
              + إضافة للتمارين
            </button>
            <button
              type="button"
              onClick={() => {
                const ref = formatExerciseRef(refBook, refEx, refPage);
                setHomeworkNote((v) => (v.trim() ? `${v.trim()} ؛ ${ref}` : ref));
                setRefEx('');
              }}
              className="px-2 py-0.5 border border-teal-800 text-teal-900 rounded font-semibold hover:bg-teal-50"
            >
              + إضافة للواجب
            </button>
          </div>

          <div className="today-confirm-bar flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrefillSession}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-amber-600/40 bg-amber-50 text-amber-900 rounded-lg hover:bg-amber-100 transition-colors"
              title="يؤشر تلقائياً على الفقرات المقترحة للحصة ويملأ التمارين والواجب من المقرر والمرجع المدرسي"
            >
              <Wand2 className="w-3.5 h-3.5" />
              تعبئة شبه جاهزة (Pré-rempli)
            </button>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCopyMassarCard}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-teal-800 text-teal-900 bg-white rounded-lg hover:bg-teal-50 transition-colors"
                title="ينسخ نوع الحصة ومضمونها والعمل المطلوب بصيغة نصية نظيفة للصق في دفتر النصوص الرقمي بمسار"
              >
                <Copy className="w-4 h-4" />
                نسخ بطاقة «مسار»
              </button>
              <button
                type="button"
                disabled={isSaveBlocked}
                onClick={handleConfirmSession}
                title={
                  isHolidayBlocked
                    ? dateEval.blockMessage || 'ممنوع التسجيل في يوم عطلة'
                    : isUnscheduledLocked
                      ? 'القسم لا يدرس في هذا اليوم — اضبط لأقرب حصة أو فعّل خيار حصة الاستدراك/الدعم'
                      : 'تأكيد وتسجيل الحصة (اختصار: Ctrl+S)'
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <Check className="w-4 h-4" />
                تأكيد وتسجيل الحصة
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Already Logged Today */}
      {(doneToday.length > 0 || freeSessionsToday.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3 bg-emerald-50/60 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-emerald-900">
              ما تم تسجيله في هذا التاريخ ({formatDateFR(activeDate)})
            </span>
            {siblingClasses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-600 font-medium">استنساخ إلى قسم موازٍ:</span>
                {siblingClasses.map((cls) => {
                  const targetDate =
                    copyDateByClass[cls.id] || suggestedCopyDates[cls.id] || activeDate;
                  return (
                    <div
                      key={cls.id}
                      className="inline-flex items-center gap-1 rounded-md border border-teal-800/30 bg-white px-1.5 py-0.5"
                    >
                      <input
                        type="date"
                        value={targetDate}
                        onChange={(e) =>
                          setCopyDateByClass((prev) => ({ ...prev, [cls.id]: e.target.value }))
                        }
                        title={`تاريخ الحصة المستنسخة للقسم ${cls.nom}`}
                        className="text-2xs border-0 bg-transparent text-slate-700 px-0.5 py-0.5 w-[112px] ltr-inline focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setClonePreview({
                            targetClassId: cls.id,
                            date: targetDate,
                            items: Object.fromEntries(doneToday.map((it) => [it.id, true])),
                            // حصة مستقلة سبق استنساخها لنفس القسم والتاريخ: غير محددة افتراضيا
                            free: Object.fromEntries(
                              freeSessionsToday.map((fs) => [
                                fs.id,
                                !state.freeSessions.some((e) =>
                                  isSameFreeSession(e, { ...fs, classId: cls.id, date: targetDate })
                                ),
                              ])
                            ),
                          })
                        }
                        aria-expanded={clonePreview?.targetClassId === cls.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-800 text-white font-semibold hover:bg-teal-900 transition-colors ltr-inline"
                      >
                        <Copy className="w-3 h-3" />
                        {cls.nom}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {clonePreview && (() => {
            const tgt = state.config.classes.find((c) => c.id === clonePreview.targetClassId);
            if (!tgt) return null;
            const selItems = doneToday.filter((it) => clonePreview.items[it.id]);
            const selFree = freeSessionsToday.filter((fs) => clonePreview.free[fs.id]);
            const cloneTargetEval = evaluateSessionDate(state, tgt.id, clonePreview.date);
            return (
              <div className="px-4 sm:px-5 py-3 bg-teal-50/50 border-b border-teal-200 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-teal-950">
                    معاينة الاستنساخ إلى القسم <span className="ltr-inline">{tgt.nom}</span> بتاريخ{' '}
                    <span className="font-mono-num">{formatDateFR(clonePreview.date)}</span>
                  </div>
                  {cloneTargetEval.defaultSlot && !cloneTargetEval.isBlocked && (
                    <span className="text-2xs font-semibold text-teal-900 bg-white border border-teal-200 rounded px-2 py-0.5 tabular-nums">
                      الحصة المطابقة:{' '}
                      <span className="ltr-inline font-mono-num">
                        {cloneTargetEval.defaultSlot.rangeLabel}
                      </span>{' '}
                      · {formatSessionDurationAR(cloneTargetEval.defaultSlot.durationHours)}
                    </span>
                  )}
                </div>
                {cloneTargetEval.isBlocked && (
                  <div
                    role="alert"
                    className="no-print print:hidden rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-red-900 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>
                      {cloneTargetEval.blockMessage || 'ممنوع الاستنساخ إلى يوم عطلة.'}
                    </span>
                    {cloneTargetEval.nextValidSession && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextDate = cloneTargetEval.nextValidSession!.date;
                          setCopyDateByClass((prev) => ({ ...prev, [tgt.id]: nextDate }));
                          setClonePreview((p) => (p ? { ...p, date: nextDate } : p));
                        }}
                        className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                      >
                        ضبط إلى {formatDateFR(cloneTargetEval.nextValidSession.date)} (
                        <span className="ltr-inline font-mono-num">
                          {cloneTargetEval.nextValidSession.startH}
                        </span>
                        )
                      </button>
                    )}
                  </div>
                )}
                {!cloneTargetEval.isBlocked &&
                  cloneTargetEval.scheduleStatus === 'unscheduled_day' &&
                  cloneTargetEval.hasConfiguredTimetable && (
                    <div
                      role="status"
                      className="no-print print:hidden rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-950 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>
                        تنبيه: القسم <strong className="ltr-inline">{tgt.nom}</strong> لا يدرس يوم{' '}
                        <strong>{cloneTargetEval.dayName}</strong> حسب استعمال الزمن.
                      </span>
                      {cloneTargetEval.nextValidSession && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextDate = cloneTargetEval.nextValidSession!.date;
                            setCopyDateByClass((prev) => ({ ...prev, [tgt.id]: nextDate }));
                            setClonePreview((p) => (p ? { ...p, date: nextDate } : p));
                          }}
                          className="px-2.5 py-1 rounded bg-amber-700 text-white font-semibold hover:bg-amber-800 whitespace-nowrap"
                        >
                          ضبط لأقرب حصة ({formatDateFR(cloneTargetEval.nextValidSession.date)} ·{' '}
                          <span className="ltr-inline font-mono-num">
                            {cloneTargetEval.nextValidSession.startH}
                          </span>
                          )
                        </button>
                      )}
                    </div>
                  )}
                <ul className="space-y-1">
                  {doneToday.map((it) => {
                    const src = state.real[`${activeClassId}|${it.id}`];
                    const prevTgt = state.real[`${tgt.id}|${it.id}`];
                    const differs =
                      Boolean(src && prevTgt) &&
                      ((prevTgt?.note || '') !== (src?.note || '') ||
                        (prevTgt?.homework || '') !== (src?.homework || '') ||
                        (prevTgt?.date || '') !== clonePreview.date);
                    return (
                      <li key={it.id}>
                        <label className="flex items-start gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(clonePreview.items[it.id])}
                            onChange={(e) =>
                              setClonePreview((p) =>
                                p ? { ...p, items: { ...p.items, [it.id]: e.target.checked } } : p
                              )
                            }
                            className="accent-teal-800 mt-0.5"
                          />
                          <span className="text-slate-800">
                            {langMode === 'biof' ? it.fr : it.ar}
                            {differs && (
                              <span className="mr-1.5 text-amber-800 font-semibold">
                                (سيستبدل تسجيلا مختلفا في هذا القسم)
                              </span>
                            )}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                  {freeSessionsToday.map((fs) => {
                    const dup = state.freeSessions.some((e) =>
                      isSameFreeSession(e, { ...fs, classId: tgt.id, date: clonePreview.date })
                    );
                    return (
                      <li key={fs.id}>
                        <label className="flex items-start gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(clonePreview.free[fs.id])}
                            onChange={(e) =>
                              setClonePreview((p) =>
                                p ? { ...p, free: { ...p.free, [fs.id]: e.target.checked } } : p
                              )
                            }
                            className="accent-teal-800 mt-0.5"
                          />
                          <span className="text-slate-800">
                            [{fs.kind}] {fs.title}
                            {dup && (
                              <span className="mr-1.5 text-slate-500">(موجودة مسبقا في هذا القسم)</span>
                            )}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={
                      (!selItems.length && !selFree.length) || cloneTargetEval.isBlocked
                    }
                    onClick={() => {
                      const p = clonePreview;
                      setClonePreview(null);
                      handleCopyTodayToClass(p.targetClassId, p.date, {
                        itemIds: new Set(selItems.map((it) => it.id)),
                        freeIds: new Set(selFree.map((fs) => fs.id)),
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-teal-800 text-white font-semibold hover:bg-teal-900 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Copy className="w-3 h-3" />
                    استنساخ المحدد ({selItems.length + selFree.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setClonePreview(null)}
                    className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            );
          })()}
          <div className="divide-y divide-slate-100">
            {doneToday.map((it) => {
              const log = getLogEntry(state, activeClassId, it.id);
              return (
                <div
                  key={it.id}
                  className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-3 ${
                    log.status === 'in_progress' ? 'bg-amber-50/30' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 tabular-nums">
                      <span className="font-semibold text-teal-800">{it.badge}</span>
                      <span className="mx-1.5">·</span>
                      <span>
                        {log.status === 'in_progress' ? 'قيد الإنجاز' : 'منجز بالكامل'}
                      </span>
                      <span className="mx-1.5">·</span>
                      <span className="text-teal-900 font-semibold">
                        {formatSessionDurationAR(
                          getSessionDisplayHours(
                            it,
                            log,
                            state,
                            activeClassId,
                            curriculum.items
                          )
                        )}
                      </span>
                    </div>
                    <div className="text-sm text-slate-900 font-medium">
                      <MathText text={langMode === 'biof' ? it.fr : it.ar} />
                    </div>
                    {(log.note || log.homework) && (
                      <div className="text-xs text-slate-600 mt-1 space-x-reverse space-x-3">
                        {log.note && <span>تمارين: {log.note}</span>}
                        {log.homework && (
                          <span className="text-amber-800">واجب: {log.homework}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isHolidayBlocked && holidayConflict && nextScheduledSession && (
                      <button
                        type="button"
                        onClick={() =>
                          handleMigrateLegacyViolation({
                            kind: 'lesson',
                            classId: activeClassId,
                            className: activeClassConfig?.nom || activeClassId,
                            date: activeDate,
                            holiday: holidayConflict,
                            nextValid: nextScheduledSession,
                            refId: it.id,
                            title: it.ar,
                          })
                        }
                        title={`ترحيل إلى أقرب حصة صالحة (${formatDateFR(nextScheduledSession.date)})`}
                        className="inline-flex items-center gap-1 text-2xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-2 py-1.5 rounded-lg"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                        ترحيل ({formatDateFR(nextScheduledSession.date)})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleUndoItem(it.id)}
                      className="inline-flex items-center gap-1 text-xs text-red-700 hover:text-red-900 px-2.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      إلغاء
                    </button>
                  </div>
                </div>
              );
            })}

            {freeSessionsToday.map((fs) => (
              <div
                key={fs.id}
                className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 bg-slate-50/40"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-sky-800">{fs.kind}</span>
                    <span className="mx-1.5">·</span>
                    <span className="tabular-nums">{fs.duration} س</span>
                    {isHolidayBlocked && holidayConflict && (
                      <span className="mr-2 inline-flex items-center gap-1 text-2xs font-semibold text-red-800 bg-red-100 border border-red-200 rounded px-1.5 py-0.5">
                        <AlertTriangle className="w-3 h-3" />
                        يصادف عطلة
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium text-slate-900">{fs.title}</div>
                  {freeSessionDetail(fs, state.freeSessions) && (
                    <div className="text-xs text-slate-600 mt-0.5">
                      {freeSessionDetail(fs, state.freeSessions)}
                    </div>
                  )}
                  {fs.homework && (
                    <div className="text-xs text-amber-800 mt-0.5">واجب: {fs.homework}</div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isHolidayBlocked && holidayConflict && nextScheduledSession && (
                    <button
                      type="button"
                      onClick={() =>
                        handleMigrateLegacyViolation({
                          kind: 'free',
                          classId: activeClassId,
                          className: activeClassConfig?.nom || activeClassId,
                          date: activeDate,
                          holiday: holidayConflict,
                          nextValid: nextScheduledSession,
                          refId: fs.id,
                          title: fs.title || fs.kind,
                        })
                      }
                      className="inline-flex items-center gap-1 text-2xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-2 py-1 rounded-lg"
                    >
                      <AlertTriangle className="w-3 h-3 text-amber-700" />
                      ترحيل ({formatDateFR(nextScheduledSession.date)})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteFree(fs.id)}
                    className="text-red-600 hover:text-red-800 p-1.5 rounded hover:bg-red-50"
                    title="حذف الحصة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parallel Classes Pacing Comparison Strip (بعد نموذج التسجيل حتى يظهر النموذج دون تمرير) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.config.classes.map((cls) => {
          const p = computeProgress(state, curriculum, cls.id);
          const isSelected = cls.id === activeClassId;
          const clsTodaySessions = detectClassSessionsOnDate(state, cls.id, activeDate, nowDate);
          const clsTodayHours = clsTodaySessions.reduce((a, s) => a + s.durationHours, 0);
          const clsHasLive = clsTodaySessions.some((s) => s.status === 'live');
          // قسم لم يُسجَّل فيه أي درس بعد: لا معنى لعداد «التأخر» (يحسب كل الساعات المنقضية منذ بداية الموسم)
          const notStarted = p.doneCount === 0 && p.inProgressCount === 0;
          const statusColor = notStarted
            ? 'text-slate-600'
            : p.delayHours > 5
              ? 'text-red-700'
              : p.delayHours > 2
                ? 'text-amber-700'
                : 'text-emerald-700';
          const barColor = notStarted
            ? 'bg-slate-400'
            : p.delayHours > 5
              ? 'bg-red-600'
              : p.delayHours > 2
                ? 'bg-amber-500'
                : 'bg-teal-700';
          const statusLabel = notStarted
            ? 'لم يُسجَّل أي درس بعد'
            : p.delayHours > 2
              ? `تأخر بـ ${p.delayHours} س`
              : p.delayHours < -2
                ? `تقدم بـ ${-p.delayHours} س`
                : 'في الموعد';

          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => setActiveClassId(cls.id)}
              className={`text-right p-4 rounded-xl border transition-all bg-white ${
                isSelected
                  ? 'border-teal-700 ring-2 ring-teal-700/15 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-bold text-base text-slate-900 ltr-inline">
                  {cls.nom}
                </span>
                <span className={`text-xs font-semibold ${statusColor}`}>
                  {statusLabel}
                </span>
              </div>

              <div className="text-2xs mb-2 tabular-nums">
                {clsTodaySessions.length > 0 ? (
                  <span className={clsHasLive ? 'text-emerald-700 font-semibold' : 'text-teal-800 font-medium'}>
                    {clsHasLive ? 'جارية الآن: ' : 'حصة هذا اليوم: '}
                    <span className="ltr-inline font-mono-num">
                      {clsTodaySessions.map((s) => s.rangeLabel).join(' و ')}
                    </span>{' '}
                    ({clsTodayHours} س)
                  </span>
                ) : (
                  <span className="text-slate-500">لا توجد حصة مبرمجة في هذا اليوم</span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums mb-2">
                <span>
                  {p.doneCount}/{p.totalItems} عنصر
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {p.hours.toFixed(1)}/{p.totalHours} س ({p.pct}%)
                </span>
                {p.currentWeek && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>الأسبوع {p.currentWeek}</span>
                  </>
                )}
              </div>

              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${Math.min(100, p.pct)}%` }}
                />
              </div>

              <p className="text-xs text-slate-600 truncate">
                الموالي:{' '}
                {p.nextItem ? (
                  <MathText text={langMode === 'biof' ? p.nextItem.fr : p.nextItem.ar} />
                ) : (
                  'البرنامج مكتمل'
                )}
              </p>
            </button>
          );
        })}
      </div>

      {/* Session Lesson LaTeX + AMS Math Export Modal */}
      {showLatexModal && sessionLatexResult && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تصدير محتوى درس الحصة بصيغة LaTeX"
          onClick={() => setShowLatexModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-indigo-700 shrink-0" />
                  تصدير محتوى درس الحصة بصيغة LaTeX (حزم AMS)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  يدعم <span className="ltr-inline font-mono">amsmath, amssymb, amsthm, mathtools</span> —{' '}
                  {sessionLatexResult.itemCount} فقرة درس · {sessionLatexResult.freeCount} حصة موازية (
                  {sessionLatexResult.sourceUsed === 'logged'
                    ? 'من المحتوى المسجّل في هذا التاريخ'
                    : 'من العناصر المحددة حالياً في حصة اليوم'}
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLatexModal(false)}
                aria-label="إغلاق النافذة"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs bg-white">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-slate-700 font-semibold">
                  مصدر المحتوى:
                  <select
                    value={latexSource}
                    onChange={(e) => setLatexSource(e.target.value as SessionLatexSource)}
                    className="border border-slate-300 rounded-md px-2 py-1 bg-white font-normal"
                  >
                    <option value="auto">تلقائي (المسجل أو المحدد)</option>
                    <option value="planned">العناصر المحددة الآن في المخطط</option>
                    <option value="logged">المسجل فعليا في تاريخ {formatDateFR(activeDate)}</option>
                  </select>
                </label>

                <label className="flex items-center gap-1.5 text-slate-700 font-semibold">
                  لغة الوثيقة:
                  <select
                    value={latexLang}
                    onChange={(e) => setLatexLang(e.target.value as LangMode)}
                    className="border border-slate-300 rounded-md px-2 py-1 bg-white font-normal"
                  >
                    <option value="bilingual">ثنائي اللغة (عربية + فرنسية)</option>
                    <option value="ar">العربية فقط</option>
                    <option value="biof">المسلك الدولي BIOF (فرنسية)</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySessionTex}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold border border-slate-300 rounded-lg bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  نسخ كود LaTeX
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSessionTex}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg bg-teal-900 text-white hover:bg-teal-950 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  تنزيل ملف .tex
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-950">
              <pre
                dir="ltr"
                className="text-left text-xs leading-relaxed text-slate-100 font-mono whitespace-pre-wrap select-all"
              >
                {sessionLatexResult.tex}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
