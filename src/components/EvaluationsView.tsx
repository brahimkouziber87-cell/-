import {
  AlertTriangle,
  CalendarRange,
  CheckCircle2,
  Eye,
  FileText,
  FileUp,
  Plus,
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
import { importEvalPaperFiles } from '../utils/examImport';
import {
  BIN_LABELS,
  computeClassSlots,
  computeEvalAbsenceSummary,
  computeEvalStats,
  formatDateFR,
  getSharedEvalMeta,
  parseIsoDate,
  SHARED_EVAL_CLASS_KEY,
  suggestedEvalDate,
} from '../utils/schedule';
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

  const evalSpec =
    curriculum.level.evals.find((e) => e.id === selectedEvalId) ||
    curriculum.level.evals[0];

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
      if (days < 0) {
        deadlineByClass[cls.id] = { days, status: 'invalid' };
        deadlineWarnings.push(`${cls.nom}: تاريخ التصحيح/الإرجاع سابق لتاريخ الإنجاز`);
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
          {curriculum.level.evals.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedEvalId(ev.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                evalSpec.id === ev.id
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ev.type === 'DS' ? `محروس ${ev.n}` : `منزلي ${ev.n}`} ({ev.id})
            </button>
          ))}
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
              const sugG = suggestedEvalDate(
                state,
                curriculum,
                cls.id,
                evalSpec.g,
                slotsByClass[cls.id]
              );
              const sugC = suggestedEvalDate(
                state,
                curriculum,
                cls.id,
                evalSpec.c,
                slotsByClass[cls.id]
              );

              return (
                <div
                  key={cls.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/30"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-900 ltr-inline">{cls.nom}</span>
                    {st && (
                      <span className="text-xs text-teal-800 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {st.source === 'students'
                          ? 'محسوبة تلقائيا من لائحة مسار'
                          : 'محسوبة من النقط المدخلة'}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-slate-600 mb-1">
                        {evalSpec.type === 'DS' ? 'تاريخ الإنجاز' : 'تاريخ إعطاء الموضوع'}
                        {sugG && (
                          <span className="text-slate-500 mr-1 font-mono-num">
                            ({formatDateFR(sugG)})
                          </span>
                        )}
                      </label>
                      <input
                        type="date"
                        value={gRec.date || ''}
                        onChange={(e) =>
                          updateEvField(cls.id, evalSpec.g, { date: e.target.value })
                        }
                        className="w-full ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">
                        تاريخ التصحيح
                        {sugC && (
                          <span className="text-slate-500 mr-1 font-mono-num">
                            ({formatDateFR(sugC)})
                          </span>
                        )}
                      </label>
                      <input
                        type="date"
                        value={cRec.date || ''}
                        onChange={(e) =>
                          updateEvField(cls.id, evalSpec.c, { date: e.target.value })
                        }
                        className="w-full ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                      />
                    </div>

                    {evalSpec.type === 'DS' && (
                      <>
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
                                    : 'التاريخ سابق للإنجاز'}
                              </span>
                            )}
                          </div>
                          <input
                            type="date"
                            value={xRec.returnDate || ''}
                            onChange={(e) =>
                              updateEvField(cls.id, evalSpec.id, { returnDate: e.target.value })
                            }
                            className="w-full ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                          />
                        </div>
                      </>
                    )}
                  </div>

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
                                          {ab.makeupDone && (
                                            <input
                                              type="date"
                                              value={ab.makeupDate || ''}
                                              onChange={(e) =>
                                                updateClassAbsentStudents(
                                                  cls.id,
                                                  absSummary.named.map((x) =>
                                                    x.studentId === ab.studentId
                                                      ? { ...x, makeupDate: e.target.value }
                                                      : x
                                                  )
                                                )
                                              }
                                              className="ltr-inline font-mono-num border border-slate-200 rounded px-1 py-0.5 text-2xs"
                                            />
                                          )}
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
              <div className="flex items-center gap-2 text-xs">
                <label className="text-slate-600">تاريخ حصة الدعم:</label>
                <input
                  type="date"
                  value={sharedMeta.remediationDate || ''}
                  onChange={(e) =>
                    updateSharedSpec({ remediationDate: e.target.value })
                  }
                  className="ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1"
                />
              </div>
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
