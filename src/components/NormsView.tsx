import { Download } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import {
  type CycleKey,
  getTrackNorm,
  OFFICIAL_MATH_NORMS,
  REGULATORY_NOTES,
  type TrackNormSpec,
} from '../data/norms';

interface NormsViewProps {
  curriculum: BuiltCurriculum;
  onSwitchLevel: (levelKey: string) => void;
  onToast: (msg: string) => void;
}

type CycleFilter = 'all' | CycleKey;

const CYCLE_TABS: Array<{ key: CycleFilter; label: string }> = [
  { key: 'all', label: `جميع الأسلاك (${OFFICIAL_MATH_NORMS.length} مسلكا)` },
  { key: 'tc', label: 'الجذوع المشتركة (المذكرة 142-08)' },
  { key: '1bac', label: 'الأولى باكالوريا' },
  { key: '2bac', label: 'الثانية باكالوريا' },
];

export const NormsView: React.FC<NormsViewProps> = ({
  curriculum,
  onSwitchLevel,
  onToast,
}) => {
  const [cycleFilter, setCycleFilter] = useState<CycleFilter>('all');

  const activeTrackCode = curriculum.level.trackCode;
  const activeNorm = getTrackNorm(activeTrackCode);

  const visibleRows = useMemo(
    () =>
      cycleFilter === 'all'
        ? OFFICIAL_MATH_NORMS
        : OFFICIAL_MATH_NORMS.filter((row) => row.cycle === cycleFilter),
    [cycleFilter]
  );

  const formatSubjects = (row: TrackNormSpec) =>
    row.otherSubjects.map((s) => `${s.subject} (${s.coeff})`).join('، ');

  const handleDownloadCsv = () => {
    const header = [
      'السلك',
      'المسلك / الشعبة',
      'الغلاف الزمني الأسبوعي (رياضيات)',
      'الفروض المحروسة (لكل أسدس)',
      'مدة الفرض المحروس',
      'الفروض المنزلية (لكل أسدس)',
      'معامل الرياضيات',
      'معاملات باقي المواد الأساسية',
    ];

    const escapeCell = (val: string | number) => {
      const s = String(val).replace(/"/g, '""');
      return `"${s}"`;
    };

    const csvLines = [
      ['جدول حصص وفروض الرياضيات ومعاملات المواد - الثانوي التأهيلي (المذكرة 142-08)'].map(escapeCell).join(','),
      header.map(escapeCell).join(','),
      ...visibleRows.map((row) =>
        [
          row.cycleLabel,
          row.label,
          row.weeklyHoursLabel,
          row.dsCountLabel,
          row.dsDurationLabel,
          row.dmCountLabel,
          row.mathCoefficient,
          formatSubjects(row),
        ]
          .map(escapeCell)
          .join(',')
      ),
      '',
      ...REGULATORY_NOTES.map((n) => escapeCell(`${n.title}: ${n.body}`)),
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `جدول_المعاملات_والحصص_${cycleFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('تم تصدير جدول المعاملات والحصص بصيغة CSV');
  };

  return (
    <div className="space-y-5">
      {/* Active Track Official Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-semibold text-teal-800">
              المسلك المفعَّل حاليا في الدفتر
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              {activeNorm?.label || curriculum.level.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {curriculum.level.nameFR}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 tabular-nums text-xs">
            <div>
              <div className="text-slate-500">معامل الرياضيات</div>
              <div className="text-xl font-bold text-teal-900">
                {curriculum.level.coefficient ?? activeNorm?.mathCoefficient ?? '—'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">الغلاف الأسبوعي</div>
              <div className="text-base font-bold text-slate-900">
                {activeNorm?.weeklyHoursLabel || `${curriculum.level.weeklyHours} ساعات`}
              </div>
            </div>
            <div>
              <div className="text-slate-500">الفروض المحروسة</div>
              <div className="text-base font-bold text-slate-900">
                {activeNorm?.dsCountLabel || `${curriculum.level.dsCount ?? 3} فروض`}{' '}
                <span className="text-slate-500 font-normal">
                  ({activeNorm?.dsDurationLabel || `${curriculum.level.dsDurationHours ?? 2} س`})
                </span>
              </div>
            </div>
            <div>
              <div className="text-slate-500">الفروض المنزلية</div>
              <div className="text-base font-bold text-slate-900">
                {activeNorm?.dmCountLabel || `${curriculum.level.dmCount ?? 3} فروض`}
              </div>
            </div>
          </div>
        </div>

        {activeNorm && (
          <div className="pt-3 text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-800">
              معاملات باقي المواد في هذا المسلك:{' '}
            </span>
            <span>{formatSubjects(activeNorm)}</span>
          </div>
        )}
      </div>

      {/* Filter Bar + CSV Export */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {CYCLE_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setCycleFilter(t.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                cycleFilter === t.key
                  ? 'bg-white text-teal-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          تنزيل الجدول (CSV)
        </button>
      </div>

      {/* Official Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              الجدول الشامل لحصص وفروض الرياضيات ومعاملات المواد
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              وفق المذكرة الوزارية رقم 142-08 والتوجيهات التربوية لمادة الرياضيات بالسلك الثانوي التأهيلي
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {visibleRows.length} مسالك
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                  المسلك / الشعبة
                </th>
                <th className="py-2.5 px-3 text-center font-semibold whitespace-nowrap">
                  الغلاف الأسبوعي
                </th>
                <th className="py-2.5 px-3 text-center font-semibold whitespace-nowrap">
                  الفروض المحروسة
                </th>
                <th className="py-2.5 px-3 text-center font-semibold whitespace-nowrap">
                  مدة المحروس
                </th>
                <th className="py-2.5 px-3 text-center font-semibold whitespace-nowrap">
                  الفروض المنزلية
                </th>
                <th className="py-2.5 px-3 text-center font-semibold whitespace-nowrap">
                  معامل الرياضيات
                </th>
                <th className="py-2.5 px-3 text-right font-semibold">
                  معاملات باقي المواد الأساسية (المراقبة المستمرة)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleRows.map((row) => {
                const isActive = row.trackCode === activeTrackCode;
                const semesterSuffix = curriculum.level.annual
                  ? '_Y'
                  : curriculum.level.semester === 2
                    ? '_S2'
                    : '_S1';
                const targetLevelKey = row.defaultLevelKey
                  ? `${row.trackCode}${semesterSuffix}`
                  : undefined;

                return (
                  <tr
                    key={row.id}
                    className={
                      isActive
                        ? 'bg-teal-50/70'
                        : 'hover:bg-slate-50/70 transition-colors'
                    }
                  >
                    <td className="py-3 px-3 align-top">
                      <div className="font-bold text-slate-900">
                        {row.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{row.cycleLabel}</span>
                        {row.hasAppCurriculum && targetLevelKey && !isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => onSwitchLevel(targetLevelKey)}
                              className="text-teal-800 hover:text-teal-950 font-semibold underline underline-offset-2 whitespace-nowrap"
                            >
                              تفعيل في الدفتر
                            </button>
                          </>
                        )}
                        {isActive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-teal-800 font-semibold">
                              المسلك النشط
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center align-top tabular-nums whitespace-nowrap font-medium text-slate-900">
                      {row.weeklyHoursLabel}
                    </td>
                    <td className="py-3 px-3 text-center align-top tabular-nums whitespace-nowrap text-slate-800">
                      {row.dsCountLabel}
                    </td>
                    <td className="py-3 px-3 text-center align-top tabular-nums whitespace-nowrap text-slate-800">
                      {row.dsDurationLabel}
                    </td>
                    <td className="py-3 px-3 text-center align-top tabular-nums whitespace-nowrap text-slate-800">
                      {row.dmCountLabel}
                    </td>
                    <td className="py-3 px-3 text-center align-top tabular-nums">
                      <span className="font-bold text-base text-teal-900">
                        {row.mathCoefficient}
                      </span>
                    </td>
                    <td className="py-3 px-3 align-top text-slate-700 leading-relaxed min-w-[260px]">
                      {formatSubjects(row)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Regulatory & Methodological Reference Block (Note 142-08 & BIOF) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-teal-900">
          ملاحظات توجيهية ومرجعية (المذكرة 142-08 والتوجيهات التربوية)
        </h3>
        <div className="divide-y divide-slate-100">
          {REGULATORY_NOTES.map((note) => (
            <div key={note.title} className="py-2.5 first:pt-0 last:pb-0 text-xs leading-relaxed">
              <span className="font-bold text-slate-900">{note.title}: </span>
              <span className="text-slate-700">{note.body}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
