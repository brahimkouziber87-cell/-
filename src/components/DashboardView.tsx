import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  HardDriveDownload,
  Layers,
  Printer,
  Radio,
  Settings,
  Sparkles,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import {
  computeProgressCurve,
  DAYS_AR,
  formatDateFR,
  formatHoursLabel,
  isoDate,
  parseIsoDate,
} from '../utils/schedule';
import {
  getLastBackupTimestamp,
  getUnifiedHomeSummary,
  type ApplyAssignedClassesResult,
} from '../utils/storage';
import { AssignedClassesPanel } from './AssignedClassesPanel';
import { MathText } from './MathText';
import type { UnifiedTimetablePrintPayload } from './UnifiedTimetablePrintDocument';

export type QuickWorkspaceTab =
  | 'today'
  | 'weekly'
  | 'book'
  | 'evals'
  | 'students'
  | 'preview'
  | 'inspection'
  | 'setup'
  | 'data';

interface DashboardViewProps {
  activeState: SemesterState;
  activeCurriculum: BuiltCurriculum;
  activeDate: string;
  langMode: LangMode;
  onChangeDate: (dateStr: string) => void;
  onSwitchToLevelClass: (levelKey: string, classId: string, targetDate?: string) => void;
  onOpenTab: (tab: QuickWorkspaceTab) => void;
  onOpenClassBook?: (levelKey: string, classId: string) => void;
  onOpenBackupTab: () => void;
  onApplyAssignedClasses?: (res: ApplyAssignedClassesResult) => void;
  onPrintUnifiedTimetable?: (payload: UnifiedTimetablePrintPayload) => void;
  onToast?: (msg: string) => void;
}

const LEVEL_BADGE_TONES = [
  'border-teal-200 bg-teal-50/70 text-teal-950',
  'border-sky-200 bg-sky-50/70 text-sky-950',
  'border-indigo-200 bg-indigo-50/70 text-indigo-950',
  'border-amber-200 bg-amber-50/70 text-amber-950',
  'border-emerald-200 bg-emerald-50/70 text-emerald-950',
  'border-rose-200 bg-rose-50/70 text-rose-950',
];

function shiftDateISO(dateStr: string, deltaDays: number): string {
  const d = parseIsoDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return isoDate(d);
}

