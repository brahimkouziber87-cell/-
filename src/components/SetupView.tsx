import { ArrowDown, ArrowUp, Layers, Plus, RotateCcw, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CURRICULA, type BuiltCurriculum } from '../data/curricula';
import type { ClassConfig, SemesterState } from '../types';
import { DAYS_AR, doSlotsOverlap, getDefaultSlots } from '../utils/schedule';
import { hasSavedLevelData } from '../utils/storage';

interface SetupViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  activeClassId: string;
  setActiveClassId: (id: string) => void;
  hiddenLevelKeys: string[];
  onSwitchLevel: (nextKey: string) => void;
  onDeleteLevels: (targetKeys: string[], hideFromList?: boolean) => void;
  onRestoreLevels: (keysToRestore: string[]) => void;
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
  const [showHiddenLevels, setShowHiddenLevels] = useState(false);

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
      id: `C${Math.random().toString(36).slice(2, 7)}`,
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

  const resetClassSlotsToStandard = (clsIdx: number) => {
    const defaults = getDefaultSlots(curriculum.level.weeklyHours, clsIdx);
    onUpdateState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        classes: prev.config.classes.map((cls, i) =>
          i === clsIdx ? { ...cls, slots: defaults } : cls
        ),
      },
    }));
    onToast('تم ضبط حصص القسم على التوقيت 08:00–12:00 / 14:00–18:00');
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

        {/* Class List */}
        <div className="space-y-4">
          {c.classes.map((cls, ci) => {
            const totalH = cls.slots.reduce((a, s) => a + Number(s.dur), 0);
            const clashes = cls.slots.filter((s) =>
              c.classes.some(
                (o, oi) =>
                  oi !== ci && o.slots.some((t) => doSlotsOverlap(s, t))
              )
            ).length;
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
                  <div className="font-semibold text-slate-700">جدول الحصص الأسبوعي</div>
                  {cls.slots.map((s, si) => (
                    <div key={si} className="flex flex-wrap items-center gap-2">
                      <select
                        value={s.d}
                        onChange={(e) => updateSlot(ci, si, 'd', e.target.value)}
                        className="border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        {[1, 2, 3, 4, 5, 6].map((d) => (
                          <option key={d} value={d}>
                            {DAYS_AR[d]}
                          </option>
                        ))}
                      </select>
                      <input
                        type="time"
                        value={s.h}
                        onChange={(e) => updateSlot(ci, si, 'h', e.target.value)}
                        className="ltr-inline font-mono-num border border-slate-300 rounded px-2 py-1"
                      />
                      <select
                        value={s.dur}
                        onChange={(e) => updateSlot(ci, si, 'dur', e.target.value)}
                        className="border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={1}>1 س</option>
                        <option value={2}>2 س</option>
                        <option value={3}>3 س</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSlot(ci, si)}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => addSlot(ci)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="w-3 h-3" />
                      إضافة حصة
                    </button>
                    <button
                      type="button"
                      onClick={() => resetClassSlotsToStandard(ci)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded text-slate-600 hover:bg-slate-50"
                    >
                      ضبط افتراضي (08:00–18:00)
                    </button>
                    <span
                      className={`tabular-nums ${
                        totalH === curriculum.level.weeklyHours
                          ? 'text-emerald-700 font-medium'
                          : 'text-red-700 font-semibold'
                      }`}
                    >
                      المجموع: {totalH} س / أسبوع (الرسمي: {curriculum.level.weeklyHours} س)
                    </span>
                    {clashes > 0 && (
                      <span className="text-red-700 font-semibold">
                        · تنبيه: {clashes} حصة متعارضة زمنيا مع قسم آخر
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
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة عطلة
          </button>
        </div>

        <div className="space-y-2 text-xs">
          {c.holidays.map((h, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={h.from}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      holidays: prev.config.holidays.map((x, xi) =>
                        xi === i ? { ...x, from: e.target.value } : x
                      ),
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
            const canHideWholeGroup = visibleLevels.length > groupKeys.length;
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
                    <div className="text-[11px] text-slate-500 ltr-inline">
                      {grp.short}
                    </div>
                  </div>
                  {grp.levels.length > 1 && canHideWholeGroup && (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDeleteTarget({
                          keys: groupKeys,
                          label: `${grp.short} (الأسدس 1 + 2)`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-700 border border-red-200 bg-white rounded hover:bg-red-50 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                      حذف المسلك
                    </button>
                  )}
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
                            {lv.semester === 1 ? 'الأسدس الأول' : 'الأسدس الثاني'}
                          </button>
                          {isCurrent ? (
                            <span className="text-[10px] font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded shrink-0">
                              مفتوح حالياً
                            </span>
                          ) : isSaved ? (
                            <span className="text-[10px] font-medium text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded shrink-0">
                              محفوظ
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 shrink-0">
                              افتراضي
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onSwitchLevel(lv.key)}
                              className="px-2 py-0.5 text-[11px] font-semibold text-teal-900 border border-slate-200 rounded hover:bg-slate-50"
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
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 rounded border border-red-200/70"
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
      </div>
    </div>
  );
};
