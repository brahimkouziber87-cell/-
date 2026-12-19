import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CURRICULA } from '../data/curricula';
import type { SemesterState } from '../types';
import {
  parseAssignedClassesInput,
  type AssignedClassRecognition,
} from '../utils/classMatcher';
import {
  applyAssignedClassesToWorkspace,
  ensureSafetySnapshot,
  type ApplyAssignedClassesResult,
} from '../utils/storage';
import { blockIfReadOnly } from '../utils/tabLock';

interface AssignedClassesPanelProps {
  currentState: SemesterState;
  onApplied: (result: ApplyAssignedClassesResult) => void;
  onToast: (msg: string) => void;
  onClose?: () => void;
}

const QUICK_SAMPLE_CLASSES = [
  '2BAC PC 1',
  '2BAC SVT 1',
  '2BAC SM 1',
  '2BAC ÉCO 1',
  '1BAC SE 1',
  '1BAC SM 1',
  '1BAC LSH 1',
  'TCS 1',
  'TCT 1',
  'TC LSH 1',
];

export const AssignedClassesPanel: React.FC<AssignedClassesPanelProps> = ({
  currentState,
  onApplied,
  onToast,
  onClose,
}) => {
  const [rawInput, setRawInput] = useState<string>(() =>
    currentState.config.classes.map((c) => c.nom).join('\n')
  );
  const [manualOverrides, setManualOverrides] = useState<Record<string, string>>({});
  const [isolateLevels, setIsolateLevels] = useState<boolean>(true);

  const recognizedRows = useMemo<AssignedClassRecognition[]>(() => {
    const parsed = parseAssignedClassesInput(rawInput);
    return parsed.map((row) => {
      const overrideKey = manualOverrides[row.className.toLowerCase()];
      if (overrideKey && CURRICULA[overrideKey]) {
        const cur = CURRICULA[overrideKey];
        return {
          ...row,
          levelKey: cur.key,
          trackCode: cur.trackCode,
          trackNameAR: cur.cover,
          weeklyHours: cur.weeklyHours,
          coefficient: cur.coefficient ?? null,
          confidence: 'high',
          reason: 'تم تحديد المسلك المعتمد يدوياً',
        };
      }
      return row;
    });
  }, [rawInput, manualOverrides]);

  const summary = useMemo(() => {
    const resolved = recognizedRows.filter((r) => Boolean(r.levelKey));
    const unresolved = recognizedRows.filter((r) => !r.levelKey);
    const ambiguous = recognizedRows.filter((r) => r.confidence === 'ambiguous');
    const uniqueTrackKeys = Array.from(
      new Set(resolved.map((r) => r.levelKey).filter((k): k is string => Boolean(k)))
    );
    const totalWeeklyHours = resolved.reduce(
      (sum, r) => sum + (Number(r.weeklyHours) || 0),
      0
    );
    return {
      resolved,
      unresolved,
      ambiguous,
      uniqueTrackKeys,
      totalWeeklyHours,
    };
  }, [recognizedRows]);

  const handleAppendSample = (sample: string) => {
    const existingLines = rawInput
      .split(/[\n\r،,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (existingLines.some((l) => l.toLowerCase() === sample.toLowerCase())) {
      return;
    }
    setRawInput(existingLines.length ? `${existingLines.join('\n')}\n${sample}` : sample);
  };

  const handleRemoveClassLine = (className: string) => {
    const nextLines = rawInput
      .split(/[\n\r،,;]+/)
      .map((s) => s.trim())
      .filter((s) => s && s.toLowerCase() !== className.toLowerCase());
    setRawInput(nextLines.join('\n'));
  };

  const handleApply = async () => {
    if (blockIfReadOnly(onToast)) return;
    const validItems = summary.resolved.map((r) => ({
      className: r.className,
      levelKey: r.levelKey!,
    }));
    if (validItems.length === 0) {
      onToast('أدخل قسماً واحداً على الأقل وحدد مسلكه المعتمد قبل التفعيل');
      return;
    }
    if (
      !(await ensureSafetySnapshot(
        'قبل اعتماد الأقسام المسندة تلقائياً',
        currentState?.levelKey || validItems[0].levelKey
      ))
    ) {
      return;
    }
    const res = applyAssignedClassesToWorkspace(validItems, {
      isolateToAssignedLevels: isolateLevels,
      currentState,
      snapshotTaken: true,
    });
    if (!res) {
      onToast('تعذر اعتماد الأقسام المسندة');
      return;
    }
    onApplied(res);
  };

  const curriculumOptions = useMemo(() => Object.values(CURRICULA), []);

  return (
    <div className="bg-white border border-teal-200 rounded-xl p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-teal-800" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              التعرف الآلي على الأقسام والمسالك المعتمدة
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              أدخل أسماء الأقسام المسندة إليك (سطراً بسطر أو مفصولة بفاصلة)، وسيتعرف التطبيق تلقائياً على المسالك الرسمية المعتمدة لكل قسم، وغلافها الزمني، ويهيئ مساحة عملك.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1 rounded border border-slate-200"
          >
            إغلاق
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Input Column */}
        <div className="lg:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="assigned-classes-input" className="font-semibold text-slate-700">
              الأقسام المسندة (من جدول الحصص أو مسار)
            </label>
            {rawInput.trim() && (
              <button
                type="button"
                onClick={() => {
                  setRawInput('');
                  setManualOverrides({});
                }}
                className="text-[11px] text-slate-500 hover:text-red-700"
              >
                مسح القائمة
              </button>
            )}
          </div>

          <textarea
            id="assigned-classes-input"
            rows={6}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              'مثال (قسم في كل سطر):\n2BAC PC 1\n2BAC SVT 2\n1BAC SM 1\nTCS BIOF 1\nثانية باك علوم اقتصادية 1'
            }
            className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 bg-slate-50/40 focus:bg-white focus:outline-none focus:border-teal-700 leading-relaxed"
          />

          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-slate-500">
              إضافة سريعة لأمثلة صيغ متداولة:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SAMPLE_CLASSES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleAppendSample(sample)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 rounded-md transition-colors ltr-inline"
                >
                  <Plus className="w-3 h-3" />
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Auto-Recognition Column */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">
              المسالك والأقسام المعتمدة المكتشفة تلقائياً
            </span>
            {recognizedRows.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-900 border border-teal-200 font-semibold">
                  {summary.uniqueTrackKeys.length} مسالك معتمدة
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold">
                  {summary.resolved.length} أقسام
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200 font-semibold">
                  الغلاف: {summary.totalWeeklyHours} س/أسبوع
                </span>
              </div>
            )}
          </div>

          {recognizedRows.length === 0 ? (
            <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center text-xs text-slate-500">
              أدخل أسماء الأقسام المسندة في الخانة المقابلة ليتم التعرف الفوري على برامجها الرسمية ومعاملاتها.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden max-h-72 overflow-y-auto app-thin-scroll">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0">
                  <tr>
                    <th className="py-2 px-2.5 font-semibold">القسم المسند</th>
                    <th className="py-2 px-2.5 font-semibold">المسلك المعتمد</th>
                    <th className="py-2 px-2.5 font-semibold">الحصص</th>
                    <th className="py-2 px-2 font-semibold w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recognizedRows.map((row) => {
                    const isAmbiguous = row.confidence === 'ambiguous';
                    const isUnknown = !row.levelKey;
                    return (
                      <tr
                        key={row.id}
                        className={
                          isUnknown
                            ? 'bg-rose-50/60'
                            : isAmbiguous
                              ? 'bg-amber-50/60'
                              : 'bg-white'
                        }
                      >
                        <td className="py-2 px-2.5 align-top">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            {isUnknown ? (
                              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            ) : isAmbiguous ? (
                              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                            <span className="ltr-inline">{row.className}</span>
                            {row.isBiofHint && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 font-semibold ltr-inline">
                                BIOF
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-500 mt-0.5">
                            {row.reason}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 align-top">
                          <select
                            value={row.levelKey || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setManualOverrides((prev) => ({
                                ...prev,
                                [row.className.toLowerCase()]: val,
                              }));
                            }}
                            aria-label={`المسلك المعتمد للقسم ${row.className}`}
                            className={`w-full text-[11px] font-semibold border rounded-md px-2 py-1 focus:outline-none ${
                              isUnknown
                                ? 'border-rose-300 bg-white text-rose-900'
                                : isAmbiguous
                                  ? 'border-amber-300 bg-white text-amber-950'
                                  : 'border-slate-200 bg-slate-50 text-slate-800'
                            }`}
                          >
                            <option value="">— اختر المسلك المعتمد —</option>
                            {curriculumOptions.map((lv) => (
                              <option key={lv.key} value={lv.key}>
                                {lv.short} — {lv.cover}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2.5 align-top tabular-nums text-[11px] text-slate-600 whitespace-nowrap">
                          {row.weeklyHours !== null ? `${row.weeklyHours} س/أ` : '—'}
                        </td>
                        <td className="py-2 px-2 align-top text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveClassLine(row.className)}
                            title="إزالة القسم من القائمة"
                            className="p-1 text-slate-400 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {summary.unresolved.length > 0 && (
            <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              يوجد {summary.unresolved.length} قسم لم يُحدد مسلكه بعد — اختر مسلكه من القائمة أعلاه لإدراجه ضمن الأقسام المعتمدة.
            </div>
          )}

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isolateLevels}
                onChange={(e) => setIsolateLevels(e.target.checked)}
                className="rounded border-slate-300 text-teal-800 focus:ring-teal-700"
              />
              <span>
                اعتماد المسالك المكتشفة فقط وإخفاء باقي المستويات غير المسندة (قابل للاسترجاع)
              </span>
            </label>

            <button
              type="button"
              disabled={summary.resolved.length === 0}
              onClick={handleApply}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-900 text-white text-xs font-semibold hover:bg-teal-950 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                اعتماد وتفعيل ({summary.resolved.length} أقسام · {summary.uniqueTrackKeys.length} مسالك)
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
