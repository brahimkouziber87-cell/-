import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  Eye,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BuiltCurriculum } from '../data/curricula';
import type {
  LangMode,
  LessonPrepPhaseRow,
  LessonPrepSheetData,
  SemesterState,
} from '../types';
import { buildAllLessonPrepsTex, buildLessonPrepTex, generateLessonPrepSheet } from '../utils/lessonPrep';
import { latexTextToPlain } from '../utils/massarText';
import {
  computeClassCCAverage,
  computeEvalStats,
  computeProgress,
  formatDateFR,
  getLogEntry,
  getLoggedItemHours,
  getSharedEvalMeta,
  isItemCompleted,
  parseIsoDate,
} from '../utils/schedule';
import {
  findLegacyEvalViolations,
  findLegacyHolidayViolations,
  isBlockedHolidayDate,
} from '../utils/sessionValidation';
import {
  LessonPrepPrintDocument,
  type LessonPrepPrintPayload,
} from './LessonPrepPrintDocument';
import {
  DEFAULT_PRINT_OPTIONS,
  type PrintOptions,
  type PrintOrientation,
  type PrintPageFrame,
  type PrintTableStyle,
} from './PrintDocument';
import { triggerDownload } from '../utils/download';
import { computeClassRemediationImpact } from '../utils/remediationImpact';

interface InspectionViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  printOptions?: PrintOptions;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onPrintLessonSheet: (payload: LessonPrepPrintPayload) => void;
  onToast?: (msg: string) => void;
}

type InspectionSubTab = 'audit' | 'lesson_sheet';

