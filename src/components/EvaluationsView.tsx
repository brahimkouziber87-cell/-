import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  CalendarCheck2,
  CalendarRange,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FileUp,
  Plus,
  ShieldAlert,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BuiltCurriculum } from '../data/curricula';
import type {
  EvalAbsentStudent,
  EvalRecord,
  ExerciseDiagnosis,
  LangMode,
  SemesterState,
} from '../types';
import { resolveEvalPlannedSchedule } from '../utils/dsSchedule';
import { importEvalPaperFiles } from '../utils/examImport';
import {
  BIN_LABELS,
  computeClassSlots,
  computeEvalAbsenceSummary,
  computeEvalStats,
  formatDateFR,
  formatSessionDurationAR,
  getSharedEvalMeta,
  isoDate,
  parseIsoDate,
  SHARED_EVAL_CLASS_KEY,
} from '../utils/schedule';
import {
  evaluateEvalDate,
  findLegacyEvalViolations,
  findNextValidClassSession,
  findNextValidCorrectionSession,
  getHolidayConflict,
  isBlockedHolidayDate,
  type EvalDateRole,
  type NextValidSessionSuggestion,
} from '../utils/sessionValidation';
import { DsScheduleModal, type DsSchedulePrintPayload } from './DsSchedulePrintDocument';
import { MathText } from './MathText';
import { makeUid } from '../utils/storage';
import { blockIfReadOnly } from '../utils/tabLock';

interface EvaluationsViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode: LangMode;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onPrintDsSchedule?: (payload: DsSchedulePrintPayload) => void;
  onToast?: (msg: string) => void;
  /** أصناف قالب ألوان الطباعة، لتتبع المعاينة قالب ألوان الدفتر */
  paletteScopeClassName?: string;
}

const DEFAULT_EXERCISES: ExerciseDiagnosis[] = [
  { ex: 1, difficulties: '', remediation: '' },
  { ex: 2, difficulties: '', remediation: '' },
  { ex: 3, difficulties: '', remediation: '' },
  { ex: 4, difficulties: '', remediation: '' },
];

