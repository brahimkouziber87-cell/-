import {
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileSpreadsheet,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type { SemesterState, StudentRecord } from '../types';
import {
  analyzeMassarFile,
  buildAnonymizedSheetStructureReport,
  downloadMassarTemplate,
  exportClassToExcel,
  findBestClassMatch,
  MassarFileTooLargeError,
  remapSheetForAnnualSemester,
  reparseMassarSheetWithMapping,
  type MassarColumnMapping,
  type MassarParsedSheet,
  type MassarWorkbookAnalysis,
} from '../utils/massar';
import { computeClassCCAverage, computeStudentCCAverage } from '../utils/schedule';
import { ensureSafetySnapshot, makeUid } from '../utils/storage';
import { blockIfReadOnly } from '../utils/tabLock';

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
  // الدفتر السنوي: النقط والمعدل لكل أسدس على حدة (المذكرة 142-08)
  const isAnnual = Boolean(curriculum.level.annual);
  const [gradeSemester, setGradeSemester] = useState<1 | 2>(() => {
    const s2 = curriculum.level.s2StartWeek;
    const w1 = state.config.week1 ? new Date(state.config.week1) : null;
    if (!s2 || !w1 || Number.isNaN(w1.getTime())) return 1;
    const weeks = Math.floor((Date.now() - w1.getTime()) / (7 * 86400000)) + 1;
    return weeks >= s2 ? 2 : 1;
  });
  const evalIds = useMemo(
    () =>
      curriculum.level.evals
        .filter((e) => !curriculum.level.annual || (e.semester ?? 1) === gradeSemester)
        .map((e) => e.id),
    [curriculum.level.evals, curriculum.level.annual, gradeSemester]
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
  const [importPreview, setImportPreview] = useState<{
    analysis: MassarWorkbookAnalysis;
    selectedSheetIdx: number;
    sheetClassMap: Record<number, string>;
    targetSemester: 1 | 2;
    mergeUpdateGrades: boolean;
    syncGenderStats: boolean;
    showColumnMapper: boolean;
  } | null>(null);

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

  const mergeSheetIntoStudentsList = (
    allStudents: StudentRecord[],
    targetClassId: string,
    imported: StudentRecord[],
    mode: 'merge' | 'replace',
    mergeUpdateGrades: boolean,
    activeImportSemester: 1 | 2 = gradeSemester
  ): { nextStudents: StudentRecord[]; added: number; updated: number } => {
    const normalizedImported = imported.map((s) => ({
      ...s,
      classId: targetClassId,
    }));

    if (mode === 'replace') {
      // في الدفتر السنوي: استبدال لائحة القسم في أحد الأسدسين يحتفظ بنقط الأسدس الآخر للتلاميذ المطابقين
      const preservedOtherSemKeys = isAnnual
        ? new Set(
            curriculum.level.evals
              .filter((e) => (e.semester ?? 1) !== activeImportSemester)
              .map((e) => e.id)
          )
        : null;

      const prevClassStudents = allStudents.filter((s) => s.classId === targetClassId);
      const prevByCode = new Map<string, StudentRecord>();
      const prevByName = new Map<string, StudentRecord>();
      if (preservedOtherSemKeys && preservedOtherSemKeys.size > 0) {
        prevClassStudents.forEach((prevSt) => {
          if (prevSt.massarCode.trim()) {
            prevByCode.set(prevSt.massarCode.trim().toLowerCase(), prevSt);
          }
          if (prevSt.fullName.trim()) {
            prevByName.set(prevSt.fullName.trim().toLowerCase(), prevSt);
          }
        });
      }

      const safeReplaced = normalizedImported.map((imp) => {
        if (!preservedOtherSemKeys || preservedOtherSemKeys.size === 0) return imp;
        const codeKey = imp.massarCode.trim().toLowerCase();
        const nameKey = imp.fullName.trim().toLowerCase();
        const matchedPrev =
          (codeKey ? prevByCode.get(codeKey) : undefined) ??
          (nameKey ? prevByName.get(nameKey) : undefined);
        if (!matchedPrev) return imp;
        const mergedGrades: Record<string, number | ''> = { ...imp.grades };
        preservedOtherSemKeys.forEach((k) => {
          const oldVal = matchedPrev.grades[k];
          if (typeof oldVal === 'number' && mergedGrades[k] === undefined) {
            mergedGrades[k] = oldVal;
          }
        });
        return { ...imp, grades: mergedGrades };
      });

      return {
        nextStudents: [
          ...allStudents.filter((s) => s.classId !== targetClassId),
          ...safeReplaced,
        ],
        added: safeReplaced.length,
        updated: 0,
      };
    }

    const byCode = new Map<string, number>();
    const byName = new Map<string, number>();
    const nextStudents = allStudents.map((s, idx) => {
      if (s.classId === targetClassId) {
        if (s.massarCode.trim()) byCode.set(s.massarCode.trim().toLowerCase(), idx);
        if (s.fullName.trim()) byName.set(s.fullName.trim().toLowerCase(), idx);
      }
      return s;
    });

    let added = 0;
    let updated = 0;

    normalizedImported.forEach((imp) => {
      const codeKey = imp.massarCode.trim().toLowerCase();
      const nameKey = imp.fullName.trim().toLowerCase();
      const matchIdx =
        (codeKey ? byCode.get(codeKey) : undefined) ??
        (nameKey ? byName.get(nameKey) : undefined);

      if (matchIdx !== undefined) {
        const existing = nextStudents[matchIdx];
        let changed = false;
        const nextRec: StudentRecord = {
          ...existing,
          grades: { ...existing.grades },
        };

        if (!existing.massarCode.trim() && imp.massarCode.trim()) {
          nextRec.massarCode = imp.massarCode.trim();
          changed = true;
        }
        if (!existing.internalId && imp.internalId) {
          nextRec.internalId = imp.internalId;
          changed = true;
        }
        if (!existing.birthDate && imp.birthDate) {
          nextRec.birthDate = imp.birthDate;
          changed = true;
        }

        if (mergeUpdateGrades) {
          Object.entries(imp.grades).forEach(([k, val]) => {
            if (typeof val === 'number' && nextRec.grades[k] !== val) {
              nextRec.grades[k] = val;
              changed = true;
            }
          });
          const impNote = (imp.note || '').trim();
          const curNote = (nextRec.note || '').trim();
          if (impNote && !curNote) {
            nextRec.note = impNote;
            changed = true;
          }
        }

        if (changed) {
          nextStudents[matchIdx] = nextRec;
          updated++;
        }
        return;
      }

      const newIdx = nextStudents.length;
      nextStudents.push(imp);
      if (codeKey) byCode.set(codeKey, newIdx);
      if (nameKey) byName.set(nameKey, newIdx);
      added++;
    });

    return { nextStudents, added, updated };
  };

  const applySingleSheetImport = async (mode: 'merge' | 'replace') => {
    if (!importPreview) return;
    if (blockIfReadOnly(onToast)) return;
    const sheet = importPreview.analysis.sheets[importPreview.selectedSheetIdx];
    if (!sheet) return;
    if (sheet.students.length === 0) {
      onToast('لم يُرصد أي تلميذ؛ استعمل زر «ضبط الأعمدة يدوياً» لتحديد صف العناوين والأعمدة');
      return;
    }
    const targetClassId =
      importPreview.sheetClassMap[importPreview.selectedSheetIdx] || activeClassId;
    const targetCls = state.config.classes.find((c) => c.id === targetClassId);

    if (
      !(await ensureSafetySnapshot(
        `قبل استيراد مسار (${targetCls?.nom || targetClassId})`,
        state.levelKey
      ))
    ) {
      return;
    }

    let summary = { added: 0, updated: 0 };
    onUpdateState((prev) => {
      const res = mergeSheetIntoStudentsList(
        prev.students,
        targetClassId,
        sheet.students,
        mode,
        importPreview.mergeUpdateGrades,
        importPreview.targetSemester
      );
      summary = { added: res.added, updated: res.updated };

      const shouldSyncGender =
        importPreview.syncGenderStats &&
        sheet.detectedColumns.hasGender &&
        sheet.genderCounts.boys + sheet.genderCounts.girls > 0;

      return {
        ...prev,
        students: res.nextStudents,
        config: shouldSyncGender
          ? {
              ...prev.config,
              classes: prev.config.classes.map((cls) =>
                cls.id === targetClassId
                  ? {
                      ...cls,
                      g: sheet.genderCounts.boys,
                      f: sheet.genderCounts.girls,
                    }
                  : cls
              ),
            }
          : prev.config,
      };
    });

    setActiveClassId(targetClassId);
    setImportPreview(null);
    if (mode === 'replace') {
      onToast(
        `تم استيراد ${sheet.students.length} تلميذا للقسم ${targetCls?.nom || targetClassId} مع حفظ نسخة أمان`
      );
    } else {
      onToast(
        `تمت العملية للقسم ${targetCls?.nom || targetClassId}: إضافة ${summary.added} تلميذا وتحديث ${summary.updated} سجلاً`
      );
    }
  };

  const applyAllSheetsImport = async (mode: 'merge' | 'replace') => {
    if (!importPreview) return;
    if (blockIfReadOnly(onToast)) return;
    if (
      !(await ensureSafetySnapshot(
        `قبل استيراد ملف مسار متعدد الأقسام (${importPreview.analysis.fileName})`,
        state.levelKey
      ))
    ) {
      return;
    }

    let totalAdded = 0;
    let totalUpdated = 0;
    const touchedClasses = new Set<string>();

    onUpdateState((prev) => {
      let runningStudents = [...prev.students];
      const genderUpdates = new Map<string, { boys: number; girls: number }>();

      importPreview.analysis.sheets.forEach((sheet, idx) => {
        const targetClassId = importPreview.sheetClassMap[idx];
        if (!targetClassId) return;
        touchedClasses.add(targetClassId);
        const res = mergeSheetIntoStudentsList(
          runningStudents,
          targetClassId,
          sheet.students,
          mode,
          importPreview.mergeUpdateGrades,
          importPreview.targetSemester
        );
        runningStudents = res.nextStudents;
        totalAdded += res.added;
        totalUpdated += res.updated;

        if (
          importPreview.syncGenderStats &&
          sheet.detectedColumns.hasGender &&
          sheet.genderCounts.boys + sheet.genderCounts.girls > 0
        ) {
          genderUpdates.set(targetClassId, sheet.genderCounts);
        }
      });

      return {
        ...prev,
        students: runningStudents,
        config:
          genderUpdates.size > 0
            ? {
                ...prev.config,
                classes: prev.config.classes.map((cls) => {
                  const counts = genderUpdates.get(cls.id);
                  return counts
                    ? { ...cls, g: counts.boys, f: counts.girls }
                    : cls;
                }),
              }
            : prev.config,
      };
    });

    setImportPreview(null);
    onToast(
      `تم استيراد ${touchedClasses.size} أقسام: إضافة ${totalAdded} تلميذا وتحديث ${totalUpdated} سجلاً (مع حفظ نسخة أمان)`
    );
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const analysis = await analyzeMassarFile(file, activeClassId);
      if (!analysis.sheets.length) {
        onToast('لم يتم العثور على أسماء تلاميذ صالحة داخل الملف');
        return;
      }

      const sheetClassMap: Record<number, string> = {};
      analysis.sheets.forEach((sheet, idx) => {
        const matched =
          findBestClassMatch(sheet, state.config.classes) ||
          (analysis.sheets.length === 1
            ? activeClassId
            : state.config.classes[idx]?.id || activeClassId);
        sheetClassMap[idx] = matched;
      });

      const detectedSem = analysis.sheets.find((s) => s.detectedSemester)?.detectedSemester;
      const effectiveSem: 1 | 2 = isAnnual ? (detectedSem ?? gradeSemester) : 1;
      if (isAnnual && effectiveSem !== gradeSemester) {
        setGradeSemester(effectiveSem);
      }

      const remappedSheets = isAnnual
        ? analysis.sheets.map((sh, idx) =>
            remapSheetForAnnualSemester(
              sh,
              effectiveSem,
              curriculum.level.evals,
              sheetClassMap[idx] || activeClassId
            )
          )
        : analysis.sheets;

      const hasAnyGender = remappedSheets.some((s) => s.detectedColumns.hasGender);

      setImportPreview({
        analysis: { ...analysis, sheets: remappedSheets },
        selectedSheetIdx: analysis.defaultSelectedIdx,
        sheetClassMap,
        targetSemester: effectiveSem,
        mergeUpdateGrades: true,
        syncGenderStats: hasAnyGender,
        showColumnMapper: remappedSheets.some((s) => s.students.length === 0),
      });
    } catch (err) {
      onToast(
        err instanceof MassarFileTooLargeError
          ? err.message
          : 'تعذر قراءة الملف؛ تأكد أنه بصيغة Excel أو CSV صالحة'
      );
    }
  };

  const updateSelectedSheetMapping = (
    updater: (prev: MassarColumnMapping) => MassarColumnMapping
  ) => {
    setImportPreview((prev) => {
      if (!prev) return prev;
      const idx = prev.selectedSheetIdx;
      const sheet = prev.analysis.sheets[idx];
      if (!sheet) return prev;
      const nextMapping = updater(sheet.mapping);
      const targetClassId = prev.sheetClassMap[idx] || activeClassId;
      const reparsed = reparseMassarSheetWithMapping(
        sheet.rawRows,
        sheet.sheetName,
        targetClassId,
        nextMapping,
        [],
        {
          formatDetected: sheet.formatDetected,
          detectedClassName: sheet.detectedClassName,
          detectedLevelName: sheet.detectedLevelName,
          detectedSemester: sheet.detectedSemester,
        }
      );
      const nextSheets = prev.analysis.sheets.map((s, sIdx) =>
        sIdx === idx ? reparsed : s
      );
      return {
        ...prev,
        analysis: { ...prev.analysis, sheets: nextSheets },
        syncGenderStats: reparsed.detectedColumns.hasGender
          ? prev.syncGenderStats || true
          : prev.syncGenderStats,
      };
    });
  };

  const handleCopyAnonymizedStructure = async (sheet: MassarParsedSheet) => {
    const report = buildAnonymizedSheetStructureReport(sheet);
    try {
      await navigator.clipboard.writeText(report);
      onToast('تم نسخ بنية الأعمدة (بدون أسماء التلاميذ)؛ يمكنك لصقها في المحادثة مباشرة');
    } catch {
      onToast('تعذر النسخ التلقائي للحافظة');
    }
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const rec: StudentRecord = {
      id: makeUid('ST'),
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

  const handleApplyBatchGrades = async () => {
    if (blockIfReadOnly(onToast)) return;
    if (parsedBatchGrades.matches.size === 0) {
      onToast('لم يتم التعرف على نقط صالحة لتطبيقها');
      return;
    }
    const targetEval = gradeKeys.includes(gradePasteKey)
      ? gradePasteKey
      : gradeKeys[0] || 'ACT';

    if (
      !(await ensureSafetySnapshot(
        `قبل لصق نقط ${targetEval} (${activeClass?.nom || activeClassId})`,
        state.levelKey
      ))
    ) {
      return;
    }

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
                downloadMassarTemplate(activeClass?.nom || 'Classe', evalIds);
                onToast('تم تنزيل نموذج مسار جاهز للتعبئة');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 whitespace-nowrap"
              title="تنزيل ملف Excel فارغ متوافق كلياً مع استيراد مسار"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              نموذج مسار فارغ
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

          </div>
        </div>

        {isAnnual && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-600">نقط المراقبة المستمرة:</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-xs" role="group" aria-label="الأسدس">
              {([1, 2] as const).map((sem) => (
                <button
                  key={sem}
                  type="button"
                  aria-pressed={gradeSemester === sem}
                  onClick={() => {
                    setGradeSemester(sem);
                    setGradePasteKey(
                      curriculum.level.evals.find((e) => (e.semester ?? 1) === sem)?.id || 'ACT'
                    );
                  }}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                    gradeSemester === sem
                      ? 'bg-white text-teal-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sem === 1 ? 'الأسدس الأول' : 'الأسدس الثاني'}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500">
              الدروس متصلة على مدار السنة؛ يُحتسب معدل كل أسدس من فروضه المحروسة فقط.
            </span>
          </div>
        )}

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
            <span className="text-slate-600">قاعدة احتساب المراقبة المستمرة:</span>
            <span className="border border-slate-200 rounded px-2 py-1 bg-slate-50 text-xs text-slate-800">
              المعدل الحسابي للفروض المحروسة وحدها (المذكرة 142-08)
            </span>
          </div>
        </div>

        {/* Smart Massar Import Preview & Workbook Mapper */}
        {importPreview && (() => {
          const sheets = importPreview.analysis.sheets;
          const activeSheet: MassarParsedSheet | undefined =
            sheets[importPreview.selectedSheetIdx] || sheets[0];
          if (!activeSheet) return null;

          const mappedClassId =
            importPreview.sheetClassMap[importPreview.selectedSheetIdx] || activeClassId;
          const existingCountInTarget = state.students.filter(
            (s) => s.classId === mappedClassId
          ).length;

          return (
            <div className="p-4 bg-teal-50/45 border border-teal-300 rounded-xl space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-teal-950 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
                    معاينة واستيراد ملف مسار:
                    <span className="ltr-inline font-mono-num text-xs bg-white px-2 py-0.5 rounded border border-teal-200">
                      {importPreview.analysis.fileName}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1">
                    تم اكتشاف <strong className="font-mono-num">{sheets.length}</strong> ورقة صالحة بالملف. راجع الأعمدة والأقسام ثم أكد الاستيراد (يُحفظ تلقائياً نسخة أمان قبل التعديل).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setImportPreview((prev) =>
                        prev ? { ...prev, showColumnMapper: !prev.showColumnMapper } : prev
                      )
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 border rounded-md text-[11px] font-semibold transition-colors ${
                      importPreview.showColumnMapper
                        ? 'bg-teal-800 text-white border-teal-800'
                        : 'border-teal-300 bg-white text-teal-900 hover:bg-teal-50'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    ضبط الأعمدة يدوياً
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyAnonymizedStructure(activeSheet)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 text-[11px]"
                    title="ينسخ أسماء الأعمدة والصفوف الأولى مع إخفاء جميع أسماء التلاميذ وأرقامهم"
                  >
                    <Copy className="w-3 h-3" />
                    نسخ بنية الملف (دون أسماء)
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportPreview(null)}
                    className="px-2.5 py-1 border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50"
                  >
                    إغلاق
                  </button>
                </div>
              </div>

              {/* Multi-sheet selector tabs */}
              {sheets.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  {sheets.map((sh, idx) => {
                    const clsId = importPreview.sheetClassMap[idx];
                    const clsName = state.config.classes.find((c) => c.id === clsId)?.nom;
                    return (
                      <button
                        key={sh.sheetName}
                        type="button"
                        onClick={() =>
                          setImportPreview((prev) =>
                            prev ? { ...prev, selectedSheetIdx: idx } : prev
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                          idx === importPreview.selectedSheetIdx
                            ? 'bg-teal-800 text-white border-teal-800'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="ltr-inline">{sh.sheetName}</span> ({sh.students.length})
                        {clsName ? ` ← ${clsName}` : ''}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Target class mapping & summary badges */}
              <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-700">القسم المستهدف لهذه الورقة:</span>
                  <select
                    value={mappedClassId}
                    onChange={(e) =>
                      setImportPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              sheetClassMap: {
                                ...prev.sheetClassMap,
                                [prev.selectedSheetIdx]: e.target.value,
                              },
                            }
                          : prev
                      )
                    }
                    className="ltr-inline font-mono-num font-bold border border-teal-300 rounded-md px-2.5 py-1 bg-teal-50/40 text-teal-950"
                  >
                    {state.config.classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.nom}
                      </option>
                    ))}
                  </select>
                  {activeSheet.detectedClassName && (
                    <span className="text-[11px] text-slate-500">
                      (القسم {activeSheet.formatDetected === 'notescc' ? 'I9' : 'من الملف'}:{' '}
                      <strong className="ltr-inline text-slate-800">{activeSheet.detectedClassName}</strong>)
                    </span>
                  )}
                  {activeSheet.detectedLevelName && (
                    <span className="text-[11px] text-slate-500">
                      · المستوى (D9): <strong className="text-slate-800">{activeSheet.detectedLevelName}</strong>
                    </span>
                  )}
                  {isAnnual && (
                    <div className="inline-flex items-center gap-1.5 mr-1 pl-2 border-r border-slate-200 pr-2.5">
                      <span className="font-semibold text-slate-700">أسدس النقط:</span>
                      <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md">
                        {([1, 2] as const).map((sem) => (
                          <button
                            key={sem}
                            type="button"
                            onClick={() => {
                              setGradeSemester(sem);
                              setImportPreview((prev) => {
                                if (!prev || prev.targetSemester === sem) return prev;
                                const nextSheets = prev.analysis.sheets.map((sh, sIdx) =>
                                  remapSheetForAnnualSemester(
                                    sh,
                                    sem,
                                    curriculum.level.evals,
                                    prev.sheetClassMap[sIdx] || activeClassId
                                  )
                                );
                                return {
                                  ...prev,
                                  targetSemester: sem,
                                  analysis: { ...prev.analysis, sheets: nextSheets },
                                };
                              });
                            }}
                            className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                              importPreview.targetSemester === sem
                                ? 'bg-teal-800 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {sem === 1 ? 'الأسدس 1' : 'الأسدس 2'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {activeSheet.formatDetected === 'notescc' && (
                    <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-950 border border-teal-300 font-bold">
                      ورقة NotesCC الرسمية ✓
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold">
                    التلاميذ: <span className="font-mono-num">{activeSheet.students.length}</span>
                  </span>
                  {activeSheet.detectedColumns.gradeKeys.length > 0 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold">
                      النقط: <span className="ltr-inline font-mono-num">{activeSheet.detectedColumns.gradeKeys.join(', ')}</span>
                    </span>
                  )}
                  {activeSheet.detectedColumns.hasGender && (
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-900 border border-sky-200 font-semibold">
                      ذكور: <span className="font-mono-num">{activeSheet.genderCounts.boys}</span> · إناث:{' '}
                      <span className="font-mono-num">{activeSheet.genderCounts.girls}</span>
                    </span>
                  )}
                  {activeSheet.detectedColumns.hasNotes && (
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
                      ملاحظات ✓
                    </span>
                  )}
                </div>
              </div>

              {activeSheet.warnings.length > 0 && (
                <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-1.5">
                  {activeSheet.warnings.join(' · ')}
                </div>
              )}

              {/* Manual Column Mapper */}
              {importPreview.showColumnMapper && (
                <div className="bg-white border border-teal-200 rounded-lg p-3 space-y-3 text-[11px]">
                  <div className="font-bold text-teal-950">
                    مطابقة أعمدة ملف الإكسل يدوياً (تتحدث المعاينة أسفله فوراً):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-slate-600 mb-1">صف العناوين (بداية الجدول):</label>
                      <select
                        value={activeSheet.mapping.headerRowIdx}
                        onChange={(e) => {
                          const headerRowIdx = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({
                            ...m,
                            headerRowIdx,
                            startDataRowIdx:
                              activeSheet.formatDetected === 'notescc' && headerRowIdx === 15
                                ? 17
                                : undefined,
                          }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>بدون صف عناوين (ابدأ من الصف 1)</option>
                        {Array.from(
                          { length: Math.min(25, activeSheet.rawRows.length) },
                          (_, rIdx) => {
                            const previewRow = (activeSheet.rawRows[rIdx] || [])
                              .map((c) => String(c ?? '').trim())
                              .filter(Boolean)
                              .slice(0, 4)
                              .join(' | ');
                            return (
                              <option key={rIdx} value={rIdx}>
                                صف {rIdx + 1}
                                {previewRow ? `: ${previewRow.slice(0, 36)}` : ''}
                              </option>
                            );
                          }
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">عمود رقم مسار:</label>
                      <select
                        value={activeSheet.mapping.codeCol}
                        onChange={(e) => {
                          const codeCol = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({ ...m, codeCol }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— غير موجود —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">
                        عمود الاسم الكامل (أو النسب):
                      </label>
                      <select
                        value={
                          activeSheet.mapping.lastNameCol >= 0
                            ? activeSheet.mapping.lastNameCol
                            : activeSheet.mapping.fullNameCol
                        }
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateSelectedSheetMapping((m) =>
                            m.firstNameCol >= 0
                              ? { ...m, lastNameCol: val, fullNameCol: val }
                              : { ...m, fullNameCol: val, lastNameCol: -1 }
                          );
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— غير محدد —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">
                        عمود الاسم الشخصي (إذا كان مفصولاً عن النسب):
                      </label>
                      <select
                        value={activeSheet.mapping.firstNameCol}
                        onChange={(e) => {
                          const firstNameCol = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({
                            ...m,
                            firstNameCol,
                            lastNameCol:
                              firstNameCol >= 0
                                ? m.lastNameCol >= 0
                                  ? m.lastNameCol
                                  : m.fullNameCol
                                : -1,
                          }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— مدمج في عمود واحد —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">عمود الجنس (ذكور/إناث):</label>
                      <select
                        value={activeSheet.mapping.genderCol}
                        onChange={(e) => {
                          const genderCol = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({ ...m, genderCol }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— غير موجود —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">عمود الملاحظات:</label>
                      <select
                        value={activeSheet.mapping.noteCol}
                        onChange={(e) => {
                          const noteCol = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({ ...m, noteCol }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— غير موجود —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">عمود المعرف الداخلي (B):</label>
                      <select
                        value={activeSheet.mapping.internalIdCol ?? -1}
                        onChange={(e) => {
                          const internalIdCol = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({ ...m, internalIdCol }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— غير موجود —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-600 mb-1">عمود تاريخ الازدياد (F):</label>
                      <select
                        value={activeSheet.mapping.birthDateCol ?? -1}
                        onChange={(e) => {
                          const birthDateCol = Number(e.target.value);
                          updateSelectedSheetMapping((m) => ({ ...m, birthDateCol }));
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1 bg-white"
                      >
                        <option value={-1}>— غير موجود —</option>
                        {activeSheet.columnHeaders.map((ch) => (
                          <option key={ch.colIdx} value={ch.colIdx}>
                            {ch.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Grade columns assignment */}
                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-slate-600 font-semibold mb-1.5">
                      ربط أعمدة نقط الفروض والأنشطة:
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                      {gradeKeys.map((gk) => (
                        <div key={gk}>
                          <label className="block text-[10.5px] font-mono-num text-slate-600 mb-0.5 ltr-inline">
                            {gk === 'ACT' ? 'أنشطة (ACT)' : gk}
                          </label>
                          <select
                            value={activeSheet.mapping.gradeCols[gk] ?? -1}
                            onChange={(e) => {
                              const colIdx = Number(e.target.value);
                              updateSelectedSheetMapping((m) => {
                                const nextGrades = { ...m.gradeCols };
                                if (colIdx < 0) delete nextGrades[gk];
                                else nextGrades[gk] = colIdx;
                                return { ...m, gradeCols: nextGrades };
                              });
                            }}
                            className="w-full border border-slate-300 rounded px-1.5 py-1 bg-white text-[10.5px]"
                          >
                            <option value={-1}>—</option>
                            {activeSheet.columnHeaders.map((ch) => (
                              <option key={ch.colIdx} value={ch.colIdx}>
                                {ch.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Live Sample Preview Table (first 5 rows) */}
              <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-1.5 px-2 text-center w-9">ر.ت</th>
                      {activeSheet.detectedColumns.hasInternalId && (
                        <th className="py-1.5 px-2 text-center">المعرف الداخلي</th>
                      )}
                      <th className="py-1.5 px-2.5 text-right">رقم مسار</th>
                      <th className="py-1.5 px-2.5 text-right">الاسم الكامل</th>
                      {activeSheet.detectedColumns.hasBirthDate && (
                        <th className="py-1.5 px-2 text-center">تاريخ الازدياد</th>
                      )}
                      <th className="py-1.5 px-2.5 text-right">النقط المكتشفة</th>
                      <th className="py-1.5 px-2.5 text-right">ملاحظة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeSheet.students.slice(0, 5).map((st, idx) => {
                      const gradeEntries = Object.entries(st.grades).filter(
                        ([, v]) => typeof v === 'number'
                      );
                      return (
                        <tr key={st.id}>
                          <td className="py-1.5 px-2 text-center font-mono-num text-slate-500">
                            {idx + 1}
                          </td>
                          {activeSheet.detectedColumns.hasInternalId && (
                            <td className="py-1.5 px-2 text-center font-mono-num text-slate-500">
                              {st.internalId || '—'}
                            </td>
                          )}
                          <td className="py-1.5 px-2.5 font-mono-num ltr-inline text-slate-700">
                            {st.massarCode || '—'}
                          </td>
                          <td className="py-1.5 px-2.5 font-semibold text-slate-900">
                            {st.fullName}
                          </td>
                          {activeSheet.detectedColumns.hasBirthDate && (
                            <td className="py-1.5 px-2 text-center font-mono-num ltr-inline text-slate-600">
                              {st.birthDate || '—'}
                            </td>
                          )}
                          <td className="py-1.5 px-2.5 font-mono-num ltr-inline text-teal-900">
                            {gradeEntries.length > 0
                              ? gradeEntries.map(([k, v]) => `${k}:${v}`).join(' · ')
                              : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-slate-600">{st.note || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {activeSheet.students.length > 5 && (
                  <div className="px-3 py-1 bg-slate-50 border-t border-slate-100 text-[10.5px] text-slate-500">
                    ... و <span className="font-mono-num">{activeSheet.students.length - 5}</span> تلاميذ إضافيين في هذه الورقة
                  </div>
                )}
              </div>

              {/* Options */}
              <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={importPreview.mergeUpdateGrades}
                    onChange={(e) =>
                      setImportPreview((prev) =>
                        prev ? { ...prev, mergeUpdateGrades: e.target.checked } : prev
                      )
                    }
                    className="rounded border-slate-300 text-teal-800"
                  />
                  تحديث النقط ورمز مسار للتلاميذ الموجودين عند الدمج
                </label>

                {activeSheet.detectedColumns.hasGender && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={importPreview.syncGenderStats}
                      onChange={(e) =>
                        setImportPreview((prev) =>
                          prev ? { ...prev, syncGenderStats: e.target.checked } : prev
                        )
                      }
                      className="rounded border-slate-300 text-teal-800"
                    />
                    تحديث إحصاء الذكور والإناث تلقائياً في إعدادات القسم
                  </label>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {existingCountInTarget > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => applySingleSheetImport('merge')}
                      className="px-3.5 py-1.5 bg-teal-800 text-white rounded-lg font-semibold hover:bg-teal-900"
                    >
                      دمج ذكي في القسم (حفظ الحاليين وإضافة/تحديث)
                    </button>
                    <button
                      type="button"
                      onClick={() => applySingleSheetImport('replace')}
                      className="px-3.5 py-1.5 bg-amber-700 text-white rounded-lg font-semibold hover:bg-amber-800"
                    >
                      استبدال لائحة القسم كاملة ({existingCountInTarget} ← {activeSheet.students.length})
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => applySingleSheetImport('replace')}
                    className="px-3.5 py-1.5 bg-teal-800 text-white rounded-lg font-semibold hover:bg-teal-900"
                  >
                    استيراد اللائحة إلى القسم الآن ({activeSheet.students.length} تلميذ)
                  </button>
                )}

                {sheets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => applyAllSheetsImport('merge')}
                    className="px-3.5 py-1.5 bg-emerald-800 text-white rounded-lg font-semibold hover:bg-emerald-900"
                  >
                    استيراد ودمج جميع الأوراق ({sheets.length}) للأقسام دفعة واحدة
                  </button>
                )}
              </div>
            </div>
          );
        })()}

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
            <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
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
                    <td className="py-2 px-3 font-medium text-slate-900">
                      <div>{st.fullName}</div>
                      {(st.internalId || st.birthDate) && (
                        <div className="text-[10px] text-slate-500 font-mono-num mt-0.5">
                          {st.internalId ? `المعرف: ${st.internalId}` : ''}
                          {st.internalId && st.birthDate ? ' · ' : ''}
                          {st.birthDate ? `الازدياد: ${st.birthDate}` : ''}
                        </div>
                      )}
                    </td>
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
                          ? 'text-slate-500'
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
                        className="text-slate-500 hover:text-red-600 p-1"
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
