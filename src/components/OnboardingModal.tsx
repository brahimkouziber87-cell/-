import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  GraduationCap,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CURRICULA, DEFAULT_LEVEL_KEY } from '../data/curricula';
import type { LangMode, LevelCurriculum, SemesterState } from '../types';
import {
  applyAssignedClassesToWorkspace,
  buildSeasonDefaultHolidays,
  loadSemesterState,
  mapLegacyLevelCode,
  normalizeState,
  restoreHiddenLevelKeys,
  saveLangMode,
  saveLevelLangMode,
  saveOnboardingCompleted,
  saveSemesterState,
  storeImportedLevels,
  syncInstitutionProfileAcrossSavedLevels,
  type ApplyAssignedClassesResult,
} from '../utils/storage';
import { blockIfReadOnly } from '../utils/tabLock';

export interface OnboardingCompletePayload {
  applied: ApplyAssignedClassesResult;
  langMode: LangMode;
  teacherName: string;
}

interface OnboardingModalProps {
  currentState: SemesterState;
  currentLangMode: LangMode;
  isReadOnly?: boolean;
  onComplete: (payload: OnboardingCompletePayload) => void;
  onImportedBackup: (nextState: SemesterState, switchToKey?: string, message?: string) => void;
  onSkip: () => void;
  onSaveFailure?: () => void;
  onToast: (msg: string) => void;
}

interface DraftAssignedClass {
  id: string;
  levelKey: string;
  className: string;
}

type CycleKey = '2BAC' | '1BAC' | 'TC';

const CYCLE_GROUPS: Array<{ key: CycleKey; label: string }> = [
  { key: '2BAC', label: 'الثانية باكالوريا (2BAC)' },
  { key: '1BAC', label: 'الأولى باكالوريا (1BAC)' },
  { key: 'TC', label: 'الجذع المشترك (TC)' },
];

function getCycleKey(trackCode: string): CycleKey {
  const up = trackCode.toUpperCase();
  if (up.startsWith('2B')) return '2BAC';
  if (up.startsWith('1B')) return '1BAC';
  return 'TC';
}

function normalizeClassKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** يقترح رمز القسم الموازي التالي تلقائياً (مثلاً 1BACSEF-1 ← 1BACSEF-2) مع تفادي التكرار */
function computeNextParallelName(seedName: string, existingNames: string[]): string {
  const existingSet = new Set(existingNames.map(normalizeClassKey));
  const trimmed = seedName.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';

  const match = trimmed.match(/^(.*?)(\d+)\s*$/);
  const rawBase = match ? match[1] : trimmed;
  const hasTrailingDash = rawBase.endsWith('-');
  const hasTrailingSpace = rawBase.endsWith(' ');
  const base = rawBase.trimEnd();
  const sep = hasTrailingDash ? '' : hasTrailingSpace ? ' ' : match ? '' : '-';
  let nextNum = match ? Number(match[2]) + 1 : 2;

  for (let i = 0; i < 40; i++) {
    const candidate = `${base}${sep}${nextNum}`.replace(/\s+/g, ' ').trim();
    if (!existingSet.has(normalizeClassKey(candidate))) {
      return candidate;
    }
    nextNum++;
  }
  return '';
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  currentState,
  currentLangMode,
  isReadOnly = false,
  onComplete,
  onImportedBackup,
  onSkip,
  onSaveFailure,
  onToast,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: الهوية التربوية للأستاذ
  const [prof, setProf] = useState(() => currentState.config.prof || '');
  const [profFR, setProfFR] = useState(() => currentState.config.profFR || '');
  const [lycee, setLycee] = useState(() => currentState.config.lycee || '');
  const [annee, setAnnee] = useState(() => currentState.config.annee || '2026 / 2027');
  const [preferredLang, setPreferredLang] = useState<LangMode>(currentLangMode);

  // Step 2: إسناد الأقسام
  const [selectedLevelKey, setSelectedLevelKey] = useState<string>(() =>
    CURRICULA[currentState.levelKey] ? currentState.levelKey : DEFAULT_LEVEL_KEY
  );
  const [classInput, setClassInput] = useState<string>('');
  const [classError, setClassError] = useState<string>('');
  const [addedClasses, setAddedClasses] = useState<DraftAssignedClass[]>([]);
  const [isolateToAssignedLevels, setIsolateToAssignedLevels] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string>('');

  const profInputRef = useRef<HTMLInputElement | null>(null);
  const classInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (step === 1) {
      profInputRef.current?.focus();
    } else {
      classInputRef.current?.focus();
    }
  }, [step]);

  const groupedCurricula = useMemo(() => {
    const all = Object.values(CURRICULA);
    return CYCLE_GROUPS.map((grp) => ({
      ...grp,
      items: all.filter((c) => getCycleKey(c.trackCode) === grp.key),
    })).filter((g) => g.items.length > 0);
  }, []);

  const selectedCurriculum: LevelCurriculum =
    CURRICULA[selectedLevelKey] || CURRICULA[DEFAULT_LEVEL_KEY];

  const defaultSuggestionForTrack = useMemo(() => {
    const trackExisting = addedClasses
      .filter((c) => c.levelKey === selectedCurriculum.key)
      .map((c) => c.className);
    const allExisting = addedClasses.map((c) => c.className);
    if (trackExisting.length > 0) {
      return computeNextParallelName(trackExisting[trackExisting.length - 1], allExisting);
    }
    const existingSet = new Set(allExisting.map(normalizeClassKey));
    const firstDefault = selectedCurriculum.defaultClasses.find(
      (n) => !existingSet.has(normalizeClassKey(n))
    );
    return firstDefault || `${selectedCurriculum.short} 1`;
  }, [addedClasses, selectedCurriculum]);

  const totalWeeklyHours = useMemo(
    () =>
      addedClasses.reduce(
        (sum, item) => sum + (CURRICULA[item.levelKey]?.weeklyHours || 0),
        0
      ),
    [addedClasses]
  );

  const uniqueTracksCount = useMemo(
    () => new Set(addedClasses.map((item) => item.levelKey)).size,
    [addedClasses]
  );

  const canProceedStep1 = prof.trim().length > 0 || profFR.trim().length > 0;
  const canFinish = canProceedStep1 && addedClasses.length > 0 && !isSaving;

  const handleGoStep2 = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!canProceedStep1) return;
    setStep(2);
  };

  const handleAddClass = (rawName?: string) => {
    const cleanName = (rawName ?? classInput).trim().replace(/\s+/g, ' ');
    if (!cleanName) {
      setClassError('يرجى إدخال رمز القسم أولاً (مثل: 1BACSEF-1 أو 2BAC PC 1)');
      classInputRef.current?.focus();
      return;
    }

    const norm = normalizeClassKey(cleanName);
    if (addedClasses.some((c) => normalizeClassKey(c.className) === norm)) {
      setClassError(`القسم «${cleanName}» مضاف مسبقاً — يرجى اختيار رمز مختلف.`);
      classInputRef.current?.focus();
      return;
    }

    const nextList: DraftAssignedClass[] = [
      ...addedClasses,
      {
        id: `${selectedCurriculum.key}:${norm}:${Date.now()}`,
        levelKey: selectedCurriculum.key,
        className: cleanName,
      },
    ];
    setAddedClasses(nextList);
    setClassError('');

    // تهيئة ذكية للقسم الموازي التالي لتسريع إدخال الأقسام المتتالية
    const nextSuggestion = computeNextParallelName(
      cleanName,
      nextList.map((x) => x.className)
    );
    setClassInput(nextSuggestion);
    requestAnimationFrame(() => {
      classInputRef.current?.focus();
      classInputRef.current?.select();
    });
  };

  const handleRemoveClass = (id: string) => {
    setAddedClasses((prev) => prev.filter((item) => item.id !== id));
    setClassError('');
  };

  const handleQuickParallelForTrack = (levelKey: string, lastClassName: string) => {
    const candidate = computeNextParallelName(
      lastClassName,
      addedClasses.map((c) => c.className)
    );
    if (!candidate) return;
    setAddedClasses((prev) => [
      ...prev,
      {
        id: `${levelKey}:${normalizeClassKey(candidate)}:${Date.now()}`,
        levelKey,
        className: candidate,
      },
    ]);
    setClassError('');
  };

  const handleFinish = () => {
    if (!canFinish) return;
    if (blockIfReadOnly(onToast)) return;

    setSaveError('');
    setIsSaving(true);
    try {
      const cleanProf = prof.trim();
      const cleanProfFR = profFR.trim();
      const cleanLycee = lycee.trim();
      const cleanAnnee = annee.trim() || '2026 / 2027';

      const applied = applyAssignedClassesToWorkspace(
        addedClasses.map((item) => ({
          levelKey: item.levelKey,
          className: item.className,
        })),
        {
          isolateToAssignedLevels,
          currentState,
          snapshotTaken: true,
        }
      );

      if (!applied) {
        onToast('تعذر حفظ الأقسام المسندة — يرجى التحقق من القائمة والمحاولة مجدداً');
        return;
      }

      const profilePatch = {
        prof: cleanProf,
        profFR: cleanProfFR,
        lycee: cleanLycee,
        annee: cleanAnnee,
        onboardingCompleted: true,
      };

      // تعميم الهوية التربوية على جميع المسالك المعتمدة بما فيها المستوى الرئيسي
      syncInstitutionProfileAcrossSavedLevels(profilePatch);

      // ضمان حفظ المسالك المعتمدة مع إزاحة العطل تلقائياً عند تغيير الموسم الدراسي عن الافتراضي
      const shouldShiftHolidays = cleanAnnee !== '2026 / 2027';
      const targetLevelKeys = Array.from(
        new Set([applied.primaryLevelKey, ...applied.recognizedKeys])
      );
      let allSaved = true;

      for (const lk of targetLevelKeys) {
        const loaded = loadSemesterState(lk);
        const shiftedHolidays = shouldShiftHolidays
          ? buildSeasonDefaultHolidays(cleanAnnee, lk)
          : null;
        const ok = saveSemesterState({
          ...loaded,
          config: {
            ...loaded.config,
            ...profilePatch,
            ...(shiftedHolidays ? { holidays: shiftedHolidays } : {}),
          },
        });
        if (!ok) allSaved = false;
      }

      if (!allSaved) {
        const failureMsg =
          'تعذر حفظ الإعدادات في التخزين المحلي للمتصفح (قد تكون مساحة التخزين ممتلئة أو التصفح الخاص يمنع الحفظ). يرجى تحرير مساحة أو فتح التطبيق في نافذة عادية ثم إعادة المحاولة.';
        setSaveError(failureMsg);
        onSaveFailure?.();
        onToast('تعذر حفظ الإعدادات محلياً — يرجى التحقق من سعة التخزين في المتصفح');
        return;
      }

      saveLangMode(preferredLang);
      applied.recognizedKeys.forEach((lk) => saveLevelLangMode(lk, preferredLang));
      saveOnboardingCompleted(true);

      onComplete({
        applied,
        langMode: preferredLang,
        teacherName: cleanProf || cleanProfFR,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkipNow = () => {
    if (!blockIfReadOnly(onToast)) {
      saveOnboardingCompleted(true);
    }
    onSkip();
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (blockIfReadOnly(onToast)) return;
    if (file.size > 80 * 1024 * 1024) {
      onToast('حجم الملف كبير جداً لنسخة احتياطية (الأقصى 80 ميغابايت)');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || (!parsed.levels && !parsed.config)) {
          throw new Error('Invalid JSON');
        }

        if (parsed.archiveVersion && parsed.levels && typeof parsed.levels === 'object') {
          const { saved, failed } = storeImportedLevels(parsed.levels);
          if (saved.length === 0) {
            onToast('لم يتم العثور على مستويات صالحة داخل ملف الأرشيف');
            return;
          }
          restoreHiddenLevelKeys(saved);
          saveOnboardingCompleted(true);
          const targetKey = saved.includes(currentState.levelKey)
            ? currentState.levelKey
            : saved[0];
          const loaded = loadSemesterState(targetKey);
          onImportedBackup(
            loaded,
            targetKey,
            failed
              ? `تم استيراد ${saved.length} مستويات (تعذر حفظ ${failed} بسبب سعة التخزين)`
              : `تم استيراد الأرشيف الكامل بنجاح (${saved.length} مستويات)`
          );
          return;
        }

        if (!parsed.config) throw new Error('Invalid JSON');
        const rawCode = parsed.levelKey || parsed.level;
        const mappedKey = mapLegacyLevelCode(rawCode);
        if (rawCode && !mappedKey) {
          onToast('هذا الملف يخص مستوى غير مدعوم في السلك الثانوي التأهيلي');
          return;
        }

        if (mappedKey && !CURRICULA[mappedKey]) {
          const { saved } = storeImportedLevels({ [mappedKey]: parsed });
          const annualKey = saved[0];
          if (!annualKey) throw new Error('import failed');
          restoreHiddenLevelKeys([annualKey]);
          saveOnboardingCompleted(true);
          onImportedBackup(
            loadSemesterState(annualKey),
            annualKey,
            'تم استيراد النسخة الاحتياطية ودمجها في الدفتر السنوي بنجاح'
          );
          return;
        }

        const targetKey = mappedKey || currentState.levelKey;
        restoreHiddenLevelKeys([targetKey]);
        saveOnboardingCompleted(true);
        const norm = normalizeState(parsed, targetKey);
        onImportedBackup(
          {
            ...norm,
            config: {
              ...norm.config,
              onboardingCompleted: true,
            },
          },
          targetKey,
          'تم استيراد النسخة الاحتياطية بنجاح — مرحباً بعودتك'
        );
      } catch {
        onToast('ملف JSON غير صالح أو تالف — يرجى اختيار نسخة احتياطية صحيحة');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      dir="rtl"
      className="onboarding-modal-root no-print print:hidden fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-auto"
      >
        {/* Top Academic Banner + Progress */}
        <div className="bg-gradient-to-l from-teal-900 via-teal-800 to-teal-900 text-white px-5 sm:px-6 pt-5 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h2
                  id="onboarding-modal-title"
                  className="text-base sm:text-lg font-bold tracking-tight"
                >
                  مرحباً بك في دفتر النصوص الرقمي
                </h2>
                <p className="text-xs text-teal-100/90 mt-0.5">
                  إعداد سريع في خطوتين لتخصيص فضاء عملك للرياضيات — السلك الثانوي التأهيلي
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white cursor-pointer transition-colors shrink-0">
              <Upload className="w-3.5 h-3.5 text-amber-300" />
              <span>استيراد نسخة احتياطية JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportJsonBackup}
                hidden
              />
            </label>
          </div>

          {/* 2-Step Progress Indicator */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-2xs font-bold ${
                    step === 1
                      ? 'bg-amber-400 text-teal-950'
                      : 'bg-emerald-400 text-teal-950'
                  }`}
                >
                  {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
                </span>
                <span className={step === 1 ? 'font-bold text-white' : 'text-teal-100/85'}>
                  الهوية التربوية
                </span>
                <span className="text-teal-300/60 mx-1">←</span>
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-2xs font-bold ${
                    step === 2
                      ? 'bg-amber-400 text-teal-950'
                      : 'bg-white/15 text-teal-100'
                  }`}
                >
                  2
                </span>
                <span className={step === 2 ? 'font-bold text-white' : 'text-teal-100/75'}>
                  الأقسام المسندة
                </span>
              </div>
              <span className="text-2xs font-semibold text-teal-100 tabular-nums">
                الخطوة {step} من 2
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full bg-amber-400 rounded-full transition-all duration-200 ${
                  step === 1 ? 'w-1/2' : 'w-full'
                }`}
              />
            </div>
          </div>
        </div>

        {isReadOnly && (
          <div
            role="alert"
            className="mx-5 sm:mx-6 mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              الدفتر مفتوح في تبويب آخر — هذا التبويب في وضع القراءة فقط، ويمكنك «تخطي الإعداد الآن» لتفعيل العمل من الشريط العلوي.
            </span>
          </div>
        )}

        {/* Step 1: Teacher Profile */}
        {step === 1 && (
          <form onSubmit={handleGoStep2} className="p-5 sm:p-6 space-y-5">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="onboarding-prof-ar"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-1.5"
                  >
                    <User className="w-3.5 h-3.5 text-teal-800" />
                    <span>الاسم الكامل للأستاذ (بالعربية)</span>
                    {profFR.trim().length === 0 && <span className="text-red-600">*</span>}
                  </label>
                  <input
                    id="onboarding-prof-ar"
                    ref={profInputRef}
                    type="text"
                    required={profFR.trim().length === 0}
                    value={prof}
                    onChange={(e) => setProf(e.target.value)}
                    placeholder="مثال: ذ. الاسم العائلي والشخصي"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/25 focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboarding-prof-fr"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    الاسم بالفرنسية (لمسالك BIOF — يكفي أحد الاسمين)
                  </label>
                  <input
                    id="onboarding-prof-fr"
                    type="text"
                    dir="ltr"
                    value={profFR}
                    onChange={(e) => setProfFR(e.target.value)}
                    placeholder="Ex: Prof. Nom Prénom"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 text-left placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/25 focus:border-teal-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="onboarding-lycee"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span>اسم المؤسسة (اختياري)</span>
                  </label>
                  <input
                    id="onboarding-lycee"
                    type="text"
                    value={lycee}
                    onChange={(e) => setLycee(e.target.value)}
                    placeholder="الثانوية التأهيلية..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/25 focus:border-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="onboarding-annee"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    الموسم الدراسي
                  </label>
                  <input
                    id="onboarding-annee"
                    type="text"
                    dir="ltr"
                    value={annee}
                    onChange={(e) => setAnnee(e.target.value)}
                    placeholder="2026 / 2027"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50/70 text-slate-900 text-left font-medium tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/25 focus:border-teal-700"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  لغة عرض المقرر والوثائق
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'bilingual', label: 'ثنائي (عربي / FR)' },
                      { value: 'ar', label: 'عربي فقط' },
                      { value: 'biof', label: 'مسلك دولي (BIOF)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPreferredLang(opt.value)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        preferredLang === opt.value
                          ? 'bg-teal-50 border-teal-700 text-teal-950 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Backup Shortcut Banner */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                لديك نسخة احتياطية مسبقاً من جهاز آخر أو موسم سابق؟
              </span>
              <label className="inline-flex items-center gap-1.5 font-bold text-teal-800 hover:text-teal-950 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>استيراد ملف JSON مباشرة</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJsonBackup}
                  hidden
                />
              </label>
            </div>

            {/* Step 1 Actions */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleSkipNow}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 underline underline-offset-4 transition-colors"
              >
                تخطي الإعداد الآن
              </button>

              <button
                type="submit"
                disabled={!canProceedStep1}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-xs"
              >
                <span>التالي: تحديد الأقسام المسندة</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Assigned Classes */}
        {step === 2 && (
          <div className="p-5 sm:p-6 space-y-4">
            {/* Official Track Picker + Class Code Adder */}
            <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="onboarding-level-select"
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-800"
                >
                  <GraduationCap className="w-4 h-4 text-teal-800" />
                  <span>1. اختر المستوى والمسلك الرسمي</span>
                </label>
                <span className="text-2xs font-semibold text-teal-900 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md tabular-nums">
                  <span className="ltr-inline">{selectedCurriculum.short}</span> ·{' '}
                  {selectedCurriculum.weeklyHours} س/أسبوع
                  {selectedCurriculum.coefficient
                    ? ` · المعامل ${selectedCurriculum.coefficient}`
                    : ''}
                </span>
              </div>

              <select
                id="onboarding-level-select"
                value={selectedCurriculum.key}
                onChange={(e) => {
                  const nextKey = e.target.value;
                  setSelectedLevelKey(nextKey);
                  setClassError('');
                  const nextCur = CURRICULA[nextKey];
                  if (nextCur) {
                    const existingSet = new Set(
                      addedClasses.map((c) => normalizeClassKey(c.className))
                    );
                    const trackExisting = addedClasses
                      .filter((c) => c.levelKey === nextKey)
                      .map((c) => c.className);
                    const suggested =
                      trackExisting.length > 0
                        ? computeNextParallelName(
                            trackExisting[trackExisting.length - 1],
                            addedClasses.map((c) => c.className)
                          )
                        : nextCur.defaultClasses.find(
                            (n) => !existingSet.has(normalizeClassKey(n))
                          ) || `${nextCur.short} 1`;
                    setClassInput(suggested);
                  }
                }}
                className="w-full px-3 py-2.5 text-xs sm:text-sm font-medium border border-slate-300 rounded-xl bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/25 focus:border-teal-700"
              >
                {groupedCurricula.map((grp) => (
                  <optgroup key={grp.key} label={grp.label}>
                    {grp.items.map((lv) => (
                      <option key={lv.key} value={lv.key}>
                        {lv.name} ({lv.short} — {lv.weeklyHours} س/أسبوع)
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-class-input"
                  className="block text-xs font-bold text-slate-800"
                >
                  2. أدخل رمز القسم واضغط «إضافة» أو Enter
                </label>
                <div className="flex items-stretch gap-2">
                  <input
                    id="onboarding-class-input"
                    ref={classInputRef}
                    type="text"
                    dir="auto"
                    value={classInput}
                    onChange={(e) => {
                      setClassInput(e.target.value);
                      if (classError) setClassError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddClass();
                      }
                    }}
                    placeholder={`مثال: ${defaultSuggestionForTrack || '1BACSEF-1'}`}
                    className="flex-1 min-w-0 px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white text-slate-900 font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/25 focus:border-teal-700"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddClass()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-800 text-white text-xs font-bold hover:bg-teal-900 transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة القسم</span>
                  </button>
                </div>

                {/* One-click track default suggestion if input is empty */}
                {!classInput.trim() && defaultSuggestionForTrack && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-2xs text-slate-500">
                    <span>اقتراح سريع:</span>
                    <button
                      type="button"
                      onClick={() => handleAddClass(defaultSuggestionForTrack)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-teal-900 font-semibold hover:bg-teal-50 hover:border-teal-300 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      <span className="ltr-inline">{defaultSuggestionForTrack}</span>
                    </button>
                  </div>
                )}

                {classError && (
                  <p className="text-xs font-medium text-red-700 pt-0.5">{classError}</p>
                )}
              </div>
            </div>

            {/* Added Classes Live Cards */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800">
                  الأقسام المضافة ({addedClasses.length})
                </span>
                {addedClasses.length > 0 && (
                  <span className="text-2xs text-slate-600 tabular-nums">
                    {uniqueTracksCount === 1 ? 'مسلك واحد' : `${uniqueTracksCount} مسالك`} · مجموع الغلاف الأسبوعي:{' '}
                    <strong className="text-teal-900">{totalWeeklyHours} س</strong>
                  </span>
                )}
              </div>

              {addedClasses.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/40 text-center text-xs text-slate-500 space-y-1">
                  <div className="font-medium text-slate-700">
                    لم تُضف أي أقسام مسندة بعد.
                  </div>
                  <div>
                    اختر المسلك أعلاه ثم أضف رمز القسم الأول (مثل{' '}
                    <span className="ltr-inline font-semibold text-slate-700">
                      {defaultSuggestionForTrack || '1BACSEF-1'}
                    </span>
                    ) — ويمكنك إضافة أقسام متوازية متتالية بضغطة واحدة.
                  </div>
                </div>
              ) : (
                <div className="app-thin-scroll max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pl-0.5">
                  {addedClasses.map((item, idx) => {
                    const cur = CURRICULA[item.levelKey];
                    const isLastOfTrack =
                      addedClasses
                        .map((x) => x.levelKey)
                        .lastIndexOf(item.levelKey) === idx;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-teal-300 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="ltr-inline text-xs font-bold text-slate-900 truncate">
                              {item.className}
                            </span>
                            {cur && (
                              <span className="ltr-inline text-[10px] font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-teal-900 border border-teal-200/80 shrink-0">
                                {cur.short}
                              </span>
                            )}
                          </div>
                          {cur && (
                            <div className="text-2xs text-slate-500 truncate mt-0.5">
                              {cur.weeklyHours} س/أسبوع · {cur.name}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isLastOfTrack && (
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickParallelForTrack(item.levelKey, item.className)
                              }
                              title="إضافة قسم موازٍ من نفس المسلك"
                              className="px-1.5 py-1 rounded-md text-[11px] font-semibold text-teal-800 bg-teal-50/80 hover:bg-teal-100 border border-teal-200/70 transition-colors"
                            >
                              + موازٍ
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveClass(item.id)}
                            aria-label={`حذف القسم ${item.className}`}
                            title="حذف القسم"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sidebar Isolation Option */}
            <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isolateToAssignedLevels}
                onChange={(e) => setIsolateToAssignedLevels(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 mt-0.5 shrink-0"
              />
              <span>
                إظهار المسالك المسندة إليك فقط في القائمة الجانبية (يمكن استعادة باقي المسالك في أي وقت من صفحة الإعدادات)
              </span>
            </label>

            {saveError && (
              <div
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                <span>{saveError}</span>
              </div>
            )}

            {/* Step 2 Footer Actions */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSaveError('');
                    setStep(1);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>الرجوع</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkipNow}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 underline underline-offset-4 transition-colors"
                >
                  تخطي الإعداد الآن
                </button>
              </div>

              <button
                type="button"
                disabled={!canFinish}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-900 text-white text-xs sm:text-sm font-bold hover:bg-teal-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ وبدء الاستخدام'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
