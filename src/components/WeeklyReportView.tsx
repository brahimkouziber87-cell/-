import {
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Printer,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import { computeClassSlots, formatDateFR, isoDate } from '../utils/schedule';
import {
  buildWeeklyReportPlainText,
  buildWeeklyReportSummary,
  getWeekBounds,
  shiftWeekBounds,
} from '../utils/weeklyReport';
import {
  WeeklyReportPrintDocument,
  type WeeklyReportPrintPayload,
} from './WeeklyReportPrintDocument';

interface WeeklyReportViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  activeDate: string;
  langMode: LangMode;
  onPrintWeeklyReport: (payload: WeeklyReportPrintPayload) => void;
  onToast: (msg: string) => void;
}

type ReportOutputTab = 'pdf_preview' | 'copy_text';

export const WeeklyReportView: React.FC<WeeklyReportViewProps> = ({
  state,
  curriculum,
  activeDate,
  langMode,
  onPrintWeeklyReport,
  onToast,
}) => {
  const initialBounds = useMemo(() => getWeekBounds(activeDate || isoDate(new Date())), [activeDate]);

  const [fromDate, setFromDate] = useState<string>(initialBounds.from);
  const [toDate, setToDate] = useState<string>(initialBounds.to);
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [teacherNote, setTeacherNote] = useState<string>('');
  const [outputTab, setOutputTab] = useState<ReportOutputTab>('pdf_preview');
  const [copied, setCopied] = useState(false);

  // Build list of academic weeks for fast jump selection
  const academicWeeks = useMemo(() => {
    const firstClassId = state.config.classes[0]?.id;
    if (!firstClassId) return [];
    const slots = computeClassSlots(state, firstClassId);
    const byWeek = new Map<number, { min: string; max: string }>();
    for (const s of slots) {
      const existing = byWeek.get(s.week);
      if (!existing) {
        byWeek.set(s.week, { min: s.date, max: s.date });
      } else {
        if (s.date < existing.min) existing.min = s.date;
        if (s.date > existing.max) existing.max = s.date;
      }
    }
    return [...byWeek.entries()]
      .slice(0, curriculum.level.weeks.length)
      .map(([weekNum, rng]) => {
        const bounds = getWeekBounds(rng.min);
        return {
          weekNum,
          from: bounds.from,
          to: bounds.to,
          label: `الأسبوع ${weekNum} (${formatDateFR(bounds.from)} – ${formatDateFR(bounds.to)})`,
        };
      });
  }, [state, curriculum.level.weeks.length]);

  // Most recent logged activity date across the semester (helpful if current week is empty)
  const latestLoggedDate = useMemo(() => {
    const dates: string[] = [];
    Object.values(state.real).forEach((entry) => {
      if (entry.date) dates.push(entry.date);
    });
    state.freeSessions.forEach((fs) => {
      if (fs.date) dates.push(fs.date);
    });
    Object.values(state.ev).forEach((ev) => {
      if (ev.date) dates.push(ev.date);
    });
    Object.values(state.diagnostic.dates).forEach((d) => {
      if (d) dates.push(d);
    });
    if (!dates.length) return null;
    dates.sort();
    return dates[dates.length - 1];
  }, [state]);

  const report = useMemo(
    () => buildWeeklyReportSummary(state, curriculum, fromDate, toDate, classFilter),
    [state, curriculum, fromDate, toDate, classFilter]
  );

  const plainText = useMemo(
    () => buildWeeklyReportPlainText(report, state, curriculum, langMode, teacherNote),
    [report, state, curriculum, langMode, teacherNote]
  );

  const handleShiftWeek = (delta: number) => {
    const next = shiftWeekBounds(fromDate, delta);
    setFromDate(next.from);
    setToDate(next.to);
  };

  const handleJumpTodayWeek = () => {
    const bounds = getWeekBounds(isoDate(new Date()));
    setFromDate(bounds.from);
    setToDate(bounds.to);
  };

  const handleJumpLatestLogged = () => {
    if (!latestLoggedDate) return;
    const bounds = getWeekBounds(latestLoggedDate);
    setFromDate(bounds.from);
    setToDate(bounds.to);
  };

  const handleCopyText = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(plainText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = plainText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      onToast('تم نسخ التقرير الأسبوعي إلى الحافظة');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('تعذر النسخ التلقائي؛ يمكنك التحديد والنسخ من مربع النص');
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport_hebdo_${curriculum.level.trackCode}_${fromDate}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('تم تحميل التقرير الأسبوعي بصيغة نصية (.txt)');
  };

  const printPayload: WeeklyReportPrintPayload = {
    report,
    langMode,
    teacherNote,
  };

  return (
    <div className="space-y-5">
      {/* Report Configuration & Export Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              التقرير الأسبوعي لأنشطة الحصص المنجزة
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تجميع آلي لفقرات الدروس والحصص المستقلة والتقويمات والواجبات المسجلة خلال أسبوع محدد،
              مع التصدير بصيغة PDF أو نص منسق قابل للنسخ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onPrintWeeklyReport(printPayload)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-900 text-white text-xs font-semibold rounded-lg hover:bg-teal-950 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              تصدير PDF / طباعة
            </button>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 bg-white text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-teal-800" />
              )}
              {copied ? 'تم النسخ' : 'نسخ التقرير النصي'}
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              تنزيل .txt
            </button>
          </div>
        </div>

        {/* Date Range, Week Selector & Class Filter */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">التنقل بين الأسابيع</label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleShiftWeek(-1)}
                title="الأسبوع السابق"
                className="p-2 border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleJumpTodayWeek}
                className="flex-1 px-2.5 py-2 border border-slate-300 rounded-lg bg-white text-slate-800 font-semibold hover:bg-slate-50 whitespace-nowrap"
              >
                الأسبوع الحالي
              </button>
              <button
                type="button"
                onClick={() => handleShiftWeek(1)}
                title="الأسبوع الموالي"
                className="p-2 border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">من تاريخ</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">القسم المعني</label>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
            >
              <option value="ALL">جميع الأقسام المسندة ({state.config.classes.length})</option>
              {state.config.classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.nom}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Academic Week Quick Jump + Optional Teacher Note */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
          {academicWeeks.length > 0 && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">
                أو اختيار أسبوع من التوزيع الدوري:
              </label>
              <select
                value=""
                onChange={(e) => {
                  const found = academicWeeks.find((w) => String(w.weekNum) === e.target.value);
                  if (found) {
                    setFromDate(found.from);
                    setToDate(found.to);
                  }
                }}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="">اختر أسبوعاً من الأسدس...</option>
                {academicWeeks.map((w) => (
                  <option key={w.weekNum} value={String(w.weekNum)}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={academicWeeks.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <label className="block font-semibold text-slate-600 mb-1">
              ملاحظات الأستاذ الأسبوعية (تُدرج في PDF والنص المنسوخ — اختياري):
            </label>
            <input
              type="text"
              value={teacherNote}
              onChange={(e) => setTeacherNote(e.target.value)}
              placeholder="مثال: استثمار جيد للأنشطة التمهيدية، وتيرة منضبطة مع برمجة تمرين دعم إضافي..."
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white"
            />
          </div>
        </div>

        {/* Metrics Strip + Output Mode Segmented Control */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span className="font-semibold text-slate-900">
              {report.totalActivities} نشاط موثق
            </span>
            <span aria-hidden="true">·</span>
            <span>{report.activeDaysCount} أيام عمل</span>
            <span aria-hidden="true">·</span>
            <span>{report.totalHours.toFixed(1)} س منجزة</span>
            <span aria-hidden="true">·</span>
            <span>{report.totalLessonItems} فقرة درس</span>
            <span aria-hidden="true">·</span>
            <span>{report.totalFreeSessions} حصة مستقلة</span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setOutputTab('pdf_preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                outputTab === 'pdf_preview'
                  ? 'bg-white text-teal-950 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              معاينة الوثيقة (PDF)
            </button>
            <button
              type="button"
              onClick={() => setOutputTab('copy_text')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${
                outputTab === 'copy_text'
                  ? 'bg-white text-teal-950 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              نص قابل للنسخ
            </button>
          </div>
        </div>
      </div>

      {/* Empty Week Helpful Action Bar */}
      {report.totalActivities === 0 && latestLoggedDate && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-950">
            <CalendarRange className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              لا توجد أنشطة مسجلة خلال هذا الأسبوع. آخر نشاط مسجّل كان بتاريخ{' '}
              <strong className="ltr-inline font-mono-num">
                {formatDateFR(latestLoggedDate)}
              </strong>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={handleJumpLatestLogged}
            className="px-3 py-1.5 bg-amber-800 text-white rounded-lg font-semibold hover:bg-amber-900 whitespace-nowrap"
          >
            عرض أسبوع آخر نشاط مسجّل
          </button>
        </div>
      )}

      {/* Output Area: Either Official A4 Preview OR Copyable Plain Text Box */}
      {outputTab === 'pdf_preview' ? (
        <WeeklyReportPrintDocument
          payload={printPayload}
          state={state}
          curriculum={curriculum}
          isPreview
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                النص المنسّق القابل للنسخ (جاهز للمشاركة أو الأرشفة)
              </h3>
              <p className="text-xs text-slate-500">
                اضغط زر النسخ لنسخ الملخص كاملاً إلى الحافظة، أو انقر داخل المربع لتحديده يدوياً.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-teal-900 text-white text-xs font-semibold rounded-lg hover:bg-teal-950 whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'تم النسخ' : 'نسخ النص كاملاً'}
            </button>
          </div>
          <textarea
            rows={18}
            readOnly
            value={plainText}
            onClick={(e) => e.currentTarget.select()}
            className="w-full font-sans text-xs leading-relaxed border border-slate-300 rounded-lg p-4 bg-slate-50 text-slate-900 focus:outline-none focus:border-teal-700"
          />
        </div>
      )}
    </div>
  );
};
