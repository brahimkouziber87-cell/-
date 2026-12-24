import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarDays,
  CalendarClock,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CURRICULA, type BuiltCurriculum, levelPeriodLabel } from '../data/curricula';
import type { ClassConfig, SemesterState, TimeSlot } from '../types';
import {
  DAYS_AR,
  doSlotsOverlap,
  formatSessionDurationAR,
  getDefaultSlots,
  sortHolidaysByDate,
} from '../utils/schedule';
import {
  buildSeasonDefaultHolidays,
  getSavedLevelKeys,
  hasSavedLevelData,
  loadSemesterState,
  makeUid,
  type ApplyAssignedClassesResult,
} from '../utils/storage';
import { OFFICIAL_TEXTBOOKS_BY_TRACK } from '../data/textbookRefs';
import { AssignedClassesPanel } from './AssignedClassesPanel';

interface SetupViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  activeClassId: string;
  setActiveClassId: (id: string) => void;
  hiddenLevelKeys: string[];
  onSwitchLevel: (nextKey: string) => void;
  onDeleteLevels: (targetKeys: string[], hideFromList?: boolean) => void;
  onRestoreLevels: (keysToRestore: string[]) => void;
  onApplyAssignedClasses?: (res: ApplyAssignedClassesResult) => void;
  onOpenClassBook?: (levelKey: string, classId: string) => void;
  onFactoryReset?: () => void | Promise<void>;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onToast: (msg: string) => void;
}

