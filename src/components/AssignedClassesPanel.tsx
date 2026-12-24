import {
  AlertCircle,
  ArrowUpLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CURRICULA } from '../data/curricula';
import type { LevelCurriculum, SemesterState } from '../types';
import {
  parseAssignedClassesInput,
  type AssignedClassRecognition,
} from '../utils/classMatcher';
import {
  applyAssignedClassesToWorkspace,
  ensureSafetySnapshot,
  getSavedLevelKeys,
  loadHiddenLevelKeys,
  loadSemesterState,
  restoreHiddenLevelKeys,
  saveActiveLevelKey,
  type ApplyAssignedClassesResult,
} from '../utils/storage';
import { blockIfReadOnly, isTabReadOnly } from '../utils/tabLock';

interface AssignedClassesPanelProps {
  currentState: SemesterState;
  onApplied: (result: ApplyAssignedClassesResult) => void;
  onToast: (msg: string) => void;
  onClose?: () => void;
  onOpenClassBook?: (levelKey: string, classId: string) => void;
}

type CycleKey = '2BAC' | '1BAC' | 'TC' | 'UNKNOWN';

interface SavedClassMeta {
  levelKey: string;
  classId: string;
  className: string;
  slotsCount: number;
  configuredHours: number;
}

interface GroupedTrackBucket {
  key: string;
  levelKey: string | null;
  cycle: CycleKey;
  cycleLabelAR: string;
  cycleLabelLTR: string;
  curriculum: LevelCurriculum | null;
  rows: AssignedClassRecognition[];
  totalOfficialHours: number;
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

const CYCLE_META: Record<
  CycleKey,
  { order: number; labelAR: string; labelLTR: string }
> = {
  '2BAC': { order: 1, labelAR: 'الثانية باكالوريا', labelLTR: '2BAC' },
  '1BAC': { order: 2, labelAR: 'الأولى باكالوريا', labelLTR: '1BAC' },
  TC: { order: 3, labelAR: 'الجذع المشترك', labelLTR: 'TC' },
  UNKNOWN: { order: 0, labelAR: 'أقسام بحاجة لتحديد المسلك', labelLTR: '—' },
};

function getCycleForTrackCode(trackCode: string | null | undefined): CycleKey {
  if (!trackCode) return 'UNKNOWN';
  const up = trackCode.toUpperCase();
  if (up.startsWith('2B')) return '2BAC';
  if (up.startsWith('1B')) return '1BAC';
  if (up.startsWith('TC')) return 'TC';
  return 'UNKNOWN';
}

function normalizeClassLookupKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function formatArabicCount(
  n: number,
  singular: string,
  dual: string,
  plural: string
): string {
  if (n === 1) return `1 ${singular}`;
  if (n === 2) return dual;
  if (n >= 3 && n <= 10) return `${n} ${plural}`;
  return `${n} ${singular}`;
}

function formatParallelLabel(count: number): string {
  if (count === 1) return 'قسم واحد';
  if (count === 2) return 'قسمان متوازيان';
  if (count <= 10) return `${count} أقسام متوازية`;
  return `${count} قسماً متوازياً`;
}

function suggestNextParallelClassName(
  rows: AssignedClassRecognition[],
  existingAll: string[]
): string | null {
  if (rows.length === 0) return null;
  const existingSet = new Set(existingAll.map(normalizeClassLookupKey));
  const last = rows[rows.length - 1].className.trim();
  const match = last.match(/^(.*?)(\d+)\s*$/);
  const base = match ? match[1].trimEnd() : last;
  const sep = match && match[1].endsWith(' ') ? ' ' : match && match[1].endsWith('-') ? '-' : ' ';
  let nextNum = match ? Number(match[2]) + 1 : rows.length + 1;

  for (let i = 0; i < 30; i++) {
    const candidate = `${base}${sep}${nextNum}`.replace(/\s+/g, ' ').trim();
    if (!existingSet.has(normalizeClassLookupKey(candidate))) {
      return candidate;
    }
    nextNum++;
  }
  return null;
}

export const AssignedClassesPanel: React.FC<AssignedClassesPanelProps> = ({
  currentState,
  onApplied,
  onToast,
  onClose,
  onOpenClassBook,
}) => {
  // فهرس قراءة فقط للأقسام المحفوظة حالياً في مساحة العمل (دون تغيير أي بنية بيانات)
  const workspaceSnapshot = useMemo(() => {
    const savedKeys = getSavedLevelKeys(currentState.levelKey);
    const byLevelAndName = new Map<string, SavedClassMeta>();
    const allClassNames: string[] = [];
    const seenNames = new Set<string>();
    const fallbackOverrides: Record<string, string> = {};
    let totalSavedClasses = 0;

    // نضع المستوى المفتوح حالياً أولاً ثم باقي المستويات المحفوظة والظاهرة
    const orderedKeys = [
      currentState.levelKey,
      ...savedKeys.filter((k) => k !== currentState.levelKey),
    ];

    for (const lk of orderedKeys) {
      if (!CURRICULA[lk]) continue;
      const st = lk === currentState.levelKey ? currentState : loadSemesterState(lk);
      for (const cls of st.config.classes) {
        const cleanName = cls.nom.trim().replace(/\s+/g, ' ');
        if (!cleanName) continue;
        const normName = normalizeClassLookupKey(cleanName);
        const slots = Array.isArray(cls.slots) ? cls.slots : [];
        const configuredHours = slots.reduce(
          (sum, s) => sum + (Number(s.dur) || 0),
          0
        );
        byLevelAndName.set(`${lk}|${normName}`, {
          levelKey: lk,
          classId: cls.id,
          className: cleanName,
          slotsCount: slots.length,
          configuredHours,
        });
        totalSavedClasses++;
        if (!seenNames.has(normName)) {
          seenNames.add(normName);
          allClassNames.push(cleanName);
          fallbackOverrides[normName] = lk;
        }
      }
    }

    return {
      savedKeys,
      byLevelAndName,
      allClassNames,
      fallbackOverrides,
      totalSavedClasses,
    };
  }, [currentState]);

  const [rawInput, setRawInput] = useState<string>(() =>
    workspaceSnapshot.allClassNames.length > 0
      ? workspaceSnapshot.allClassNames.join('\n')
      : currentState.config.classes.map((c) => c.nom).join('\n')
  );

  // احتفاظ تلقائي بالمسلك الصحيح للأسماء المخصصة المحفوظة مسبقاً إن لم يتعرف عليها المطابق النصي
  const [manualOverrides, setManualOverrides] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    const parsed = parseAssignedClassesInput(
      workspaceSnapshot.allClassNames.join('\n')
    );
    for (const row of parsed) {
      const norm = normalizeClassLookupKey(row.className);
      const savedLk = workspaceSnapshot.fallbackOverrides[norm];
      if (savedLk && CURRICULA[savedLk] && row.levelKey !== savedLk) {
        initial[norm] = savedLk;
      }
    }
    return initial;
  });

  const [isolateLevels, setIsolateLevels] = useState<boolean>(true);
  const [cycleFilter, setCycleFilter] = useState<'ALL' | CycleKey>('ALL');

  const recognizedRows = useMemo<AssignedClassRecognition[]>(() => {
    const parsed = parseAssignedClassesInput(rawInput);
    return parsed.map((row) => {
      const overrideKey = manualOverrides[normalizeClassLookupKey(row.className)];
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

  // تجميع الأقسام المتوازية حسب المستوى والمسلك المعتمد
  const groupedTracks = useMemo<GroupedTrackBucket[]>(() => {
    const buckets = new Map<string, GroupedTrackBucket>();

    for (const row of recognizedRows) {
      const lk = row.levelKey;
      const cur = lk && CURRICULA[lk] ? CURRICULA[lk] : null;
      const bucketKey = lk || '__UNKNOWN__';
      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        const cycle = getCycleForTrackCode(cur?.trackCode);
        const meta = CYCLE_META[cycle];
        bucket = {
          key: bucketKey,
          levelKey: lk,
          cycle,
          cycleLabelAR: meta.labelAR,
          cycleLabelLTR: meta.labelLTR,
          curriculum: cur,
          rows: [],
          totalOfficialHours: 0,
        };
        buckets.set(bucketKey, bucket);
      }
      bucket.rows.push(row);
      bucket.totalOfficialHours += Number(row.weeklyHours) || 0;
    }

    return Array.from(buckets.values()).sort((a, b) => {
      // الأقسام غير المحددة في الأعلى إن وُجدت لسرعة تصحيحها، وإلا حسب السلك (2BAC -> 1BAC -> TC)
      const orderA = CYCLE_META[a.cycle].order;
      const orderB = CYCLE_META[b.cycle].order;
      if (orderA !== orderB) return orderA - orderB;
      if (a.levelKey === currentState.levelKey) return -1;
      if (b.levelKey === currentState.levelKey) return 1;
      return (a.curriculum?.short || '').localeCompare(b.curriculum?.short || '');
    });
  }, [recognizedRows, currentState.levelKey]);

  const cycleCounts = useMemo(() => {
    const counts: Record<CycleKey, number> = {
      '2BAC': 0,
      '1BAC': 0,
      TC: 0,
      UNKNOWN: 0,
    };
    for (const g of groupedTracks) {
      counts[g.cycle] += g.rows.length;
    }
    return counts;
  }, [groupedTracks]);

  const availableCycles = useMemo<CycleKey[]>(
    () =>
      (['2BAC', '1BAC', 'TC', 'UNKNOWN'] as CycleKey[]).filter(
        (c) => cycleCounts[c] > 0
      ),
    [cycleCounts]
  );

  const effectiveCycleFilter: 'ALL' | CycleKey =
    cycleFilter !== 'ALL' && cycleCounts[cycleFilter] === 0 ? 'ALL' : cycleFilter;

  const visibleGroups = useMemo(
    () =>
      effectiveCycleFilter === 'ALL'
        ? groupedTracks
        : groupedTracks.filter((g) => g.cycle === effectiveCycleFilter),
    [groupedTracks, effectiveCycleFilter]
  );

  const handleAppendClassName = (className: string) => {
    const clean = className.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    const existingLines = rawInput
      .split(/[\n\r،,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (
      existingLines.some(
        (l) => normalizeClassLookupKey(l) === normalizeClassLookupKey(clean)
      )
    ) {
      return;
    }
    setRawInput(existingLines.length ? `${existingLines.join('\n')}\n${clean}` : clean);
  };

  const handleRemoveClassLine = (className: string) => {
    const target = normalizeClassLookupKey(className);
    const nextLines = rawInput
      .split(/[\n\r،,;]+/)
      .map((s) => s.trim())
      .filter((s) => s && normalizeClassLookupKey(s) !== target);
    setRawInput(nextLines.join('\n'));
  };

  const handleLoadCurrentLevelOnly = () => {
    const lines = currentState.config.classes.map((c) => c.nom).filter(Boolean);
    setRawInput(lines.join('\n'));
    setCycleFilter('ALL');
  };

  const handleLoadAllSavedClasses = () => {
    setRawInput(workspaceSnapshot.allClassNames.join('\n'));
    setCycleFilter('ALL');
  };

  const handleApply = async (focusTarget?: { levelKey: string; className: string }) => {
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

    if (focusTarget && CURRICULA[focusTarget.levelKey]) {
      const targetState = loadSemesterState(focusTarget.levelKey);
      const matched = targetState.config.classes.find(
        (c) =>
          normalizeClassLookupKey(c.nom) ===
          normalizeClassLookupKey(focusTarget.className)
      );
      if (matched) {
        saveActiveLevelKey(focusTarget.levelKey);
        onApplied({
          ...res,
          primaryLevelKey: focusTarget.levelKey,
          primaryClassId: matched.id,
        });
        if (onOpenClassBook) {
          onOpenClassBook(focusTarget.levelKey, matched.id);
        }
        onToast(`تم اعتماد وفتح دفتر القسم: ${matched.nom}`);
        return;
      }
    }

    onApplied(res);
  };

  const handleQuickOpenSavedClass = (meta: SavedClassMeta) => {
    if (onOpenClassBook) {
      onOpenClassBook(meta.levelKey, meta.classId);
      onToast(`تم فتح دفتر القسم: ${meta.className}`);
      return;
    }
    const readOnly = isTabReadOnly();
    let hiddenKeys = loadHiddenLevelKeys();
    if (!readOnly) {
      if (hiddenKeys.includes(meta.levelKey)) {
        hiddenKeys = restoreHiddenLevelKeys([meta.levelKey]);
      }
      saveActiveLevelKey(meta.levelKey);
    }
    onApplied({
      recognizedKeys: workspaceSnapshot.savedKeys,
      primaryLevelKey: meta.levelKey,
      primaryClassId: meta.classId,
      hiddenKeys,
      totalClasses: workspaceSnapshot.totalSavedClasses,
      preservedDataClasses: 0,
    });
    onToast(`تم فتح دفتر القسم: ${meta.className}`);
  };

  const curriculumOptions = useMemo(() => Object.values(CURRICULA), []);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-teal-800" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              الأقسام المسندة والمسالك المعتمدة
            </h2>
            <p className="text-xs text-slate-600">
              أدخل أسماء الأقسام المسندة أو عدّلها، ليتم تجميع الأقسام المتوازية حسب المستوى والمسلك مع وصول مباشر لدفتر كل قسم.
            </p>
            {recognizedRows.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 tabular-nums pt-0.5">
                <span className="font-semibold text-teal-900">
                  {formatArabicCount(summary.resolved.length, 'قسم معتمد', 'قسمان معتمدان', 'أقسام معتمدة')}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  {formatArabicCount(summary.uniqueTrackKeys.length, 'مسلك', 'مسلكان', 'مسالك')}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  الغلاف الأسبوعي: <strong className="text-slate-900">{summary.totalWeeklyHours} س/أسبوع</strong>
                </span>
                {summary.unresolved.length > 0 && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-semibold text-rose-700">
                      {summary.unresolved.length} غير محدد
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            إغلاق
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Input & Quick-Add Column */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label
              htmlFor="assigned-classes-input"
              className="font-semibold text-slate-800"
            >
              قائمة الأقسام (من مسار أو جدول الحصص)
            </label>
            <div className="flex items-center gap-2 text-2xs">
              {workspaceSnapshot.savedKeys.length > 1 && (
                <button
                  type="button"
                  onClick={handleLoadAllSavedClasses}
                  className="text-teal-800 hover:text-teal-950 font-medium whitespace-nowrap"
                >
                  كل المستويات ({workspaceSnapshot.allClassNames.length})
                </button>
              )}
              {workspaceSnapshot.savedKeys.length > 1 && (
                <button
                  type="button"
                  onClick={handleLoadCurrentLevelOnly}
                  className="text-slate-500 hover:text-slate-800 whitespace-nowrap"
                >
                  الحالي فقط
                </button>
              )}
              {rawInput.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setRawInput('');
                    setManualOverrides({});
                    setCycleFilter('ALL');
                  }}
                  className="text-slate-500 hover:text-rose-700 whitespace-nowrap"
                >
                  مسح
                </button>
              )}
            </div>
          </div>

          <textarea
            id="assigned-classes-input"
            rows={7}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              'مثال (قسم في كل سطر):\n2BAC PC 1\n2BAC PC 2\n2BAC SVT 1\n1BAC SM 1\nTCS BIOF 1'
            }
            className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-teal-700 leading-relaxed"
          />

          <div className="space-y-2 pt-1">
            <div className="text-2xs font-medium text-slate-500">
              إضافة سريعة لصيغ متداولة:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_SAMPLE_CLASSES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleAppendClassName(sample)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-2xs font-medium bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-900 border border-slate-200 hover:border-teal-300 rounded-md transition-colors ltr-inline whitespace-nowrap"
                >
                  <Plus className="w-3 h-3 shrink-0" />
                  <span>{sample}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Grouped Parallel Class Cards Column */}
        <div className="lg:col-span-8 space-y-4">
          {/* Toolbar: Section Title + Cycle Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800">
              الأقسام المجمّعة حسب المستوى والمسلك
            </span>

            {availableCycles.length > 1 && (
              <div
                role="tablist"
                aria-label="تصفية حسب السلك"
                className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveCycleFilter === 'ALL'}
                  onClick={() => setCycleFilter('ALL')}
                  className={`px-2.5 py-1 text-2xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                    effectiveCycleFilter === 'ALL'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  الكل ({recognizedRows.length})
                </button>
                {availableCycles.map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    role="tab"
                    aria-selected={effectiveCycleFilter === cycle}
                    onClick={() => setCycleFilter(cycle)}
                    className={`px-2.5 py-1 text-2xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                      effectiveCycleFilter === cycle
                        ? 'bg-white text-slate-900 shadow-xs'
                        : cycle === 'UNKNOWN'
                          ? 'text-rose-700 hover:text-rose-900'
                          : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cycle === 'UNKNOWN' ? 'غير محدد' : CYCLE_META[cycle].labelLTR} ({cycleCounts[cycle]})
                  </button>
                ))}
              </div>
            )}
          </div>

          {recognizedRows.length === 0 ? (
            <div className="border border-dashed border-slate-300 rounded-lg p-7 text-center space-y-2">
              <p className="text-xs text-slate-600">
                أدخل أسماء الأقسام المسندة في الخانة المقابلة ليتم تجميع الأقسام المتوازية تلقائياً وإبراز مسالكها الرسمية.
              </p>
              {workspaceSnapshot.allClassNames.length > 0 && (
                <button
                  type="button"
                  onClick={handleLoadAllSavedClasses}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استرجاع الأقسام المحفوظة ({workspaceSnapshot.allClassNames.length})</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4 max-h-[34rem] overflow-y-auto app-thin-scroll pe-0.5">
              {visibleGroups.map((group) => {
                const isUnknownGroup = !group.levelKey;
                const isCurrentLevelGroup =
                  Boolean(group.levelKey) && group.levelKey === currentState.levelKey;
                const nextParallelSuggestion = !isUnknownGroup
                  ? suggestNextParallelClassName(
                      group.rows,
                      recognizedRows.map((r) => r.className)
                    )
                  : null;

                return (
                  <section
                    key={group.key}
                    className={`rounded-xl border p-3.5 space-y-3 ${
                      isUnknownGroup
                        ? 'border-rose-200 bg-rose-50/35'
                        : isCurrentLevelGroup
                          ? 'border-teal-200 bg-teal-50/25'
                          : 'border-slate-200 bg-slate-50/45'
                    }`}
                  >
                    {/* Level / Parallel Group Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span
                            className={`font-bold ${
                              isUnknownGroup ? 'text-rose-800' : 'text-teal-900'
                            }`}
                          >
                            {group.cycleLabelAR}
                          </span>
                          {group.curriculum && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-semibold text-slate-900">
                                {group.curriculum.name}
                              </span>
                            </>
                          )}
                          {isCurrentLevelGroup && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="text-2xs font-semibold text-teal-800">
                                المستوى المفتوح
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-2xs text-slate-600 tabular-nums">
                          {group.curriculum && (
                            <>
                              <span className="ltr-inline font-medium text-slate-700">
                                {group.curriculum.short}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">/</span>
                              <span className="ltr-inline text-slate-500">
                                {group.curriculum.nameFR}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                            </>
                          )}
                          <span className="font-semibold text-slate-800">
                            {formatParallelLabel(group.rows.length)}
                          </span>
                          {group.curriculum && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span>{group.curriculum.weeklyHours} س/أسبوع للقسم</span>
                              {group.rows.length > 1 && (
                                <>
                                  <span aria-hidden="true" className="text-slate-300">·</span>
                                  <span>المجموع {group.totalOfficialHours} س</span>
                                </>
                              )}
                              {group.curriculum.coefficient != null && (
                                <>
                                  <span aria-hidden="true" className="text-slate-300">·</span>
                                  <span>المعامل {group.curriculum.coefficient}</span>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {nextParallelSuggestion && (
                        <button
                          type="button"
                          onClick={() => handleAppendClassName(nextParallelSuggestion)}
                          title={`إضافة قسم موازٍ: ${nextParallelSuggestion}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-2xs font-semibold text-teal-900 bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3 h-3" />
                          <span>قسم موازٍ</span>
                        </button>
                      )}
                    </div>

                    {/* Parallel Class Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {group.rows.map((row) => {
                        const isUnknown = !row.levelKey;
                        const isAmbiguous = row.confidence === 'ambiguous';
                        const normName = normalizeClassLookupKey(row.className);
                        const savedMeta = row.levelKey
                          ? workspaceSnapshot.byLevelAndName.get(
                              `${row.levelKey}|${normName}`
                            )
                          : undefined;
                        const rowCurriculum =
                          row.levelKey && CURRICULA[row.levelKey]
                            ? CURRICULA[row.levelKey]
                            : null;

                        return (
                          <article
                            key={row.id}
                            className={`rounded-lg border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                              isUnknown
                                ? 'bg-white border-rose-300'
                                : isAmbiguous
                                  ? 'bg-white border-amber-300'
                                  : 'bg-white border-slate-200 hover:border-teal-300'
                            }`}
                          >
                            {/* Card Header: Class Name & Remove */}
                            <div className="space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {isUnknown ? (
                                    <AlertCircle
                                      className="w-4 h-4 text-rose-600 shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : isAmbiguous ? (
                                    <AlertCircle
                                      className="w-4 h-4 text-amber-600 shrink-0"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <CheckCircle2
                                      className="w-4 h-4 text-emerald-600 shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <h3 className="text-sm font-bold text-slate-900 ltr-inline truncate">
                                    {row.className}
                                  </h3>
                                  {row.isBiofHint && (
                                    <span className="text-2xs font-semibold text-sky-800 ltr-inline shrink-0">
                                      · BIOF
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveClassLine(row.className)}
                                  title="إزالة القسم من القائمة"
                                  aria-label={`إزالة القسم ${row.className}`}
                                  className="p-1 -m-1 text-slate-400 hover:text-rose-700 rounded transition-colors shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Track & Level RTL/LTR Metadata */}
                              {rowCurriculum ? (
                                <div className="space-y-0.5 text-2xs">
                                  <div className="text-slate-700 font-medium truncate">
                                    {rowCurriculum.cover}
                                  </div>
                                  <div className="text-slate-500 ltr-inline truncate">
                                    {rowCurriculum.short} · {rowCurriculum.nameFR}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-2xs text-rose-700">
                                  {row.reason}
                                </div>
                              )}

                              {/* Weekly Hours & Timetable Status */}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 text-2xs text-slate-600 tabular-nums">
                                <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                                  <Clock className="w-3 h-3 text-teal-800 shrink-0" />
                                  {row.weeklyHours !== null
                                    ? `${row.weeklyHours} س/أسبوع`
                                    : 'غلاف غير محدد'}
                                </span>
                                {savedMeta ? (
                                  <>
                                    <span aria-hidden="true" className="text-slate-300">·</span>
                                    <span>
                                      {savedMeta.slotsCount > 0
                                        ? `${formatArabicCount(savedMeta.slotsCount, 'حصة مجدولة', 'حصتان مجدولتان', 'حصص مجدولة')} (${savedMeta.configuredHours} س)`
                                        : 'بلا توقيت بعد'}
                                    </span>
                                  </>
                                ) : !isUnknown ? (
                                  <>
                                    <span aria-hidden="true" className="text-slate-300">·</span>
                                    <span className="text-amber-700 font-medium">
                                      جديد (غير مفعّل بعد)
                                    </span>
                                  </>
                                ) : null}
                              </div>
                            </div>

                            {/* Track Selector + Quick Access to Class Notebook */}
                            <div className="pt-2 border-t border-slate-100 space-y-2">
                              <select
                                value={row.levelKey || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setManualOverrides((prev) => ({
                                    ...prev,
                                    [normName]: val,
                                  }));
                                }}
                                aria-label={`المسلك المعتمد للقسم ${row.className}`}
                                className={`w-full text-2xs font-semibold border rounded-md px-2 py-1.5 focus:outline-none ${
                                  isUnknown
                                    ? 'border-rose-300 bg-rose-50/40 text-rose-900'
                                    : isAmbiguous
                                      ? 'border-amber-300 bg-amber-50/40 text-amber-950'
                                      : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300'
                                }`}
                              >
                                <option value="">— اختر المسلك المعتمد —</option>
                                {curriculumOptions.map((lv) => (
                                  <option key={lv.key} value={lv.key}>
                                    {lv.short} — {lv.cover}
                                  </option>
                                ))}
                              </select>

                              {savedMeta ? (
                                <button
                                  type="button"
                                  onClick={() => handleQuickOpenSavedClass(savedMeta)}
                                  className="w-full inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-teal-50 hover:bg-teal-100/80 text-teal-950 border border-teal-200/80 text-xs font-semibold transition-colors whitespace-nowrap"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <BookOpen className="w-3.5 h-3.5 text-teal-800 shrink-0" />
                                    <span>فتح دفتر القسم</span>
                                  </span>
                                  <ArrowUpLeft className="w-3.5 h-3.5 text-teal-800 shrink-0" />
                                </button>
                              ) : row.levelKey ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleApply({
                                      levelKey: row.levelKey!,
                                      className: row.className,
                                    })
                                  }
                                  className="w-full inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-slate-50 hover:bg-teal-50 text-slate-800 hover:text-teal-950 border border-slate-200 hover:border-teal-300 text-xs font-semibold transition-colors whitespace-nowrap"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <BookOpen className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                                    <span>اعتماد وفتح الدفتر</span>
                                  </span>
                                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                </button>
                              ) : (
                                <div className="text-2xs text-rose-700 px-1">
                                  اختر المسلك المعتمد أعلاه لتفعيل الوصول إلى دفتر القسم.
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {summary.unresolved.length > 0 && (
            <div className="text-2xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              يوجد {summary.unresolved.length} قسم لم يُحدد مسلكه بعد — اختر مسلكه من القائمة داخل البطاقة لإدراجه ضمن الأقسام المعتمدة.
            </div>
          )}

          {/* Footer Action Bar */}
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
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
              onClick={() => handleApply()}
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
