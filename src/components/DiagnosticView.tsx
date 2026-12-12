import React from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import { MathText } from './MathText';

interface DiagnosticViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode: LangMode;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
}

export const DiagnosticView: React.FC<DiagnosticViewProps> = ({
  state,
  curriculum,
  langMode,
  onUpdateState,
}) => {
  const updateDiagDate = (classId: string, diagId: string, value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      diagnostic: {
        ...prev.diagnostic,
        dates: { ...prev.diagnostic.dates, [`${classId}|${diagId}`]: value },
      },
    }));
  };

  const updateDiagNote = (classId: string, diagId: string, value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      diagnostic: {
        ...prev.diagnostic,
        notes: { ...prev.diagnostic.notes, [`${classId}|${diagId}`]: value },
      },
    }));
  };

  const updateTier = (
    classId: string,
    field: 'mastered' | 'developing' | 'struggling' | 'plan',
    value: string
  ) => {
    onUpdateState((prev) => {
      const current = prev.diagnostic.tiers[classId] || {
        mastered: '',
        developing: '',
        struggling: '',
        plan: '',
      };
      return {
        ...prev,
        diagnostic: {
          ...prev.diagnostic,
          tiers: {
            ...prev.diagnostic.tiers,
            [classId]: {
              ...current,
              [field]:
                field === 'plan' ? value : value === '' ? '' : Math.max(0, Number(value)),
            },
          },
        },
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Diagnostic Schedule & Preventive Remediation Activities */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              بطاقة التقويم التشخيصي والدعم الوقائي
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              توثيق حصص الاستقبال، تمرير الرائز التشخيصي، التصحيح الجماعي، ومحاور الدعم الوقائي قبل انطلاق إرساء الموارد
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <th className="py-2.5 px-4 text-right font-semibold min-w-[280px]">
                  المحور والمكتسبات القبلية المستهدفة
                </th>
                {state.config.classes.map((cls) => (
                  <th
                    key={cls.id}
                    className="py-2.5 px-3 text-right font-semibold min-w-[200px] border-r border-slate-200"
                  >
                    <span className="ltr-inline">{cls.nom}</span> · التاريخ وأنشطة الدعم
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {curriculum.level.diagnosticItems.map((item) => (
                <tr key={item.id} className="border-b border-slate-100">
                  <td className="py-3 px-4 align-top">
                    <div className="text-xs font-semibold text-teal-800 mb-0.5">
                      {item.badge}
                    </div>
                    {langMode !== 'biof' && (
                      <div className="text-slate-900">
                        <MathText text={item.ar} />
                      </div>
                    )}
                    {langMode !== 'ar' && (
                      <div
                        className={`ltr-inline text-left ${
                          langMode === 'biof' ? 'text-slate-900' : 'text-xs text-slate-500 mt-0.5'
                        }`}
                      >
                        <MathText text={item.fr} />
                      </div>
                    )}
                  </td>
                  {state.config.classes.map((cls) => {
                    const key = `${cls.id}|${item.id}`;
                    const dateVal = state.diagnostic.dates[key] || '';
                    const noteVal = state.diagnostic.notes[key] || '';
                    return (
                      <td
                        key={cls.id}
                        className={`py-2.5 px-3 align-top border-r border-slate-200 space-y-1.5 ${
                          dateVal ? 'bg-emerald-50/35' : ''
                        }`}
                      >
                        <input
                          type="date"
                          value={dateVal}
                          onChange={(e) => updateDiagDate(cls.id, item.id, e.target.value)}
                          className="w-full ltr-inline font-mono-num text-xs border border-slate-300 rounded px-2 py-1 bg-white"
                        />
                        <input
                          type="text"
                          value={noteVal}
                          onChange={(e) => updateDiagNote(cls.id, item.id, e.target.value)}
                          placeholder="أنشطة الدعم المنجزة..."
                          className="w-full text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Categorization (تفييء المتعلمين) & Preventive Intervention Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.config.classes.map((cls) => {
          const tier = state.diagnostic.tiers[cls.id] || {
            mastered: '',
            developing: '',
            struggling: '',
            plan: '',
          };
          const m = Number(tier.mastered) || 0;
          const dev = Number(tier.developing) || 0;
          const str = Number(tier.struggling) || 0;
          const total = m + dev + str;

          return (
            <div
              key={cls.id}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900">
                  تفييء المتعلمين وخطة التدخل —{' '}
                  <span className="ltr-inline text-teal-800">{cls.nom}</span>
                </h3>
                {total > 0 && (
                  <span className="text-xs text-slate-500 tabular-nums">
                    المجموع: {total} تلميذ
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-emerald-800 mb-1">
                    فئة التحكم (≥ 14)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={tier.mastered}
                    onChange={(e) => updateTier(cls.id, 'mastered', e.target.value)}
                    placeholder="0"
                    className="w-full font-mono-num text-sm border border-slate-300 rounded-lg px-2.5 py-1.5"
                  />
                  {total > 0 && (
                    <div className="text-[11px] text-emerald-700 tabular-nums mt-1">
                      {Math.round((100 * m) / total)}%
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-amber-800 mb-1">
                    في طور التحكم (10–14)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={tier.developing}
                    onChange={(e) => updateTier(cls.id, 'developing', e.target.value)}
                    placeholder="0"
                    className="w-full font-mono-num text-sm border border-slate-300 rounded-lg px-2.5 py-1.5"
                  />
                  {total > 0 && (
                    <div className="text-[11px] text-amber-700 tabular-nums mt-1">
                      {Math.round((100 * dev) / total)}%
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-red-800 mb-1">
                    فئة التعثر (&lt; 10)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={tier.struggling}
                    onChange={(e) => updateTier(cls.id, 'struggling', e.target.value)}
                    placeholder="0"
                    className="w-full font-mono-num text-sm border border-slate-300 rounded-lg px-2.5 py-1.5"
                  />
                  {total > 0 && (
                    <div className="text-[11px] text-red-700 tabular-nums mt-1">
                      {Math.round((100 * str) / total)}%
                    </div>
                  )}
                </div>
              </div>

              {total > 0 && (
                <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                  <div
                    className="bg-emerald-600 h-full"
                    style={{ width: `${(100 * m) / total}%` }}
                  />
                  <div
                    className="bg-amber-500 h-full"
                    style={{ width: `${(100 * dev) / total}%` }}
                  />
                  <div
                    className="bg-red-500 h-full"
                    style={{ width: `${(100 * str) / total}%` }}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  خلاصة نتائج التقويم التشخيصي وخطة الدعم الوقائي
                </label>
                <textarea
                  rows={3}
                  value={tier.plan}
                  onChange={(e) => updateTier(cls.id, 'plan', e.target.value)}
                  placeholder="أبرز التعثرات المرصودة (الحساب الجبري، التعميل، الإشارة...) وخطة التدخل البيداغوجي..."
                  className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