export const SetupView: React.FC<SetupViewProps> = ({
  state,
  curriculum,
  activeClassId,
  setActiveClassId,
  hiddenLevelKeys,
  onSwitchLevel,
  onDeleteLevels,
  onRestoreLevels,
  onApplyAssignedClasses,
  onOpenClassBook,
  onFactoryReset,
  onUpdateState,
  onToast,
}) => {
  const [newClassName, setNewClassName] = useState('');
  const [newClassBoys, setNewClassBoys] = useState('');
  const [newClassGirls, setNewClassGirls] = useState('');
  const [newClassTpl, setNewClassTpl] = useState('std');
  const [classErr, setClassErr] = useState('');
  const [pendingDeleteTarget, setPendingDeleteTarget] = useState<{
    keys: string[];
    label: string;
  } | null>(null);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);
  const [showHiddenLevels, setShowHiddenLevels] = useState(false);
  const [gridTargetClassId, setGridTargetClassId] = useState<string>(
    () => activeClassId || state.config.classes[0]?.id || ''
  );
  const [gridQuickDur, setGridQuickDur] = useState<number>(2);
  const [gridScope, setGridScope] = useState<'level' | 'all'>('all');

  const hiddenSet = useMemo(() => new Set(hiddenLevelKeys), [hiddenLevelKeys]);
  const visibleLevels = useMemo(
    () =>
      Object.values(CURRICULA).filter(
        (lv) => !hiddenSet.has(lv.key) || lv.key === state.levelKey
      ),
    [hiddenSet, state.levelKey]
  );
  const trackGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        trackCode: string;
        cover: string;
        short: string;
        levels: typeof visibleLevels;
      }
    >();
    visibleLevels.forEach((lv) => {
      const existing = map.get(lv.trackCode);
      if (existing) {
        existing.levels.push(lv);
      } else {
        map.set(lv.trackCode, {
          trackCode: lv.trackCode,
          cover: lv.cover,
          short: lv.short,
          levels: [lv],
        });
      }
    });
    return Array.from(map.values());
  }, [visibleLevels]);

  const hiddenLevelsList = useMemo(
    () =>
      Object.values(CURRICULA).filter(
        (lv) => hiddenSet.has(lv.key) && lv.key !== state.levelKey
      ),
    [hiddenSet, state.levelKey]
  );

  const c = state.config;

  const effectiveGridTargetClassId = useMemo(
    () =>
      c.classes.some((k) => k.id === gridTargetClassId)
        ? gridTargetClassId
        : c.classes[0]?.id || '',
    [c.classes, gridTargetClassId]
  );

  const otherLevelClasses = useMemo(() => {
    const keys = getSavedLevelKeys(state.levelKey).filter((k) => k !== state.levelKey);
    const list: Array<{
      levelKey: string;
      levelShort: string;
      classId: string;
      className: string;
      slots: TimeSlot[];
    }> = [];
    keys.forEach((k) => {
      const cur = CURRICULA[k];
      if (!cur) return;
      const st = loadSemesterState(k);
      st.config.classes.forEach((cls) => {
        list.push({
          levelKey: k,
          levelShort: cur.short,
          classId: cls.id,
          className: cls.nom,
          slots: cls.slots || [],
        });
      });
    });
    return list;
  }, [state.levelKey]);

  const toMinutes = (h: string): number => {
    const [hh, mm] = (h || '').split(':').map(Number);
    return Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : -1;
  };

  const formatSlotEnd = (h: string, dur: number): string => {
    const m = toMinutes(h);
    if (m < 0) return '';
    const end = m + Math.max(1, Number(dur) || 1) * 60;
    return `${String(Math.floor(end / 60) % 24).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
  };

  const gridPeriodCols = useMemo(() => {
    if (c.scheduleSystem === 'continuous') {
      return ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30'];
    }
    if (c.scheduleSystem === 'custom') {
      const set = new Set<string>([
        '08:00',
        '09:00',
        '10:00',
        '11:00',
        '14:00',
        '15:00',
        '16:00',
        '17:00',
      ]);
      const allCls = [
        ...c.classes.map((k) => k.slots),
        ...(gridScope === 'all' ? otherLevelClasses.map((o) => o.slots) : []),
      ];
      allCls.forEach((slots) => {
        slots.forEach((s) => {
          const m = toMinutes(s.h);
          if (m < 0) return;
          for (let off = 0; off < Math.max(1, Number(s.dur) || 1); off++) {
            const tm = m + off * 60;
            set.add(
              `${String(Math.floor(tm / 60) % 24).padStart(2, '0')}:${String(tm % 60).padStart(2, '0')}`
            );
          }
        });
      });
      return Array.from(set).sort((a, b) => toMinutes(a) - toMinutes(b));
    }
    return ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
  }, [c.scheduleSystem, c.classes, otherLevelClasses, gridScope]);

  const totalLevelWeeklyHours = useMemo(
    () =>
      c.classes.reduce(
        (sum, cls) => sum + cls.slots.reduce((a, s) => a + Math.max(1, Number(s.dur) || 1), 0),
        0
      ),
    [c.classes]
  );

  const totalAllLevelsWeeklyHours = useMemo(
    () =>
      totalLevelWeeklyHours +
      otherLevelClasses.reduce(
        (sum, o) => sum + o.slots.reduce((a, s) => a + Math.max(1, Number(s.dur) || 1), 0),
        0
      ),
    [totalLevelWeeklyHours, otherLevelClasses]
  );

  const timePresetOptions = useMemo(
    () =>
      c.scheduleSystem === 'continuous'
        ? ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30']
        : ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'],
    [c.scheduleSystem]
  );

  const updateCfg = (field: keyof SemesterState['config'], value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      config: { ...prev.config, [field]: value },
    }));
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const nom = newClassName.trim().replace(/\s+/g, ' ');
    if (!nom) {
      setClassErr('أدخل اسم القسم.');
      return;
    }
    if (c.classes.some((k) => k.nom.trim().toLowerCase() === nom.toLowerCase())) {
      setClassErr('هذا القسم موجود مسبقا.');
      return;
    }
    setClassErr('');
    const slots =
      newClassTpl === 'empty'
        ? []
        : newClassTpl === 'std'
          ? getDefaultSlots(curriculum.level.weeklyHours, c.classes.length)
          : (c.classes[Number(newClassTpl)]?.slots || []).map((s) => ({ ...s }));

    const newCls: ClassConfig = {
      id: makeUid('C'),
      nom,
      g: newClassBoys === '' ? '' : Number(newClassBoys),
      f: newClassGirls === '' ? '' : Number(newClassGirls),
      slots,
    };
    onUpdateState((prev) => ({
      ...prev,
      config: { ...prev.config, classes: [...prev.config.classes, newCls] },
    }));
    setNewClassName('');
    setNewClassBoys('');
    setNewClassGirls('');
    onToast(`أُضيف القسم ${nom}`);
  };

  const moveClass = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= c.classes.length) return;
    onUpdateState((prev) => {
      const next = [...prev.config.classes];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, config: { ...prev.config, classes: next } };
    });
  };

  const deleteClass = (idx: number) => {
    const cls = c.classes[idx];
    if (!cls || c.classes.length <= 1) return;
    onUpdateState((prev) => {
      const nextReal = Object.fromEntries(
        Object.entries(prev.real).filter(([k]) => !k.startsWith(`${cls.id}|`))
      );
      const nextEv = Object.fromEntries(
        Object.entries(prev.ev).filter(([k]) => !k.startsWith(`${cls.id}|`))
      );
      const nextClasses = prev.config.classes.filter((_, i) => i !== idx);
      if (activeClassId === cls.id && nextClasses[0]) {
        setActiveClassId(nextClasses[0].id);
      }
      return {
        ...prev,
        config: { ...prev.config, classes: nextClasses },
        real: nextReal,
        ev: nextEv,
        students: prev.students.filter((st) => st.classId !== cls.id),
        freeSessions: prev.freeSessions.filter((fs) => fs.classId !== cls.id),
      };
    });
    onToast(`حُذف القسم ${cls.nom}`);
  };

  const updateClassField = (idx: number, field: 'nom' | 'g' | 'f', value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === idx
            ? {
                ...cls,
                [field]:
                  field === 'nom' ? value : value === '' ? '' : Math.max(0, Number(value)),
              }
            : cls
        ),
      },
    }));
  };

  const updateSlot = (
    clsIdx: number,
    slotIdx: number,
    field: 'd' | 'h' | 'dur',
    value: string
  ) => {
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) => {
          if (i !== clsIdx) return cls;
          return {
            ...cls,
            slots: cls.slots.map((s, si) =>
              si === slotIdx
                ? { ...s, [field]: field === 'h' ? value : Number(value) }
                : s
            ),
          };
        }),
      },
    }));
  };

  const addSlot = (clsIdx: number) => {
    const defaultStart = '08:00';
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === clsIdx
            ? { ...cls, slots: [...cls.slots, { d: 1, h: defaultStart, dur: 1 }] }
            : cls
        ),
      },
    }));
  };

  const sortSlotsChrono = (slots: TimeSlot[]): TimeSlot[] =>
    [...slots].sort((a, b) => Number(a.d) - Number(b.d) || toMinutes(a.h) - toMinutes(b.h));

  const sortClassSlots = (clsIdx: number) => {
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === clsIdx ? { ...cls, slots: sortSlotsChrono(cls.slots) } : cls
        ),
      },
    }));
    onToast('تم ترتيب حصص القسم زمنياً');
  };

  const resetClassSlotsToStandard = (clsIdx: number) => {
    const base = getDefaultSlots(curriculum.level.weeklyHours, clsIdx);
    const defaults =
      c.scheduleSystem === 'continuous'
        ? base.map((s) =>
            s.h === '14:00' ? { ...s, h: '12:30' } : s.h === '16:00' ? { ...s, h: '14:30' } : s
          )
        : base;
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === clsIdx ? { ...cls, slots: sortSlotsChrono(defaults) } : cls
        ),
      },
    }));
    onToast(
      c.scheduleSystem === 'continuous'
        ? 'تم ضبط حصص القسم على التوقيت المستمر (08:00–16:30)'
        : 'تم ضبط حصص القسم على التوقيت الاعتيادي (08:00–12:00 / 14:00–18:00)'
    );
  };

  const autoAssignNonConflictingSlots = (clsIdx: number) => {
    const targetCls = c.classes[clsIdx];
    if (!targetCls) return;
    const weeklyTarget = Math.max(1, Number(curriculum.level.weeklyHours) || 4);
    const blocks: number[] =
      weeklyTarget === 7
        ? [2, 2, 2, 1]
        : weeklyTarget === 5
          ? [2, 2, 1]
          : weeklyTarget === 4
            ? [2, 2]
            : weeklyTarget === 2
              ? [1, 1]
              : Array.from(
                  { length: Math.floor(weeklyTarget / 2) },
                  () => 2
                ).concat(weeklyTarget % 2 === 1 ? [1] : []);

    const occupied: TimeSlot[] = [
      ...c.classes.filter((_, idx) => idx !== clsIdx).flatMap((k) => k.slots),
      ...otherLevelClasses.flatMap((o) => o.slots),
    ];

    const startPool2h =
      c.scheduleSystem === 'continuous'
        ? ['08:00', '10:00', '12:30', '14:30']
        : ['08:00', '10:00', '14:00', '16:00'];
    const startPool1h =
      c.scheduleSystem === 'continuous'
        ? ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30']
        : ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

    const picked: TimeSlot[] = [];
    const usedDays = new Set<number>();

    const tryPick = (dur: number, allowSameDay: boolean): TimeSlot | null => {
      const starts = dur >= 2 ? startPool2h : startPool1h;
      // Rotate starting day based on clsIdx for balanced weekly spread
      const days = [1, 2, 3, 4, 5, 6];
      for (let dShift = 0; dShift < days.length; dShift++) {
        const d = days[(dShift + clsIdx) % days.length];
        if (!allowSameDay && usedDays.has(d)) continue;
        for (const h of starts) {
          const candidate: TimeSlot = { d, h, dur };
          const clash =
            occupied.some((s) => doSlotsOverlap(candidate, s)) ||
            picked.some((s) => doSlotsOverlap(candidate, s));
          if (!clash) return candidate;
        }
      }
      return null;
    };

    for (const dur of blocks) {
      const slot = tryPick(dur, false) || tryPick(dur, true);
      if (slot) {
        picked.push(slot);
        usedDays.add(slot.d);
      }
    }

    if (!picked.length) {
      onToast('لم يتم العثور على فراغات زمنية كافية بدون تعارض في جدول الحصص');
      return;
    }

    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === clsIdx ? { ...cls, slots: sortSlotsChrono(picked) } : cls
        ),
      },
    }));
    const placedHours = picked.reduce((a, s) => a + s.dur, 0);
    onToast(
      `تم التوزيع الآلي بدون تعارض للقسم ${targetCls.nom} (${placedHours}/${weeklyTarget} س)`
    );
  };

  const handleToggleGridCell = (day: number, periodStart: string) => {
    const targetCls = c.classes.find((k) => k.id === effectiveGridTargetClassId);
    if (!targetCls) return;

    const pMin = toMinutes(periodStart);
    const matchingIndex = targetCls.slots.findIndex((s) => {
      if (Number(s.d) !== day) return false;
      const sMin = toMinutes(s.h);
      const sEnd = sMin + Math.max(1, Number(s.dur) || 1) * 60;
      return pMin >= sMin && pMin < sEnd;
    });

    if (matchingIndex >= 0) {
      const removed = targetCls.slots[matchingIndex];
      onUpdateState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          classes: prev.config.classes.map((cls) =>
            cls.id === targetCls.id
              ? { ...cls, slots: cls.slots.filter((_, si) => si !== matchingIndex) }
              : cls
          ),
        },
      }));
      onToast(
        `أُزيلت حصة ${targetCls.nom} (${DAYS_AR[day]} ${removed.h} · ${formatSessionDurationAR(removed.dur)})`
      );
      return;
    }

    // Prevent invalid 2h slot bridging lunch break (11:00 + 2h -> 13:00 in standard mode)
    const effectiveDur =
      c.scheduleSystem === 'standard' && periodStart === '11:00' && gridQuickDur > 1
        ? 1
        : c.scheduleSystem === 'continuous' && periodStart === '11:00' && gridQuickDur > 1
          ? 1
          : gridQuickDur;

    const newSlot: TimeSlot = { d: day, h: periodStart, dur: effectiveDur };
    const hasClash =
      c.classes.some(
        (k) => k.id !== targetCls.id && k.slots.some((s) => doSlotsOverlap(newSlot, s))
      ) || otherLevelClasses.some((o) => o.slots.some((s) => doSlotsOverlap(newSlot, s)));

    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls) =>
          cls.id === targetCls.id
            ? { ...cls, slots: sortSlotsChrono([...cls.slots, newSlot]) }
            : cls
        ),
      },
    }));
    onToast(
      hasClash
        ? `أُضيفت حصة ${targetCls.nom} (${DAYS_AR[day]} ${periodStart}) — تنبيه: يوجد تعارض زمني!`
        : `أُضيفت حصة ${targetCls.nom}: ${DAYS_AR[day]} ${periodStart} (${formatSessionDurationAR(effectiveDur)})`
    );
  };

  const removeSlot = (clsIdx: number, slotIdx: number) => {
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === clsIdx
            ? { ...cls, slots: cls.slots.filter((_, si) => si !== slotIdx) }
            : cls
        ),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Automatic Assigned Classes -> Official Tracks Recognition */}
      {onApplyAssignedClasses && (
        <AssignedClassesPanel
          key={state.levelKey}
          currentState={state}
          onApplied={onApplyAssignedClasses}
          onOpenClassBook={onOpenClassBook}
          onToast={onToast}
        />
      )}

      {/* General Institution Info */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">المعطيات المؤسساتية والتنظيمية</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-600 mb-1">الأستاذ (بالعربية)</label>
            <input
              type="text"
              value={c.prof}
              onChange={(e) => updateCfg('prof', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">الأستاذ (بالفرنسية)</label>
            <input
              type="text"
              value={c.profFR}
              onChange={(e) => updateCfg('profFR', e.target.value)}
              className="w-full ltr-inline border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">الموسم الدراسي</label>
            <input
              type="text"
              value={c.annee}
              onChange={(e) => updateCfg('annee', e.target.value)}
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">المؤسسة (بالعربية)</label>
            <input
              type="text"
              value={c.lycee}
              onChange={(e) => updateCfg('lycee', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">المؤسسة (بالفرنسية)</label>
            <input
              type="text"
              value={c.lyceeFR}
              onChange={(e) => updateCfg('lyceeFR', e.target.value)}
              className="w-full ltr-inline border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">الأكاديمية الجهوية</label>
            <input
              type="text"
              value={c.academie}
              onChange={(e) => updateCfg('academie', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">المديرية الإقليمية (عربي)</label>
            <input
              type="text"
              value={c.direction}
              onChange={(e) => updateCfg('direction', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">بداية الأسبوع الدراسي 1</label>
            <input
              type="date"
              value={c.week1}
              onChange={(e) => updateCfg('week1', e.target.value)}
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">نظام التوقيت المدرسي (لجدول الحصص)</label>
            <select
              value={c.scheduleSystem}
              onChange={(e) => updateCfg('scheduleSystem', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="standard">التوقيت العادي (08:00–12:00 / 14:00–18:00)</option>
              <option value="continuous">التوقيت المستمر (08:00–12:00 / 12:30–16:30)</option>
              <option value="custom">توقيت مخصص (يُستنتج آليا من حصصك في LaTeX)</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-slate-600 mb-1">
              الكتاب المدرسي المعتمد لهذا المستوى (اختياري — ينعكس تلقائياً في الجذاذات والتمارين)
            </label>
            <input
              type="text"
              list="track-textbooks-list"
              value={c.preferredTextbook || ''}
              onChange={(e) => updateCfg('preferredTextbook', e.target.value)}
              placeholder={
                OFFICIAL_TEXTBOOKS_BY_TRACK[curriculum.level.trackCode]?.ar ||
                'مثال: المفيد في الرياضيات / في رحاب الرياضيات'
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
            <datalist id="track-textbooks-list">
              {OFFICIAL_TEXTBOOKS_BY_TRACK[curriculum.level.trackCode] && (
                <>
                  <option value={OFFICIAL_TEXTBOOKS_BY_TRACK[curriculum.level.trackCode].ar} />
                  <option value={OFFICIAL_TEXTBOOKS_BY_TRACK[curriculum.level.trackCode].biof} />
                </>
              )}
            </datalist>
          </div>
        </div>
      </div>

      {/* Assigned Classes & Timetables */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            الأقسام المسندة وجداول الحصص ({c.classes.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            الغلاف الزمني الأسبوعي الرسمي لهذا المستوى:{' '}
            <strong className="tabular-nums">{curriculum.level.weeklyHours} ساعات</strong> أسبوعيا.
          </p>
        </div>

        {/* Add Class Form */}
        <form
          onSubmit={handleAddClass}
          className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
        >
          <div className="text-xs font-bold text-teal-900">إضافة قسم جديد</div>
          <div className="flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block text-slate-600 mb-1">اسم القسم</label>
              <input
                type="text"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder={curriculum.level.defaultClasses[0]}
                className="ltr-inline border border-slate-300 rounded-lg px-3 py-1.5 bg-white w-40"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">ذكور</label>
              <input
                type="number"
                min={0}
                value={newClassBoys}
                onChange={(e) => setNewClassBoys(e.target.value)}
                className="font-mono-num border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white w-20"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">إناث</label>
              <input
                type="number"
                min={0}
                value={newClassGirls}
                onChange={(e) => setNewClassGirls(e.target.value)}
                className="font-mono-num border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white w-20"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1">نموذج جدول الحصص</label>
              <select
                value={newClassTpl}
                onChange={(e) => setNewClassTpl(e.target.value)}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              >
                <option value="std">
                  نموذج {curriculum.level.weeklyHours} س أسبوعيا
                </option>
                <option value="empty">فارغ</option>
                {c.classes.map((k, ki) => (
                  <option key={k.id} value={String(ki)}>
                    نسخ حصص {k.nom}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-4 py-1.5 font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900"
            >
              <Plus className="w-3.5 h-3.5" />
              إضافة القسم
            </button>
          </div>
          {classErr && <p className="text-xs text-red-700">{classErr}</p>}
        </form>

        {/* Interactive Weekly Timetable Matrix */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="p-3.5 sm:p-4 bg-slate-50 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-teal-800 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    الشبكة التفاعلية لاستعمال الزمن الأسبوعي
                  </h3>
                  <p className="text-2xs text-slate-500">
                    اختر قسماً ثم انقر على أي خانة في الجدول لإضافة الحصة أو إزالتها مباشرة.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-mono-num">
                  غلاف المستوى: <strong>{totalLevelWeeklyHours} س</strong>
                  {otherLevelClasses.length > 0 && (
                    <span className="text-slate-500">
                      {' '}
                      · الإجمالي العام: <strong className="text-teal-900">{totalAllLevelsWeeklyHours} س</strong>
                    </span>
                  )}
                </span>
                {otherLevelClasses.length > 0 && (
                  <div className="inline-flex rounded-lg border border-slate-300 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setGridScope('level')}
                      className={`px-2.5 py-1 text-2xs font-semibold transition-colors ${
                        gridScope === 'level'
                          ? 'bg-teal-900 text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      هذا المستوى
                    </button>
                    <button
                      type="button"
                      onClick={() => setGridScope('all')}
                      className={`px-2.5 py-1 text-2xs font-semibold transition-colors ${
                        gridScope === 'all'
                          ? 'bg-teal-900 text-white'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      كل المستويات
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-2xs font-semibold text-slate-600">القسم النشط للتوزيع:</span>
                {c.classes.map((cls) => {
                  const isTarget = cls.id === effectiveGridTargetClassId;
                  const clsH = cls.slots.reduce((a, s) => a + Math.max(1, Number(s.dur) || 1), 0);
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => setGridTargetClassId(cls.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-2xs font-semibold transition-colors ${
                        isTarget
                          ? 'bg-teal-900 text-white border-teal-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="ltr-inline">{cls.nom}</span>
                      <span
                        className={`font-mono-num ${
                          isTarget
                            ? 'text-amber-300'
                            : clsH === curriculum.level.weeklyHours
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                        }`}
                      >
                        ({clsH}/{curriculum.level.weeklyHours}س)
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 text-2xs">
                <span className="text-slate-600 font-semibold">مدة النقرة:</span>
                {[1, 2].map((dVal) => (
                  <button
                    key={dVal}
                    type="button"
                    onClick={() => setGridQuickDur(dVal)}
                    className={`px-2 py-0.5 rounded border font-semibold transition-colors ${
                      gridQuickDur === dVal
                        ? 'bg-teal-800 text-white border-teal-800'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {formatSessionDurationAR(dVal)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-2xs">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-700">
                  <th className="py-2 px-2.5 text-right font-bold border-l border-slate-200 w-20">
                    اليوم
                  </th>
                  {gridPeriodCols.map((colStart) => (
                    <th
                      key={colStart}
                      className="py-2 px-1.5 text-center font-mono-num font-semibold border-l border-slate-200 min-w-[78px]"
                    >
                      <span className="ltr-inline">
                        {colStart}–{formatSlotEnd(colStart, 1)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5, 6].map((dayIdx) => (
                  <tr key={dayIdx} className="border-b border-slate-200 last:border-b-0">
                    <td className="py-2 px-2.5 font-bold text-slate-800 bg-slate-50/70 border-l border-slate-200">
                      {DAYS_AR[dayIdx]}
                    </td>
                    {gridPeriodCols.map((colStart) => {
                      const colMin = toMinutes(colStart);
                      const colEnd = colMin + 60;
                      const currentMatches: Array<{
                        cls: ClassConfig;
                        slot: TimeSlot;
                        isStart: boolean;
                      }> = [];
                      c.classes.forEach((cls) => {
                        cls.slots.forEach((s) => {
                          if (Number(s.d) !== dayIdx) return;
                          const sMin = toMinutes(s.h);
                          const sEnd = sMin + Math.max(1, Number(s.dur) || 1) * 60;
                          if (sMin < colEnd && colMin < sEnd) {
                            currentMatches.push({
                              cls,
                              slot: s,
                              isStart: colMin >= sMin && colMin < sMin + 60,
                            });
                          }
                        });
                      });

                      const otherMatches: Array<{
                        className: string;
                        levelShort: string;
                        slot: TimeSlot;
                      }> = [];
                      if (gridScope === 'all') {
                        otherLevelClasses.forEach((o) => {
                          o.slots.forEach((s) => {
                            if (Number(s.d) !== dayIdx) return;
                            const sMin = toMinutes(s.h);
                            const sEnd = sMin + Math.max(1, Number(s.dur) || 1) * 60;
                            if (sMin < colEnd && colMin < sEnd) {
                              otherMatches.push({
                                className: o.className,
                                levelShort: o.levelShort,
                                slot: s,
                              });
                            }
                          });
                        });
                      }

                      const totalEntries = currentMatches.length + otherMatches.length;
                      const isClash = totalEntries > 1;
                      const hasTarget = currentMatches.some(
                        (m) => m.cls.id === effectiveGridTargetClassId
                      );

                      return (
                        <td
                          key={colStart}
                          className="p-1 border-l border-slate-200 text-center align-middle"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleGridCell(dayIdx, colStart)}
                            className={`w-full min-h-[42px] rounded-md px-1 py-1 flex flex-col items-center justify-center gap-0.5 transition-colors border ${
                              isClash
                                ? 'bg-red-50 border-red-400 text-red-900 hover:bg-red-100'
                                : hasTarget
                                  ? 'bg-teal-800 border-teal-900 text-white hover:bg-teal-900'
                                  : currentMatches.length > 0
                                    ? 'bg-teal-50 border-teal-200 text-teal-950 hover:bg-teal-100'
                                    : otherMatches.length > 0
                                      ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200/70'
                                      : 'bg-white border-transparent hover:border-slate-300 hover:bg-slate-50 text-slate-300'
                            }`}
                            title={
                              hasTarget
                                ? 'انقر لإزالة حصة القسم النشط من هذا التوقيت'
                                : `انقر لإضافة حصة (${formatSessionDurationAR(gridQuickDur)}) للقسم النشط`
                            }
                          >
                            {totalEntries === 0 ? (
                              <span className="text-2xs opacity-60">+</span>
                            ) : (
                              <>
                                {currentMatches.map((m, mi) => (
                                  <span key={`c-${mi}`} className="leading-tight font-bold">
                                    <span className="ltr-inline">{m.cls.nom}</span>
                                    {m.isStart && Number(m.slot.dur) > 1 && (
                                      <span className="block text-2xs font-normal opacity-90">
                                        {formatSessionDurationAR(Number(m.slot.dur))}
                                      </span>
                                    )}
                                  </span>
                                ))}
                                {otherMatches.map((o, oi) => (
                                  <span
                                    key={`o-${oi}`}
                                    className="leading-tight text-2xs font-semibold"
                                  >
                                    <span className="ltr-inline">{o.className}</span>
                                    <span className="block text-2xs opacity-75 ltr-inline">
                                      ({o.levelShort})
                                    </span>
                                  </span>
                                ))}
                                {isClash && (
                                  <span className="text-2xs font-bold text-red-700">تعارض!</span>
                                )}
                              </>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Class List */}
        <div className="space-y-4">
          {c.classes.map((cls, ci) => {
            const totalH = cls.slots.reduce((a, s) => a + Math.max(1, Number(s.dur) || 1), 0);
            const sameLevelClashes = cls.slots.filter((s) =>
              c.classes.some(
                (o, oi) =>
                  oi !== ci && o.slots.some((t) => doSlotsOverlap(s, t))
              )
            ).length;
            const crossLevelClashNames = Array.from(
              new Set(
                otherLevelClasses
                  .filter((o) =>
                    o.slots.some((t) => cls.slots.some((s) => doSlotsOverlap(s, t)))
                  )
                  .map((o) => `${o.className} (${o.levelShort})`)
              )
            );
            const selfClashes = cls.slots.filter((s, si) =>
              cls.slots.some((t, ti) => ti !== si && doSlotsOverlap(s, t))
            ).length;

            return (
              <div
                key={cls.id}
                className="border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 ltr-inline">{cls.nom}</span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      · المجموع: {(Number(cls.g) || 0) + (Number(cls.f) || 0) || '—'} تلميذ
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={ci === 0}
                      onClick={() => moveClass(ci, -1)}
                      className="p-1.5 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={ci === c.classes.length - 1}
                      onClick={() => moveClass(ci, 1)}
                      className="p-1.5 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {c.classes.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteClass(ci)}
                        className="text-xs text-red-700 hover:bg-red-50 border border-red-200 rounded px-2.5 py-1"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs">
                  <div>
                    <label className="block text-slate-600 mb-1">اسم القسم</label>
                    <input
                      type="text"
                      value={cls.nom}
                      onChange={(e) => updateClassField(ci, 'nom', e.target.value)}
                      className="ltr-inline border border-slate-300 rounded px-2.5 py-1.5 w-36"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">ذكور</label>
                    <input
                      type="number"
                      min={0}
                      value={cls.g ?? ''}
                      onChange={(e) => updateClassField(ci, 'g', e.target.value)}
                      className="font-mono-num border border-slate-300 rounded px-2.5 py-1.5 w-20"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">إناث</label>
                    <input
                      type="number"
                      min={0}
                      value={cls.f ?? ''}
                      onChange={(e) => updateClassField(ci, 'f', e.target.value)}
                      className="font-mono-num border border-slate-300 rounded px-2.5 py-1.5 w-20"
                    />
                  </div>
                </div>

                {/* Slots */}
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700">
                      جدول الحصص الأسبوعي ({cls.slots.length} حصص)
                    </span>
                    {cls.slots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => sortClassSlots(ci)}
                        className="text-2xs text-teal-800 hover:underline font-medium"
                      >
                        ترتيب زمني (الاثنين ← السبت)
                      </button>
                    )}
                  </div>

                  <datalist id={`slot-presets-${cls.id}`}>
                    {timePresetOptions.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>

                  {cls.slots.map((s, si) => {
                    const durVal = Math.max(1, Number(s.dur) || 1);
                    const endStr = formatSlotEnd(s.h, durVal);
                    const rowOverlapSame = c.classes.some(
                      (o, oi) => oi !== ci && o.slots.some((t) => doSlotsOverlap(s, t))
                    );
                    const rowOverlapSelf = cls.slots.some(
                      (t, ti) => ti !== si && doSlotsOverlap(s, t)
                    );
                    const rowOverlapOther = otherLevelClasses.some((o) =>
                      o.slots.some((t) => doSlotsOverlap(s, t))
                    );
                    const rowHasConflict = rowOverlapSame || rowOverlapSelf || rowOverlapOther;

                    return (
                      <div
                        key={si}
                        className={`flex flex-wrap items-center gap-2 p-1.5 rounded-lg border ${
                          rowHasConflict
                            ? 'bg-red-50/70 border-red-300'
                            : 'bg-slate-50/50 border-slate-200/80'
                        }`}
                      >
                        <select
                          value={s.d}
                          onChange={(e) => updateSlot(ci, si, 'd', e.target.value)}
                          className="border border-slate-300 rounded px-2 py-1 bg-white font-medium"
                        >
                          {[1, 2, 3, 4, 5, 6].map((d) => (
                            <option key={d} value={d}>
                              {DAYS_AR[d]}
                            </option>
                          ))}
                        </select>
                        <input
                          type="time"
                          list={`slot-presets-${cls.id}`}
                          value={s.h}
                          onChange={(e) => updateSlot(ci, si, 'h', e.target.value)}
                          className="ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1 bg-white"
                        />
                        {endStr && (
                          <span className="ltr-inline font-mono-num text-2xs text-slate-500">
                            → {endStr}
                          </span>
                        )}
                        <select
                          value={durVal}
                          onChange={(e) => updateSlot(ci, si, 'dur', e.target.value)}
                          className="border border-slate-300 rounded px-2 py-1 bg-white font-semibold text-teal-950"
                        >
                          <option value={1}>ساعة واحدة</option>
                          <option value={2}>ساعتان</option>
                          <option value={3}>3 ساعات</option>
                          <option value={4}>4 ساعات</option>
                        </select>
                        {rowHasConflict && (
                          <span className="inline-flex items-center gap-1 text-2xs font-semibold text-red-700">
                            <AlertTriangle className="w-3 h-3" />
                            تعارض
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeSlot(ci, si)}
                          className="text-red-600 hover:text-red-800 p-1 mr-auto"
                          title="حذف الحصة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => addSlot(ci)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 bg-white"
                    >
                      <Plus className="w-3 h-3" />
                      إضافة حصة
                    </button>
                    <button
                      type="button"
                      onClick={() => autoAssignNonConflictingSlots(ci)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-teal-300 rounded text-teal-900 bg-teal-50/70 hover:bg-teal-100 font-semibold"
                    >
                      <Sparkles className="w-3 h-3" />
                      توزيع آلي بدون تعارض
                    </button>
                    <button
                      type="button"
                      onClick={() => resetClassSlotsToStandard(ci)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded text-slate-600 hover:bg-slate-50"
                    >
                      ضبط افتراضي
                    </button>
                    <span
                      className={`tabular-nums ${
                        totalH === curriculum.level.weeklyHours
                          ? 'text-emerald-700 font-semibold'
                          : 'text-red-700 font-semibold'
                      }`}
                    >
                      المجموع: {totalH} س / أسبوع (الرسمي: {curriculum.level.weeklyHours} س)
                    </span>
                    {sameLevelClashes > 0 && (
                      <span className="text-red-700 font-semibold">
                        · تعارض مع قسم آخر في نفس المستوى ({sameLevelClashes})
                      </span>
                    )}
                    {crossLevelClashNames.length > 0 && (
                      <span className="text-red-700 font-semibold">
                        · تعارض مع: <span className="ltr-inline">{crossLevelClashNames.join('، ')}</span>
                      </span>
                    )}
                    {selfClashes > 0 && (
                      <span className="text-amber-700 font-semibold">
                        · تداخل زمني داخل جدول القسم نفسه
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Holidays */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">العطل المدرسية والأعياد الوطنية</h2>
            <p className="text-xs text-slate-500">
              عدّل التواريخ وفق المقرر الوزاري لتنظيم السنة الدراسية؛ يتجاوزها التطبيق آليا عند حساب التواريخ المقترحة.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onUpdateState((prev) => ({
                  ...prev,
                  config: {
                    ...prev.config,
                    holidays: sortHolidaysByDate(prev.config.holidays),
                  },
                }));
                onToast('تم ترتيب العطل تصاعدياً حسب التاريخ');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-teal-700/30 bg-teal-50/70 text-teal-950 rounded-lg hover:bg-teal-100/80 whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-teal-800" />
              ترتيب حسب التاريخ
            </button>
            <button
              type="button"
              onClick={() => {
                const next = buildSeasonDefaultHolidays(c.annee, state.levelKey);
                if (!next) {
                  onToast('أدخل «الموسم الدراسي» أولا (مثلا 2027 / 2028)');
                  return;
                }
                if (
                  !window.confirm(
                    `استبدال قائمة العطل الحالية (${c.holidays.length}) بالعطل الافتراضية لموسم ${c.annee}؟\n` +
                      'العطل البينية تقديرية: طابقها بعد ذلك مع المقرر الوزاري، وأضف الأعياد الدينية.'
                  )
                ) {
                  return;
                }
                onUpdateState((prev) => ({
                  ...prev,
                  config: { ...prev.config, holidays: next },
                }));
                onToast(`تم توليد عطل موسم ${c.annee} (تقديرية) — تحقق أيضا من تاريخ بداية الأسبوع الأول`);
              }}
              title="يولّد العطل الافتراضية حسب «الموسم الدراسي» المُدخل أعلاه"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-teal-700/30 bg-white text-teal-950 rounded-lg hover:bg-teal-50 whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5 text-teal-800" />
              عطل الموسم {c.annee}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateState((prev) => ({
                  ...prev,
                  config: {
                    ...prev.config,
                    holidays: [...prev.config.holidays, { from: '', to: '', label: 'عطلة' }],
                  },
                }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              إضافة عطلة
            </button>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          {c.holidays.map((h, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={h.from}
                onChange={(e) => {
                  const nextFrom = e.target.value;
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: prev.config.holidays.map((x, xi) =>
                        xi === i
                          ? { ...x, from: nextFrom, to: x.to || nextFrom }
                          : x
                      ),
                    },
                  }));
                }}
                onBlur={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: sortHolidaysByDate(prev.config.holidays),
                    },
                  }))
                }
                className="ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1"
              />
              <span className="text-slate-500">إلى</span>
              <input
                type="date"
                value={h.to}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: prev.config.holidays.map((x, xi) =>
                        xi === i ? { ...x, to: e.target.value } : x
                      ),
                    },
                  }))
                }
                onBlur={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: sortHolidaysByDate(prev.config.holidays),
                    },
                  }))
                }
                className="ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1"
              />
              <input
                type="text"
                value={h.label}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: prev.config.holidays.map((x, xi) =>
                        xi === i ? { ...x, label: e.target.value } : x
                      ),
                    },
                  }))
                }
                className="flex-1 min-w-[180px] border border-slate-300 rounded px-2.5 py-1"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: prev.config.holidays.filter((_, xi) => xi !== i),
                    },
                  }))
                }
                className="text-red-600 hover:text-red-800 p-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
      {/* Level Management & Deletion */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <Layers className="w-5 h-5 text-teal-800 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                إدارة وحذف المستويات المسندة
              </h2>
              <p className="text-xs text-slate-500">
                احذف المستويات التي لا تدرّسها لإزالتها من القائمة الجانبية وتنظيف مساحة العمل (مع حفظ نقطة أمان تلقائية تتيح الاسترجاع في أي وقت).
              </p>
            </div>
          </div>

          {hiddenLevelsList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowHiddenLevels((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-teal-800/30 bg-teal-50 text-teal-950 rounded-lg hover:bg-teal-100 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              المستويات المحذوفة / المخفية ({hiddenLevelsList.length})
            </button>
          )}
        </div>

        {/* Inline Deletion Confirmation Bar */}
        {pendingDeleteTarget && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-red-950">
              <strong>تأكيد حذف «{pendingDeleteTarget.label}»:</strong>{' '}
              سيتم حذف البيانات المحفوظة لهذا الاختيار، مع أخذ نقطة أمان احتياطية قبل الحذف.
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {visibleLevels.length > pendingDeleteTarget.keys.length && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteLevels(pendingDeleteTarget.keys, true);
                    setPendingDeleteTarget(null);
                  }}
                  className="px-3 py-1.5 bg-red-700 text-white rounded-md font-semibold hover:bg-red-800"
                >
                  تأكيد الحذف والإزالة من القائمة
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDeleteLevels(pendingDeleteTarget.keys, false);
                  setPendingDeleteTarget(null);
                }}
                className={`px-3 py-1.5 rounded-md font-semibold ${
                  visibleLevels.length > pendingDeleteTarget.keys.length
                    ? 'border border-red-300 bg-white text-red-800 hover:bg-red-100/60'
                    : 'bg-red-700 text-white hover:bg-red-800'
                }`}
              >
                {visibleLevels.length > pendingDeleteTarget.keys.length
                  ? 'مسح البيانات فقط (مع إبقائه في القائمة)'
                  : 'تأكيد مسح بيانات المستوى (آخر مستوى متبقٍّ)'}
              </button>
              <button
                type="button"
                onClick={() => setPendingDeleteTarget(null)}
                className="px-3 py-1.5 border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {trackGroups.map((grp) => {
            const groupKeys = grp.levels.map((l) => l.key);
            const hasCurrent = groupKeys.includes(state.levelKey);
            return (
              <div
                key={grp.trackCode}
                className={`border rounded-lg p-3 space-y-2.5 ${
                  hasCurrent
                    ? 'border-teal-700/50 bg-teal-50/30'
                    : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {grp.cover}
                    </div>
                    <div className="text-2xs text-slate-500 ltr-inline">
                      {grp.short}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {grp.levels.map((lv) => {
                    const isCurrent = lv.key === state.levelKey;
                    const isSaved = isCurrent || hasSavedLevelData(lv.key);
                    const canHideSingle = visibleLevels.length > 1;
                    return (
                      <div
                        key={lv.key}
                        className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!isCurrent) onSwitchLevel(lv.key);
                            }}
                            className={`font-semibold truncate text-right ${
                              isCurrent
                                ? 'text-teal-950 cursor-default'
                                : 'text-slate-800 hover:text-teal-800 hover:underline'
                            }`}
                          >
                            {levelPeriodLabel(lv)}
                          </button>
                          {isCurrent ? (
                            <span className="text-2xs font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded shrink-0">
                              مفتوح حالياً
                            </span>
                          ) : isSaved ? (
                            <span className="text-2xs font-medium text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded shrink-0">
                              محفوظ
                            </span>
                          ) : (
                            <span className="text-2xs text-slate-500 shrink-0">
                              افتراضي
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onSwitchLevel(lv.key)}
                              className="px-2 py-0.5 text-2xs font-semibold text-teal-900 border border-slate-200 rounded hover:bg-slate-50"
                            >
                              فتح
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!canHideSingle && !isSaved) {
                                onToast('يجب الإبقاء على مستوى واحد على الأقل داخل التطبيق');
                                return;
                              }
                              setPendingDeleteTarget({
                                keys: [lv.key],
                                label: lv.name,
                              });
                            }}
                            title={
                              canHideSingle
                                ? `حذف ${lv.name}`
                                : 'مسح بيانات هذا المستوى'
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-2xs font-semibold text-red-700 hover:bg-red-50 rounded border border-red-200/70"
                          >
                            <Trash2 className="w-3 h-3" />
                            حذف
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Hidden / Removed Levels Restoration Tray */}
        {showHiddenLevels && hiddenLevelsList.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">
                المستويات المحذوفة من القائمة ({hiddenLevelsList.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  onRestoreLevels(hiddenLevelsList.map((l) => l.key));
                  setShowHiddenLevels(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-900 text-white rounded-md font-semibold hover:bg-teal-950"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                استعادة جميع المستويات
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {hiddenLevelsList.map((lv) => (
                <div
                  key={lv.key}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs border border-slate-200 bg-slate-50 rounded-lg"
                >
                  <span className="text-slate-700 font-medium">{lv.name}</span>
                  <button
                    type="button"
                    onClick={() => onRestoreLevels([lv.key])}
                    className="text-teal-800 font-bold hover:underline"
                  >
                    استعادة
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full Factory Reset (Purge All Test / Local Data) */}
        {onFactoryReset && (
          <div className="pt-4 border-t border-slate-200">
            {!confirmFactoryReset ? (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg border border-red-200 bg-red-50/50 text-xs">
                <div className="space-y-0.5">
                  <div className="font-bold text-red-950">
                    تصفير التطبيق وحذف جميع المعطيات التجريبية
                  </div>
                  <div className="text-red-800/90">
                    يمسح جميع المسالك المحفوظة والأقسام وجداول الحصص ولوائح التلاميذ وأوراق الفروض ويعيد التطبيق لحالته الفارغة للبدء من جديد.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingDeleteTarget(null);
                    setConfirmFactoryReset(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-700 text-white font-semibold hover:bg-red-800 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  تصفير التطبيق بالكامل
                </button>
              </div>
            ) : (
              <div className="p-3.5 bg-red-50 border-2 border-red-300 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="text-red-950 leading-relaxed">
                  <strong>تأكيد نهائي:</strong> سيتم حذف جميع المعطيات التجريبية والمحلية في جميع المسالك وأوراق الفروض ونقاط الأمان دون إمكانية التراجع.
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={resettingAll}
                    onClick={() => {
                      setResettingAll(true);
                      void Promise.resolve(onFactoryReset()).finally(() => {
                        setResettingAll(false);
                        setConfirmFactoryReset(false);
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-700 text-white rounded-md font-bold hover:bg-red-800 disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {resettingAll ? 'جارٍ التصفير...' : 'نعم، احذف كل شيء وصفّر التطبيق'}
                  </button>
                  <button
                    type="button"
                    disabled={resettingAll}
                    onClick={() => setConfirmFactoryReset(false)}
                    className="px-3 py-1.5 border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
