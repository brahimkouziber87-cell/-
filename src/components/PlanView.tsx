import { CalendarRange } from 'lucide-react';
import React, { useState } from 'react';
import { getEventName, type BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import { weekRangeLabel } from '../utils/schedule';
import { DsScheduleModal, type DsSchedulePrintPayload } from './DsSchedulePrintDocument';

interface PlanViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode: LangMode;
  onPrintDsSchedule?: (payload: DsSchedulePrintPayload) => void;
  onToast?: (msg: string) => void;
}

export const PlanView: React.FC<PlanViewProps> = ({
  state,
  curriculum,
  langMode,
  onPrintDsSchedule,
  onToast,
}) => {
  const evalHours = curriculum.totalAllHours - curriculum.totalResourceHours;
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              التوزيع الدوري الأسبوعي الرسمي وتواريخه الفعلية
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {curriculum.level.weeks.length} أسبوعا × {curriculum.level.weeklyHours} س أسبوعيا ·{' '}
              {curriculum.totalResourceHours} س لإرساء الموارد +{' '}
              {curriculum.reviewHours > 0 && <>{curriculum.reviewHours} س مراجعة ودعم +{' '}</>}
              {evalHours - curriculum.reviewHours} س للتقويم ={' '}
              {curriculum.totalAllHours} س
            </p>
          </div>
          {onPrintDsSchedule && (
            <button
              type="button"
              onClick={() => setShowScheduleModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-800/35 bg-teal-50/70 text-teal-950 text-xs font-semibold hover:bg-teal-100/80 transition-colors whitespace-nowrap"
            >
              <CalendarRange className="w-3.5 h-3.5 text-teal-800" />
              البرمجة التوقعية للفروض (للنظارة)
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-teal-900 text-white">
                <th className="py-2.5 px-3 text-center w-16">الأسبوع</th>
                <th className="py-2.5 px-3 text-right">المضمون الدراسي</th>
                <th className="py-2.5 px-3 text-center w-20">الساعات</th>
                <th className="py-2.5 px-3 text-right">محطات التقويم</th>
                {state.config.classes.map((cls) => (
                  <th key={cls.id} className="py-2.5 px-3 text-center ltr-inline min-w-[140px]">
                    {cls.nom}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {curriculum.level.weeks.map((wk, wi) => {
                const lessons = wk.filter(([k]) => k.startsWith('L') || k === 'RV');
                const evals = wk.filter(([k]) => !k.startsWith('L') && k !== 'RV');
                return (
                  <tr key={wi} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-center font-mono-num font-bold text-slate-800">
                      {wi + 1}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {lessons
                        .map(([k]) =>
                          k === 'RV'
                            ? langMode === 'biof'
                              ? 'Révision et soutien'
                              : 'مراجعة ودعم'
                            : langMode === 'biof'
                              ? curriculum.chapterMap[k]?.fr
                              : curriculum.chapterMap[k]?.ar
                        )
                        .join(' + ')}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono-num text-slate-700 ltr-inline">
                      {lessons.map(([, h]) => h).join('+') || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-amber-900">
                      {evals.length > 0
                        ? evals
                            .map(
                              ([k, h]) =>
                                `${getEventName(curriculum.level, k, langMode === 'biof' ? 'fr' : 'ar')}${
                                  h ? ` (${h} س)` : ''
                                }`
                            )
                            .join(' · ')
                        : '—'}
                    </td>
                    {state.config.classes.map((cls) => (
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
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500">
          تُحتسب التواريخ الفعلية انطلاقا من تاريخ بداية الأسبوع الأول مع تجاوز العطل الرسمية وأيام التغيب/التعليق المسجلة.
        </div>
      </div>

      {/* Chapter Hours Summary */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">الغلاف الزمني الرسمي لكل درس</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2 px-3 text-center w-12">رقم</th>
                <th className="py-2 px-3 text-right">عنوان الدرس</th>
                <th className="py-2 px-3 text-left ltr-inline">Intitulé du chapitre</th>
                <th className="py-2 px-3 text-center w-24">الغلاف الزمني</th>
                <th className="py-2 px-3 text-center w-24">الأسابيع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {curriculum.chapters.map((ch) => (
                <tr key={ch.id}>
                  <td className="py-2 px-3 text-center font-mono-num font-bold text-slate-700">
                    {ch.n}
                  </td>
                  <td className="py-2 px-3 font-medium text-slate-900">{ch.ar}</td>
                  <td className="py-2 px-3 text-slate-600 ltr-inline text-left">{ch.fr}</td>
                  <td className="py-2 px-3 text-center font-mono-num font-semibold text-teal-800 ltr-inline">
                    {ch.h} h
                  </td>
                  <td className="py-2 px-3 text-center font-mono-num text-slate-600">{ch.w}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showScheduleModal && onPrintDsSchedule && (
        <DsScheduleModal
          state={state}
          curriculum={curriculum}
          langMode={langMode}
          onClose={() => setShowScheduleModal(false)}
          onPrintDsSchedule={onPrintDsSchedule}
          onToast={onToast}
        />
      )}
    </div>
  );
};
