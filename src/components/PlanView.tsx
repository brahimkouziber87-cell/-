import {
  CalendarDays,
  Eye,
  FileSpreadsheet,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { getEventName, type BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import {
  formatDateFR,
  formatHoursLabel,
  suggestedEvalDate,
  weekRangeLabel,
} from '../utils/schedule';
import {
  buildPeriodicPlanSlices,
  PeriodicPlanPrintDocument,
  type PeriodicPlanPrintPayload,
  type PeriodicPlanSemesterScope,
} from './PeriodicPlanPrintDocument';
import type {
  PrintOptions,
  PrintOrientation,
  PrintPageFrame,
  PrintTableStyle,
} from './PrintDocument';

interface PlanViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode: LangMode;
  printOptions: PrintOptions;
  onPrintPeriodicPlan: (payload: PeriodicPlanPrintPayload) => void;
  onOpenToday?: () => void;
  onOpenBook?: () => void;
}

const FRAME_LABELS: Array<[PrintPageFrame, string]> = [
  ['none', 'بدون إطار'],
  ['single', 'إطار بسيط'],
  ['double', 'إطار مزدوج'],
  ['academic', 'إطار أكاديمي'],
  ['moroccan', 'إطار مغربي'],
];

const TABLE_STYLE_LABELS: Array<[PrintTableStyle, string]> = [
  ['editorial', 'أنيق (Editorial)'],
  ['classic_grid', 'شبكي رسمي'],
  ['booktabs', 'أكاديمي (Booktabs)'],
];

export const PlanView: React.FC<PlanViewProps> = ({
  state,
  curriculum,
  langMode,
  printOptions,
  onPrintPeriodicPlan,
  onOpenToday,
  onOpenBook,
}) => {
  const lv = curriculum.level;
  const hasSplitSemesters =
    Boolean(lv.annual) &&
    typeof lv.s2StartWeek === 'number' &&
    lv.s2StartWeek > 1 &&
    lv.s2StartWeek <= lv.weeks.length;

  const [viewMode, setViewMode] = useState<'table' | 'preview'>('table');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [semesterScope, setSemesterScope] = useState<PeriodicPlanSemesterScope>('all');
  const [docLangMode, setDocLangMode] = useState<LangMode>(langMode);
  const [orientation, setOrientation] = useState<PrintOrientation>(() =>
    state.config.classes.length >= 3 ? 'landscape' : 'portrait'
  );
  const [tableStyle, setTableStyle] = useState<PrintTableStyle>(
    printOptions.tableStyle ?? 'editorial'
  );
  const [pageFrame, setPageFrame] = useState<PrintPageFrame>(
    printOptions.pageFrame ?? 'double'
  );
  const [showOfficialHeader, setShowOfficialHeader] = useState(true);
  const [showClassDates, setShowClassDates] = useState(true);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>(() =>
    state.config.classes.map((c) => c.id)
  );
  const [showChapterSummary, setShowChapterSummary] = useState(true);
  const [showEvalCalendar, setShowEvalCalendar] = useState(true);
  const [showHolidays, setShowHolidays] = useState(true);
  const [splitSemestersOnPrint, setSplitSemestersOnPrint] = useState(true);
  const [teacherNote, setTeacherNote] = useState('');
  const [previewZoom, setPreviewZoom] = useState<75 | 90 | 100>(90);

  // Sync language mode when user changes the global top-bar switcher
  useEffect(() => {
    setDocLangMode(langMode);
  }, [langMode]);

  // Keep selected classes in sync when level or class list changes
  const allClassIdsKey = state.config.classes.map((c) => c.id).join(',');
  useEffect(() => {
    setSelectedClassIds(state.config.classes.map((c) => c.id));
  }, [allClassIdsKey]);

  // Reset semester scope if switching to a non-annual level
  useEffect(() => {
    if (!hasSplitSemesters && semesterScope !== 'all') {
      setSemesterScope('all');
    }
  }, [hasSplitSemesters, semesterScope]);

  const effectiveScope: PeriodicPlanSemesterScope = hasSplitSemesters ? semesterScope : 'all';

  const { slices } = useMemo(
    () => buildPeriodicPlanSlices(curriculum, effectiveScope),
    [curriculum, effectiveScope]
  );

  const displayedClasses = useMemo(
    () =>
      showClassDates
        ? state.config.classes.filter((cls) => selectedClassIds.includes(cls.id))
        : [],
    [showClassDates, state.config.classes, selectedClassIds]
  );

  // Compute scope-aware hours and chapter/eval filters for the interactive tables
  const scopeStats = useMemo(() => {
    const flatWeeks = slices.flatMap((s) => s.weeks);
    const chapterSet = new Set<string>();
    const eventSet = new Set<string>();
    let lessonH = 0;
    let reviewH = 0;
    let evalH = 0;

    flatWeeks.forEach((wk) => {
      wk.forEach(([k, rawH]) => {
        const h = Number(rawH) || 0;
        if (k === 'RV') {
          reviewH += h;
        } else if (k.startsWith('L')) {
          chapterSet.add(k);
          lessonH += h;
        } else {
          eventSet.add(k);
          evalH += h;
        }
      });
    });

    const chapters =
      effectiveScope === 'all' || !hasSplitSemesters
        ? curriculum.chapters
        : curriculum.chapters.filter((ch) => chapterSet.has(ch.id));

    const evals =
      effectiveScope === 'all' || !hasSplitSemesters
        ? lv.evals
        : lv.evals.filter(
            (ev) =>
              eventSet.has(ev.g) ||
              eventSet.has(ev.c) ||
              (effectiveScope === 's1' ? ev.semester === 1 : ev.semester === 2)
          );

    return {
      weeksCount: flatWeeks.length,
      lessonH,
      reviewH,
      evalH,
      totalH: lessonH + reviewH + evalH,
      chapters,
      chaptersTotalH: chapters.reduce((acc, ch) => acc + (Number(ch.h) || 0), 0),
      evals,
    };
  }, [slices, effectiveScope, hasSplitSemesters, curriculum.chapters, lv.evals]);

  const printPayload: PeriodicPlanPrintPayload = {
    semesterScope: effectiveScope,
    langMode: docLangMode,
    orientation,
    tableStyle,
    pageFrame,
    showOfficialHeader,
    showClassDates,
    selectedClassIds,
    showChapterSummary,
    showEvalCalendar,
    showHolidays,
    splitSemestersOnPrint,
    teacherNote,
  };

  const toggleClassId = (id: string) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const findWeekNumberForKey = (evKey: string): number | null => {
    const idx = lv.weeks.findIndex((wk) => wk.some(([k]) => k === evKey));
    return idx >= 0 ? idx + 1 : null;
  };

  return (
    <div className="space-y-5">
      {/* Unified Header & Print Control Studio */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              التوزيع الدوري الرسمي والطباعة
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {lv.name} · {scopeStats.weeksCount} أسبوعاً × {lv.weeklyHours} س أسبوعياً ·{' '}
              {formatHoursLabel(scopeStats.lessonH)} س موارد
              {scopeStats.reviewH > 0 && ` + ${formatHoursLabel(scopeStats.reviewH)} س دعم ومراجعة`}
              {' '}+ {formatHoursLabel(scopeStats.evalH)} س تقويم ={' '}
              <strong className="text-slate-700">{formatHoursLabel(scopeStats.totalH)} س</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white text-teal-950 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                الجدول التفاعلي
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                  viewMode === 'preview'
                    ? 'bg-white text-teal-950 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                معاينة A4 للطباعة
              </button>
            </div>

            <button
              type="button"
              onClick={() => onPrintPeriodicPlan(printPayload)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-900 text-white text-xs font-semibold rounded-lg hover:bg-teal-950 transition-colors shadow-xs whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة التوزيع الدوري / PDF
            </button>
          </div>
        </div>

        {/* Core Print Format Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {hasSplitSemesters && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">نطاق الطباعة</label>
              <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-lg">
                {(
                  [
                    ['all', 'السنة'],
                    ['s1', 'الأسدس 1'],
                    ['s2', 'الأسدس 2'],
                  ] as Array<[PeriodicPlanSemesterScope, string]>
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSemesterScope(val)}
                    className={`py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                      semesterScope === val
                        ? 'bg-white text-teal-950 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-600 mb-1">اتجاه الورقة (A4)</label>
            <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  ['portrait', 'عمودي'],
                  ['landscape', 'أفقي'],
                ] as Array<[PrintOrientation, string]>
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setOrientation(val)}
                  className={`py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                    orientation === val
                      ? 'bg-white text-teal-950 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="plan-frame-select" className="block font-semibold text-slate-600 mb-1">
              إطار الصفحة
            </label>
            <select
              id="plan-frame-select"
              value={pageFrame}
              onChange={(e) => setPageFrame(e.target.value as PrintPageFrame)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-medium"
            >
              {FRAME_LABELS.map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-style-select" className="block font-semibold text-slate-600 mb-1">
              نمط الجداول
            </label>
            <select
              id="plan-style-select"
              value={tableStyle}
              onChange={(e) => setTableStyle(e.target.value as PrintTableStyle)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-medium"
            >
              {TABLE_STYLE_LABELS.map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="plan-lang-select" className="block font-semibold text-slate-600 mb-1">
              لغة الوثيقة
            </label>
            <select
              id="plan-lang-select"
              value={docLangMode}
              onChange={(e) => setDocLangMode(e.target.value as LangMode)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 font-medium"
            >
              <option value="bilingual">ثنائي اللغة (AR / FR)</option>
              <option value="ar">العربية فقط</option>
              <option value="biof">الفرنسية (BIOF)</option>
            </select>
          </div>
        </div>

        {/* Toggleable Sections & Advanced Customization Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-700">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showOfficialHeader}
                onChange={(e) => setShowOfficialHeader(e.target.checked)}
                className="rounded border-slate-300 text-teal-800 focus:ring-teal-700"
              />
              <span>الترويسة الرسمية</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showClassDates}
                onChange={(e) => setShowClassDates(e.target.checked)}
                className="rounded border-slate-300 text-teal-800 focus:ring-teal-700"
              />
              <span>تواريخ الأقسام الفعلية</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showChapterSummary}
                onChange={(e) => setShowChapterSummary(e.target.checked)}
                className="rounded border-slate-300 text-teal-800 focus:ring-teal-700"
              />
              <span>الغلاف الزمني للدروس</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showEvalCalendar}
                onChange={(e) => setShowEvalCalendar(e.target.checked)}
                className="rounded border-slate-300 text-teal-800 focus:ring-teal-700"
              />
              <span>جدولة الفروض</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showHolidays}
                onChange={(e) => setShowHolidays(e.target.checked)}
                className="rounded border-slate-300 text-teal-800 focus:ring-teal-700"
              />
              <span>لائحة العطل</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1.5 text-teal-900 font-semibold hover:underline underline-offset-2 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {showAdvanced ? 'إخفاء التخصيص الإضافي' : 'الأقسام والملاحظات'}
          </button>
        </div>

        {/* Collapsible Extra Settings (Class picker, S1/S2 page break, Teacher note) */}
        {showAdvanced && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
            <div className="space-y-2">
              <div className="font-semibold text-slate-700">الأقسام المدرجة في أعمدة التواريخ:</div>
              <div className="flex flex-wrap gap-2">
                {state.config.classes.map((cls) => {
                  const checked = selectedClassIds.includes(cls.id);
                  return (
                    <label
                      key={cls.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border cursor-pointer select-none transition-colors ${
                        checked
                          ? 'bg-teal-50 border-teal-300 text-teal-950 font-semibold'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!showClassDates}
                        onChange={() => toggleClassId(cls.id)}
                        className="rounded border-slate-300 text-teal-800"
                      />
                      <span className="ltr-inline font-mono-num">{cls.nom}</span>
                    </label>
                  );
                })}
              </div>
              {hasSplitSemesters && effectiveScope === 'all' && (
                <label className="inline-flex items-center gap-1.5 pt-1 text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={splitSemestersOnPrint}
                    onChange={(e) => setSplitSemestersOnPrint(e.target.checked)}
                    className="rounded border-slate-300 text-teal-800"
                  />
                  <span>فصل الأسدس الثاني في صفحة مستقلة عند الطباعة</span>
                </label>
              )}
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="plan-teacher-note" className="block font-semibold text-slate-700 mb-1">
                ملاحظة بيداغوجية أو مرجع المذكرة (تظهر أسفل الوثيقة المطبوعة — اختياري):
              </label>
              <input
                id="plan-teacher-note"
                type="text"
                value={teacherNote}
                onChange={(e) => setTeacherNote(e.target.value)}
                placeholder="مثال: توزيع مكيّف وفق التوجيهات التربوية الرسمية والمذكرة 142-08 المنظمة للمراقبة المستمرة..."
                className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-900"
              />
            </div>
          </div>
        )}
      </div>

      {/* Live A4 Preview Mode */}
      {viewMode === 'preview' ? (
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <CalendarDays className="w-4 h-4 text-teal-800" />
              <span>
                معاينة مطابقة لورقة الطباعة (
                <strong className="text-slate-900">
                  {orientation === 'landscape' ? 'A4 أفقي' : 'A4 عمودي'}
                </strong>
                {' · '}
                {FRAME_LABELS.find(([k]) => k === pageFrame)?.[1]})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">التكبير:</span>
              <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
                {([75, 90, 100] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setPreviewZoom(z)}
                    className={`px-2 py-1 rounded-md font-mono-num transition-colors ${
                      previewZoom === z
                        ? 'bg-white text-teal-950 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {z}%
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onPrintPeriodicPlan(printPayload)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-900 text-white font-semibold rounded-lg hover:bg-teal-950 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                طباعة الآن
              </button>
            </div>
          </div>

          <PeriodicPlanPrintDocument
            payload={printPayload}
            state={state}
            curriculum={curriculum}
            printOptions={printOptions}
            previewZoom={previewZoom}
            isPreview
          />
        </div>
      ) : (
        /* Interactive Table Mode */
        <div className="space-y-5">
          {/* Concise KPI Summary Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-slate-500">الأسابيع المبرمجة</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5 font-mono-num tabular-nums">
                {scopeStats.weeksCount}{' '}
                <span className="text-xs font-normal text-slate-500">
                  أسبوعاً ({lv.weeklyHours} س/أسبوع)
                </span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-slate-500">إرساء الموارد</div>
              <div className="text-lg font-bold text-teal-900 mt-0.5 font-mono-num tabular-nums">
                {formatHoursLabel(scopeStats.lessonH)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  س ({scopeStats.chapters.length} دروس)
                </span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-slate-500">التقويم والدعم</div>
              <div className="text-lg font-bold text-amber-800 mt-0.5 font-mono-num tabular-nums">
                {formatHoursLabel(scopeStats.evalH + scopeStats.reviewH)}{' '}
                <span className="text-xs font-normal text-slate-500">
                  س ({scopeStats.evals.filter((e) => e.type === 'DS').length} ف.م)
                </span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="text-[11px] font-medium text-slate-500">الغلاف الإجمالي</div>
              <div className="text-lg font-bold text-slate-900 mt-0.5 font-mono-num tabular-nums">
                {formatHoursLabel(scopeStats.totalH)}{' '}
                <span className="text-xs font-normal text-slate-500">ساعة فعلية</span>
              </div>
            </div>
          </div>

          {/* Weekly Pacing Tables (by Semester Slice) */}
          {slices.map((slice) => {
            const sliceLessonH = slice.weeks.reduce(
              (acc, wk) =>
                acc +
                wk
                  .filter(([k]) => k.startsWith('L') || k === 'RV')
                  .reduce((a, [, h]) => a + (Number(h) || 0), 0),
              0
            );
            const sliceEvalH = slice.weeks.reduce(
              (acc, wk) =>
                acc +
                wk
                  .filter(([k]) => !k.startsWith('L') && k !== 'RV')
                  .reduce((a, [, h]) => a + (Number(h) || 0), 0),
              0
            );

            return (
              <div
                key={slice.key}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      التوزيع الدوري الأسبوعي — {slice.labelAR}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {slice.weeks.length} أسبوعاً · {formatHoursLabel(sliceLessonH)} س دروس ودعم +{' '}
                      {formatHoursLabel(sliceEvalH)} س تقويم ={' '}
                      {formatHoursLabel(sliceLessonH + sliceEvalH)} س
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-teal-900 text-white">
                        <th className="py-2.5 px-3 text-center w-16">الأسبوع</th>
                        <th className="py-2.5 px-3 text-right">المضمون الدراسي</th>
                        <th className="py-2.5 px-3 text-center w-20">الساعات</th>
                        <th className="py-2.5 px-3 text-right">محطات التقويم</th>
                        {displayedClasses.map((cls) => (
                          <th
                            key={cls.id}
                            className="py-2.5 px-3 text-center ltr-inline min-w-[136px]"
                          >
                            {cls.nom}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {slice.weeks.map((wk, localIdx) => {
                        const wi = slice.startIdx + localIdx;
                        const lessons = wk.filter(([k]) => k.startsWith('L') || k === 'RV');
                        const evals = wk.filter(([k]) => !k.startsWith('L') && k !== 'RV');
                        const hasDS = evals.some(
                          ([k]) => k.startsWith('DS') && !k.endsWith('c')
                        );
                        return (
                          <tr
                            key={wi}
                            className={
                              hasDS
                                ? 'bg-amber-50/45 hover:bg-amber-50/80'
                                : 'hover:bg-slate-50/70'
                            }
                          >
                            <td className="py-2.5 px-3 text-center font-mono-num font-bold text-slate-800">
                              أ{wi + 1}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-900">
                              {lessons.length > 0 ? (
                                <div className="space-y-0.5">
                                  {lessons.map(([k, h], i) => {
                                    if (k === 'RV') {
                                      return (
                                        <div key={`${k}-${i}`} className="text-teal-900">
                                          {docLangMode === 'biof'
                                            ? 'Révision et soutien'
                                            : 'مراجعة ودعم وتثبيت'}
                                          {lessons.length > 1 && (
                                            <span className="text-slate-500 font-mono-num mr-1">
                                              ({formatHoursLabel(h)} س)
                                            </span>
                                          )}
                                        </div>
                                      );
                                    }
                                    const ch = curriculum.chapterMap[k];
                                    if (!ch) return null;
                                    return (
                                      <div key={`${k}-${i}`} className="flex flex-wrap items-center gap-1">
                                        {onOpenToday ? (
                                          <button
                                            type="button"
                                            onClick={onOpenToday}
                                            title="الانتقال لتدوين هذا الدرس في حصة اليوم"
                                            className="text-right hover:text-teal-800 hover:underline transition-colors"
                                          >
                                            <span className="font-bold text-teal-900 ml-1">
                                              د{ch.n}:
                                            </span>
                                            {docLangMode === 'biof' ? ch.fr : ch.ar}
                                          </button>
                                        ) : (
                                          <>
                                            <span className="font-bold text-teal-900 ml-1">
                                              د{ch.n}:
                                            </span>
                                            {docLangMode === 'biof' ? ch.fr : ch.ar}
                                          </>
                                        )}
                                        {docLangMode === 'bilingual' && (
                                          <span className="ltr-inline text-[11px] text-slate-500 mr-1.5">
                                            — {ch.fr}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center font-mono-num text-slate-700 ltr-inline">
                              {lessons.map(([, h]) => formatHoursLabel(h)).join('+') || '—'}
                            </td>
                            <td
                              className={`py-2.5 px-3 ${
                                hasDS ? 'font-semibold text-amber-950' : 'text-amber-900'
                              }`}
                            >
                              {evals.length > 0
                                ? evals
                                    .map(
                                      ([k, h]) =>
                                        `${getEventName(lv, k, docLangMode === 'biof' ? 'fr' : 'ar')}${
                                          h ? ` (${formatHoursLabel(h)} س)` : ''
                                        }`
                                    )
                                    .join(' · ')
                                : '—'}
                            </td>
                            {displayedClasses.map((cls) => (
                              <td
                                key={cls.id}
                                className="py-2.5 px-3 text-center font-mono-num text-slate-600 ltr-inline"
                              >
                                {weekRangeLabel(state, cls.id, wi + 1)}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                      <tr className="bg-teal-50/70 font-bold text-teal-950">
                        <td className="py-2.5 px-3 text-center">المجموع</td>
                        <td className="py-2.5 px-3">
                          {slice.weeks.length} أسبوعاً ({slice.labelAR})
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono-num">
                          {formatHoursLabel(sliceLessonH + sliceEvalH)} س
                        </td>
                        <td className="py-2.5 px-3 tabular-nums">
                          دروس: {formatHoursLabel(sliceLessonH)} س · تقويم:{' '}
                          {formatHoursLabel(sliceEvalH)} س
                        </td>
                        {displayedClasses.map((cls) => (
                          <td key={cls.id} className="py-2.5 px-3 text-center text-slate-400">
                            —
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
                  تُحتسب التواريخ الفعلية تلقائياً انطلاقاً من بداية الأسبوع الأول مع تجاوز العطل الرسمية وأيام التغيب المسجلة.
                </div>
              </div>
            );
          })}

          {/* Chapter Hours Summary */}
          {showChapterSummary && scopeStats.chapters.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">الغلاف الزمني الرسمي لكل درس</h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {scopeStats.chapters.length} دروس · {formatHoursLabel(scopeStats.chaptersTotalH)} س
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3 text-center w-12">رقم</th>
                      <th className="py-2 px-3 text-right">عنوان الدرس</th>
                      <th className="py-2 px-3 text-left ltr-inline">Intitulé du chapitre</th>
                      <th className="py-2 px-3 text-center w-24">الغلاف الزمني</th>
                      <th className="py-2 px-3 text-center w-16">النسبة</th>
                      <th className="py-2 px-3 text-center w-24">الأسابيع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scopeStats.chapters.map((ch) => {
                      const share =
                        scopeStats.chaptersTotalH > 0
                          ? Math.round((100 * (Number(ch.h) || 0)) / scopeStats.chaptersTotalH)
                          : 0;
                      return (
                        <tr key={ch.id} className="hover:bg-slate-50/60">
                          <td className="py-2 px-3 text-center font-mono-num font-bold text-slate-700">
                            {ch.n}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900">
                            {onOpenBook ? (
                              <button
                                type="button"
                                onClick={onOpenBook}
                                title="فتح الدرس في الدفتر والبرنامج"
                                className="text-right hover:text-teal-800 hover:underline transition-colors"
                              >
                                {ch.ar}
                              </button>
                            ) : (
                              ch.ar
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-600 ltr-inline text-left">
                            {ch.fr}
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num font-semibold text-teal-800 ltr-inline">
                            {formatHoursLabel(ch.h)} h
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num text-slate-500">
                            {share}%
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num text-slate-600">
                            {ch.w}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-teal-50/60 font-bold text-teal-950">
                      <td className="py-2 px-3 text-center">—</td>
                      <td className="py-2 px-3">المجموع الإجمالي لإرساء الموارد</td>
                      <td className="py-2 px-3 ltr-inline text-left">
                        Total enveloppe des chapitres
                      </td>
                      <td className="py-2 px-3 text-center font-mono-num ltr-inline">
                        {formatHoursLabel(scopeStats.chaptersTotalH)} h
                      </td>
                      <td className="py-2 px-3 text-center font-mono-num">100%</td>
                      <td className="py-2 px-3 text-center font-mono-num">
                        {scopeStats.weeksCount} أسبوعاً
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Continuous Assessment Schedule */}
          {showEvalCalendar && scopeStats.evals.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  البرمجة الزمنية للفروض المحروسة والمنزلية
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {scopeStats.evals.filter((e) => e.type === 'DS').length} فروض محروسة ·{' '}
                  {scopeStats.evals.filter((e) => e.type === 'DM').length} فروض منزلية
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3 text-center w-16">الفرض</th>
                      <th className="py-2 px-3 text-right">الدروس المستهدفة</th>
                      <th className="py-2 px-3 text-center w-24">المدة</th>
                      <th className="py-2 px-3 text-center w-24">الأسبوع</th>
                      {displayedClasses.slice(0, 4).map((cls) => (
                        <th key={cls.id} className="py-2 px-3 text-center ltr-inline">
                          {cls.nom}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scopeStats.evals.map((ev) => {
                      const wkGive = findWeekNumberForKey(ev.g);
                      const wkCorr = findWeekNumberForKey(ev.c);
                      const dur =
                        ev.durationHours ?? (ev.type === 'DS' ? lv.dsDurationHours ?? 2 : 1);
                      return (
                        <tr
                          key={ev.id}
                          className={
                            ev.type === 'DS'
                              ? 'bg-amber-50/35 hover:bg-amber-50/60'
                              : 'hover:bg-slate-50/60'
                          }
                        >
                          <td className="py-2 px-3 text-center font-mono-num font-bold text-teal-900">
                            {ev.id}
                          </td>
                          <td className="py-2 px-3 text-slate-800">
                            {docLangMode === 'biof' ? ev.chFR : ev.ch}
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num text-slate-700">
                            {ev.type === 'DS'
                              ? `${formatHoursLabel(dur)} س`
                              : `تصحيح ${formatHoursLabel(dur)} س`}
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num text-slate-600">
                            {wkGive ? `أ${wkGive}` : '—'}
                            {wkCorr && wkCorr !== wkGive ? ` / أ${wkCorr}` : ''}
                          </td>
                          {displayedClasses.slice(0, 4).map((cls) => {
                            const logged = state.ev[`${cls.id}|${ev.g}`]?.date;
                            const sug = suggestedEvalDate(state, curriculum, cls.id, ev.g);
                            const dt = logged || sug;
                            return (
                              <td
                                key={cls.id}
                                className="py-2 px-3 text-center font-mono-num ltr-inline text-slate-600"
                              >
                                {dt ? formatDateFR(dt) : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
