import React, { useMemo, useState } from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type { DiagMastery, LangMode, SemesterState } from '../types';
import {
  computeClassDiagnosticGrid,
  computeStudentDiagTier,
  getDiagnosticTargetItems,
} from '../utils/diagnostic';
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
  const [selectedGridClassId, setSelectedGridClassId] = useState<string>(
    () => state.config.classes[0]?.id || ''
  );
  const [gridAppliedMsg, setGridAppliedMsg] = useState<string | null>(null);

  const effectiveGridClassId = useMemo(
    () =>
      state.config.classes.some((c) => c.id === selectedGridClassId)
        ? selectedGridClassId
        : state.config.classes[0]?.id || '',
    [state.config.classes, selectedGridClassId]
  );

  const targetDiagItems = useMemo(
    () => getDiagnosticTargetItems(curriculum.level),
    [curriculum.level]
  );
  const targetDiagIds = useMemo(
    () => targetDiagItems.map((d) => d.id),
    [targetDiagItems]
  );

  const gridClassStudents = useMemo(
    () => state.students.filter((s) => s.classId === effectiveGridClassId),
    [state.students, effectiveGridClassId]
  );

  const gridSummary = useMemo(
    () => computeClassDiagnosticGrid(state, curriculum, effectiveGridClassId),
    [state, curriculum, effectiveGridClassId]
  );

  const cycleStudentDiagCell = (studentId: string, diagId: string) => {
    const key = `${studentId}|${diagId}`;
    onUpdateState((prev) => {
      const curGrid = { ...(prev.diagnostic.grid || {}) };
      const cur = curGrid[key];
      const next: DiagMastery | undefined =
        cur === undefined ? 'M' : cur === 'M' ? 'P' : cur === 'P' ? 'N' : undefined;
      if (next) curGrid[key] = next;
      else delete curGrid[key];
      return {
        ...prev,
        diagnostic: {
          ...prev.diagnostic,
          grid: curGrid,
        },
      };
    });
  };

  const fillColumnDiagMastery = (diagId: string, val: DiagMastery | null) => {
    if (!gridClassStudents.length) return;
    onUpdateState((prev) => {
      const curGrid = { ...(prev.diagnostic.grid || {}) };
      for (const st of gridClassStudents) {
        const key = `${st.id}|${diagId}`;
        if (val) curGrid[key] = val;
        else delete curGrid[key];
      }
      return {
        ...prev,
        diagnostic: {
          ...prev.diagnostic,
          grid: curGrid,
        },
      };
    });
  };

  const applyGridToTiers = (forceUpdatePlan = false) => {
    if (!effectiveGridClassId) return;
    onUpdateState((prev) => {
      const current = prev.diagnostic.tiers[effectiveGridClassId] || {
        mastered: '',
        developing: '',
        struggling: '',
        plan: '',
      };
      const nextPlan =
        forceUpdatePlan || !current.plan?.trim()
          ? gridSummary.suggestedPlan
          : current.plan;
      return {
        ...prev,
        diagnostic: {
          ...prev.diagnostic,
          tiers: {
            ...prev.diagnostic.tiers,
            [effectiveGridClassId]: {
              mastered: gridSummary.masteredCount,
              developing: gridSummary.developingCount,
              struggling: gridSummary.strugglingCount,
              plan: nextPlan,
            },
          },
        },
      };
    });
    const clsName =
      state.config.classes.find((c) => c.id === effectiveGridClassId)?.nom || '';
    setGridAppliedMsg(
      `تم تطبيق نتائج الشبكة على تفييء ${clsName}: ${gridSummary.masteredCount} متحكم · ${gridSummary.developingCount} طور التحكم · ${gridSummary.strugglingCount} متعثر`
    );
    window.setTimeout(() => setGridAppliedMsg(null), 3200);
  };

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

      {/* Individual Diagnostic Prerequisite Matrix (شبكة التفريغ الفردية بالمستلزمات) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              شبكة التفريغ الفردية بالمستلزمات (التفييء الآلي)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              انقر على كل خانة لتحديد تحكم التلميذ في المستلزم القبلي (م: متحكم · ط: طور التحكم · ع: غير متحكم) لحساب التفييء وخطة الدعم آلياً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            {state.config.classes.map((cls) => (
              <button
                key={cls.id}
                type="button"
                onClick={() => setSelectedGridClassId(cls.id)}
                className={`px-3 py-1 rounded-md font-semibold ltr-inline transition-colors ${
                  effectiveGridClassId === cls.id
                    ? 'bg-white text-teal-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls.nom}
              </button>
            ))}
          </div>
        </div>

        {gridClassStudents.length === 0 ? (
          <div className="px-5 py-4 text-xs text-slate-600 bg-slate-50/50">
            لا توجد لائحة تلاميذ مستوردة لهذا القسم بعد؛ استورد لائحة القسم من تبويب «التلاميذ ومسار» لتفعيل شبكة التفريغ الفردية بالمستلزمات (أو أدخل أعداد التفييء الإجمالية يدوياً أسفله).
          </div>
        ) : (
          <div className="space-y-3 p-4">
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <th className="py-2 px-2 text-center w-9 font-semibold">#</th>
                    <th className="py-2 px-3 text-right font-semibold min-w-[165px]">
                      التلميذ(ة)
                    </th>
                    {targetDiagItems.map((d) => (
                      <th
                        key={d.id}
                        title={langMode === 'biof' ? d.fr : `${d.ar}\n${d.fr}`}
                        className="py-2 px-2 text-center font-semibold border-r border-slate-200 min-w-[96px]"
                      >
                        <div className="text-teal-900 font-bold">{d.badge}</div>
                        <div className="text-[10px] font-normal text-slate-500 truncate max-w-[110px] mx-auto">
                          {langMode === 'biof' ? d.fr : d.ar}
                        </div>
                        <div className="mt-1 flex items-center justify-center gap-0.5 text-[10px]">
                          <button
                            type="button"
                            title="تعيين الكل: متحكم"
                            onClick={() => fillColumnDiagMastery(d.id, 'M')}
                            className="px-1 rounded bg-emerald-100 text-emerald-900 hover:bg-emerald-200 font-bold"
                          >
                            م
                          </button>
                          <button
                            type="button"
                            title="تعيين الكل: طور التحكم"
                            onClick={() => fillColumnDiagMastery(d.id, 'P')}
                            className="px-1 rounded bg-amber-100 text-amber-900 hover:bg-amber-200 font-bold"
                          >
                            ط
                          </button>
                          <button
                            type="button"
                            title="تعيين الكل: غير متحكم"
                            onClick={() => fillColumnDiagMastery(d.id, 'N')}
                            className="px-1 rounded bg-red-100 text-red-900 hover:bg-red-200 font-bold"
                          >
                            ع
                          </button>
                          <button
                            type="button"
                            title="مسح العمود"
                            onClick={() => fillColumnDiagMastery(d.id, null)}
                            className="px-1 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                          >
                            ×
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="py-2 px-2 text-center font-semibold border-r border-slate-200 w-24">
                      الفئة
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gridClassStudents.map((st, idx) => {
                    const tier = computeStudentDiagTier(
                      state.diagnostic.grid,
                      st.id,
                      targetDiagIds
                    );
                    const tierBadge =
                      tier === 'mastered' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold">
                          متحكم
                        </span>
                      ) : tier === 'developing' ? (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                          طور التحكم
                        </span>
                      ) : tier === 'struggling' ? (
                        <span className="px-2 py-0.5 rounded bg-red-100 text-red-900 font-semibold">
                          متعثر
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      );

                    return (
                      <tr key={st.id} className="hover:bg-slate-50/70">
                        <td className="py-1.5 px-2 text-center font-mono-num text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-3 font-medium text-slate-900">
                          {st.fullName}
                        </td>
                        {targetDiagItems.map((d) => {
                          const val = state.diagnostic.grid?.[`${st.id}|${d.id}`];
                          const btnCls =
                            val === 'M'
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : val === 'P'
                                ? 'bg-amber-400 text-amber-950 border-amber-500'
                                : val === 'N'
                                  ? 'bg-red-600 text-white border-red-700'
                                  : 'bg-white text-slate-400 border-slate-200 hover:border-slate-400';
                          const label =
                            val === 'M' ? 'م' : val === 'P' ? 'ط' : val === 'N' ? 'ع' : '·';
                          return (
                            <td
                              key={d.id}
                              className="py-1 px-2 text-center border-r border-slate-100"
                            >
                              <button
                                type="button"
                                onClick={() => cycleStudentDiagCell(st.id, d.id)}
                                title={
                                  val === 'M'
                                    ? 'متحكم (انقر للتغيير)'
                                    : val === 'P'
                                      ? 'في طور التحكم (انقر للتغيير)'
                                      : val === 'N'
                                        ? 'غير متحكم (انقر للتغيير)'
                                        : 'غير مقوم (انقر لتعيين متحكم)'
                                }
                                className={`w-7 h-6 rounded border text-xs font-bold transition-colors ${btnCls}`}
                              >
                                {label}
                              </button>
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-2 text-center border-r border-slate-200 whitespace-nowrap">
                          {tierBadge}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
                    <td colSpan={2} className="py-2 px-3 text-slate-700">
                      نسبة التحكم في كل مستلزم
                    </td>
                    {gridSummary.prereqStats.map((ps) => {
                      const pctCls =
                        ps.evaluated === 0
                          ? 'text-slate-400'
                          : ps.masteryPct < 50
                            ? 'text-red-700 font-bold'
                            : ps.masteryPct < 70
                              ? 'text-amber-800 font-bold'
                              : 'text-emerald-800 font-bold';
                      return (
                        <td
                          key={ps.diagId}
                          className={`py-2 px-2 text-center border-r border-slate-200 font-mono-num ltr-inline ${pctCls}`}
                        >
                          {ps.evaluated > 0 ? `${ps.masteryPct}%` : '—'}
                        </td>
                      );
                    })}
                    <td className="py-2 px-2 text-center border-r border-slate-200 font-mono-num text-slate-700">
                      {gridSummary.evaluatedStudents}/{gridClassStudents.length}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-teal-50/45 border border-teal-200 rounded-lg px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                <span className="text-emerald-800 font-semibold">
                  متحكم: <strong>{gridSummary.masteredCount}</strong>
                </span>
                <span className="text-amber-800 font-semibold">
                  طور التحكم: <strong>{gridSummary.developingCount}</strong>
                </span>
                <span className="text-red-800 font-semibold">
                  متعثر: <strong>{gridSummary.strugglingCount}</strong>
                </span>
                {gridSummary.weakestPrereqs.length > 0 && (
                  <span className="text-slate-600">
                    · أولويات الدعم:{' '}
                    {gridSummary.weakestPrereqs.map((wp) => (
                      <span
                        key={wp.diagId}
                        className="inline-block mx-0.5 px-1.5 py-0.5 rounded bg-red-100 text-red-900 font-semibold"
                      >
                        {wp.badge} ({wp.masteryPct}%)
                      </span>
                    ))}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={gridSummary.evaluatedStudents === 0}
                  onClick={() => applyGridToTiers(false)}
                  className="px-3 py-1.5 bg-teal-800 text-white rounded-lg font-semibold hover:bg-teal-900 disabled:opacity-45 transition-colors"
                >
                  تطبيق نتائج الشبكة على التفييء وخطة الدعم
                </button>
                {Boolean(state.diagnostic.tiers[effectiveGridClassId]?.plan?.trim()) && (
                  <button
                    type="button"
                    disabled={gridSummary.evaluatedStudents === 0}
                    onClick={() => applyGridToTiers(true)}
                    className="px-2.5 py-1.5 border border-teal-700 text-teal-900 bg-white rounded-lg font-semibold hover:bg-teal-50 disabled:opacity-45 transition-colors"
                  >
                    تحديث خطة الدعم المقترحة
                  </button>
                )}
              </div>
            </div>

            {gridAppliedMsg && (
              <div className="text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {gridAppliedMsg}
              </div>
            )}
          </div>
        )}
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