export const InspectionView: React.FC<InspectionViewProps> = ({
  state,
  curriculum,
  printOptions = DEFAULT_PRINT_OPTIONS,
  onUpdateState,
  onPrintLessonSheet,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<InspectionSubTab>('audit');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    () => curriculum.chapters[0]?.id || 'L1'
  );
  const [sectionScope, setSectionScope] = useState<string>('ALL');
  const [sheetLang, setSheetLang] = useState<LangMode>('bilingual');
  const [sheetMode, setSheetMode] = useState<'edit' | 'preview'>('preview');
  const [sheetOrientation, setSheetOrientation] = useState<PrintOrientation>('landscape');
  const [sheetTableStyle, setSheetTableStyle] = useState<PrintTableStyle>(
    () => printOptions.tableStyle || 'editorial'
  );
  const [sheetPageFrame, setSheetPageFrame] = useState<PrintPageFrame>(
    () => printOptions.pageFrame ?? 'double'
  );
  const [showOfficialHeader, setShowOfficialHeader] = useState<boolean>(true);
  const [previewZoom, setPreviewZoom] = useState<75 | 90 | 100>(75);

  const resolvedChapter = useMemo(
    () =>
      curriculum.chapters.find((c) => c.id === selectedChapterId) ||
      curriculum.chapters[0],
    [curriculum.chapters, selectedChapterId]
  );

  const sheetStorageKey = `${resolvedChapter?.id || 'L1'}|${sectionScope}|${sheetLang}`;

  const activeSheet: LessonPrepSheetData = useMemo(() => {
    const saved = state.lessonSheets?.[sheetStorageKey];
    if (saved) return saved;
    return generateLessonPrepSheet(
      state,
      curriculum,
      resolvedChapter?.id || 'L1',
      sectionScope,
      sheetLang
    );
  }, [state, curriculum, resolvedChapter, sectionScope, sheetLang, sheetStorageKey]);

  const deferredSheet = useDeferredValue(activeSheet);

  const updateActiveSheet = (
    updater: (cur: LessonPrepSheetData) => LessonPrepSheetData
  ) => {
    const nextSheet = updater(activeSheet);
    onUpdateState((prev) => ({
      ...prev,
      lessonSheets: {
        ...(prev.lessonSheets || {}),
        [sheetStorageKey]: nextSheet,
      },
    }));
  };

  const handleRegenerateSheet = () => {
    const fresh = generateLessonPrepSheet(
      state,
      curriculum,
      resolvedChapter?.id || 'L1',
      sectionScope,
      sheetLang
    );
    onUpdateState((prev) => ({
      ...prev,
      lessonSheets: {
        ...(prev.lessonSheets || {}),
        [sheetStorageKey]: fresh,
      },
    }));
    onToast?.('تمت إعادة توليد بطاقة إعداد الدرس من البرنامج الرسمي');
  };

  const handleDownloadTex = () => {
    const tex = buildLessonPrepTex(activeSheet, state, curriculum, {
      orientation: sheetOrientation,
      pageFrame: sheetPageFrame,
    });
    const orientSuffix = sheetOrientation === 'landscape' ? 'paysage' : 'portrait';
    triggerDownload(
      `fiche_pedagogique_${curriculum.level.trackCode}_${activeSheet.chapterId}_${orientSuffix}.tex`,
      tex
    );
    onToast?.(
      sheetOrientation === 'landscape'
        ? 'تم تحميل ملف LaTeX للجذاذة التربوية بالوضع الأفقي (A4 Landscape)'
        : 'تم تحميل ملف LaTeX للجذاذة التربوية بالوضع العمودي'
    );
  };

  const handleDownloadAllTex = () => {
    const tex = buildAllLessonPrepsTex(state, curriculum, sheetLang);
    triggerDownload(`dossier_fiches_${curriculum.level.trackCode}_${sheetLang}.tex`, tex);
    onToast?.('تم تحميل الملف الكامل لجميع جذاذات المستوى بصيغة XeLaTeX');
  };

  const evalIds = useMemo(
    () => curriculum.level.evals.map((e) => e.id),
    [curriculum.level.evals]
  );

  const classSummaries = useMemo(
    () =>
      state.config.classes.map((cls) => ({
        cls,
        progress: computeProgress(state, curriculum, cls.id),
        ccAvg: computeClassCCAverage(state, cls.id, evalIds),
        freeCount: state.freeSessions.filter((fs) => fs.classId === cls.id).length,
      })),
    [state, curriculum, evalIds]
  );

  const chapterProgressChart = useMemo(() => {
    return curriculum.chapters.map((ch) => {
      const row: Record<string, string | number> = {
        chapter: `د${ch.n}: ${ch.ar.slice(0, 14)}`,
        الرسمي: ch.h,
      };
      state.config.classes.forEach((cls) => {
        const doneH = ch.items.reduce((a, it) => {
          const log = getLogEntry(state, cls.id, it.id);
          return log.date || isItemCompleted(log)
            ? a + getLoggedItemHours(it, log, state, cls.id, curriculum.items)
            : a;
        }, 0);
        row[cls.nom] = Number(doneH.toFixed(2));
      });
      return row;
    });
  }, [state, curriculum]);

  const evalTrendChart = useMemo(() => {
    return curriculum.level.evals
      .filter((e) => e.type === 'DS')
      .map((ev) => {
        const row: Record<string, string | number> = { name: ev.id };
        state.config.classes.forEach((cls) => {
          const st = computeEvalStats(state, cls.id, ev.id);
          if (st) row[cls.nom] = Number(st.moy.toFixed(2));
        });
        return row;
      });
  }, [state, curriculum]);

  const remediationByClass = useMemo(
    () =>
      state.config.classes.map((cls) => ({
        cls,
        transitions: computeClassRemediationImpact(state, curriculum, cls.id),
      })),
    [state, curriculum]
  );

  // Compliance Audit Checklist (Note 142-08 & Orientations Pédagogiques)
  const auditChecks = useMemo(() => {
    const hasDiagDates = Object.values(state.diagnostic.dates).some(Boolean);
    const hasDiagTiers = Object.values(state.diagnostic.tiers).some(
      (t) =>
        Number(t.mastered) > 0 ||
        Number(t.developing) > 0 ||
        Number(t.struggling) > 0
    );

    const dsSpecs = curriculum.level.evals.filter((e) => e.type === 'DS');
    let dsSpecsOk = true;
    let dsTurnaroundLate = false;
    let dsChronologyBroken = false;
    let dsLoggedCount = 0;

    const legacyLessonViolations = findLegacyHolidayViolations(state, curriculum);
    const legacyEvalViolations = findLegacyEvalViolations(state, curriculum);
    const holidayEvalViolations = legacyEvalViolations.filter(
      (v) => v.reason === 'holiday' || v.reason === 'sunday'
    );
    if (legacyEvalViolations.some((v) => v.reason === 'chronology')) {
      dsChronologyBroken = true;
    }

    let secondaryHolidayCount = 0;

    dsSpecs.forEach((ds) => {
      const meta = getSharedEvalMeta(state, ds.id);
      if (meta.remediationDate && isBlockedHolidayDate(state, meta.remediationDate)) {
        secondaryHolidayCount++;
      }
      const anyLogged = state.config.classes.some(
        (cls) => Boolean(state.ev[`${cls.id}|${ds.g}`]?.date)
      );
      if (anyLogged) dsLoggedCount++;
      if (
        meta.coveragePct !== '' &&
        meta.coveragePct !== undefined &&
        Number(meta.coveragePct) < 75
      ) {
        dsSpecsOk = false;
      }
      if (
        meta.l3Pct !== '' &&
        meta.l3Pct !== undefined &&
        (Number(meta.l3Pct) < 10 || Number(meta.l3Pct) > 20)
      ) {
        dsSpecsOk = false;
      }
      state.config.classes.forEach((cls) => {
        const gDate = state.ev[`${cls.id}|${ds.g}`]?.date;
        const cDate = state.ev[`${cls.id}|${ds.c}`]?.date;
        if (gDate && cDate) {
          const diffDays = Math.round(
            (parseIsoDate(cDate).getTime() - parseIsoDate(gDate).getTime()) /
              (1000 * 3600 * 24)
          );
          if (diffDays <= 0) dsChronologyBroken = true;
          else if (diffDays > 10) dsTurnaroundLate = true;
        }
        // تاريخ إرجاع الأوراق (اختياري): يخضع لنفس الأجل والتسلسل الزمني ومنع العطل
        const classMeta = state.ev[`${cls.id}|${ds.id}`];
        const rDate = classMeta?.returnDate;
        if (rDate && isBlockedHolidayDate(state, rDate)) {
          secondaryHolidayCount++;
        }
        if (gDate && rDate) {
          const diffDays = Math.round(
            (parseIsoDate(rDate).getTime() - parseIsoDate(gDate).getTime()) /
              (1000 * 3600 * 24)
          );
          if (diffDays <= 0) dsChronologyBroken = true;
          else if (diffDays > 10) dsTurnaroundLate = true;
        }
        if (Array.isArray(classMeta?.absentStudents)) {
          classMeta.absentStudents.forEach((ab) => {
            if (ab.makeupDone && ab.makeupDate && isBlockedHolidayDate(state, ab.makeupDate)) {
              secondaryHolidayCount++;
            }
          });
        }
      });
    });

    const totalHolidayViolations =
      legacyLessonViolations.length + holidayEvalViolations.length + secondaryHolidayCount;
    const dsTurnaroundOk = !dsTurnaroundLate && !dsChronologyBroken;

    const maxPacingGap =
      classSummaries.length >= 2
        ? Math.max(...classSummaries.map((c) => c.progress.hours)) -
          Math.min(...classSummaries.map((c) => c.progress.hours))
        : 0;

    const holidayParts: string[] = [];
    if (legacyLessonViolations.length > 0) {
      holidayParts.push(`${legacyLessonViolations.length} حصة دراسية/مستقلة`);
    }
    if (holidayEvalViolations.length > 0) {
      holidayParts.push(`${holidayEvalViolations.length} موعد فرض/تصحيح`);
    }
    if (secondaryHolidayCount > 0) {
      holidayParts.push(`${secondaryHolidayCount} موعد إرجاع/استدراك/دعم`);
    }

    return [
      {
        label: 'توثيق التقويم التشخيصي وتفييء المتعلمين',
        ok: hasDiagDates && hasDiagTiers,
        detail: hasDiagDates
          ? hasDiagTiers
            ? 'مكتمل وموثق مع خطة الدعم الوقائي'
            : 'تم تسجيل التواريخ؛ ينقص إدخال أعداد تفييء المتعلمين'
          : 'لم يُوثّق بعد في تبويب «التقويم التشخيصي»',
      },
      {
        label: 'احترام أيام الدراسة الفعلية (خلو السجل من العطل والآحاد)',
        ok: totalHolidayViolations === 0,
        detail:
          totalHolidayViolations === 0
            ? 'جميع الحصص والفروض المسجلة تقع في أيام الدراسة الفعلية دون تعارض مع العطل أو الأحد'
            : `تم رصد تعارض مع العطل/الأحد في: ${holidayParts.join(' و ')} — يُرجى الترحيل لأقرب حصص صالحة`,
      },
      {
        label: 'احترام مواصفات الفروض المحروسة (المذكرة 142-08)',
        ok: dsSpecsOk && dsLoggedCount > 0,
        detail: !dsSpecsOk
          ? 'توجد مواصفة خارج النطاق الرسمي (التغطية ≥75% أو المستوى الثالث 10%–20%)'
          : dsLoggedCount > 0
            ? `تم التحقق من ${dsLoggedCount} فروض محروسة وفق الضوابط`
            : 'لم تُسجَّل فروض محروسة بعد',
      },
      {
        label: 'احترام أجل وتسلسل تصحيح الفروض وإرجاع الأوراق',
        ok: dsTurnaroundOk,
        detail: dsTurnaroundOk
          ? 'تواريخ التصحيح وإرجاع الأوراق المسجلة تحترم التسلسل الزمني والأجل التنظيمي (≤10 أيام)'
          : dsChronologyBroken && dsTurnaroundLate
            ? 'يوجد تصحيح مسجل قبل/مع تاريخ الفرض، وفرض آخر تجاوز أجل 10 أيام'
            : dsChronologyBroken
              ? 'اختلال في التسلسل الزمني: يوجد تصحيح أو إرجاع أوراق قبل تاريخ الفرض أو في نفس يومه'
              : 'يوجد فرض تجاوز الفارق بين إنجازه وتصحيحه 10 أيام',
      },
      {
        label: 'توازن وتيرة الإنجاز بين الأقسام المتوازية',
        ok: maxPacingGap <= 4,
        detail: `أقصى فارق بين الأقسام: ${maxPacingGap.toFixed(1)} ساعة`,
      },
      {
        label: 'إدماج أنشطة الدعم والحصص المستقلة',
        ok: state.freeSessions.length > 0,
        detail:
          state.freeSessions.length > 0
            ? `${state.freeSessions.length} حصة مستقلة موثقة (دعم / تمارين / وطني)`
            : 'لم تُسجل حصص دعم أو تمارين مستقلة بعد',
      },
    ];
  }, [state, curriculum, classSummaries]);

  // الحصص الضائعة («تغيب / تعليق») وما يعوّضها («تعويض حصة» المرتبطة بها)
  const lostRows = useMemo(
    () =>
      state.freeSessions
        .filter((fs) => fs.kind === 'تغيب / تعليق')
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((fs) => ({
          fs,
          comp: state.freeSessions.filter((x) => x.kind === 'تعويض حصة' && x.compensatesId === fs.id),
        })),
    [state.freeSessions]
  );

  const COLORS = ['#0d5c57', '#0277bd', '#d97706', '#7c3aed'];

  return (
    <div className="space-y-6">
      {/* Sub-view Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              subTab === 'audit'
                ? 'bg-white text-teal-950 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            لوحة التتبع والمطابقة (142-08)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('lesson_sheet')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors ${
              subTab === 'lesson_sheet'
                ? 'bg-white text-teal-950 font-bold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            بطاقة إعداد درس نموذجية (جذاذة)
          </button>
        </div>

        <div className="text-xs text-slate-500">
          {[state.config.prof, state.config.lycee].filter(Boolean).join(' · ')}
        </div>
      </div>

      {subTab === 'lesson_sheet' ? (
        <div className="space-y-5">
          {/* Generator Controls Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  مولد بطاقة إعداد درس نموذجية (جذاذة تربوية جاهزة للطباعة و PDF)
                </h2>
                <p className="text-xs text-slate-500">
                  توليد فوري من المقرر الدراسي والقدرات المنتظرة والأنشطة البنائية مع إمكانية التعديل
                  والمعاينة قبل التصدير.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onPrintLessonSheet({
                      sheet: activeSheet,
                      orientation: sheetOrientation,
                      tableStyle: sheetTableStyle,
                      pageFrame: sheetPageFrame,
                      showOfficialHeader,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-900 text-white text-xs font-semibold rounded-lg hover:bg-teal-950 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {sheetOrientation === 'landscape'
                    ? 'طباعة أفقي A4 / PDF'
                    : 'طباعة عمودي A4 / PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTex}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 bg-white text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  تصدير LaTeX (.tex)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAllTex}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-teal-700 bg-teal-50 text-teal-900 text-xs font-semibold rounded-lg hover:bg-teal-100 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  تصدير ملف جميع الجذاذات (.tex)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 border-t border-slate-100 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">الدرس المستهدف:</label>
                <select
                  value={resolvedChapter?.id || 'L1'}
                  onChange={(e) => {
                    setSelectedChapterId(e.target.value);
                    setSectionScope('ALL');
                  }}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
                >
                  {curriculum.chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      الدرس {ch.n}: {ch.ar}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">نطاق الجذاذة:</label>
                <select
                  value={sectionScope}
                  onChange={(e) => setSectionScope(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="ALL">الدرس كاملا ({resolvedChapter?.h || 0} س)</option>
                  {resolvedChapter?.sections.map((sec, idx) => (
                    <option key={idx} value={String(idx)}>
                      {latexTextToPlain(sec.ar)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 mb-1">لغة الصياغة:</label>
                <select
                  value={sheetLang}
                  onChange={(e) => setSheetLang(e.target.value as LangMode)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                >
                  <option value="bilingual">ثنائية (عربي + BIOF)</option>
                  <option value="ar">العربية فقط</option>
                  <option value="biof">المسلك الدولي فرنسية (BIOF)</option>
                </select>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1 flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSheetMode('preview')}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded-md ${
                      sheetMode === 'preview'
                        ? 'bg-white text-teal-950 font-semibold shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    معاينة
                  </button>
                  <button
                    type="button"
                    onClick={() => setSheetMode('edit')}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-1 rounded-md ${
                      sheetMode === 'edit'
                        ? 'bg-white text-teal-950 font-semibold shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    تعديل
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRegenerateSheet}
                  title="إعادة التوليد من المقرر الرسمي"
                  className="p-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {/* Print Orientation, Table Style & Preview Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-600 whitespace-nowrap">اتجاه الورقة:</span>
                  <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setSheetOrientation('landscape');
                        setPreviewZoom(75);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                        sheetOrientation === 'landscape'
                          ? 'bg-white text-teal-950 font-bold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      أفقي A4 (6 أعمدة)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSheetOrientation('portrait');
                        setPreviewZoom(100);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                        sheetOrientation === 'portrait'
                          ? 'bg-white text-teal-950 font-bold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      عمودي A4
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="font-semibold text-slate-600 whitespace-nowrap">
                    تنسيق الجداول:
                  </label>
                  <select
                    value={sheetTableStyle}
                    onChange={(e) => setSheetTableStyle(e.target.value as PrintTableStyle)}
                    className="border border-slate-300 rounded-lg px-2 py-1 bg-white text-xs font-medium"
                  >
                    <option value="editorial">تحريري رسمي (تظليل متناوب)</option>
                    <option value="classic_grid">شبكة إدارية كاملة</option>
                    <option value="booktabs">أكاديمي Booktabs</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="font-semibold text-slate-600 whitespace-nowrap">
                    إطار الصفحة:
                  </label>
                  <select
                    value={sheetPageFrame}
                    onChange={(e) => setSheetPageFrame(e.target.value as PrintPageFrame)}
                    className="border border-slate-300 rounded-lg px-2 py-1 bg-white text-xs font-medium"
                  >
                    <option value="double">مزدوج رسمي</option>
                    <option value="moroccan">مغربي مزخرف بالزوايا</option>
                    <option value="academic">أكاديمي ثلاثي</option>
                    <option value="single">إطار بسيط</option>
                    <option value="none">بدون إطار</option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={showOfficialHeader}
                    onChange={(e) => setShowOfficialHeader(e.target.checked)}
                    className="accent-teal-900 rounded"
                  />
                  <span>إظهار الترويسة الرسمية</span>
                </label>
              </div>

              {sheetMode === 'preview' && (
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  {([75, 90, 100] as const).map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setPreviewZoom(z)}
                      className={`px-2 py-0.5 rounded-md font-mono-num transition-colors ${
                        previewZoom === z
                          ? 'bg-white text-teal-950 font-bold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {z}%
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Preview OR Interactive Editor */}
          {sheetMode === 'preview' ? (
            <LessonPrepPrintDocument
              sheet={deferredSheet}
              state={state}
              curriculum={curriculum}
              orientation={sheetOrientation}
              tableStyle={sheetTableStyle}
              pageFrame={sheetPageFrame}
              showOfficialHeader={showOfficialHeader}
              printOptions={printOptions}
              previewZoom={previewZoom}
              isPreview
            />
          ) : (
            <div className="space-y-4">
              {/* Identity & Framing Form */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-slate-900">
                  1. بطاقة الهوية والتأطير البيداغوجي
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">
                      عنوان الدرس (عربية):
                    </label>
                    <input
                      type="text"
                      value={activeSheet.titleAR}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, titleAR: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">
                      Titre du chapitre (FR):
                    </label>
                    <input
                      type="text"
                      value={activeSheet.titleFR}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, titleFR: e.target.value }))
                      }
                      className="w-full ltr-inline border border-slate-300 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">رقم الجذاذة:</label>
                    <input
                      type="text"
                      value={activeSheet.sheetNumber}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, sheetNumber: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      تاريخ الإعداد:
                    </label>
                    <input
                      type="date"
                      value={activeSheet.prepDate}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, prepDate: e.target.value }))
                      }
                      className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">
                      الغلاف الزمني:
                    </label>
                    <input
                      type="text"
                      value={activeSheet.durationLabel}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, durationLabel: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">
                      المكتسبات القبلية:
                    </label>
                    <textarea
                      rows={2}
                      value={activeSheet.prerequisites}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, prerequisites: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-lg p-2"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">الامتدادات:</label>
                    <textarea
                      rows={2}
                      value={activeSheet.extensions}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, extensions: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-lg p-2"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-600 mb-1">
                      الوسائط والمعينات الديداكتيكية:
                    </label>
                    <input
                      type="text"
                      value={activeSheet.tools}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({ ...s, tools: e.target.value }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5"
                    />
                  </div>
                </div>
              </div>

              {/* Capacities & Orientations */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    2. القدرات المنتظرة والتوجيهات التربوية
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSheet((s) => ({
                        ...s,
                        capacities: [...s.capacities, 'قدرة منتظرة جديدة...'],
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-900 text-white rounded font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    إضافة قدرة
                  </button>
                </div>

                <div className="space-y-1.5">
                  {activeSheet.capacities.map((cap, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={cap}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            capacities: s.capacities.map((c, i) =>
                              i === idx ? e.target.value : c
                            ),
                          }))
                        }
                        className="flex-1 border border-slate-300 rounded px-2.5 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSheet((s) => ({
                            ...s,
                            capacities: s.capacities.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    التوجيهات التربوية والمنهجية:
                  </label>
                  <textarea
                    rows={2}
                    value={activeSheet.orientations}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({ ...s, orientations: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-lg p-2"
                  />
                </div>
              </div>

              {/* Didactic Scenario Rows Editor */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    3. مقاطع التدبير الديداكتيكي ({activeSheet.phases.length} مقاطع)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const newRow: LessonPrepPhaseRow = {
                        id: `PH_${Date.now().toString(36)}`,
                        phase: '[نشاط] مقطع جديد',
                        content: 'محتوى المقطع الديداكتيكي (يدعم $LaTeX$)',
                        teacherRole: 'يقدم الوضعية ويوجه المتعلمين.',
                        studentRole: 'يبحث، يناقش ويدون الحل.',
                        durationMin: 20,
                        evalNotes: 'تقويم تكويني',
                      };
                      updateActiveSheet((s) => ({ ...s, phases: [...s.phases, newRow] }));
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-900 text-white rounded font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    إضافة مقطع
                  </button>
                </div>

                <div className="space-y-3">
                  {activeSheet.phases.map((row, idx) => (
                    <div
                      key={row.id}
                      className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                          <span className="font-bold text-teal-900 tabular-nums">#{idx + 1}</span>
                          <input
                            type="text"
                            value={row.phase}
                            onChange={(e) =>
                              updateActiveSheet((s) => ({
                                ...s,
                                phases: s.phases.map((p, i) =>
                                  i === idx ? { ...p, phase: e.target.value } : p
                                ),
                              }))
                            }
                            className="flex-1 border border-slate-300 rounded px-2 py-1 bg-white font-semibold"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <label className="text-slate-600">المدة (د):</label>
                          <input
                            type="number"
                            min={5}
                            step={5}
                            value={row.durationMin}
                            onChange={(e) =>
                              updateActiveSheet((s) => ({
                                ...s,
                                phases: s.phases.map((p, i) =>
                                  i === idx ? { ...p, durationMin: Number(e.target.value) || 10 } : p
                                ),
                              }))
                            }
                            className="w-16 border border-slate-300 rounded px-2 py-1 bg-white tabular-nums"
                          />
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              updateActiveSheet((s) => {
                                const arr = [...s.phases];
                                const tmp = arr[idx - 1];
                                arr[idx - 1] = arr[idx];
                                arr[idx] = tmp;
                                return { ...s, phases: arr };
                              })
                            }
                            className="p-1 text-slate-600 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx >= activeSheet.phases.length - 1}
                            onClick={() =>
                              updateActiveSheet((s) => {
                                const arr = [...s.phases];
                                const tmp = arr[idx + 1];
                                arr[idx + 1] = arr[idx];
                                arr[idx] = tmp;
                                return { ...s, phases: arr };
                              })
                            }
                            className="p-1 text-slate-600 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveSheet((s) => ({
                                ...s,
                                phases: s.phases.filter((_, i) => i !== idx),
                              }))
                            }
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                        <textarea
                          rows={2}
                          value={row.content}
                          onChange={(e) =>
                            updateActiveSheet((s) => ({
                              ...s,
                              phases: s.phases.map((p, i) =>
                                i === idx ? { ...p, content: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="المضامين والأنشطة..."
                          className="border border-slate-300 rounded p-2 bg-white"
                        />
                        <textarea
                          rows={2}
                          value={row.teacherRole}
                          onChange={(e) =>
                            updateActiveSheet((s) => ({
                              ...s,
                              phases: s.phases.map((p, i) =>
                                i === idx ? { ...p, teacherRole: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="دور الأستاذ..."
                          className="border border-slate-300 rounded p-2 bg-white"
                        />
                        <textarea
                          rows={2}
                          value={row.studentRole}
                          onChange={(e) =>
                            updateActiveSheet((s) => ({
                              ...s,
                              phases: s.phases.map((p, i) =>
                                i === idx ? { ...p, studentRole: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="دور المتعلم..."
                          className="border border-slate-300 rounded p-2 bg-white"
                        />
                        <textarea
                          rows={2}
                          value={row.evalNotes}
                          onChange={(e) =>
                            updateActiveSheet((s) => ({
                              ...s,
                              phases: s.phases.map((p, i) =>
                                i === idx ? { ...p, evalNotes: e.target.value } : p
                              ),
                            }))
                          }
                          placeholder="التقويم والتتبع..."
                          className="border border-slate-300 rounded p-2 bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Difficulties & Homework */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-900 mb-1.5">
                    4. الصعوبات المتوقعة وسبل المعالجة:
                  </label>
                  <textarea
                    rows={3}
                    value={activeSheet.difficultiesRemediation}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({
                        ...s,
                        difficultiesRemediation: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-900 mb-1.5">
                    5. التمارين التطبيقية والواجبات المنزلية:
                  </label>
                  <textarea
                    rows={3}
                    value={activeSheet.exercisesHomework}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({
                        ...s,
                        exercisesHomework: e.target.value,
                      }))
                    }
                    className="w-full border border-slate-300 rounded-lg p-2.5"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Executive Inspector Banner */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-4">
              <div className="flex items-center gap-2.5">
                <ClipboardCheck className="w-5 h-5 text-teal-800" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    لوحة المعاينة التربوية والتتبع التفتيشي
                  </h2>
                  <p className="text-xs text-slate-500">
                    مؤشرات تنفيذ المقرر الدراسي، مطابقة المذكرة 142-08، وتكافؤ الوتيرة بين الأقسام المسندة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('lesson_sheet')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-900 text-white text-xs font-semibold rounded-lg hover:bg-teal-950 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                توليد بطاقة إعداد درس (PDF)
              </button>
            </div>

            {/* KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {classSummaries.map(({ cls, progress, ccAvg, freeCount }) => (
                <div
                  key={cls.id}
                  className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 ltr-inline">{cls.nom}</span>
                    <span className="font-mono-num text-sm font-bold text-teal-800">
                      {progress.pct}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    المنجز: {progress.hours.toFixed(1)} / {progress.totalHours} س · حصص مستقلة:{' '}
                    {freeCount}
                  </div>
                  <div className="text-xs text-slate-600 tabular-nums">
                    معدل المراقبة المستمرة:{' '}
                    <strong className="text-slate-900">
                      {ccAvg !== null ? `${ccAvg.toFixed(2)} / 20` : '—'}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Note 142-08 Compliance Audit */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              شبكة التحقق من المطابقة التربوية والإدارية (المذكرة 142-08)
            </h3>
            <div className="divide-y divide-slate-100">
              {auditChecks.map((chk, idx) => (
                <div key={idx} className="py-3 flex items-start gap-3">
                  {chk.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{chk.label}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                الساعات المنجزة مقابل الغلاف الزمني الرسمي لكل درس
              </h3>
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chapterProgressChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="chapter" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="الرسمي" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                    {state.config.classes.map((cls, i) => (
                      <Bar
                        key={cls.id}
                        dataKey={cls.nom}
                        fill={COLORS[i % COLORS.length]}
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                تطور معدلات الأقسام عبر الفروض المحروسة
              </h3>
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evalTrendChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip />
                    <Legend />
                    {state.config.classes.map((cls, i) => (
                      <Bar
                        key={cls.id}
                        dataKey={cls.nom}
                        fill={COLORS[i % COLORS.length]}
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Remediation Impact & Progression Tracker */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                قياس أثر الدعم والمعالجة البيداغوجية (تطور فئة التعثر بين الفروض)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                يرصد تلقائياً تحسن التلاميذ المتعثرين (&lt; 10/20) وتجاوزهم لعتبة التحكم بين الفروض المحروسة المتتالية في نفس الأسدس.
              </p>
            </div>

            {remediationByClass.every((r) => r.transitions.length === 0) ? (
              <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                يتفعّل مؤشر قياس أثر الدعم تلقائياً فور إدخال نقط تلاميذ القسم في فرضين محروسين متتاليين داخل تبويب «التلاميذ ومسار».
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {remediationByClass.map(({ cls, transitions }) => {
                  if (!transitions.length) return null;
                  return (
                    <div
                      key={cls.id}
                      className="border border-slate-200 rounded-xl p-4 bg-slate-50/40 space-y-3"
                    >
                      <div className="font-bold text-sm text-teal-950 ltr-inline border-b border-slate-200 pb-2">
                        {cls.nom}
                      </div>

                      <div className="space-y-2.5">
                        {transitions.map((tr) => {
                          const deltaSign = tr.avgDelta >= 0 ? '+' : '';
                          const strDeltaSign =
                            tr.strugglingAvgDelta !== null && tr.strugglingAvgDelta >= 0
                              ? '+'
                              : '';
                          return (
                            <div
                              key={`${tr.fromEvalId}-${tr.toEvalId}`}
                              className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-slate-900 ltr-inline font-mono-num">
                                  {tr.fromEvalId} → {tr.toEvalId}
                                </span>
                                <span className="text-2xs text-slate-500 tabular-nums">
                                  تلاميذ مقارنون: {tr.pairedCount}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
                                <div className="bg-slate-50 border border-slate-200 rounded p-1.5">
                                  <div className="text-2xs text-slate-500">متوسط التطور</div>
                                  <div
                                    className={`font-bold ltr-inline font-mono-num ${
                                      tr.avgDelta >= 0 ? 'text-emerald-700' : 'text-red-700'
                                    }`}
                                  >
                                    {deltaSign}
                                    {tr.avgDelta.toFixed(2)}
                                  </div>
                                </div>
                                <div className="bg-slate-50 border border-slate-200 rounded p-1.5">
                                  <div className="text-2xs text-slate-500">
                                    متعثرون سابقاً (&lt;10)
                                  </div>
                                  <div className="font-bold text-slate-900 font-mono-num">
                                    {tr.strugglingBefore}
                                  </div>
                                </div>
                                <div className="bg-emerald-50/70 border border-emerald-200 rounded p-1.5">
                                  <div className="text-2xs text-emerald-800">
                                    تجاوزوا 10/20
                                  </div>
                                  <div className="font-bold text-emerald-900 font-mono-num">
                                    {tr.recoveredCount}
                                    {tr.recoveryPct !== null ? ` (${tr.recoveryPct}%)` : ''}
                                  </div>
                                </div>
                                <div className="bg-sky-50/70 border border-sky-200 rounded p-1.5">
                                  <div className="text-2xs text-sky-900">
                                    تحسن فئة التعثر
                                  </div>
                                  <div className="font-bold text-sky-950 font-mono-num">
                                    {tr.improvedStrugglingCount}
                                    {tr.strugglingAvgDelta !== null
                                      ? ` (${strDeltaSign}${tr.strugglingAvgDelta.toFixed(2)})`
                                      : ''}
                                  </div>
                                </div>
                              </div>

                              {tr.persistentStruggling.length > 0 && (
                                <details className="border-t border-slate-100 pt-1.5">
                                  <summary className="cursor-pointer text-2xs font-semibold text-amber-900 hover:text-amber-950">
                                    تلاميذ يحتاجون دعماً فردياً متواصلاً (
                                    {tr.persistentStruggling.length})
                                  </summary>
                                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {tr.persistentStruggling.map((ps) => (
                                      <span
                                        key={ps.studentId}
                                        className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-2xs text-amber-950"
                                      >
                                        {ps.fullName}:{' '}
                                        <span className="ltr-inline font-mono-num font-bold">
                                          {ps.fromGrade} → {ps.toGrade}
                                        </span>
                                      </span>
                                    ))}
                                  </div>
                                </details>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Evaluations Calendar Audit Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">
                ملخص محطات المراقبة المستمرة وتواريخ الإنجاز والتصحيح
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3 text-right">الفرض</th>
                    <th className="py-2 px-3 text-right">المرجع الرقمي</th>
                    {state.config.classes.map((cls) => (
                      <th key={cls.id} className="py-2 px-3 text-center ltr-inline">
                        {cls.nom} (إنجاز / تصحيح / معدل)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {curriculum.level.evals.map((ev) => {
                    const ref = getSharedEvalMeta(state, ev.id).subjectRef || '—';
                    return (
                      <tr key={ev.id}>
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {ev.type === 'DS' ? `محروس ${ev.n}` : `منزلي ${ev.n}`} ({ev.id})
                        </td>
                        <td className="py-2 px-3 text-slate-600 ltr-inline text-right">{ref}</td>
                        {state.config.classes.map((cls) => {
                          const gd = state.ev[`${cls.id}|${ev.g}`]?.date;
                          const cd = state.ev[`${cls.id}|${ev.c}`]?.date;
                          const st = computeEvalStats(state, cls.id, ev.id);
                          return (
                            <td
                              key={cls.id}
                              className="py-2 px-3 text-center font-mono-num text-slate-700"
                            >
                              {gd ? formatDateFR(gd) : '—'} / {cd ? formatDateFR(cd) : '—'} /{' '}
                              <strong className="text-teal-900">
                                {st ? st.moy.toFixed(2) : '—'}
                              </strong>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* الحصص الضائعة وتعويضها */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">الحصص الضائعة وتعويضها</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                تُسجَّل من «تدوين الحصة» ← «حصة مستقلة» بنوع «تغيب / تعليق» (مع السبب)، ويُربط بها «تعويض حصة».
              </p>
            </div>
            {lostRows.length === 0 ? (
              <p className="px-5 py-4 text-xs text-slate-500">لم تُسجَّل حصص ضائعة.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3 text-right">القسم</th>
                      <th className="py-2 px-3 text-right">التاريخ</th>
                      <th className="py-2 px-3 text-right">السبب</th>
                      <th className="py-2 px-3 text-center">المدة</th>
                      <th className="py-2 px-3 text-right">التعويض</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lostRows.map(({ fs, comp }) => (
                      <tr key={fs.id}>
                        <td className="py-2 px-3 font-semibold text-slate-900 ltr-inline text-right">
                          {state.config.classes.find((c) => c.id === fs.classId)?.nom || fs.classId}
                        </td>
                        <td className="py-2 px-3 font-mono-num text-slate-700">
                          {formatDateFR(fs.date)}
                          {fs.slotStart ? ` (${fs.slotStart})` : ''}
                        </td>
                        <td className="py-2 px-3 text-slate-700">{fs.lostReason || '—'}</td>
                        <td className="py-2 px-3 text-center font-mono-num">{fs.duration} س</td>
                        <td className="py-2 px-3">
                          {comp.length > 0 ? (
                            <span className="text-emerald-800 font-medium">
                              {comp.map((c) => `${formatDateFR(c.date)} (${c.duration} س)`).join('، ')}
                            </span>
                          ) : (
                            <span className="text-amber-800">غير معوَّضة</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    {state.config.classes.map((cls) => {
                      const rows = lostRows.filter((r) => r.fs.classId === cls.id);
                      if (!rows.length) return null;
                      const lostH = rows.reduce((a, r) => a + (Number(r.fs.duration) || 0), 0);
                      const compH = rows.reduce(
                        (a, r) => a + r.comp.reduce((b, c) => b + (Number(c.duration) || 0), 0),
                        0
                      );
                      return (
                        <tr key={cls.id} className="bg-slate-50 border-t border-slate-200 font-semibold">
                          <td className="py-2 px-3 ltr-inline text-right">{cls.nom}</td>
                          <td className="py-2 px-3" colSpan={2}>
                            المجموع
                          </td>
                          <td className="py-2 px-3 text-center font-mono-num">{lostH} س</td>
                          <td className="py-2 px-3 font-mono-num">
                            معوَّض: {compH} س · المتبقي: {Math.max(0, lostH - compH)} س
                          </td>
                        </tr>
                      );
                    })}
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Semester Closing Report (حصيلة الأسدس) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <label className="block text-sm font-bold text-slate-900">
              تقرير الحصيلة (أنشطة الدعم المنجزة، الصعوبات المسجلة، والتعديلات المقترحة)
            </label>
            <p className="text-xs text-slate-500">
              يُدرج هذا التقرير تلقائيا في صفحة «الحصيلة» عند الطباعة وفي ملف LaTeX الرسمي.
            </p>
            <textarea
              rows={4}
              value={state.bilanSummary}
              onChange={(e) =>
                onUpdateState((prev) => ({ ...prev, bilanSummary: e.target.value }))
              }
              placeholder="خلاصة تنفيذ المقرر، الإكراهات الزمنية، أثر خطط الدعم والمعالجة، ومقترحات التطوير..."
              className="w-full text-sm border border-slate-300 rounded-lg p-3 focus:outline-none focus:border-teal-700"
            />
          </div>
        </>
      )}
    </div>
  );
};
