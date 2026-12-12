import {
  ClipboardList,
  Copy,
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CURRICULA, type BuiltCurriculum } from '../data/curricula';
import type { SemesterState, StudentRecord } from '../types';
import { exportClassToExcel, importMassarFile } from '../utils/massar';
import { computeClassCCAverage, computeStudentCCAverage } from '../utils/schedule';
import { createSafetySnapshot, syncClassStudentsToLevel } from '../utils/storage';

interface StudentsViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  activeClassId: string;
  setActiveClassId: (id: string) => void;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onToast: (msg: string) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  state,
  curriculum,
  activeClassId,
  setActiveClassId,
  onUpdateState,
  onToast,
}) => {
  const evalIds = useMemo(
    () => curriculum.level.evals.map((e) => e.id),
    [curriculum.level.evals]
  );
  const gradeKeys = useMemo(() => [...evalIds, 'ACT'], [evalIds]);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'struggling' | 'high'>('all');
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [showGradePaste, setShowGradePaste] = useState(false);
  const [gradePasteKey, setGradePasteKey] = useState<string>(() => evalIds[0] || 'ACT');
  const [gradePasteText, setGradePasteText] = useState('');
  const [pendingImport, setPendingImport] = useState<{
    classId: string;
    className: string;
    students: StudentRecord[];
  } | null>(null);

  const siblingLevelKey = useMemo(() => {
    const cur = curriculum.level;
    return (
      Object.keys(CURRICULA).find((k) => {
        const other = CURRICULA[k];
        return other.trackCode === cur.trackCode && other.semester !== cur.semester;
      }) || null
    );
  }, [curriculum.level]);

  const activeClass =
    state.config.classes.find((c) => c.id === activeClassId) ||
    state.config.classes[0];

  const classStudents = useMemo(
    () => state.students.filter((st) => st.classId === activeClassId),
    [state.students, activeClassId]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classStudents.filter((st) => {
      if (
        q &&
        !st.fullName.toLowerCase().includes(q) &&
        !st.massarCode.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (tierFilter !== 'all') {
        const avg = computeStudentCCAverage(st, state.config.activitiesWeight, evalIds);
        if (avg === null) return false;
        if (tierFilter === 'struggling' && avg >= 10) return false;
        if (tierFilter === 'high' && avg < 14) return false;
      }
      return true;
    });
  }, [classStudents, search, tierFilter, state.config.activitiesWeight, evalIds]);

  const classCCAvg = useMemo(
    () => computeClassCCAverage(state, activeClassId, evalIds),
    [state, activeClassId, evalIds]
  );

  const strugglingCount = useMemo(
    () =>
      classStudents.filter((st) => {
        const avg = computeStudentCCAverage(st, state.config.activitiesWeight, evalIds);
        return avg !== null && avg < 10;
      }).length,
    [classStudents, state.config.activitiesWeight, evalIds]
  );

  const applyReplaceImport = (targetClassId: string, imported: StudentRecord[]) => {
    createSafetySnapshot(`قبل استيراد لائحة مسار (${activeClass?.nom || targetClassId})`, state.levelKey);
    onUpdateState((prev) => ({
      ...prev,
      students: [
        ...prev.students.filter((s) => s.classId !== targetClassId),
        ...imported,
      ],
    }));
    setPendingImport(null);
    onToast(`تم استيراد ${imported.length} تلميذا مع حفظ نسخة أمان تلقائية للبيانات السابقة`);
  };

  const applyMergeImport = (targetClassId: string, imported: StudentRecord[]) => {
    createSafetySnapshot(`قبل دمج لائحة مسار (${activeClass?.nom || targetClassId})`, state.levelKey);
    let addedCount = 0;
    onUpdateState((prev) => {
      const existing = prev.students.filter((s) => s.classId === targetClassId);
      const existingKeys = new Set(
        existing.map((s) =>
          (s.massarCode || s.fullName).trim().toLowerCase()
        )
      );
      const fresh = imported.filter((imp) => {
        const key = (imp.massarCode || imp.fullName).trim().toLowerCase();
        return key && !existingKeys.has(key);
      });
      addedCount = fresh.length;
      return {
        ...prev,
        students: [...prev.students, ...fresh],
      };
    });
    setPendingImport(null);
    onToast(
      addedCount > 0
        ? `تمت إضافة ${addedCount} تلميذا جديدا مع الإبقاء على اللوائح والنقط الحالية`
        : 'جميع التلاميذ في الملف موجودون مسبقا في اللائحة'
    );
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imported = await importMassarFile(file, activeClassId);
      if (!imported.length) {
        onToast('لم يتم العثور على أسماء تلاميذ صالحة داخل الملف');
        return;
      }
      if (classStudents.length > 0) {
        setPendingImport({
          classId: activeClassId,
          className: activeClass?.nom || activeClassId,
          students: imported,
        });
        return;
      }
      applyReplaceImport(activeClassId, imported);
    } catch {
      onToast('تعذر قراءة الملف؛ تأكد أنه بصيغة Excel أو CSV صالحة');
    }
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const rec: StudentRecord = {
      id: `ST_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      classId: activeClassId,
      massarCode: newCode.trim(),
      fullName: newName.trim(),
      grades: {},
      note: '',
    };
    onUpdateState((prev) => ({ ...prev, students: [...prev.students, rec] }));
    setNewCode('');
    setNewName('');
    onToast('أُضيف التلميذ إلى اللائحة');
  };

  const handleBulkAdd = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    const added: StudentRecord[] = lines.map((line, i) => {
      const parts = line.split(/[\t;|,]+/).map((p) => p.trim());
      const hasCode = parts.length >= 2 && /^[A-Za-z]\d{6,}/.test(parts[0]);
      return {
        id: `ST_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        classId: activeClassId,
        massarCode: hasCode ? parts[0] : '',
        fullName: hasCode ? parts.slice(1).join(' ') : line,
        grades: {},
        note: '',
      };
    });
    onUpdateState((prev) => ({ ...prev, students: [...prev.students, ...added] }));
    setBulkText('');
    setShowBulkPaste(false);
    onToast(`أُضيف ${added.length} تلميذا إلى القسم`);
  };

  const updateGrade = (studentId: string, key: string, raw: string) => {
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.map((st) => {
        if (st.id !== studentId) return st;
        const cleaned = raw.replace(',', '.').trim();
        let val: number | '' = '';
        if (cleaned !== '') {
          const parsed = parseFloat(cleaned);
          if (!Number.isNaN(parsed)) {
            val = Math.max(0, Math.min(20, parsed));
          }
        }
        return { ...st, grades: { ...st.grades, [key]: val } };
      }),
    }));
  };

  const updateNote = (studentId: string, note: string) => {
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.map((st) =>
        st.id === studentId ? { ...st, note } : st
      ),
    }));
  };

  const deleteStudent = (studentId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.filter((st) => st.id !== studentId),
    }));
  };

  const parsedBatchGrades = useMemo(() => {
    const rawLines = gradePasteText.split(/\r?\n/).map((l) => l.trim());
    const nonEmpty = rawLines.filter(Boolean);
    if (!nonEmpty.length || !classStudents.length) {
      return { matches: new Map<string, number | ''>(), validCount: 0 };
    }

    const byCode = new Map<string, string>();
    const byName = new Map<string, string>();
    classStudents.forEach((st) => {
      if (st.massarCode.trim()) byCode.set(st.massarCode.trim().toLowerCase(), st.id);
      if (st.fullName.trim()) byName.set(st.fullName.trim().toLowerCase(), st.id);
    });

    const parseGradeVal = (token: string): number | '' | null => {
      const cleaned = token.replace(',', '.').trim();
      if (cleaned === '' || cleaned === '-' || cleaned === '—') return '';
      const num = parseFloat(cleaned);
      if (Number.isNaN(num)) return null;
      return Math.max(0, Math.min(20, num));
    };

    const matches = new Map<string, number | ''>();
    let sequentialIdx = 0;

    nonEmpty.forEach((line) => {
      const cols = line.split(/[\t;|]+/).map((p) => p.trim());
      if (cols.length >= 2) {
        const lastToken = cols[cols.length - 1];
        const val = parseGradeVal(lastToken);
        const firstKey = cols[0].toLowerCase();
        const secondKey = cols.length >= 3 ? cols[1].toLowerCase() : '';
        const targetId =
          byCode.get(firstKey) || byName.get(firstKey) || byName.get(secondKey);
        if (targetId && val !== null) {
          matches.set(targetId, val);
          return;
        }
      }

      // Positional line-by-line paste matching visible filtered order (or full classStudents order)
      const orderedList = filteredStudents.length > 0 ? filteredStudents : classStudents;
      const target = orderedList[sequentialIdx];
      sequentialIdx++;
      if (!target) return;
      const val = parseGradeVal(cols[cols.length - 1]);
      if (val !== null) {
        matches.set(target.id, val);
      }
    });

    let validCount = 0;
    matches.forEach((v) => {
      if (typeof v === 'number') validCount++;
    });
    return { matches, validCount };
  }, [gradePasteText, classStudents, filteredStudents]);

  const handleApplyBatchGrades = () => {
    if (parsedBatchGrades.matches.size === 0) {
      onToast('لم يتم التعرف على نقط صالحة لتطبيقها');
      return;
    }
    const targetEval = gradeKeys.includes(gradePasteKey)
      ? gradePasteKey
      : gradeKeys[0] || 'ACT';

    createSafetySnapshot(
      `قبل لصق نقط ${targetEval} (${activeClass?.nom || activeClassId})`,
      state.levelKey
    );

    onUpdateState((prev) => ({
      ...prev,
      students: prev.students.map((st) => {
        if (st.classId !== activeClassId) return st;
        if (!parsedBatchGrades.matches.has(st.id)) return st;
        const nextVal = parsedBatchGrades.matches.get(st.id) ?? '';
        return {
          ...st,
          grades: { ...st.grades, [targetEval]: nextVal },
        };
      }),
    }));

    setGradePasteText('');
    setShowGradePaste(false);
    onToast(
      `تم تطبيق ${parsedBatchGrades.validCount} نقطة في عمود ${targetEval === 'ACT' ? 'الأنشطة' : targetEval}`
    );
  };

  const handleCopyRosterToSibling = () => {
    if (!siblingLevelKey) return;
    if (!classStudents.length) {
      onToast('لائحة التلاميذ الحالية فارغة');
      return;
    }
    const res = syncClassStudentsToLevel(
      siblingLevelKey,
      activeClassId,
      activeClass?.nom || activeClassId,
      classStudents
    );
    const targetSemLabel =
      CURRICULA[siblingLevelKey]?.semester === 2 ? 'الأسدس الثاني' : 'الأسدس الأول';
    if (res.added === 0 && res.updatedCodes === 0) {
      onToast(`جميع تلاميذ القسم موجودون مسبقاً في ${targetSemLabel}`);
    } else {
      onToast(
        `تمت مزامنة لائحة ${activeClass?.nom || activeClassId} إلى ${targetSemLabel}: إضافة ${res.added} تلميذا وتحديث ${res.updatedCodes} رمز مسار`
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Controls: Class Switcher + Massar Import/Export */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {state.config.classes.map((cls) => (
              <button
                key={cls.id}
                type="button"
                onClick={() => setActiveClassId(cls.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ltr-inline transition-colors ${
                  cls.id === activeClassId
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cls.nom}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              استيراد لائحة مسار (Excel / CSV)
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportExcel}
                hidden
              />
            </label>

            <button
              type="button"
              onClick={() => {
                if (!classStudents.length) {
                  onToast('اللائحة فارغة حاليا');
                  return;
                }
                exportClassToExcel(
                  activeClass?.nom || 'Classe',
                  classStudents,
                  state.config.activitiesWeight,
                  evalIds
                );
                onToast('تم تصدير ملف النقط بنجاح');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              تصدير Excel
            </button>

            <button
              type="button"
              onClick={() => {
                setShowBulkPaste((v) => !v);
                setShowGradePaste(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              لصق قائمة أسماء
            </button>

            <button
              type="button"
              onClick={() => {
                if (!gradeKeys.includes(gradePasteKey)) {
                  setGradePasteKey(gradeKeys[0] || 'ACT');
                }
                setShowGradePaste((v) => !v);
                setShowBulkPaste(false);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-teal-300 text-teal-900 bg-teal-50/70 rounded-lg hover:bg-teal-100 whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              لصق نقط فرض دفعة واحدة
            </button>

            {siblingLevelKey && (
              <button
                type="button"
                onClick={handleCopyRosterToSibling}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 whitespace-nowrap"
                title="نسخ أسماء وأرقام مسار هذا القسم إلى الأسدس المقابل دون مسح النقط"
              >
                <Copy className="w-3.5 h-3.5 text-teal-800" />
                {curriculum.level.semester === 1
                  ? 'نسخ اللائحة إلى الأسدس الثاني'
                  : 'نسخ اللائحة إلى الأسدس الأول'}
              </button>
            )}
          </div>
        </div>

        {/* Summary Strip & Activities Weight */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span>
              عدد التلاميذ: <strong className="text-slate-900">{classStudents.length}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              معدل المراقبة المستمرة:{' '}
              <strong className="text-teal-900">
                {classCCAvg !== null ? classCCAvg.toFixed(2) : '—'} / 20
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              فئة التعثر (&lt; 10):{' '}
              <strong className={strugglingCount > 0 ? 'text-red-700' : 'text-slate-900'}>
                {strugglingCount}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-slate-600">قاعدة احتساب المراقبة المستمرة:</label>
            <select
              value={state.config.activitiesWeight}
              onChange={(e) =>
                onUpdateState((prev) => ({
                  ...prev,
                  config: { ...prev.config, activitiesWeight: Number(e.target.value) },
                }))
              }
              className="border border-slate-300 rounded px-2 py-1 bg-white font-mono-num text-xs"
            >
              <option value={0}>0% — 100% فروض محروسة فقط (المذكرة 142-08 الرسمية)</option>
              <option value={15}>15% أنشطة مندمجة + 85% فروض محروسة</option>
              <option value={25}>25% أنشطة مندمجة + 75% فروض محروسة</option>
            </select>
          </div>
        </div>

        {/* Pending Import Confirmation Banner (when class already has students/grades) */}
        {pendingImport && pendingImport.classId === activeClassId && (
          <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-lg space-y-2.5 text-xs">
            <div className="font-bold text-amber-950">
              تأكيد استيراد لائحة مسار للقسم{' '}
              <span className="ltr-inline">{pendingImport.className}</span>
            </div>
            <p className="text-amber-900 leading-relaxed">
              تمت قراءة <strong className="font-mono-num">{pendingImport.students.length}</strong> تلميذا من الملف. توجد حاليا{' '}
              <strong className="font-mono-num">{classStudents.length}</strong> أسماء/نقط مسجلة لهذا القسم. كيف تود المتابعة؟ (سيتم حفظ نسخة أمان تلقائية قبل التعديل)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => applyMergeImport(pendingImport.classId, pendingImport.students)}
                className="px-3 py-1.5 bg-teal-800 text-white rounded-md font-semibold hover:bg-teal-900"
              >
                إضافة التلاميذ الجدد فقط (حفظ النقط الحالية)
              </button>
              <button
                type="button"
                onClick={() => applyReplaceImport(pendingImport.classId, pendingImport.students)}
                className="px-3 py-1.5 bg-amber-700 text-white rounded-md font-semibold hover:bg-amber-800"
              >
                استبدال اللائحة كاملة بالجديدة
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="px-3 py-1.5 border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Bulk Paste Drawer */}
        {showBulkPaste && (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              ألصق أسماء التلاميذ (سطر لكل تلميذ، أو: رقم مسار ثم مسافة ثم الاسم الكامل)
            </label>
            <textarea
              rows={4}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'P134567890 | أمين العلمي\nP134567891 | سلمى بنعلي'}
              className="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkPaste(false)}
                className="px-3 py-1.5 text-xs text-slate-600"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleBulkAdd}
                className="px-3 py-1.5 text-xs font-semibold bg-teal-800 text-white rounded-lg"
              >
                إضافة الأسماء
              </button>
            </div>
          </div>
        )}

        {/* Batch Grade Paste Drawer */}
        {showGradePaste && (
          <div className="p-3.5 bg-teal-50/50 border border-teal-200 rounded-lg space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold text-teal-950">
                لصق عمود النقط مباشرة من ملف مسار أو Excel
              </label>
              <div className="flex items-center gap-2">
                <span className="text-slate-600">الفرض / العمود المستهدف:</span>
                <select
                  value={gradeKeys.includes(gradePasteKey) ? gradePasteKey : gradeKeys[0] || 'ACT'}
                  onChange={(e) => setGradePasteKey(e.target.value)}
                  className="border border-teal-300 rounded px-2 py-1 bg-white font-mono-num font-semibold text-teal-950"
                >
                  {gradeKeys.map((gk) => (
                    <option key={gk} value={gk}>
                      {gk === 'ACT' ? 'الأنشطة المندمجة (ACT)' : gk}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              ألصق عمود النقط مباشرة بترتيب اللائحة أسفله (نقطة في كل سطر)، أو ألصق جدولاً من عمودين:{' '}
              <span className="ltr-inline font-mono-num">رقم_مسار [Tab] النقطة</span>. يقبل التطبيق الفاصلة العشرية (14,5 أو 14.5).
            </p>
            <textarea
              rows={5}
              value={gradePasteText}
              onChange={(e) => setGradePasteText(e.target.value)}
              placeholder={'14.5\n12,25\n16\nأو:\nP134567890\t15.75'}
              className="w-full text-xs ltr-inline font-mono-num border border-teal-300 rounded-lg p-2 bg-white"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-teal-900 font-semibold">
                النقط الجاهزة للتطبيق:{' '}
                <span className="font-mono-num">{parsedBatchGrades.validCount}</span> /{' '}
                <span className="font-mono-num">{classStudents.length}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGradePaste(false)}
                  className="px-3 py-1.5 text-xs text-slate-600"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleApplyBatchGrades}
                  disabled={parsedBatchGrades.matches.size === 0}
                  className="px-3 py-1.5 text-xs font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900 disabled:opacity-40"
                >
                  تطبيق النقط على القسم
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Student + Search/Filter */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو رقم مسار..."
              className="w-full pr-9 pl-3 py-1.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            {(
              [
                ['all', 'الكل'],
                ['struggling', 'المتعثرون (< 10)'],
                ['high', 'المتفوقون (≥ 14)'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTierFilter(k)}
                className={`px-2.5 py-1 rounded-md whitespace-nowrap ${
                  tierFilter === k
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Grades Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-2 text-center w-10">ر.ت</th>
                <th className="py-2.5 px-3 text-right min-w-[110px]">رقم مسار</th>
                <th className="py-2.5 px-3 text-right min-w-[170px]">الاسم الكامل</th>
                {gradeKeys.map((k) => (
                  <th key={k} className="py-2.5 px-1.5 text-center w-16 ltr-inline">
                    {k === 'ACT' ? 'أنشطة' : k}
                  </th>
                ))}
                <th className="py-2.5 px-2 text-center w-20 font-bold text-teal-900">
                  المعدل
                </th>
                <th className="py-2.5 px-3 text-right min-w-[130px]">ملاحظات</th>
                <th className="py-2.5 px-2 w-9" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((st, idx) => {
                const avg = computeStudentCCAverage(st, state.config.activitiesWeight, evalIds);
                return (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="py-2 px-2 text-center font-mono-num text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 font-mono-num text-slate-600 ltr-inline">
                      {st.massarCode || '—'}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900">{st.fullName}</td>
                    {gradeKeys.map((gk) => (
                      <td key={gk} className="py-1.5 px-1 text-center">
                        <input
                          type="number"
                          step="0.25"
                          min={0}
                          max={20}
                          value={st.grades[gk] ?? ''}
                          onChange={(e) => updateGrade(st.id, gk, e.target.value)}
                          className="w-14 text-center font-mono-num border border-slate-200 rounded py-1 px-1 focus:border-teal-700 focus:outline-none bg-white"
                        />
                      </td>
                    ))}
                    <td
                      className={`py-2 px-2 text-center font-mono-num font-bold ${
                        avg === null
                          ? 'text-slate-400'
                          : avg < 10
                            ? 'text-red-700 bg-red-50/40'
                            : avg >= 14
                              ? 'text-emerald-800 bg-emerald-50/40'
                              : 'text-teal-900'
                      }`}
                    >
                      {avg !== null ? avg.toFixed(2) : '—'}
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        value={st.note || ''}
                        onChange={(e) => updateNote(st.id, e.target.value)}
                        placeholder="دعم / تفوق..."
                        className="w-full border border-slate-200 rounded px-2 py-1"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => deleteStudent(st.id)}
                        className="text-slate-400 hover:text-red-600 p-1"
                        title="حذف التلميذ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={gradeKeys.length + 6} className="py-8 text-center text-slate-500">
                    لا توجد أسماء تلاميذ مسجلة لهذا القسم بعد. استورد ملف مسار (Excel) أو أضف التلاميذ أدناه؛ ستنعكس النقط تلقائيا في إحصاءات الفروض وبطاقة الطباعة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Quick Single Student Add Row */}
        <form
          onSubmit={handleAddSingle}
          className="p-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="رقم مسار (اختياري)"
            className="ltr-inline font-mono-num text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white w-36"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="الاسم الكامل للتلميذ..."
            className="flex-1 min-w-[180px] text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة تلميذ
          </button>
        </form>
      </div>
    </div>
  );
};