export const EvaluationsView: React.FC<EvaluationsViewProps> = ({
  state,
  curriculum,
  langMode,
  onUpdateState,
  onPrintDsSchedule,
  onToast,
  paletteScopeClassName,
}) => {
  const [selectedEvalId, setSelectedEvalId] = useState<string>(
    curriculum.level.evals[1]?.id || curriculum.level.evals[0]?.id || 'DS1'
  );
  const [importingPaper, setImportingPaper] = useState(false);
  const [showTextPaperEditor, setShowTextPaperEditor] = useState(false);
  const [previewPaperModal, setPreviewPaperModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [absentPickerByClass, setAbsentPickerByClass] = useState<Record<string, string>>({});
  const [manualAbsentByClass, setManualAbsentByClass] = useState<Record<string, string>>({});
  const [dateDrafts, setDateDrafts] = useState<
    Record<
      string,
      {
        date: string;
        slotStart: string;
        durationHours: number;
        allowOutsideTimetable: boolean;
      }
    >
  >({});
  const [secondaryBlocked, setSecondaryBlocked] = useState<
    Record<
      string,
      {
        attemptedDate: string;
        message: string;
        nextDate?: string;
        nextLabel?: string;
      }
    >
  >({});

  const resolveNextValidSecondaryDate = (
    fromDate: string,
    classId: string | null
  ): { date: string; label: string } | null => {
    const targetClassId = classId || state.config.classes[0]?.id || '';
    if (targetClassId) {
      const nextSlot = findNextValidClassSession(state, targetClassId, fromDate, {
        includeFromDate: false,
      });
      if (nextSlot) {
        return {
          date: nextSlot.date,
          label: `${formatDateFR(nextSlot.date)} · ${nextSlot.startH}`,
        };
      }
    }
    const base = parseIsoDate(fromDate);
    for (let offset = 1; offset <= 120; offset++) {
      const d = new Date(base);
      d.setDate(d.getDate() + offset);
      const iso = isoDate(d);
      if (!isBlockedHolidayDate(state, iso)) {
        return { date: iso, label: formatDateFR(iso) };
      }
    }
    return null;
  };

  const handleSecondaryDateChange = (
    fieldKey: string,
    nextDate: string,
    classId: string | null,
    onAccept: (validDate: string) => void
  ) => {
    const clean = nextDate.trim();
    if (!clean) {
      setSecondaryBlocked((prev) => {
        if (!(fieldKey in prev)) return prev;
        const copy = { ...prev };
        delete copy[fieldKey];
        return copy;
      });
      onAccept('');
      return;
    }
    const conflict = getHolidayConflict(state, clean);
    if (conflict) {
      const nextValid = resolveNextValidSecondaryDate(clean, classId);
      const message =
        conflict.reason === 'sunday'
          ? 'ممنوع: التاريخ المختار يصادف يوم الأحد (عطلة أسبوعية).'
          : `ممنوع: التاريخ المختار يصادف عطلة «${conflict.label}».`;
      setSecondaryBlocked((prev) => ({
        ...prev,
        [fieldKey]: {
          attemptedDate: clean,
          message,
          nextDate: nextValid?.date,
          nextLabel: nextValid?.label,
        },
      }));
      onToast?.(message);
      return;
    }
    setSecondaryBlocked((prev) => {
      if (!(fieldKey in prev)) return prev;
      const copy = { ...prev };
      delete copy[fieldKey];
      return copy;
    });
    onAccept(clean);
  };

  const evalSpec =
    curriculum.level.evals.find((e) => e.id === selectedEvalId) ||
    curriculum.level.evals[0];

  const officialExamDuration =
    evalSpec.type === 'DS'
      ? (evalSpec.durationHours ?? curriculum.level.dsDurationHours ?? 2)
      : 1;

  useEffect(() => {
    if (!previewPaperModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewPaperModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewPaperModal]);

  const slotsByClass = useMemo(
    () =>
      Object.fromEntries(
        state.config.classes.map((c) => [c.id, computeClassSlots(state, c.id)])
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.config, state.freeSessions, state.absences]
  );

  const allLegacyViolations = useMemo(
    () => findLegacyEvalViolations(state, curriculum),
    [state, curriculum]
  );

  const violationsCountByEval = useMemo(() => {
    const counts: Record<string, number> = {};
    allLegacyViolations.forEach((v) => {
      counts[v.evalId] = (counts[v.evalId] || 0) + 1;
    });
    return counts;
  }, [allLegacyViolations]);

  const updateEvField = (
    classId: string,
    keySuffix: string,
    patch: Partial<EvalRecord>
  ) => {
    onUpdateState((prev) => {
      const k = `${classId}|${keySuffix}`;
      return {
        ...prev,
        ev: {
          ...prev.ev,
          [k]: { ...(prev.ev[k] || {}), ...patch },
        },
      };
    });
  };

  const draftKey = (classId: string, role: EvalDateRole) =>
    `${evalSpec.id}|${classId}|${role}`;

  const clearDraft = (classId: string, role: EvalDateRole) => {
    const key = draftKey(classId, role);
    setDateDrafts((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const getDraft = (
    classId: string,
    role: EvalDateRole,
    savedRec: EvalRecord,
    defaultDur: number
  ) => {
    const key = draftKey(classId, role);
    if (dateDrafts[key]) return dateDrafts[key];
    return {
      date: savedRec.date || '',
      slotStart: savedRec.slotStart || '',
      durationHours: savedRec.durationHours || defaultDur,
      allowOutsideTimetable: Boolean(savedRec.outsideTimetable),
    };
  };

  const handleDraftDateInput = (
    classId: string,
    role: EvalDateRole,
    nextDate: string,
    savedExamDate: string,
    defaultDur: number
  ) => {
    const key = draftKey(classId, role);
    if (!nextDate) {
      setDateDrafts((prev) => ({
        ...prev,
        [key]: {
          date: '',
          slotStart: '',
          durationHours: defaultDur,
          allowOutsideTimetable: false,
        },
      }));
      return;
    }

    const evCheck = evaluateEvalDate(state, classId, nextDate, {
      role,
      examDate: role === 'correction' ? savedExamDate : undefined,
      preferredDurationHours: defaultDur,
    });
    setDateDrafts((prev) => ({
      ...prev,
      [key]: {
        date: nextDate,
        slotStart: evCheck.preferredSlot?.startH || '08:00',
        durationHours: evCheck.preferredSlot?.durationHours || defaultDur,
        allowOutsideTimetable: false,
      },
    }));
  };

  const handleSaveEvalDate = (
    classId: string,
    role: EvalDateRole,
    savedRec: EvalRecord,
    savedExamDate: string,
    defaultDur: number
  ) => {
    if (blockIfReadOnly((msg) => onToast?.(msg))) return;
    const draft = getDraft(classId, role, savedRec, defaultDur);
    const eventKey = role === 'exam' ? evalSpec.g : evalSpec.c;
    const clsName =
      state.config.classes.find((c) => c.id === classId)?.nom || classId;

    if (!draft.date) {
      updateEvField(classId, eventKey, {
        date: undefined,
        slotStart: undefined,
        durationHours: undefined,
        outsideTimetable: undefined,
      });
      clearDraft(classId, role);
      onToast?.(
        `تم مسح تاريخ ${role === 'exam' ? evalSpec.id : `تصحيح ${evalSpec.id}`} لقسم ${clsName}`
      );
      return;
    }

    const evCheck = evaluateEvalDate(state, classId, draft.date, {
      role,
      examDate: role === 'correction' ? savedExamDate : undefined,
      preferredDurationHours: defaultDur,
    });

    if (evCheck.isBlocked) {
      onToast?.(
        evCheck.blockMessage ||
          'ممنوع تسجيل هذا التاريخ لأنه يصادف يوم عطلة أو يوم الأحد.'
      );
      return;
    }

    if (evCheck.isChronologyInvalid) {
      onToast?.(
        evCheck.chronologyMessage ||
          'ممنوع تسجيل حصة التصحيح قبل تاريخ إجراء الفرض أو في نفس اليوم.'
      );
      return;
    }

    const isUnscheduled =
      evCheck.scheduleStatus === 'unscheduled_day' &&
      evCheck.hasConfiguredTimetable;

    if (isUnscheduled && !draft.allowOutsideTimetable) {
      onToast?.(
        `قسم ${clsName} لا يدرس الرياضيات يوم ${evCheck.dayName} — اضبط لأقرب حصة في استعمال الزمن أو فعّل خيار الحصة الاستثنائية.`
      );
      return;
    }

    const matchedSlot = evCheck.scheduledSlots.find(
      (s) => s.startH === draft.slotStart
    ) || evCheck.preferredSlot;
    const finalSlotStart = matchedSlot
      ? matchedSlot.startH
      : draft.slotStart || '08:00';
    const finalDuration = matchedSlot
      ? matchedSlot.durationHours
      : Math.max(1, Math.min(6, Number(draft.durationHours) || defaultDur));

    updateEvField(classId, eventKey, {
      date: draft.date,
      slotStart: finalSlotStart,
      durationHours: finalDuration,
      outsideTimetable: isUnscheduled ? true : undefined,
    });
    clearDraft(classId, role);

    if (role === 'exam') {
      const linkedCorrDate = (
        state.ev[`${classId}|${evalSpec.c}`]?.date || ''
      ).trim();
      if (
        linkedCorrDate &&
        (linkedCorrDate <= draft.date ||
          isBlockedHolidayDate(state, linkedCorrDate))
      ) {
        onToast?.(
          `تم حفظ ${evalSpec.id} (${formatDateFR(draft.date)}) لقسم ${clsName} — تنبيه: تاريخ التصحيح المسجل (${formatDateFR(linkedCorrDate)}) يحتاج ترحيلاً لما بعد الفرض.`
        );
        return;
      }
    }

    const slotLabel = matchedSlot
      ? ` · ${matchedSlot.rangeLabel}`
      : finalSlotStart
        ? ` · ${finalSlotStart}`
        : '';
    onToast?.(
      `تم حفظ موعد ${role === 'exam' ? evalSpec.id : `تصحيح ${evalSpec.id}`} لقسم ${clsName}: ${formatDateFR(draft.date)}${slotLabel}`
    );
  };

  const applyValidSessionSuggestion = (
    classId: string,
    role: EvalDateRole,
    suggestion: NextValidSessionSuggestion,
    targetEval?: { id: string; g: string; c: string }
  ) => {
    if (blockIfReadOnly((msg) => onToast?.(msg))) return;
    const evObj = targetEval || evalSpec;
    const eventKey = role === 'exam' ? evObj.g : evObj.c;
    const clsName =
      state.config.classes.find((c) => c.id === classId)?.nom || classId;

    const oldCorrDate =
      role === 'correction'
        ? (state.ev[`${classId}|${evObj.c}`]?.date || '').trim()
        : '';

    onUpdateState((prev) => {
      const k = `${classId}|${eventKey}`;
      const nextEv: Record<string, EvalRecord> = {
        ...prev.ev,
        [k]: {
          ...(prev.ev[k] || {}),
          date: suggestion.date,
          slotStart: suggestion.startH,
          durationHours: suggestion.durationHours,
          outsideTimetable: undefined,
        },
      };
      // إذا كان تاريخ إرجاع الأوراق مطابقاً للتاريخ القديم للتصحيح، نحدّثه تلقائياً معه
      if (role === 'correction' && oldCorrDate) {
        const metaKey = `${classId}|${evObj.id}`;
        const metaRec = prev.ev[metaKey];
        if (metaRec?.returnDate && metaRec.returnDate === oldCorrDate) {
          nextEv[metaKey] = { ...metaRec, returnDate: suggestion.date };
        }
      }
      return { ...prev, ev: nextEv };
    });

    if (evObj.id === evalSpec.id) {
      clearDraft(classId, role);
    }

    if (role === 'exam') {
      const linkedCorrDate = (
        state.ev[`${classId}|${evObj.c}`]?.date || ''
      ).trim();
      if (
        linkedCorrDate &&
        (linkedCorrDate <= suggestion.date ||
          isBlockedHolidayDate(state, linkedCorrDate))
      ) {
        onToast?.(
          `تم ترحيل ${evObj.id} لقسم ${clsName} إلى ${suggestion.dayName} ${formatDateFR(suggestion.date)} (${suggestion.rangeLabel}) — يُرجى ترحيل حصة التصحيح المرتبطة به.`
        );
        return;
      }
    }

    onToast?.(
      `تم ضبط موعد ${role === 'exam' ? evObj.id : `تصحيح ${evObj.id}`} لقسم ${clsName}: ${suggestion.dayName} ${formatDateFR(suggestion.date)} (${suggestion.rangeLabel})`
    );
  };

  const handleMigrateAllLegacyViolations = () => {
    if (blockIfReadOnly((msg) => onToast?.(msg))) return;
    if (!allLegacyViolations.length) return;

    let migratedCount = 0;
    onUpdateState((prev) => {
      const nextEv: Record<string, EvalRecord> = { ...prev.ev };
      const tempState: SemesterState = { ...prev, ev: nextEv };

      // 1) ترحيل الفروض أولاً ثم فحص وتحديث حصص التصحيح المرتبطة بها
      const examViolations = allLegacyViolations.filter((v) => v.role === 'exam');
      for (const v of examViolations) {
        if (!v.nextValid) continue;
        const k = `${v.classId}|${v.eventKey}`;
        nextEv[k] = {
          ...(nextEv[k] || {}),
          date: v.nextValid.date,
          slotStart: v.nextValid.startH,
          durationHours: v.nextValid.durationHours,
          outsideTimetable: undefined,
        };
        migratedCount++;
      }

      // 2) ترحيل جميع حصص التصحيح المتعارضة (بما في ذلك التي أصبحت <= الفرض بعد الخطوة 1)
      const remaining = findLegacyEvalViolations(tempState, curriculum).filter(
        (v) => v.role === 'correction'
      );
      for (const v of remaining) {
        if (!v.nextValid) continue;
        const k = `${v.classId}|${v.eventKey}`;
        const oldDate = nextEv[k]?.date;
        nextEv[k] = {
          ...(nextEv[k] || {}),
          date: v.nextValid.date,
          slotStart: v.nextValid.startH,
          durationHours: v.nextValid.durationHours,
          outsideTimetable: undefined,
        };
        const metaKey = `${v.classId}|${v.evalId}`;
        if (oldDate && nextEv[metaKey]?.returnDate === oldDate) {
          nextEv[metaKey] = { ...nextEv[metaKey], returnDate: v.nextValid.date };
        }
        migratedCount++;
      }

      return { ...prev, ev: nextEv };
    });

    setDateDrafts({});
    if (migratedCount > 0) {
      onToast?.(`تم تصحيح وترحيل ${migratedCount} موعداً لأقرب حصص صالحة مع الحفاظ على جميع المرفقات والتقارير.`);
    }
  };

  const updateClassAbsentStudents = (classId: string, nextList: EvalAbsentStudent[]) => {
    const summary = computeEvalAbsenceSummary({ absentStudents: nextList });
    updateEvField(classId, evalSpec.id, {
      absentStudents: nextList.length > 0 ? nextList : undefined,
      absentJustified: nextList.length > 0 ? summary.justified : '',
      absentUnjustified: nextList.length > 0 ? summary.unjustified : '',
      makeupCount: nextList.length > 0 ? summary.makeup : '',
    });
  };

  const applyZeroGradeForUnjustified = (classId: string, entry: EvalAbsentStudent) => {
    if (blockIfReadOnly((msg) => onToast?.(msg))) return;
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        st.id === entry.studentId && st.classId === classId
          ? { ...st, grades: { ...st.grades, [evalSpec.id]: 0 } }
          : st
      ),
    }));
    onToast?.(`تم إسناد نقطة 0/20 للتلميذ(ة) ${entry.fullName} في ${evalSpec.id}`);
  };

  const updateSharedSpec = (patch: Partial<EvalRecord>) => {
    updateEvField(SHARED_EVAL_CLASS_KEY, evalSpec.id, patch);
  };

  const sharedMeta = getSharedEvalMeta(state, evalSpec.id);
  const exercises = sharedMeta.exercises?.length
    ? sharedMeta.exercises
    : DEFAULT_EXERCISES;

  const updateExercise = (
    idx: number,
    field: 'difficulties' | 'remediation',
    value: string
  ) => {
    const next = exercises.map((ex, i) =>
      i === idx ? { ...ex, [field]: value } : ex
    );
    updateSharedSpec({ exercises: next });
  };

  const handleImportPaperFiles = async (
    e: React.ChangeEvent<HTMLInputElement>,
    append = false
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const pickedFiles = Array.from(files);
    e.target.value = '';
    if (blockIfReadOnly((msg) => onToast?.(msg))) return;
    setImportingPaper(true);
    try {
      const { attachment, notice } = await importEvalPaperFiles(
        pickedFiles,
        append ? sharedMeta.subjectPaper : undefined
      );
      updateSharedSpec({
        subjectPaper: attachment,
        subjectRef: attachment.fileName || sharedMeta.subjectRef,
      });
      onToast?.(
        notice ||
          (attachment.kind === 'text'
            ? `تم استيراد نص موضوع ${evalSpec.id} (${attachment.fileName}) لتضمينه في دفتر النصوص`
            : `تم استيراد ${attachment.pages.length} صفحة من موضوع ${evalSpec.id} لتضمينها في دفتر النصوص`)
      );
    } catch (err) {
      onToast?.(
        err instanceof Error ? err.message : 'تعذر استيراد ملف الفرض'
      );
    } finally {
      setImportingPaper(false);
    }
  };

  const handleRemovePaperPage = (pageIdx: number) => {
    const paper = sharedMeta.subjectPaper;
    if (!paper) return;
    const nextPages = paper.pages.filter((_, i) => i !== pageIdx);
    if (nextPages.length === 0 && !paper.textContent) {
      updateSharedSpec({ subjectPaper: undefined });
      return;
    }
    updateSharedSpec({
      subjectPaper: { ...paper, pages: nextPages },
    });
  };

  // حساب إحصائيات كل قسم مرة واحدة لكل فرض بدل تكراره في المبيان وبطاقات الأقسام
  const evalStatsByClass = useMemo(
    () =>
      Object.fromEntries(
        state.config.classes.map((cls) => [
          cls.id,
          computeEvalStats(state, cls.id, evalSpec.id),
        ])
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.config.classes, state.students, state.ev, evalSpec.id]
  );

  // Chart data comparing classes across the 7 official brackets
  const chartData = useMemo(() => {
    return BIN_LABELS.map((label, binIdx) => {
      const row: Record<string, string | number> = { bracket: label };
      state.config.classes.forEach((cls) => {
        const st = evalStatsByClass[cls.id];
        row[cls.nom] = st ? st.bins[binIdx] : 0;
      });
      return row;
    });
  }, [state.config.classes, evalStatsByClass]);

  const hasAnyStats = useMemo(
    () => state.config.classes.some((cls) => evalStatsByClass[cls.id] !== null),
    [state.config.classes, evalStatsByClass]
  );

  const l3Val = Number(sharedMeta.l3Pct);
  const covVal = Number(sharedMeta.coveragePct);
  const l3Warn =
    evalSpec.type === 'DS' &&
    sharedMeta.l3Pct !== '' &&
    sharedMeta.l3Pct !== undefined &&
    (l3Val < 10 || l3Val > 20);
  const covWarn =
    evalSpec.type === 'DS' &&
    sharedMeta.coveragePct !== '' &&
    sharedMeta.coveragePct !== undefined &&
    covVal < 75;

  // فحص تناسق معايير المذكرة 142-08 قبل الطباعة: مجموع المستويات = 100%، مجموع نقط المكونات = 20، وأجل 10 أيام للتصحيح والإرجاع
  const note142Checks = useMemo(() => {
    if (evalSpec.type !== 'DS') {
      return {
        levelsSum: null as number | null,
        levelsSumWarn: false,
        compPointsSum: null as number | null,
        compPointsWarn: false,
        deadlineByClass: {} as Record<string, { days: number; status: 'ok' | 'late' | 'invalid' }>,
        deadlineWarnings: [] as string[],
      };
    }

    const l1Has = sharedMeta.l1Pct !== '' && sharedMeta.l1Pct !== undefined;
    const l2Has = sharedMeta.l2Pct !== '' && sharedMeta.l2Pct !== undefined;
    const l3Has = sharedMeta.l3Pct !== '' && sharedMeta.l3Pct !== undefined;
    const levelsSum =
      l1Has || l2Has || l3Has
        ? (l1Has ? Number(sharedMeta.l1Pct) : 0) +
          (l2Has ? Number(sharedMeta.l2Pct) : 0) +
          (l3Has ? Number(sharedMeta.l3Pct) : 0)
        : null;
    const levelsSumWarn =
      levelsSum !== null && ((l1Has && l2Has && l3Has && levelsSum !== 100) || levelsSum > 100);

    let compPointsSum: number | null = null;
    let compPointsWarn = false;
    if (evalSpec.comp?.length) {
      const filled = evalSpec.comp
        .map(([name]) => sharedMeta.compPoints?.[name])
        .filter((v) => v !== '' && v !== undefined)
        .map(Number)
        .filter((n) => Number.isFinite(n));
      if (filled.length > 0) {
        compPointsSum = Math.round(filled.reduce((a, b) => a + b, 0) * 100) / 100;
        compPointsWarn =
          (filled.length === evalSpec.comp.length && Math.abs(compPointsSum - 20) > 0.01) ||
          compPointsSum > 20.01;
      }
    }

    const dayMs = 86_400_000;
    const deadlineByClass: Record<string, { days: number; status: 'ok' | 'late' | 'invalid' }> = {};
    const deadlineWarnings: string[] = [];
    state.config.classes.forEach((cls) => {
      const gDate = state.ev[`${cls.id}|${evalSpec.g}`]?.date;
      const cDate = state.ev[`${cls.id}|${evalSpec.c}`]?.date;
      const rDate = state.ev[`${cls.id}|${evalSpec.id}`]?.returnDate;
      const checkDate = rDate || cDate;
      if (!gDate || !checkDate) return;
      const days = Math.round(
        (parseIsoDate(checkDate).getTime() - parseIsoDate(gDate).getTime()) / dayMs
      );
      if (days <= 0) {
        deadlineByClass[cls.id] = { days, status: 'invalid' };
        deadlineWarnings.push(`${cls.nom}: تاريخ التصحيح/الإرجاع سابق أو مطابق لتاريخ الإنجاز`);
      } else if (days > 10) {
        deadlineByClass[cls.id] = { days, status: 'late' };
        deadlineWarnings.push(`${cls.nom}: تجاوز أجل 10 أيام (${days} يوماً)`);
      } else {
        deadlineByClass[cls.id] = { days, status: 'ok' };
      }
    });

    return {
      levelsSum,
      levelsSumWarn,
      compPointsSum,
      compPointsWarn,
      deadlineByClass,
      deadlineWarnings,
    };
  }, [evalSpec, sharedMeta, state.config.classes, state.ev]);

  const CHART_COLORS = ['#0d5c57', '#0277bd', '#d97706', '#7c3aed'];

  return (
    <div className="space-y-6">
      {/* Evaluation Segmented Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {curriculum.level.evals.map((ev) => {
            const vCount = violationsCountByEval[ev.id] || 0;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedEvalId(ev.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                  evalSpec.id === ev.id
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>
                  {ev.type === 'DS' ? `محروس ${ev.n}` : `منزلي ${ev.n}`} ({ev.id})
                </span>
                {vCount > 0 && (
                  <span
                    title={`${vCount} تعارض في التواريخ المسجلة`}
                    className="no-print print:hidden inline-flex items-center justify-center min-w-[1.1rem] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold font-mono-num"
                  >
                    {vCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>
            المذكرة 142-08 · {langMode === 'biof' ? evalSpec.chFR : evalSpec.ch}
          </span>
          {onPrintDsSchedule && (
            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-800/35 bg-teal-50/70 text-teal-950 font-semibold hover:bg-teal-100/80 transition-colors whitespace-nowrap"
            >
              <CalendarRange className="w-3.5 h-3.5 text-teal-800" />
              البرمجة التوقعية للنظارة
            </button>
          )}
        </div>
      </div>

      {/* Non-destructive Legacy Eval Violations Banner */}
      {allLegacyViolations.length > 0 && (
        <div className="no-print print:hidden bg-red-50 border border-red-200 rounded-xl p-3.5 space-y-2.5 text-xs text-red-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                <div className="font-bold">
                  تم رصد {allLegacyViolations.length} موعد فرض/تصحيح محفوظ مسبقاً يتعارض مع العطل أو التسلسل الزمني
                </div>
                <p className="text-red-900/85">
                  لم يتم حذف أو تعديل أي معطى قديم تلقائياً، وتبقى المرفقات والتقارير محفوظة بالكامل. يمكنك معاينة كل تعارض أدناه أو تصحيح الكل بضغطة زر.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleMigrateAllLegacyViolations}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              تصحيح وترحيل الكل لأقرب حصص صالحة
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-red-200/70">
            {allLegacyViolations.map((v) => {
              const isCurrent = v.evalId === evalSpec.id;
              return (
                <button
                  key={`${v.classId}|${v.eventKey}-${v.role}`}
                  type="button"
                  onClick={() => setSelectedEvalId(v.evalId)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-2xs transition-colors ${
                    isCurrent
                      ? 'bg-red-700 text-white border-red-700 font-semibold'
                      : 'bg-white text-red-900 border-red-300 hover:bg-red-100/80'
                  }`}
                  title={
                    v.holiday
                      ? `عطلة: ${v.holiday.label}`
                      : 'التصحيح سابق أو مطابق لتاريخ الفرض'
                  }
                >
                  <span className="font-bold ltr-inline">{v.evalId}</span>
                  <span>·</span>
                  <span className="ltr-inline">{v.className}</span>
                  <span>({v.role === 'exam' ? 'فرض' : 'تصحيح'})</span>
                  <span className="ltr-inline font-mono-num opacity-90">
                    {formatDateFR(v.date)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Evaluation Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {evalSpec.type === 'DS'
                ? `الفرض المحروس رقم ${evalSpec.n} (${evalSpec.id})`
                : `الفرض المنزلي رقم ${evalSpec.n} (${evalSpec.id})`}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              الدروس المستهدفة:{' '}
              <span className="font-medium text-slate-900">
                {langMode === 'biof' ? evalSpec.chFR : evalSpec.ch}
              </span>
            </p>
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            {evalSpec.type === 'DS'
              ? (() => {
                  const dur = evalSpec.durationHours ?? curriculum.level.dsDurationHours ?? 2;
                  return dur === 1
                    ? 'المدة الرسمية: ساعة واحدة (1h)'
                    : `المدة الرسمية: ${dur === 2 ? 'ساعتان' : `${dur} ساعات`} (${dur}h)`;
                })()
              : 'حصة التصحيح: ساعة واحدة (1h)'}
          </div>
        </div>

        {/* Specifications & Note 142-08 Compliance (DS) */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-teal-900">
            1. مواصفات الموضوع والمرجع الرقمي (المذكرة 142-08)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-600 mb-1">
                مرجع الموضوع وسلم التنقيط (ملف/رابط)
              </label>
              <div className="relative">
                <FileText className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={sharedMeta.subjectRef || ''}
                  onChange={(e) => updateSharedSpec({ subjectRef: e.target.value })}
                  placeholder="مثال: DS1_2BAC_2026.pdf"
                  className="w-full pr-8 pl-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {evalSpec.type === 'DS' && (
              <>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    نسبة تغطية البرنامج (≥ 75%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sharedMeta.coveragePct ?? ''}
                    onChange={(e) =>
                      updateSharedSpec({
                        coveragePct: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    placeholder="85"
                    className={`w-full font-mono-num text-xs border rounded-lg px-2.5 py-1.5 ${
                      covWarn ? 'border-amber-500 bg-amber-50/40' : 'border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    المستوى 1 (تطبيق) / المستوى 2 (توظيف) %
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={sharedMeta.l1Pct ?? ''}
                      onChange={(e) =>
                        updateSharedSpec({
                          l1Pct: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      placeholder="م1 %"
                      className="w-full font-mono-num text-xs border border-slate-300 rounded-lg px-2 py-1.5"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={sharedMeta.l2Pct ?? ''}
                      onChange={(e) =>
                        updateSharedSpec({
                          l2Pct: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      placeholder="م2 %"
                      className="w-full font-mono-num text-xs border border-slate-300 rounded-lg px-2 py-1.5"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    المستوى 3 — تحدٍّ وتوليف (10%–20%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sharedMeta.l3Pct ?? ''}
                    onChange={(e) =>
                      updateSharedSpec({
                        l3Pct: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    placeholder="15"
                    className={`w-full font-mono-num text-xs border rounded-lg px-2.5 py-1.5 ${
                      l3Warn ? 'border-amber-500 bg-amber-50/40' : 'border-slate-300'
                    }`}
                  />
                </div>
              </>
            )}
          </div>

          {(l3Warn ||
            covWarn ||
            note142Checks.levelsSumWarn ||
            note142Checks.compPointsWarn ||
            note142Checks.deadlineWarnings.length > 0) && (
            <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-0.5 leading-relaxed">
                <span className="font-bold">تنبيه تناسق تقرير الفرض (المذكرة 142-08): </span>
                {covWarn && <span>نسبة التغطية أقل من 75% الموصى بها. </span>}
                {l3Warn && <span>نسبة أسئلة المستوى الثالث ينبغي أن تتراوح بين 10% و 20%. </span>}
                {note142Checks.levelsSumWarn && (
                  <span>
                    مجموع المستويات المهارية (م1 + م2 + م3) يساوي{' '}
                    <strong className="font-mono-num">{note142Checks.levelsSum}%</strong> ويجب أن يساوي 100%.{' '}
                  </span>
                )}
                {note142Checks.compPointsWarn && (
                  <span>
                    مجموع نقط المكونات يساوي{' '}
                    <strong className="font-mono-num">{note142Checks.compPointsSum}/20</strong> ويجب أن يساوي 20/20.{' '}
                  </span>
                )}
                {note142Checks.deadlineWarnings.length > 0 && (
                  <span>أجل التصحيح والإرجاع (10 أيام): {note142Checks.deadlineWarnings.join(' · ')}.</span>
                )}
              </div>
            </div>
          )}

          {/* Direct Import & Embedding of Exam Paper (PDF / Images / Text+LaTeX) */}
          <div className="border border-teal-800/25 bg-teal-50/35 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-teal-950">
                  استيراد موضوع {evalSpec.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} وعناصر الإجابة ({evalSpec.id}) لتضمينه في دفتر النصوص
                </h4>
                <p className="text-2xs text-slate-600 mt-0.5">
                  يدعم ملفات <strong>PDF</strong> (يحول كل صفحاته تلقائياً)، الصور (<strong>PNG / JPG</strong>)، أو ملفات <strong>LaTeX / نص</strong> بالصيغ الرياضية، وتُدرج تلقائياً في صفحات الدفتر المطبوعة.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-900 text-white text-xs font-semibold hover:bg-teal-950 cursor-pointer whitespace-nowrap">
                  <FileUp className="w-3.5 h-3.5" />
                  {importingPaper
                    ? 'جاري الاستيراد...'
                    : sharedMeta.subjectPaper
                      ? 'استبدال الملف'
                      : 'استيراد الفرض (PDF / صور / TeX)'}
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.tex,.txt,.md,application/pdf,image/*"
                    onChange={(e) => handleImportPaperFiles(e, false)}
                    disabled={importingPaper}
                    className="hidden"
                  />
                </label>

                {sharedMeta.subjectPaper && sharedMeta.subjectPaper.kind !== 'text' && (
                  <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-800/30 bg-white text-teal-950 text-xs font-semibold hover:bg-teal-50 cursor-pointer whitespace-nowrap">
                    <Plus className="w-3.5 h-3.5" />
                    إضافة صفحة / سلم التنقيط
                    <input
                      type="file"
                      multiple
                      accept=".pdf,application/pdf,image/*"
                      onChange={(e) => handleImportPaperFiles(e, true)}
                      disabled={importingPaper}
                      className="hidden"
                    />
                  </label>
                )}

                <button
                  type="button"
                  onClick={() => setShowTextPaperEditor((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-teal-800" />
                  {showTextPaperEditor ? 'إخفاء محرر النص' : 'كتابة / لصق نص رياضي'}
                </button>
              </div>
            </div>

            {showTextPaperEditor && (
              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-700">
                    نص الموضوع والتمارين (يدعم معادلات KaTeX بين <code className="ltr-inline">$...$</code>)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTextPaperEditor(false)}
                    className="text-slate-500 hover:text-slate-800"
                  >
                    إغلاق
                  </button>
                </div>
                <textarea
                  rows={6}
                  value={sharedMeta.subjectPaper?.textContent || ''}
                  onChange={(e) => {
                    const txt = e.target.value;
                    const existing = sharedMeta.subjectPaper;
                    updateSharedSpec({
                      subjectPaper: {
                        fileName: existing?.fileName || `${evalSpec.id}_sujet.txt`,
                        kind: existing?.pages?.length ? existing.kind : 'text',
                        pages: existing?.pages || [],
                        textContent: txt,
                        includeInPrint: existing?.includeInPrint ?? true,
                        importedAt: new Date().toISOString(),
                      },
                    });
                  }}
                  placeholder={`التمرين 1 (6 نقط):\nنعتبر الدالة العددية $f(x)=\\frac{x^2-1}{x+2}$...\n1) حدد مجموعة تعريف الدالة $D_f$.`}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-xs leading-relaxed focus:outline-none focus:border-teal-700"
                />
              </div>
            )}

            {sharedMeta.subjectPaper && (
              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-teal-950 ltr-inline">
                      {sharedMeta.subjectPaper.fileName}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {sharedMeta.subjectPaper.pages.length > 0
                        ? `(${sharedMeta.subjectPaper.pages.length} صفحة مرفقة)`
                        : '(موضوع نصي / رياضي)'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={sharedMeta.subjectPaper.includeInPrint !== false}
                        onChange={(e) =>
                          updateSharedSpec({
                            subjectPaper: {
                              ...sharedMeta.subjectPaper!,
                              includeInPrint: e.target.checked,
                            },
                          })
                        }
                        className="accent-teal-800 w-3.5 h-3.5"
                      />
                      <span>تضمين في طباعة دفتر النصوص</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => setPreviewPaperModal(true)}
                      className="inline-flex items-center gap-1 text-teal-900 font-semibold hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      معاينة
                    </button>

                    <button
                      type="button"
                      onClick={() => updateSharedSpec({ subjectPaper: undefined })}
                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-800 font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      حذف المرفق
                    </button>
                  </div>
                </div>

                {sharedMeta.subjectPaper.pages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    {sharedMeta.subjectPaper.pages.map((src, pIdx) => (
                      <div
                        key={pIdx}
                        className="relative group border border-slate-200 rounded-lg overflow-hidden bg-slate-50"
                      >
                        <img
                          src={src}
                          alt={`صفحة ${pIdx + 1}`}
                          onClick={() => setPreviewPaperModal(true)}
                          className="w-full h-28 object-cover object-top cursor-pointer"
                        />
                        <div className="px-1.5 py-1 bg-white border-t border-slate-200 flex items-center justify-between text-2xs">
                          <span className="font-mono-num text-slate-600">ص {pIdx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePaperPage(pIdx)}
                            title="حذف هذه الصفحة"
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {sharedMeta.subjectPaper.textContent && (
                  <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/60 text-xs max-h-40 overflow-y-auto whitespace-pre-line leading-relaxed">
                    <MathText text={sharedMeta.subjectPaper.textContent} />
                  </div>
                )}
              </div>
            )}
          </div>

          {evalSpec.comp && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-50 text-slate-600">
                    <th className="py-2 px-3 text-right border border-slate-200">المكون</th>
                    <th className="py-2 px-3 text-center border border-slate-200">
                      نسبة الأهمية الرسمية
                    </th>
                    <th className="py-2 px-3 text-center border border-slate-200">
                      النقطة المخصصة (/20)
                    </th>
                    <th className="py-2 px-3 text-right border border-slate-200">
                      التمارين المعنية
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {evalSpec.comp.map(([compName, pct]) => (
                    <tr key={compName}>
                      <td className="py-2 px-3 border border-slate-200 font-medium text-slate-900">
                        {compName}
                      </td>
                      <td className="py-2 px-3 border border-slate-200 text-center font-mono-num font-semibold text-teal-800">
                        {pct}% ({((pct / 100) * 20).toFixed(1)} ن)
                      </td>
                      <td className="py-1.5 px-2 border border-slate-200 text-center">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={20}
                          value={sharedMeta.compPoints?.[compName] ?? ''}
                          onChange={(e) =>
                            updateSharedSpec({
                              compPoints: {
                                ...(sharedMeta.compPoints || {}),
                                [compName]:
                                  e.target.value === '' ? '' : Number(e.target.value),
                              },
                            })
                          }
                          placeholder={((pct / 100) * 20).toFixed(0)}
                          className="w-20 text-center font-mono-num border border-slate-200 rounded px-1.5 py-1"
                        />
                      </td>
                      <td className="py-1.5 px-2 border border-slate-200">
                        <input
                          type="text"
                          value={sharedMeta.compExercises?.[compName] ?? ''}
                          onChange={(e) =>
                            updateSharedSpec({
                              compExercises: {
                                ...(sharedMeta.compExercises || {}),
                                [compName]: e.target.value,
                              },
                            })
                          }
                          placeholder="مثال: التمرين 1 و 2"
                          className="w-full border border-slate-200 rounded px-2 py-1"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
                {note142Checks.compPointsSum !== null && (
                  <tfoot>
                    <tr
                      className={`font-bold ${
                        note142Checks.compPointsWarn
                          ? 'bg-amber-50 text-amber-900'
                          : 'bg-teal-50/50 text-teal-950'
                      }`}
                    >
                      <td className="py-1.5 px-3 border border-slate-200">المجموع</td>
                      <td className="py-1.5 px-3 border border-slate-200 text-center font-mono-num">
                        100% (20.0 ن)
                      </td>
                      <td className="py-1.5 px-2 border border-slate-200 text-center font-mono-num">
                        {note142Checks.compPointsSum} / 20
                      </td>
                      <td className="py-1.5 px-2 border border-slate-200 text-2xs font-medium">
                        {note142Checks.compPointsWarn
                          ? 'يجب أن يساوي المجموع 20 نقطة لسلامة التقرير المطبوع'
                          : 'مجموع النقط مطابق (20/20)'}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          )}
        </div>

        {/* Per-Class Dates, Attendance & Statistics */}
        <div className="space-y-4 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-bold text-teal-900">
            2. التواريخ والمؤشرات الإحصائية حسب القسم
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {state.config.classes.map((cls) => {
              const gRec = state.ev[`${cls.id}|${evalSpec.g}`] || {};
              const cRec = state.ev[`${cls.id}|${evalSpec.c}`] || {};
              const xRec = state.ev[`${cls.id}|${evalSpec.id}`] || {};
              const st = evalStatsByClass[cls.id];
              const deadlineInfo = note142Checks.deadlineByClass[cls.id];

              const planned = resolveEvalPlannedSchedule(
                state,
                curriculum,
                cls.id,
                evalSpec,
                slotsByClass[cls.id]
              );
              const sugG = !gRec.date ? planned.plannedDate : '';
              const sugC = !cRec.date ? planned.correctionDate : '';

              const examDraft = getDraft(cls.id, 'exam', gRec, officialExamDuration);
              const corrDraft = getDraft(cls.id, 'correction', cRec, 1);

              const examEval = evaluateEvalDate(state, cls.id, examDraft.date, {
                role: 'exam',
                preferredDurationHours: officialExamDuration,
              });
              const effectiveExamDateForCorr = (
                examDraft.date && !examEval.isStrictlyBlocked
                  ? examDraft.date
                  : gRec.date || ''
              ).trim();
              const corrEval = evaluateEvalDate(state, cls.id, corrDraft.date, {
                role: 'correction',
                examDate: effectiveExamDateForCorr || undefined,
                preferredDurationHours: 1,
              });

              const examIsDirty =
                examDraft.date !== (gRec.date || '') ||
                (Boolean(examDraft.date) &&
                  (examDraft.slotStart !== (gRec.slotStart || '') ||
                    examDraft.durationHours !== (gRec.durationHours || officialExamDuration) ||
                    examDraft.allowOutsideTimetable !== Boolean(gRec.outsideTimetable)));

              const corrIsDirty =
                corrDraft.date !== (cRec.date || '') ||
                (Boolean(corrDraft.date) &&
                  (corrDraft.slotStart !== (cRec.slotStart || '') ||
                    corrDraft.durationHours !== (cRec.durationHours || 1) ||
                    corrDraft.allowOutsideTimetable !== Boolean(cRec.outsideTimetable)));

              const examUnscheduled =
                Boolean(examDraft.date) &&
                examEval.scheduleStatus === 'unscheduled_day' &&
                examEval.hasConfiguredTimetable;
              const corrUnscheduled =
                Boolean(corrDraft.date) &&
                corrEval.scheduleStatus === 'unscheduled_day' &&
                corrEval.hasConfiguredTimetable;

              const examSaveDisabled =
                Boolean(examDraft.date) &&
                (examEval.isStrictlyBlocked ||
                  (examUnscheduled && !examDraft.allowOutsideTimetable));
              const corrSaveDisabled =
                Boolean(corrDraft.date) &&
                (corrEval.isStrictlyBlocked ||
                  (corrUnscheduled && !corrDraft.allowOutsideTimetable));

              const classViolations = allLegacyViolations.filter(
                (v) => v.evalId === evalSpec.id && v.classId === cls.id
              );
              const examViolation = classViolations.find((v) => v.role === 'exam');
              const corrViolation = classViolations.find((v) => v.role === 'correction');

              const linkedCorrNeedsMigration = Boolean(
                gRec.date &&
                  cRec.date &&
                  (cRec.date <= gRec.date || isBlockedHolidayDate(state, cRec.date))
              );
              const linkedCorrNextSuggestion = linkedCorrNeedsMigration
                ? findNextValidCorrectionSession(state, cls.id, gRec.date!, {
                    preferredDurationHours: 1,
                  })
                : null;

              const renderEvalDateControl = (role: EvalDateRole) => {
                const isExam = role === 'exam';
                const draft = isExam ? examDraft : corrDraft;
                const savedRec = isExam ? gRec : cRec;
                const evInfo = isExam ? examEval : corrEval;
                const isDirty = isExam ? examIsDirty : corrIsDirty;
                const isUnscheduled = isExam ? examUnscheduled : corrUnscheduled;
                const isSaveDisabled = isExam ? examSaveDisabled : corrSaveDisabled;
                const defaultDur = isExam ? officialExamDuration : 1;
                const sugDate = isExam ? sugG : sugC;
                const sugRange = isExam
                  ? planned.plannedSlotRange
                  : planned.correctionSlotRange;
                const savedViolation = isExam ? examViolation : corrViolation;
                const key = draftKey(cls.id, role);
                const activeSlotStart =
                  draft.slotStart || evInfo.preferredSlot?.startH || '';

                return (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveEvalDate(
                        cls.id,
                        role,
                        savedRec,
                        effectiveExamDateForCorr,
                        defaultDur
                      );
                    }}
                    className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                      evInfo.isStrictlyBlocked
                        ? 'border-red-300 bg-red-50/40'
                        : isUnscheduled && !draft.allowOutsideTimetable
                          ? 'border-amber-300 bg-amber-50/35'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <label className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                        <span>
                          {isExam
                            ? evalSpec.type === 'DS'
                              ? 'تاريخ الإنجاز'
                              : 'تاريخ إعطاء الموضوع'
                            : 'تاريخ حصة التصحيح'}
                        </span>
                        {!isDirty && savedRec.date && !savedViolation && (
                          <span className="no-print print:hidden text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                            محفوظ ✓
                          </span>
                        )}
                        {savedViolation && (
                          <span className="no-print print:hidden text-[10px] font-bold text-red-800 bg-red-100 border border-red-300 rounded px-1.5 py-0.5">
                            تعارض محفوظ
                          </span>
                        )}
                      </label>

                      {sugDate && !draft.date && (
                        <button
                          type="button"
                          onClick={() =>
                            handleDraftDateInput(
                              cls.id,
                              role,
                              sugDate,
                              effectiveExamDateForCorr,
                              defaultDur
                            )
                          }
                          title="انقر لتعبئة التاريخ التوقعي الصالح"
                          className="no-print print:hidden text-[11px] text-teal-800 hover:text-teal-950 hover:underline font-mono-num"
                        >
                          توقعي: <span className="ltr-inline">{formatDateFR(sugDate)}</span>
                          {sugRange ? (
                            <span className="ltr-inline text-slate-500 mr-1">
                              ({sugRange})
                            </span>
                          ) : null}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={draft.date}
                        onChange={(e) =>
                          handleDraftDateInput(
                            cls.id,
                            role,
                            e.target.value,
                            effectiveExamDateForCorr,
                            defaultDur
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && isSaveDisabled) {
                            e.preventDefault();
                            onToast?.(
                              evInfo.blockMessage ||
                                evInfo.chronologyMessage ||
                                'لا يمكن حفظ هذا التاريخ قبل ضبطه.'
                            );
                          }
                        }}
                        className={`flex-1 min-w-0 ltr-inline font-mono-num border rounded px-2 py-1 text-xs bg-white ${
                          evInfo.isStrictlyBlocked
                            ? 'border-red-400 text-red-900'
                            : isUnscheduled && !draft.allowOutsideTimetable
                              ? 'border-amber-400 text-amber-950'
                              : 'border-slate-300 text-slate-900'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={
                          isSaveDisabled || (!isDirty && Boolean(savedRec.date) && !savedViolation)
                        }
                        className={`no-print print:hidden px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap transition-colors ${
                          isSaveDisabled
                            ? 'bg-red-100 text-red-700 border border-red-200 cursor-not-allowed opacity-75'
                            : isDirty
                              ? 'bg-teal-800 text-white hover:bg-teal-900'
                              : 'bg-slate-100 text-slate-500 border border-slate-200 cursor-default'
                        }`}
                      >
                        {isSaveDisabled
                          ? 'ممنوع'
                          : isDirty
                            ? 'حفظ'
                            : savedRec.date
                              ? 'محفوظ'
                              : 'حفظ'}
                      </button>
                      {savedRec.date && (
                        <button
                          type="button"
                          title="مسح التاريخ"
                          onClick={() => {
                            if (blockIfReadOnly((msg) => onToast?.(msg))) return;
                            updateEvField(cls.id, isExam ? evalSpec.g : evalSpec.c, {
                              date: undefined,
                              slotStart: undefined,
                              durationHours: undefined,
                              outsideTimetable: undefined,
                            });
                            clearDraft(cls.id, role);
                          }}
                          className="no-print print:hidden p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Case 1: Strict Holiday / Sunday Block */}
                    {draft.date && evInfo.isBlocked && evInfo.holidayConflict && (
                      <div className="no-print print:hidden rounded-md bg-red-100/80 border border-red-300 px-2.5 py-2 space-y-1.5 text-[11px] text-red-950">
                        <div className="flex items-start gap-1.5 font-semibold leading-snug">
                          <Ban className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                          <span>
                            {evInfo.holidayConflict.reason === 'sunday'
                              ? `ممنوع تسجيل ${isExam ? 'الفرض' : 'حصة التصحيح'}: يوم الأحد (عطلة أسبوعية).`
                              : `ممنوع تسجيل ${isExam ? 'الفرض' : 'حصة التصحيح'}: يصادف عطلة «${evInfo.holidayConflict.label}» (${evInfo.holidayConflict.rangeLabel}).`}
                          </span>
                        </div>
                        {evInfo.suggestedValidSession && (
                          <button
                            type="button"
                            onClick={() =>
                              applyValidSessionSuggestion(
                                cls.id,
                                role,
                                evInfo.suggestedValidSession!
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors"
                          >
                            <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {savedViolation
                                ? 'تصحيح وترحيل لأقرب حصة صالحة'
                                : 'الانتقال لأقرب حصة صالحة بعد العطلة'}{' '}
                              ({evInfo.suggestedValidSession.dayName}{' '}
                              <span className="ltr-inline font-mono-num">
                                {formatDateFR(evInfo.suggestedValidSession.date)}
                              </span>{' '}
                              ·{' '}
                              <span className="ltr-inline font-mono-num">
                                {evInfo.suggestedValidSession.rangeLabel}
                              </span>
                              )
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Case 2: Strict Chronology Block (Correction <= Exam) */}
                    {draft.date && !evInfo.isBlocked && evInfo.isChronologyInvalid && (
                      <div className="no-print print:hidden rounded-md bg-red-100/80 border border-red-300 px-2.5 py-2 space-y-1.5 text-[11px] text-red-950">
                        <div className="flex items-start gap-1.5 font-semibold leading-snug">
                          <Ban className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5" />
                          <span>{evInfo.chronologyMessage}</span>
                        </div>
                        {evInfo.suggestedValidSession && (
                          <button
                            type="button"
                            onClick={() =>
                              applyValidSessionSuggestion(
                                cls.id,
                                'correction',
                                evInfo.suggestedValidSession!
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-700 text-white font-semibold hover:bg-red-800 transition-colors"
                          >
                            <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              ضبط لأقرب حصة صالحة بعد الفرض (
                              {evInfo.suggestedValidSession.dayName}{' '}
                              <span className="ltr-inline font-mono-num">
                                {formatDateFR(evInfo.suggestedValidSession.date)}
                              </span>{' '}
                              ·{' '}
                              <span className="ltr-inline font-mono-num">
                                {evInfo.suggestedValidSession.rangeLabel}
                              </span>
                              )
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Case 3: Single Timetable Slot Auto-Matched */}
                    {draft.date &&
                      !evInfo.isStrictlyBlocked &&
                      evInfo.scheduleStatus === 'single_slot' &&
                      evInfo.preferredSlot && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-teal-900 bg-teal-50/70 border border-teal-200 rounded px-2 py-1">
                          <Clock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                          <span className="font-semibold">{evInfo.dayName}</span>
                          <span>·</span>
                          <span className="ltr-inline font-mono-num font-semibold">
                            {evInfo.preferredSlot.rangeLabel}
                          </span>
                          <span className="text-teal-800">
                            ({formatSessionDurationAR(evInfo.preferredSlot.durationHours)})
                          </span>
                        </div>
                      )}

                    {/* Case 4: Multiple Timetable Slots — Quick-Pick Chips (2h prioritized for 2h DS) */}
                    {draft.date &&
                      !evInfo.isStrictlyBlocked &&
                      evInfo.scheduleStatus === 'multiple_slots' && (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1 text-[11px] text-slate-600">
                            <Clock className="w-3 h-3 text-teal-700" />
                            <span>
                              اختر الفترة المبرمجة ليوم {evInfo.dayName}:
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {evInfo.scheduledSlots.map((slot) => {
                              const isSelected = activeSlotStart === slot.startH;
                              const isTwoHourPriority =
                                isExam &&
                                defaultDur >= 2 &&
                                slot.durationHours >= defaultDur;
                              return (
                                <button
                                  key={slot.startH}
                                  type="button"
                                  onClick={() => {
                                    if (!isDirty && savedRec.date === draft.date) {
                                      if (blockIfReadOnly((msg) => onToast?.(msg))) return;
                                      updateEvField(
                                        cls.id,
                                        isExam ? evalSpec.g : evalSpec.c,
                                        {
                                          slotStart: slot.startH,
                                          durationHours: slot.durationHours,
                                          outsideTimetable: undefined,
                                        }
                                      );
                                      onToast?.(
                                        `تم ضبط توقيت ${isExam ? evalSpec.id : `تصحيح ${evalSpec.id}`} لقسم ${cls.nom}: ${slot.rangeLabel}`
                                      );
                                    } else {
                                      setDateDrafts((prev) => ({
                                        ...prev,
                                        [key]: {
                                          ...draft,
                                          slotStart: slot.startH,
                                          durationHours: slot.durationHours,
                                          allowOutsideTimetable: false,
                                        },
                                      }));
                                    }
                                  }}
                                  className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors inline-flex items-center gap-1 ${
                                    isSelected
                                      ? 'bg-teal-900 text-white border-teal-900 shadow-2xs'
                                      : 'bg-white text-slate-700 border-slate-300 hover:border-teal-600 hover:text-teal-900'
                                  }`}
                                >
                                  <span className="ltr-inline font-mono-num">
                                    {slot.rangeLabel}
                                  </span>
                                  <span>({slot.durationHours}س)</span>
                                  {isTwoHourPriority && (
                                    <span
                                      className={`text-[10px] px-1 rounded ${
                                        isSelected
                                          ? 'bg-amber-400/25 text-amber-100'
                                          : 'bg-teal-50 text-teal-800'
                                      }`}
                                    >
                                      أولوية الفرض
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Case 5: Unscheduled Non-Holiday Workday */}
                    {draft.date &&
                      !evInfo.isStrictlyBlocked &&
                      isUnscheduled && (
                        <div className="no-print print:hidden rounded-md bg-amber-50 border border-amber-300 px-2.5 py-2 space-y-2 text-[11px] text-amber-950">
                          <div className="flex items-start gap-1.5 font-semibold leading-snug">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              قسم <span className="ltr-inline">{cls.nom}</span> لا يدرس الرياضيات يوم{' '}
                              <strong>{evInfo.dayName}</strong> حسب استعمال الزمن.
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {evInfo.suggestedValidSession && (
                              <button
                                type="button"
                                onClick={() =>
                                  applyValidSessionSuggestion(
                                    cls.id,
                                    role,
                                    evInfo.suggestedValidSession!
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-teal-800 text-white font-semibold hover:bg-teal-900 transition-colors"
                              >
                                <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  ضبط لأقرب حصة في استعمال الزمن (
                                  {evInfo.suggestedValidSession.dayName}{' '}
                                  <span className="ltr-inline font-mono-num">
                                    {formatDateFR(evInfo.suggestedValidSession.date)}
                                  </span>{' '}
                                  ·{' '}
                                  <span className="ltr-inline font-mono-num">
                                    {evInfo.suggestedValidSession.rangeLabel}
                                  </span>
                                  )
                                </span>
                              </button>
                            )}
                          </div>

                          <label className="flex items-center gap-1.5 cursor-pointer select-none text-amber-950 pt-0.5">
                            <input
                              type="checkbox"
                              checked={draft.allowOutsideTimetable}
                              onChange={(e) =>
                                setDateDrafts((prev) => ({
                                  ...prev,
                                  [key]: {
                                    ...draft,
                                    allowOutsideTimetable: e.target.checked,
                                  },
                                }))
                              }
                              className="accent-amber-700 w-3.5 h-3.5"
                            />
                            <span className="font-semibold">
                              حصة فرض استثنائية / موحّد خارج استعمال الزمن
                            </span>
                          </label>

                          {draft.allowOutsideTimetable && (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <div>
                                <span className="block text-[10px] text-amber-900 mb-0.5">
                                  ساعة البداية
                                </span>
                                <input
                                  type="time"
                                  value={draft.slotStart || '08:00'}
                                  onChange={(e) =>
                                    setDateDrafts((prev) => ({
                                      ...prev,
                                      [key]: { ...draft, slotStart: e.target.value },
                                    }))
                                  }
                                  className="w-full ltr-inline font-mono-num border border-amber-300 rounded px-2 py-0.5 bg-white text-xs"
                                />
                              </div>
                              <div>
                                <span className="block text-[10px] text-amber-900 mb-0.5">
                                  المدة (ساعات)
                                </span>
                                <select
                                  value={draft.durationHours}
                                  onChange={(e) =>
                                    setDateDrafts((prev) => ({
                                      ...prev,
                                      [key]: {
                                        ...draft,
                                        durationHours: Number(e.target.value) || defaultDur,
                                      },
                                    }))
                                  }
                                  className="w-full border border-amber-300 rounded px-2 py-0.5 bg-white text-xs"
                                >
                                  <option value={1}>ساعة واحدة (1س)</option>
                                  <option value={2}>ساعتان (2س)</option>
                                  <option value={3}>3 ساعات (3س)</option>
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                  </form>
                );
              };

              return (
                <div
                  key={cls.id}
                  className={`border rounded-xl p-4 space-y-3 bg-slate-50/30 ${
                    classViolations.length > 0 ? 'border-red-300' : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 ltr-inline">{cls.nom}</span>
                      {classViolations.length > 0 && (
                        <span className="no-print print:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 border border-red-200 text-[10px] font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          تعارض في التواريخ ({classViolations.length})
                        </span>
                      )}
                    </div>
                    {st && (
                      <span className="text-xs text-teal-800 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {st.source === 'students'
                          ? 'محسوبة تلقائيا من لائحة مسار'
                          : 'محسوبة من النقط المدخلة'}
                      </span>
                    )}
                  </div>

                  {/* Validated Exam & Correction Date/Slot Pickers */}
                  <div className="space-y-2.5 text-xs">
                    {renderEvalDateControl('exam')}

                    {/* Linked Correction Cascade Alert after Exam Date Change/Migration */}
                    {linkedCorrNeedsMigration && linkedCorrNextSuggestion && (
                      <div className="no-print print:hidden rounded-lg bg-amber-50 border border-amber-300 p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-950">
                        <div className="flex items-start gap-1.5 min-w-0">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            تاريخ حصة التصحيح المرتبطة (<strong className="ltr-inline font-mono-num">{formatDateFR(cRec.date!)}</strong>) أصبح غير متوافق مع تاريخ الفرض الجديد أو يصادف عطلة.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            applyValidSessionSuggestion(
                              cls.id,
                              'correction',
                              linkedCorrNextSuggestion
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-700 text-white font-semibold hover:bg-amber-800 transition-colors whitespace-nowrap"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>
                            ترحيل التصحيح إلى {linkedCorrNextSuggestion.dayName}{' '}
                            <span className="ltr-inline font-mono-num">
                              {formatDateFR(linkedCorrNextSuggestion.date)}
                            </span>{' '}
                            (<span className="ltr-inline font-mono-num">{linkedCorrNextSuggestion.rangeLabel}</span>)
                          </span>
                        </button>
                      </div>
                    )}

                    {renderEvalDateControl('correction')}
                  </div>

                  {evalSpec.type === 'DS' && (
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-slate-600 mb-1">تاريخ إخبار التلاميذ</label>
                        <input
                          type="date"
                          value={xRec.notifyDate || ''}
                          onChange={(e) =>
                            updateEvField(cls.id, evalSpec.id, { notifyDate: e.target.value })
                          }
                          className="w-full ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 mb-1">تسليم النقط للإدارة</label>
                        <input
                          type="date"
                          value={xRec.adminDate || ''}
                          onChange={(e) =>
                            updateEvField(cls.id, evalSpec.id, { adminDate: e.target.value })
                          }
                          className="w-full ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                        />
                      </div>
                      <div className="col-span-2">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="text-slate-600">
                            إرجاع الأوراق للتلاميذ / التصحيح الجماعي في القسم
                          </label>
                          {deadlineInfo && (
                            <span
                              className={`text-2xs font-semibold font-mono-num ${
                                deadlineInfo.status === 'ok'
                                  ? 'text-emerald-700'
                                  : deadlineInfo.status === 'late'
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }`}
                            >
                              {deadlineInfo.status === 'ok'
                                ? `ضمن أجل 10 أيام (${deadlineInfo.days} ي)`
                                : deadlineInfo.status === 'late'
                                  ? `تجاوز أجل 10 أيام (${deadlineInfo.days} ي)`
                                  : 'التاريخ سابق أو مطابق للإنجاز'}
                            </span>
                          )}
                        </div>
                        {(() => {
                          const returnKey = `return|${cls.id}|${evalSpec.id}`;
                          const blockedReturn = secondaryBlocked[returnKey];
                          const savedReturnConflict = xRec.returnDate
                            ? getHolidayConflict(state, xRec.returnDate)
                            : null;
                          const savedReturnNext = savedReturnConflict
                            ? resolveNextValidSecondaryDate(xRec.returnDate!, cls.id)
                            : null;
                          return (
                            <>
                              <input
                                type="date"
                                value={xRec.returnDate || ''}
                                onChange={(e) =>
                                  handleSecondaryDateChange(
                                    returnKey,
                                    e.target.value,
                                    cls.id,
                                    (validDate) =>
                                      updateEvField(cls.id, evalSpec.id, {
                                        returnDate: validDate,
                                      })
                                  )
                                }
                                className={`w-full ltr-inline font-mono-num border rounded px-2 py-1 bg-white ${
                                  blockedReturn || savedReturnConflict
                                    ? 'border-red-400 focus:border-red-600'
                                    : 'border-slate-300'
                                }`}
                              />
                              {blockedReturn && (
                                <div
                                  role="alert"
                                  className="no-print print:hidden mt-1 rounded border border-red-300 bg-red-50 px-2 py-1.5 text-2xs text-red-900 flex flex-wrap items-center justify-between gap-1.5"
                                >
                                  <span>{blockedReturn.message}</span>
                                  {blockedReturn.nextDate && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSecondaryDateChange(
                                          returnKey,
                                          blockedReturn.nextDate!,
                                          cls.id,
                                          (validDate) =>
                                            updateEvField(cls.id, evalSpec.id, {
                                              returnDate: validDate,
                                            })
                                        )
                                      }
                                      className="px-2 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                                    >
                                      أقرب موعد ({blockedReturn.nextLabel})
                                    </button>
                                  )}
                                </div>
                              )}
                              {!blockedReturn && savedReturnConflict && (
                                <div
                                  role="alert"
                                  className="no-print print:hidden mt-1 rounded border border-red-300 bg-red-50 px-2 py-1.5 text-2xs text-red-900 flex flex-wrap items-center justify-between gap-1.5"
                                >
                                  <span>
                                    تاريخ محفوظ سابقاً يصادف:{' '}
                                    <strong>{savedReturnConflict.label}</strong>
                                  </span>
                                  {savedReturnNext && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateEvField(cls.id, evalSpec.id, {
                                          returnDate: savedReturnNext.date,
                                        })
                                      }
                                      className="px-2 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                                    >
                                      ترحيل إلى {savedReturnNext.label}
                                    </button>
                                  )}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Absences / Non-submitters */}
                  {evalSpec.type === 'DS' ? (() => {
                    const absSummary = computeEvalAbsenceSummary(xRec);
                    const hasNamed = absSummary.named.length > 0;
                    const classStudents = state.students.filter((s) => s.classId === cls.id);
                    const absentIdSet = new Set(absSummary.named.map((a) => a.studentId));
                    const remainingStudents = classStudents
                      .filter((s) => !absentIdSet.has(s.id))
                      .sort((a, b) => {
                        const aEmpty = a.grades[evalSpec.id] === '' || a.grades[evalSpec.id] === undefined;
                        const bEmpty = b.grades[evalSpec.id] === '' || b.grades[evalSpec.id] === undefined;
                        if (aEmpty !== bEmpty) return aEmpty ? -1 : 1;
                        return a.fullName.localeCompare(b.fullName, 'ar');
                      });
                    const selectedStudentId =
                      absentPickerByClass[cls.id] && remainingStudents.some((s) => s.id === absentPickerByClass[cls.id])
                        ? absentPickerByClass[cls.id]
                        : remainingStudents[0]?.id || '';
                    const manualName = manualAbsentByClass[cls.id] || '';

                    return (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <label className="block text-slate-600 mb-1">متغيب بمبرر</label>
                            <input
                              type="number"
                              min={0}
                              readOnly={hasNamed}
                              title={hasNamed ? 'محسوب تلقائياً من لائحة المتغيبين بالأسماء' : undefined}
                              value={hasNamed ? absSummary.justified : (xRec.absentJustified ?? '')}
                              onChange={(e) =>
                                updateEvField(cls.id, evalSpec.id, {
                                  absentJustified:
                                    e.target.value === '' ? '' : Number(e.target.value),
                                })
                              }
                              className={`w-full font-mono-num border border-slate-300 rounded px-2 py-1 ${
                                hasNamed ? 'bg-slate-100/70 text-slate-700' : 'bg-white'
                              }`}
                            />
                          </div>
                          <div>
                            <label className="block text-slate-600 mb-1">بدون مبرر (0)</label>
                            <input
                              type="number"
                              min={0}
                              readOnly={hasNamed}
                              title={hasNamed ? 'محسوب تلقائياً من لائحة المتغيبين بالأسماء' : undefined}
                              value={hasNamed ? absSummary.unjustified : (xRec.absentUnjustified ?? '')}
                              onChange={(e) =>
                                updateEvField(cls.id, evalSpec.id, {
                                  absentUnjustified:
                                    e.target.value === '' ? '' : Number(e.target.value),
                                })
                              }
                              className={`w-full font-mono-num border border-slate-300 rounded px-2 py-1 ${
                                hasNamed ? 'bg-slate-100/70 text-slate-700' : 'bg-white'
                              }`}
                            />
                          </div>
                          <div>
                            <label className="block text-slate-600 mb-1">استدراك</label>
                            <input
                              type="number"
                              min={0}
                              readOnly={hasNamed}
                              title={hasNamed ? 'محسوب تلقائياً من لائحة المتغيبين بالأسماء' : undefined}
                              value={hasNamed ? absSummary.makeup : (xRec.makeupCount ?? '')}
                              onChange={(e) =>
                                updateEvField(cls.id, evalSpec.id, {
                                  makeupCount: e.target.value === '' ? '' : Number(e.target.value),
                                })
                              }
                              className={`w-full font-mono-num border border-slate-300 rounded px-2 py-1 ${
                                hasNamed ? 'bg-slate-100/70 text-slate-700' : 'bg-white'
                              }`}
                            />
                          </div>
                        </div>

                        {/* Named Absent Students Tracking */}
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                              <UserX className="w-3.5 h-3.5 text-teal-800" />
                              لائحة المتغيبين بالأسماء ({absSummary.named.length})
                            </span>
                            {hasNamed && (
                              <span className="text-2xs text-teal-800">
                                الأعداد متزامنة تلقائياً
                              </span>
                            )}
                          </div>

                          {remainingStudents.length > 0 && (
                            <div className="flex items-center gap-1.5">
                              <select
                                value={selectedStudentId}
                                onChange={(e) =>
                                  setAbsentPickerByClass((prev) => ({
                                    ...prev,
                                    [cls.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-0 border border-slate-300 rounded px-2 py-1 bg-white text-xs"
                              >
                                {remainingStudents.map((s) => {
                                  const noGrade =
                                    s.grades[evalSpec.id] === '' ||
                                    s.grades[evalSpec.id] === undefined;
                                  return (
                                    <option key={s.id} value={s.id}>
                                      {s.fullName}
                                      {s.massarCode ? ` (${s.massarCode})` : ''}
                                      {noGrade ? ' — (بلا نقطة)' : ''}
                                    </option>
                                  );
                                })}
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  const picked = remainingStudents.find(
                                    (s) => s.id === selectedStudentId
                                  );
                                  if (!picked) return;
                                  updateClassAbsentStudents(cls.id, [
                                    ...absSummary.named,
                                    {
                                      studentId: picked.id,
                                      fullName: picked.fullName,
                                      massarCode: picked.massarCode || undefined,
                                      justified: true,
                                      makeupDone: false,
                                    },
                                  ]);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-800 text-white rounded font-semibold hover:bg-teal-900 whitespace-nowrap"
                              >
                                <Plus className="w-3 h-3" />
                                إضافة
                              </button>
                            </div>
                          )}

                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={manualName}
                              onChange={(e) =>
                                setManualAbsentByClass((prev) => ({
                                  ...prev,
                                  [cls.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && manualName.trim()) {
                                  e.preventDefault();
                                  updateClassAbsentStudents(cls.id, [
                                    ...absSummary.named,
                                    {
                                      studentId: makeUid('AB'),
                                      fullName: manualName.trim(),
                                      justified: true,
                                      makeupDone: false,
                                    },
                                  ]);
                                  setManualAbsentByClass((prev) => ({ ...prev, [cls.id]: '' }));
                                }
                              }}
                              placeholder={
                                classStudents.length > 0
                                  ? 'أو أضف اسماً يدوياً...'
                                  : 'أدخل اسم التلميذ(ة) المتغيب(ة)...'
                              }
                              className="flex-1 min-w-0 border border-slate-200 rounded px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              disabled={!manualName.trim()}
                              onClick={() => {
                                if (!manualName.trim()) return;
                                updateClassAbsentStudents(cls.id, [
                                  ...absSummary.named,
                                  {
                                    studentId: makeUid('AB'),
                                    fullName: manualName.trim(),
                                    justified: true,
                                    makeupDone: false,
                                  },
                                ]);
                                setManualAbsentByClass((prev) => ({ ...prev, [cls.id]: '' }));
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 bg-slate-50 text-slate-800 rounded font-semibold hover:bg-slate-100 disabled:opacity-45"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {absSummary.named.length > 0 && (
                            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-1">
                              {absSummary.named.map((ab) => {
                                const rosterMatch = classStudents.find(
                                  (s) => s.id === ab.studentId
                                );
                                const currentGrade = rosterMatch?.grades[evalSpec.id];
                                const hasZeroAlready = currentGrade === 0;
                                return (
                                  <div
                                    key={ab.studentId}
                                    className="py-1.5 flex flex-wrap items-center justify-between gap-2 text-2xs"
                                  >
                                    <div className="min-w-0">
                                      <span className="font-semibold text-slate-900">
                                        {ab.fullName}
                                      </span>
                                      {ab.massarCode && (
                                        <span className="text-slate-500 mr-1 ltr-inline font-mono-num">
                                          ({ab.massarCode})
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateClassAbsentStudents(
                                            cls.id,
                                            absSummary.named.map((x) =>
                                              x.studentId === ab.studentId
                                                ? { ...x, justified: !x.justified }
                                                : x
                                            )
                                          )
                                        }
                                        className={`px-2 py-0.5 rounded font-semibold border ${
                                          ab.justified
                                            ? 'bg-amber-50 text-amber-900 border-amber-300'
                                            : 'bg-red-50 text-red-900 border-red-300'
                                        }`}
                                      >
                                        {ab.justified ? 'بمبرر' : 'بدون مبرر (0)'}
                                      </button>

                                      {ab.justified ? (
                                        <>
                                          <label className="inline-flex items-center gap-1 cursor-pointer select-none text-slate-700">
                                            <input
                                              type="checkbox"
                                              checked={Boolean(ab.makeupDone)}
                                              onChange={(e) =>
                                                updateClassAbsentStudents(
                                                  cls.id,
                                                  absSummary.named.map((x) =>
                                                    x.studentId === ab.studentId
                                                      ? { ...x, makeupDone: e.target.checked }
                                                      : x
                                                  )
                                                )
                                              }
                                              className="accent-teal-800"
                                            />
                                            <span>استدراك</span>
                                          </label>
                                          {ab.makeupDone && (() => {
                                            const makeupKey = `makeup|${cls.id}|${evalSpec.id}|${ab.studentId}`;
                                            const blockedMakeup = secondaryBlocked[makeupKey];
                                            const savedMakeupConflict = ab.makeupDate
                                              ? getHolidayConflict(state, ab.makeupDate)
                                              : null;
                                            const savedMakeupNext = savedMakeupConflict
                                              ? resolveNextValidSecondaryDate(ab.makeupDate!, cls.id)
                                              : null;
                                            const applyMakeupDate = (validDate: string) =>
                                              updateClassAbsentStudents(
                                                cls.id,
                                                absSummary.named.map((x) =>
                                                  x.studentId === ab.studentId
                                                    ? { ...x, makeupDate: validDate }
                                                    : x
                                                )
                                              );
                                            return (
                                              <div className="flex flex-wrap items-center gap-1">
                                                <input
                                                  type="date"
                                                  value={ab.makeupDate || ''}
                                                  onChange={(e) =>
                                                    handleSecondaryDateChange(
                                                      makeupKey,
                                                      e.target.value,
                                                      cls.id,
                                                      applyMakeupDate
                                                    )
                                                  }
                                                  className={`ltr-inline font-mono-num border rounded px-1 py-0.5 text-2xs ${
                                                    blockedMakeup || savedMakeupConflict
                                                      ? 'border-red-400 bg-red-50/60'
                                                      : 'border-slate-200'
                                                  }`}
                                                />
                                                {blockedMakeup && (
                                                  <span className="no-print print:hidden inline-flex items-center gap-1 text-2xs text-red-800 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
                                                    <span>{blockedMakeup.message}</span>
                                                    {blockedMakeup.nextDate && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          handleSecondaryDateChange(
                                                            makeupKey,
                                                            blockedMakeup.nextDate!,
                                                            cls.id,
                                                            applyMakeupDate
                                                          )
                                                        }
                                                        className="px-1.5 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                                                      >
                                                        {blockedMakeup.nextLabel}
                                                      </button>
                                                    )}
                                                  </span>
                                                )}
                                                {!blockedMakeup && savedMakeupConflict && (
                                                  <span className="no-print print:hidden inline-flex items-center gap-1 text-2xs text-red-800 bg-red-50 border border-red-200 rounded px-1.5 py-0.5">
                                                    <span>يصادف {savedMakeupConflict.label}</span>
                                                    {savedMakeupNext && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          applyMakeupDate(savedMakeupNext.date)
                                                        }
                                                        className="px-1.5 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                                                      >
                                                        ترحيل ({savedMakeupNext.label})
                                                      </button>
                                                    )}
                                                  </span>
                                                )}
                                              </div>
                                            );
                                          })()}
                                        </>
                                      ) : (
                                        rosterMatch && (
                                          hasZeroAlready ? (
                                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono-num">
                                              0/20 ✓
                                            </span>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                applyZeroGradeForUnjustified(cls.id, ab)
                                              }
                                              className="px-2 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800"
                                            >
                                              تطبيق 0/20
                                            </button>
                                          )
                                        )
                                      )}

                                      <button
                                        type="button"
                                        title="حذف من لائحة المتغيبين"
                                        onClick={() =>
                                          updateClassAbsentStudents(
                                            cls.id,
                                            absSummary.named.filter(
                                              (x) => x.studentId !== ab.studentId
                                            )
                                          )
                                        }
                                        className="p-0.5 text-slate-400 hover:text-red-600"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })() : (
                    <div className="text-xs">
                      <label className="block text-slate-600 mb-1">
                        عدد غير المسلِّمين للفرض المنزلي
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={xRec.dmNotSubmitted ?? ''}
                        onChange={(e) =>
                          updateEvField(cls.id, evalSpec.id, {
                            dmNotSubmitted:
                              e.target.value === '' ? '' : Number(e.target.value),
                          })
                        }
                        className="w-32 font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                      />
                    </div>
                  )}

                  {/* Raw Grades Fallback Input (only needed if not entered in Massar Students tab) */}
                  {st?.source !== 'students' && (
                    <div className="text-xs">
                      <label className="block text-slate-600 mb-1">
                        لصق النقط سريعا (أو أدخلها مرتبطة بأسماء التلاميذ في تبويب «مسار»)
                      </label>
                      <textarea
                        rows={2}
                        value={xRec.notes || ''}
                        onChange={(e) =>
                          updateEvField(cls.id, evalSpec.id, { notes: e.target.value })
                        }
                        placeholder="مثال: 14.5 12 08.5 16 11 09.25..."
                        className="w-full ltr-inline font-mono-num border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                      />
                    </div>
                  )}

                  {/* Stats Summary Table */}
                  {st ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-5 gap-1 text-center bg-white border border-slate-200 rounded-lg p-2 text-xs tabular-nums">
                        <div>
                          <div className="text-2xs text-slate-500">الحاضرون</div>
                          <div className="font-bold text-slate-900">{st.n}</div>
                        </div>
                        <div>
                          <div className="text-2xs text-slate-500">أعلى</div>
                          <div className="font-bold text-emerald-700">{st.max}</div>
                        </div>
                        <div>
                          <div className="text-2xs text-slate-500">أدنى</div>
                          <div className="font-bold text-red-700">{st.min}</div>
                        </div>
                        <div>
                          <div className="text-2xs text-slate-500">المعدل</div>
                          <div className="font-bold text-teal-900">{st.moy.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-2xs text-slate-500">النجاح</div>
                          <div className="font-bold text-sky-800">{st.succ.toFixed(1)}%</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-2xs tabular-nums">
                        {BIN_LABELS.map((b, bi) => (
                          <div
                            key={b}
                            className="bg-white border border-slate-200 rounded py-1 px-0.5"
                          >
                            <div className="text-slate-500 ltr-inline">{b}</div>
                            <div className="font-bold text-slate-900">{st.bins[bi]}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      لم تُدخل نقط هذا الفرض بعد.
                    </p>
                  )}

                  <div className="text-xs">
                    <label className="block text-slate-600 mb-1">
                      قرارات التعديل البيداغوجي وملاحظات القسم
                    </label>
                    <textarea
                      rows={2}
                      value={xRec.remarks || ''}
                      onChange={(e) =>
                        updateEvField(cls.id, evalSpec.id, { remarks: e.target.value })
                      }
                      placeholder="خلاصة الأداء وتاريخ حصة الدعم..."
                      className="w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Grade Distribution Chart */}
        {hasAnyStats && (
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <h3 className="text-sm font-bold text-teal-900">
              التوزيع المبياني للنقط حسب الفئات السبع ({evalSpec.id})
            </h3>
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bracket" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  {state.config.classes.map((cls, idx) => (
                    <Bar
                      key={cls.id}
                      dataKey={cls.nom}
                      fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      radius={[4, 4, 0, 0]}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Exercise-by-exercise Diagnostic & Remediation Plan (DS) */}
        {evalSpec.type === 'DS' && (
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-teal-900">
                3. تشخيص التعثرات تمرينا بتمرين وخطة الدعم والمعالجة
              </h3>
              {(() => {
                const remKey = `remediation|${evalSpec.id}`;
                const blockedRem = secondaryBlocked[remKey];
                const savedRemConflict = sharedMeta.remediationDate
                  ? getHolidayConflict(state, sharedMeta.remediationDate)
                  : null;
                const savedRemNext = savedRemConflict
                  ? resolveNextValidSecondaryDate(sharedMeta.remediationDate!, null)
                  : null;
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs">
                      <label className="text-slate-600">تاريخ حصة الدعم:</label>
                      <input
                        type="date"
                        value={sharedMeta.remediationDate || ''}
                        onChange={(e) =>
                          handleSecondaryDateChange(
                            remKey,
                            e.target.value,
                            null,
                            (validDate) => updateSharedSpec({ remediationDate: validDate })
                          )
                        }
                        className={`ltr-inline font-mono-num border rounded px-2 py-1 ${
                          blockedRem || savedRemConflict
                            ? 'border-red-400 bg-red-50/50'
                            : 'border-slate-300'
                        }`}
                      />
                    </div>
                    {blockedRem && (
                      <div
                        role="alert"
                        className="no-print print:hidden rounded border border-red-300 bg-red-50 px-2.5 py-1.5 text-2xs text-red-900 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span>{blockedRem.message}</span>
                        {blockedRem.nextDate && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSecondaryDateChange(
                                remKey,
                                blockedRem.nextDate!,
                                null,
                                (validDate) => updateSharedSpec({ remediationDate: validDate })
                              )
                            }
                            className="px-2 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                          >
                            ضبط إلى {blockedRem.nextLabel}
                          </button>
                        )}
                      </div>
                    )}
                    {!blockedRem && savedRemConflict && (
                      <div
                        role="alert"
                        className="no-print print:hidden rounded border border-red-300 bg-red-50 px-2.5 py-1.5 text-2xs text-red-900 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span>
                          تاريخ حصة الدعم المحفوظ يصادف:{' '}
                          <strong>{savedRemConflict.label}</strong>
                        </span>
                        {savedRemNext && (
                          <button
                            type="button"
                            onClick={() =>
                              updateSharedSpec({ remediationDate: savedRemNext.date })
                            }
                            className="px-2 py-0.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 whitespace-nowrap"
                          >
                            ترحيل إلى {savedRemNext.label}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-50 text-slate-600">
                    <th className="py-2 px-3 border border-slate-200 w-24 text-center">
                      التمرين
                    </th>
                    <th className="py-2 px-3 border border-slate-200 text-right">
                      الصعوبات والأخطاء الشائعة المرصودة
                    </th>
                    <th className="py-2 px-3 border border-slate-200 text-right">
                      أنشطة الدعم والمعالجة المقترحة
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((ex, idx) => (
                    <tr key={ex.ex}>
                      <td className="py-2 px-3 border border-slate-200 text-center font-bold text-slate-800">
                        التمرين {ex.ex}
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <input
                          type="text"
                          value={ex.difficulties}
                          onChange={(e) =>
                            updateExercise(idx, 'difficulties', e.target.value)
                          }
                          placeholder="مثال: أخطاء في إشارة المشتقة أو عدم التحقق من شروط T.V.I..."
                          className="w-full border border-slate-200 rounded px-2 py-1.5"
                        />
                      </td>
                      <td className="p-1.5 border border-slate-200">
                        <input
                          type="text"
                          value={ex.remediation}
                          onChange={(e) =>
                            updateExercise(idx, 'remediation', e.target.value)
                          }
                          placeholder="مثال: سلسلة تمارين متدرجة + دعم موجه لفئة المتعثرين..."
                          className="w-full border border-slate-200 rounded px-2 py-1.5"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Paper Preview Modal */}
      {previewPaperModal && sharedMeta.subjectPaper && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة موضوع ${evalSpec.id}`}
          onClick={() => setPreviewPaperModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
              <div className="text-xs font-bold text-slate-900">
                معاينة مرفق {evalSpec.id} —{' '}
                <span className="ltr-inline font-normal text-slate-600">
                  {sharedMeta.subjectPaper.fileName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPaperModal(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4 bg-slate-100">
              {sharedMeta.subjectPaper.pages.map((src, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-300 rounded shadow-xs p-2"
                >
                  <div className="text-2xs font-semibold text-slate-500 mb-1.5">
                    الصفحة {idx + 1} من {sharedMeta.subjectPaper!.pages.length}
                  </div>
                  <img
                    src={src}
                    alt={`صفحة ${idx + 1}`}
                    className="w-full h-auto block"
                  />
                </div>
              ))}
              {sharedMeta.subjectPaper.textContent && (
                <div className="bg-white border border-slate-300 rounded p-4 text-xs whitespace-pre-line leading-relaxed">
                  <MathText text={sharedMeta.subjectPaper.textContent} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {showScheduleModal && onPrintDsSchedule && (
        <DsScheduleModal
          state={state}
          curriculum={curriculum}
          langMode={langMode}
          onClose={() => setShowScheduleModal(false)}
          onPrintDsSchedule={onPrintDsSchedule}
          onToast={onToast}
          paletteScopeClassName={paletteScopeClassName}
        />
      )}
    </div>
  );
};