/** يرجع أقرب تاريخ في الأسبوع الموافق لرقم اليوم (1=الاثنين..6=السبت) انطلاقاً من التاريخ المرجعي */
function dateForWeekdayInReferenceWeek(refDateStr: string, targetDayIndex: number): string {
  const d = parseIsoDate(refDateStr);
  const currentOffset = (d.getDay() + 6) % 7; // Mon=0..Sun=6
  const targetOffset = (targetDayIndex + 6) % 7;
  d.setDate(d.getDate() + (targetOffset - currentOffset));
  return isoDate(d);
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeState,
  activeCurriculum,
  activeDate,
  langMode,
  onChangeDate,
  onSwitchToLevelClass,
  onOpenTab,
  onOpenClassBook,
  onOpenBackupTab,
  onApplyAssignedClasses,
  onPrintUnifiedTimetable,
  onToast,
}) => {
  const [timetableView, setTimetableView] = useState<'week_grid' | 'summary_table'>('week_grid');
  const [showAssignedWizard, setShowAssignedWizard] = useState(false);
  const [curveClassId, setCurveClassId] = useState<string>('');

  const curveClass =
    activeState.config.classes.find((c) => c.id === curveClassId) || activeState.config.classes[0];
  const progressCurve = useMemo(
    () => (curveClass ? computeProgressCurve(activeState, activeCurriculum, curveClass.id) : []),
    [activeState, activeCurriculum, curveClass]
  );

  const todayIso = isoDate(new Date());
  const selectedDayIndex = parseIsoDate(activeDate).getDay();
  const selectedDayName = DAYS_AR[selectedDayIndex] || '';

  const homeSummary = useMemo(
    () => getUnifiedHomeSummary(activeDate, activeState, activeCurriculum),
    [activeDate, activeState, activeCurriculum]
  );

  const { classRows, weeklySlotsByDay, daySessions, conflicts } = homeSummary;

  // أقرب يوم لاحق فيه حصص في الجدول الأسبوعي (للحالة الفارغة)
  const nextScheduledDate = useMemo(() => {
    for (let d = 1; d <= 7; d++) {
      const iso = shiftDateISO(activeDate, d);
      if ((weeklySlotsByDay[parseIsoDate(iso).getDay()] || []).length > 0) return iso;
    }
    return null;
  }, [activeDate, weeklySlotsByDay]);
  const hasAnyProgress = classRows.some((r) => r.pct > 0);

  const levelToneMap = useMemo(() => {
    const map = new Map<string, string>();
    const uniqueLevels = Array.from(new Set(classRows.map((r) => r.levelKey)));
    uniqueLevels.forEach((lk, idx) => {
      map.set(lk, LEVEL_BADGE_TONES[idx % LEVEL_BADGE_TONES.length]);
    });
    return map;
  }, [classRows]);

  const summary = useMemo(() => {
    const avgPct = classRows.length
      ? Math.round(classRows.reduce((a, r) => a + r.pct, 0) / classRows.length)
      : 0;
    const totalLost = classRows.reduce((a, r) => a + r.lostHours, 0);
    const totalRemediation = classRows.reduce((a, r) => a + r.remediationHours, 0);
    const delayedCount = classRows.filter((r) => r.delayHours >= 2).length;
    const totalWeeklyHours = classRows.reduce((a, r) => a + r.weeklyHours, 0);
    const dayHoursTotal = daySessions.reduce((a, d) => a + d.session.durationHours, 0);
    const loggedSessionsCount = daySessions.filter((d) => d.loggedOnDateCount > 0).length;
    return {
      avgPct,
      totalLost,
      totalRemediation,
      delayedCount,
      totalWeeklyHours,
      dayHoursTotal,
      loggedSessionsCount,
    };
  }, [classRows, daySessions]);

  const backupStatus = useMemo(() => {
    const ts = getLastBackupTimestamp();
    if (!ts) {
      return { stale: true, label: 'لم يتم تصدير نسخة احتياطية JSON بعد (مفيدة للنقل بين الحاسوب والهاتف)' };
    }
    const ageDays = Math.floor((Date.now() - new Date(ts).getTime()) / (1000 * 60 * 60 * 24));
    const dateLabel = new Date(ts).toLocaleDateString('fr-FR');
    return {
      stale: ageDays >= 7,
      label:
        ageDays === 0
          ? `آخر نسخة احتياطية: اليوم (${dateLabel})`
          : `آخر نسخة احتياطية: منذ ${ageDays} يوم (${dateLabel})`,
    };
  }, []);

  const showArabic = langMode !== 'biof';
  const showFrench = langMode !== 'ar';

  return (
    <div className="space-y-5">
      {/* Fast Integrated Home Command Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 font-semibold text-teal-900 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded-md">
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>{selectedDayName}</span>
              <span className="ltr-inline font-mono-num">{formatDateFR(activeDate)}</span>
            </span>
            {activeDate !== todayIso && (
              <button
                type="button"
                onClick={() => onChangeDate(todayIso)}
                className="text-xs font-semibold text-teal-800 hover:underline"
              >
                العودة لليوم
              </button>
            )}
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">
              {classRows.length} أقسام · {formatHoursLabel(summary.totalWeeklyHours)}/أسبوع
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">
            محطة العمل اليومية والجدول الموحد
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date switcher */}
          <div className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-1 text-xs">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateISO(activeDate, -1))}
              title="اليوم السابق"
              aria-label="اليوم السابق"
              className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={activeDate}
              onChange={(e) => e.target.value && onChangeDate(e.target.value)}
              aria-label="تاريخ الحصص"
              className="bg-transparent text-xs font-mono-num font-semibold text-slate-800 px-1.5 focus:outline-none ltr-inline"
            />
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateISO(activeDate, 1))}
              title="اليوم الموالي"
              aria-label="اليوم الموالي"
              className="p-1 text-slate-600 hover:text-slate-900 hover:bg-white rounded transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenTab('today')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-teal-900 text-white text-xs font-semibold hover:bg-teal-950 transition-colors"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>تدوين حصة</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('weekly')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <CalendarRange className="w-3.5 h-3.5 text-sky-700" />
            <span>التقرير الأسبوعي</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTab('preview')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-teal-800" />
            <span>معاينة الدفتر</span>
          </button>

          {onApplyAssignedClasses && (
            <button
              type="button"
              onClick={() => setShowAssignedWizard((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                showAssignedWizard
                  ? 'border-teal-700 bg-teal-50 text-teal-950'
                  : 'border-teal-700/30 bg-teal-50/70 text-teal-900 hover:bg-teal-100/70'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-800" />
              <span>الأقسام المسندة (تعرف آلي)</span>
            </button>
          )}
        </div>
      </div>

      {showAssignedWizard && onApplyAssignedClasses && (
        <AssignedClassesPanel
          currentState={activeState}
          onApplied={(res) => {
            setShowAssignedWizard(false);
            onApplyAssignedClasses(res);
          }}
          onOpenClassBook={
            onOpenClassBook
              ? (lk, cid) => {
                  setShowAssignedWizard(false);
                  onOpenClassBook(lk, cid);
                }
              : undefined
          }
          onToast={(m) => onToast?.(m)}
          onClose={() => setShowAssignedWizard(false)}
        />
      )}

      {/* Today's Sessions Across ALL Levels */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-teal-800" />
            <h3 className="text-sm font-bold text-slate-900">
              حصص {selectedDayName} عبر جميع المستويات
            </h3>
            {daySessions.length > 0 && (
              <span className="text-xs text-slate-500 tabular-nums">
                ({daySessions.length} حصص · {formatHoursLabel(summary.dayHoursTotal)} · مسجلة{' '}
                {summary.loggedSessionsCount}/{daySessions.length})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenTab('setup')}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-teal-900"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>تعديل التوقيت</span>
          </button>
        </div>

        {daySessions.length === 0 ? (
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">
              لا حصص مبرمجة في هذا اليوم.
            </p>
            {nextScheduledDate && (
              <button
                type="button"
                onClick={() => onChangeDate(nextScheduledDate)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
              >
                <span>
                  أقرب يوم بحصص: {DAYS_AR[parseIsoDate(nextScheduledDate).getDay()]}{' '}
                  <span className="ltr-inline font-mono-num">{formatDateFR(nextScheduledDate)}</span>
                </span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4">
            {daySessions.map((item) => {
              const { session } = item;
              const isLive = session.status === 'live';
              const isLogged = item.loggedOnDateCount > 0;
              const toneClass =
                levelToneMap.get(item.levelKey) || LEVEL_BADGE_TONES[0];
              return (
                <div
                  key={`${item.levelKey}|${session.classId}|${session.startH}`}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    isLive
                      ? 'border-teal-500 bg-teal-50/40 ring-1 ring-teal-500/20'
                      : isLogged
                        ? 'border-emerald-200 bg-emerald-50/25'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-2xs font-bold px-2 py-0.5 rounded-md border truncate ${toneClass}`}
                        >
                          {item.levelShort}
                        </span>
                        <span className="text-sm font-bold text-slate-900 ltr-inline truncate">
                          {session.className}
                        </span>
                      </div>

                      <span className="ltr-inline font-mono-num text-xs font-bold text-slate-700 shrink-0">
                        {session.rangeLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-2xs">
                      {isLive && (
                        <span className="inline-flex items-center gap-1 font-bold text-teal-800">
                          <Radio className="w-3 h-3 animate-pulse" />
                          حصة جارية الآن
                        </span>
                      )}
                      {isLogged ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          تم التدوين ({item.loggedOnDateCount})
                        </span>
                      ) : (
                        <span className="text-slate-500">في انتظار التدوين</span>
                      )}
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums text-slate-600">
                        الإنجاز: <strong className="text-slate-900">{item.pct}%</strong>
                      </span>
                    </div>

                    <div className="bg-slate-50 border border-slate-100 rounded-lg p-2 space-y-0.5">
                      <div className="text-2xs font-semibold text-slate-400">
                        الفقرة الموالية المقترحة
                      </div>
                      {showArabic && (
                        <div className="text-xs font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                          <MathText text={item.nextItemAr} />
                        </div>
                      )}
                      {showFrench && (
                        <div
                          dir="ltr"
                          className={`text-left line-clamp-2 leading-relaxed ${
                            langMode === 'biof'
                              ? 'text-xs font-semibold text-slate-800'
                              : 'text-2xs text-slate-500'
                          }`}
                        >
                          <MathText text={item.nextItemFr} />
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSwitchToLevelClass(item.levelKey, session.classId, activeDate)
                    }
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      isLogged
                        ? 'border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-50'
                        : 'bg-teal-900 text-white hover:bg-teal-950'
                    }`}
                  >
                    <span>{isLogged ? 'تعديل / إضافة تدوين' : 'تدوين الحصة الآن'}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Unified Cross-Level Weekly Timetable */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-indigo-700" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                جدول الحصص الأسبوعي الموحد لكل المستويات
              </h3>
              <p className="text-2xs text-slate-500">
                انقر على أي حصة للانتقال الفوري إلى قسمها وتدوين الدرس
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onPrintUnifiedTimetable && (
              <button
                type="button"
                disabled={classRows.length === 0}
                onClick={() =>
                  onPrintUnifiedTimetable({
                    summary: homeSummary,
                    langMode,
                    generatedAt: isoDate(new Date()),
                  })
                }
                title="تصدير وطباعة جدول الحصص الأسبوعي الموحد بصيغة إدارية رسمية (A4 أفقي)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-900 text-white text-xs font-semibold hover:bg-teal-950 disabled:opacity-45 disabled:cursor-not-allowed shadow-xs transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة الجدول الرسمي (PDF)</span>
              </button>
            )}

            <div className="inline-flex bg-slate-200/70 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setTimetableView('week_grid')}
                className={`px-3 py-1 rounded-md transition-colors ${
                  timetableView === 'week_grid'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الشبكة الأسبوعية
              </button>
              <button
                type="button"
                onClick={() => setTimetableView('summary_table')}
                className={`px-3 py-1 rounded-md transition-colors ${
                  timetableView === 'summary_table'
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                تفاصيل الأقسام ({classRows.length})
              </button>
            </div>
          </div>
        </div>

        {conflicts.length > 0 && (
          <div className="mx-4 mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>تنبيه تداخل زمني:</strong> يوجد {conflicts.length} تعارض في التوقيت بين حصص الأقسام (مثلاً{' '}
                {conflicts[0].dayName}: {conflicts[0].a.className} {conflicts[0].a.rangeLabel} مع{' '}
                {conflicts[0].b.className} {conflicts[0].b.rangeLabel}).
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('setup')}
              className="font-semibold text-amber-900 underline hover:no-underline"
            >
              مراجعة الجداول
            </button>
          </div>
        )}

        {timetableView === 'week_grid' ? (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5, 6].map((dayNum) => {
              const slots = weeklySlotsByDay[dayNum] || [];
              const isSelectedDay = selectedDayIndex === dayNum;
              const targetDayDate = dateForWeekdayInReferenceWeek(activeDate, dayNum);
              const dayHours = slots.reduce((a, s) => a + s.durationHours, 0);

              return (
                <div
                  key={dayNum}
                  className={`rounded-xl border flex flex-col min-h-[160px] ${
                    isSelectedDay
                      ? 'border-teal-400 bg-teal-50/25'
                      : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div
                    className={`px-3 py-2 border-b flex items-center justify-between gap-1 ${
                      isSelectedDay
                        ? 'border-teal-200 bg-teal-50/80 text-teal-950'
                        : 'border-slate-200/80 bg-slate-100/70 text-slate-800'
                    }`}
                  >
                    <span className="text-xs font-bold">{DAYS_AR[dayNum]}</span>
                    <span className="text-2xs font-mono-num text-slate-500 tabular-nums">
                      {formatHoursLabel(dayHours)}
                    </span>
                  </div>

                  <div className="p-2 space-y-2 flex-1">
                    {slots.length === 0 ? (
                      <div className="h-full min-h-[96px] flex items-center justify-center text-2xs text-slate-400">
                        فراغ / لا حصص
                      </div>
                    ) : (
                      slots.map((slot) => {
                        const tone =
                          levelToneMap.get(slot.levelKey) || LEVEL_BADGE_TONES[0];
                        return (
                          <button
                            key={`${slot.levelKey}|${slot.classId}|${slot.startH}`}
                            type="button"
                            onClick={() =>
                              onSwitchToLevelClass(
                                slot.levelKey,
                                slot.classId,
                                targetDayDate
                              )
                            }
                            title={`${slot.levelShort} — ${slot.className} (${slot.rangeLabel})`}
                            className="w-full text-right rounded-lg border border-slate-200 bg-white hover:border-teal-500 hover:shadow-xs p-2 transition-all space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-2xs font-bold px-1.5 py-0.5 rounded border truncate ${tone}`}
                              >
                                {slot.levelShort}
                              </span>
                              <span className="ltr-inline font-mono-num text-2xs font-bold text-slate-700">
                                {slot.rangeLabel}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 text-xs">
                              <span className="font-bold text-slate-900 ltr-inline truncate">
                                {slot.className}
                              </span>
                              <span className="text-2xs font-semibold text-teal-800 tabular-nums">
                                {slot.pct}%
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">المستوى والقسم</th>
                  <th className="py-2.5 px-3 font-semibold">التلاميذ</th>
                  <th className="py-2.5 px-3 font-semibold">الإنجاز</th>
                  <th className="py-2.5 px-3 font-semibold">الفارق الدوري</th>
                  <th className="py-2.5 px-3 font-semibold">الضياع / الاستدراك</th>
                  <th className="py-2.5 px-3 font-semibold">الفقرة الموالية (AR / FR)</th>
                  <th className="py-2.5 px-3 font-semibold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classRows.map((r) => (
                  <tr key={`${r.levelKey}|${r.classId}`} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {r.levelShort} — <span className="ltr-inline">{r.className}</span>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums text-slate-600">{r.studentsCount}</td>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                      <span className="font-bold text-teal-900">{r.pct}%</span>{' '}
                      <span className="text-slate-500">
                        ({formatHoursLabel(r.hours)} / {formatHoursLabel(r.totalHours)})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                      {r.delayHours >= 2 ? (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                          متأخر {formatHoursLabel(r.delayHours)}
                        </span>
                      ) : r.delayHours <= -2 ? (
                        <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-semibold">
                          متقدم {formatHoursLabel(Math.abs(r.delayHours))}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold">
                          في الموعد
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums text-slate-600 whitespace-nowrap">
                      <div>
                        {formatHoursLabel(r.lostHours)} / {formatHoursLabel(r.remediationHours)}
                      </div>
                      {r.lostHours > r.remediationHours && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-2xs font-semibold">
                          متبقي {formatHoursLabel(r.lostHours - r.remediationHours)} للاستدراك
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 max-w-sm">
                      {showArabic && (
                        <div className="truncate font-medium">
                          <MathText text={r.nextItemAr} />
                        </div>
                      )}
                      {showFrench && (
                        <div
                          dir="ltr"
                          className={`truncate text-left ${
                            langMode === 'biof' ? 'font-medium text-slate-800' : 'text-2xs text-slate-500'
                          }`}
                        >
                          <MathText text={r.nextItemFr} />
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onSwitchToLevelClass(r.levelKey, r.classId, activeDate)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-teal-800/30 text-teal-900 font-semibold hover:bg-teal-50 whitespace-nowrap"
                      >
                        تدوين
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>متوسط إنجاز المقرر</span>
            <BarChart3 className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.avgPct}%
          </div>
          <div className="text-2xs text-slate-500 mt-1">عبر {classRows.length} قسماً مسجلاً</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>أقسام بتأخر ≥ ساعتين</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.delayedCount}
          </div>
          <div className="text-2xs text-slate-500 mt-1">مقارنة بالتوزيع الدوري الرسمي</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ساعات التغيب / التعليق</span>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatHoursLabel(summary.totalLost)}
          </div>
          <div className="text-2xs text-slate-500 mt-1">مجموع الحصص غير المنجزة</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ساعات الدعم والاستدراك</span>
            <Layers className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatHoursLabel(summary.totalRemediation)}
          </div>
          <div className="text-2xs text-slate-500 mt-1">تعويض وتثبيت التعلمات</div>
        </div>
      </div>

      {/* Progress Chart: لا يُرسم فارغا عند 0% في كل الأقسام */}
      {classRows.length > 0 && !hasAnyProgress && (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600">
            سيظهر مبيان نسبة الإنجاز حسب الأقسام بعد تدوين أول حصة.
          </p>
          <button
            type="button"
            onClick={() => onOpenTab('today')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-teal-900 rounded-lg hover:bg-teal-950 transition-colors"
          >
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>سجّل أول حصة</span>
          </button>
        </div>
      )}
      {classRows.length > 0 && hasAnyProgress && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            نسبة إنجاز المقرر حسب كل قسم (%)
          </h3>
          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classRows} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'نسبة الإنجاز']} />
                <Bar dataKey="pct" fill="#115e59" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* منحنى الإنجاز الفعلي مقابل المخطط (المستوى الحالي) */}
      {progressCurve.length > 0 && curveClass && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-bold text-slate-900">
              الإنجاز الفعلي مقابل المخطط (ساعات الدروس التراكمية حسب الأسابيع)
            </h3>
            {activeState.config.classes.length > 1 && (
              <select
                value={curveClass.id}
                onChange={(e) => setCurveClassId(e.target.value)}
                aria-label="القسم المعروض في المنحنى"
                className="text-xs border border-slate-300 rounded-lg px-2 py-1 bg-white ltr-inline"
              >
                {activeState.config.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progressCurve} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} tickFormatter={(w) => `S${w}`} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  labelFormatter={(w) => `الأسبوع ${w}`}
                  formatter={(v, name) => [`${v} س`, name === 'planned' ? 'المخطط' : 'الفعلي']}
                />
                <Legend formatter={(name) => (name === 'planned' ? 'المخطط' : 'الفعلي')} />
                <Line
                  type="monotone"
                  dataKey="planned"
                  stroke="#94a3b8"
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="#115e59"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Local Backup & Cross-Device Transfer Reminder Banner */}
      <div
        className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm ${
          backupStatus.stale
            ? 'border-amber-300 bg-amber-50 text-amber-950'
            : 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {backupStatus.stale ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          <div>
            <div className="font-bold">الحفظ المحلي ونقل المعطيات بين الأجهزة (JSON)</div>
            <div className="text-xs opacity-85">{backupStatus.label}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenBackupTab}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-800 text-white text-xs font-semibold hover:bg-teal-900 transition-colors"
        >
          <HardDriveDownload className="w-4 h-4" />
          {backupStatus.stale ? 'تصدير / نقل نسخة JSON الآن' : 'إدارة النسخ الاحتياطي'}
        </button>
      </div>
    </div>
  );
};
