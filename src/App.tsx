import {
  Archive,
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarRange,
  ClipboardCheck,
  Eye,
  FileBarChart2,
  FolderKanban,
  Menu,
  Printer,
  Scale,
  Search,
  Settings,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminRecordsView } from './components/AdminRecordsView';
import { BookView } from './components/BookView';
import { DashboardView } from './components/DashboardView';
import { DataExportView } from './components/DataExportView';
import { DiagnosticView } from './components/DiagnosticView';
import {
  DsSchedulePrintDocument,
  type DsSchedulePrintPayload,
} from './components/DsSchedulePrintDocument';
import { EvaluationsView } from './components/EvaluationsView';
import { InspectionView } from './components/InspectionView';
import { LessonPrepPrintDocument } from './components/LessonPrepPrintDocument';
import { NormsView } from './components/NormsView';
import { PlanView } from './components/PlanView';
import {
  DEFAULT_PRINT_OPTIONS,
  PrintDocument,
  getPrintRootClasses,
  resolveInstitutionLogo,
  type PrintOptions,
  type SemesterBundle,
} from './components/PrintDocument';
import { SetupView } from './components/SetupView';
import { StudentsView } from './components/StudentsView';
import { TodayView } from './components/TodayView';
import {
  WeeklyReportPrintDocument,
  type WeeklyReportPrintPayload,
} from './components/WeeklyReportPrintDocument';
import { WeeklyReportView } from './components/WeeklyReportView';
import { CURRICULA, getBuiltCurriculum, DEFAULT_LEVEL_KEY, levelPeriodLabel } from './data/curricula';
import type { LangMode, LessonPrepSheetData, SemesterState } from './types';

interface TabErrorBoundaryProps {
  resetKey: string;
  children: React.ReactNode;
}

interface TabErrorBoundaryState {
  hasError: boolean;
}

class TabErrorBoundary extends React.Component<TabErrorBoundaryProps, TabErrorBoundaryState> {
  state: TabErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): TabErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: TabErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white border border-red-200 rounded-xl p-6 text-center space-y-3">
          <p className="text-sm font-bold text-red-900">تعذر عرض هذا القسم حالياً</p>
          <p className="text-xs text-slate-600">
            يمكنك إعادة المحاولة أو تحديث الصفحة دون فقدان أي معطيات محفوظة.
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="px-3.5 py-1.5 text-xs font-semibold bg-teal-900 text-white rounded-lg hover:bg-teal-950"
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3.5 py-1.5 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              تحديث الصفحة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
import {
  detectDaySessionsForState,
  isoDate,
  pickAutoActiveSession,
} from './utils/schedule';
import {
  deleteLevelFromWorkspace,
  getSavedLevelKeys,
  loadActiveLevelKey,
  loadHiddenLevelKeys,
  loadLangMode,
  loadSavedPrintOptions,
  loadSemesterState,
  loadUiTypography,
  normalizeState,
  restoreHiddenLevelKeys,
  saveActiveLevelKey,
  saveLangMode,
  savePrintOptions,
  saveSemesterState,
  saveUiTypography,
  type SidebarColorTheme,
  type UiFontFamily,
  type UiFontSize,
  type UiTypographyPrefs,
} from './utils/storage';
import { setPaperStoreErrorListener } from './utils/paperStore';

type TabKey =
  | 'today'
  | 'dashboard'
  | 'weekly'
  | 'book'
  | 'diagnostic'
  | 'evals'
  | 'students'
  | 'plan'
  | 'norms'
  | 'inspection'
  | 'admin'
  | 'setup'
  | 'preview'
  | 'data';

type NavItemDef = {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: 'التدبير اليومي والبيداغوجي',
    items: [
      { key: 'today', label: 'حصة اليوم', icon: CalendarClock },
      { key: 'dashboard', label: 'لوحة القيادة', icon: BarChart3 },
      { key: 'weekly', label: 'التقرير الأسبوعي', icon: CalendarRange },
      { key: 'book', label: 'الدفتر والبرنامج', icon: BookOpen },
      { key: 'plan', label: 'التوزيع الدوري', icon: FolderKanban },
    ],
  },
  {
    title: 'التقويم والتلاميذ',
    items: [
      { key: 'diagnostic', label: 'التقويم التشخيصي', icon: Stethoscope },
      { key: 'evals', label: 'الفروض (142-08)', icon: FileBarChart2 },
      { key: 'students', label: 'التلاميذ ومسار', icon: Users },
    ],
  },
  {
    title: 'الإدارة والإخراج الرسمي',
    items: [
      { key: 'preview', label: 'معاينة وطباعة الدفتر', icon: Eye },
      { key: 'inspection', label: 'المعاينة والجذاذات', icon: ClipboardCheck },
      { key: 'admin', label: 'السجلات الإدارية', icon: FolderKanban },
      { key: 'norms', label: 'المعاملات والحصص', icon: Scale },
      { key: 'setup', label: 'الأقسام والإعداد', icon: Settings },
      { key: 'data', label: 'التصدير و LaTeX', icon: Archive },
    ],
  },
];

const NAV_ITEMS: NavItemDef[] = NAV_GROUPS.flatMap((g) => g.items);

const TRACK_GROUP_ORDER: Array<{ code: string; label: string }> = [
  { code: '2BSE', label: 'الثانية باكالوريا علوم تجريبية (2BAC SE)' },
  { code: '2BSM', label: 'الثانية باكالوريا علوم رياضية (2BAC SM)' },
  { code: '2BSTE', label: 'الثانية باكالوريا علوم وتكنولوجيات (2BAC STE/STM)' },
  { code: '2BECO', label: 'الثانية باكالوريا علوم اقتصادية (2BAC ÉCO)' },
  { code: '2BSGC', label: 'الثانية باكالوريا علوم التدبير المحاسباتي (2BAC SGC)' },
  { code: '2BLSH', label: 'الثانية باكالوريا آداب وعلوم إنسانية (2BAC LSH)' },
  { code: '1BSM', label: 'الأولى باكالوريا علوم رياضية (1BAC SM)' },
  { code: '1BSE', label: 'الأولى باكالوريا علوم تجريبية (1BAC SE)' },
  { code: '1BSTE', label: 'الأولى باكالوريا علوم وتكنولوجيات (1BAC STE/STM)' },
  { code: '1BECO', label: 'الأولى باكالوريا علوم اقتصادية والتدبير (1BAC ÉCO)' },
  { code: '1BLSH', label: 'الأولى باكالوريا آداب وعلوم إنسانية (1BAC LSH)' },
  { code: 'TCS', label: 'الجذع المشترك العلمي (TCS)' },
  { code: 'TCT', label: 'الجذع المشترك التكنولوجي (TCT)' },
  { code: 'TCLSH', label: 'جذع مشترك آداب وعلوم إنسانية (TC LSH)' },
  { code: 'TCO', label: 'جذع مشترك التعليم الأصيل (TCO)' },
];

interface AppSidebarProps {
  levelKey: string;
  hiddenLevelKeys: string[];
  tab: TabKey;
  prof: string;
  lycee: string;
  customLogo?: string;
  uiTypography: UiTypographyPrefs;
  onChangeUiTypography: (next: UiTypographyPrefs) => void;
  onSwitchLevel: (nextKey: string) => void;
  onSelectTab: (tab: TabKey) => void;
}

const SIDEBAR_COLOR_OPTIONS: Array<{
  id: SidebarColorTheme;
  label: string;
  swatchClass: string;
}> = [
  {
    id: 'teal_light',
    label: 'زمردي فاتح',
    swatchClass: 'bg-white border-2 border-teal-800',
  },
  {
    id: 'royal_navy',
    label: 'أزرق أكاديمي',
    swatchClass: 'bg-blue-50 border-2 border-blue-900',
  },
  {
    id: 'warm_sand',
    label: 'عاجي دافئ',
    swatchClass: 'bg-amber-50 border-2 border-amber-900',
  },
  {
    id: 'emerald_dark',
    label: 'زمردي داكن',
    swatchClass: 'bg-teal-950 border-2 border-amber-400',
  },
  {
    id: 'slate_dark',
    label: 'أردوازي ليلي',
    swatchClass: 'bg-slate-900 border-2 border-teal-400',
  },
  {
    id: 'indigo_dusk',
    label: 'نيلي داكن',
    swatchClass: 'bg-indigo-950 border-2 border-indigo-400',
  },
];

const AppSidebar: React.FC<AppSidebarProps> = ({
  levelKey,
  hiddenLevelKeys,
  tab,
  prof,
  lycee,
  customLogo,
  uiTypography,
  onChangeUiTypography,
  onSwitchLevel,
  onSelectTab,
}) => {
  const sidebarLogo = resolveInstitutionLogo(customLogo);
  const hiddenSet = new Set(hiddenLevelKeys);
  const groupedLevels = TRACK_GROUP_ORDER.map((grp) => ({
    ...grp,
    levels: Object.values(CURRICULA).filter(
      (lv) =>
        lv.trackCode === grp.code &&
        (!hiddenSet.has(lv.key) || lv.key === levelKey)
    ),
  })).filter((grp) => grp.levels.length > 0);

  const activeThemeMeta =
    SIDEBAR_COLOR_OPTIONS.find((t) => t.id === uiTypography.sidebarTheme) ??
    SIDEBAR_COLOR_OPTIONS[0];

  return (
  <div className="flex flex-col h-full">
    {/* Brand Lockup with Teacher/School Logo */}
    <div className="sb-brand px-4 py-3.5 border-b flex items-center gap-3">
      {sidebarLogo && (
        <img
          src={sidebarLogo}
          alt="شعار الأستاذ أو المؤسسة"
          referrerPolicy="no-referrer"
          className="w-11 h-11 object-contain shrink-0"
        />
      )}
      <div className="min-w-0">
        <div className="sb-brand-title font-bold text-[15px] font-editorial truncate">
          دفتر النصوص التفاعلي
        </div>
        <div className="sb-brand-sub text-[11px] truncate">
          مادة الرياضيات · السلك التأهيلي
        </div>
      </div>
    </div>

    {/* Level & Semester Selector */}
    <div className="sb-divider p-3 border-b">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor="level-select"
          className="sb-muted block text-[11px] font-semibold"
        >
          المستوى الدراسي
        </label>
        {hiddenLevelKeys.length > 0 && (
          <button
            type="button"
            onClick={() => onSelectTab('setup')}
            className="sb-accent-link text-[10px] font-semibold hover:underline"
          >
            إدارة ({Object.keys(CURRICULA).length - hiddenLevelKeys.length})
          </button>
        )}
      </div>
      <select
        id="level-select"
        value={levelKey}
        onChange={(e) => onSwitchLevel(e.target.value)}
        className="sb-input w-full text-xs font-semibold border rounded-lg px-2.5 py-2 focus:outline-none"
      >
        {groupedLevels.map((grp) => (
          <optgroup key={grp.code} label={grp.label}>
            {grp.levels.map((lv) => (
              <option key={lv.key} value={lv.key}>
                {lv.annual ? lv.short : `${lv.short} — ${levelPeriodLabel(lv)}`}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>

    {/* Grouped Institutional Navigation */}
    <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="space-y-0.5">
          <div className="sb-group-title px-2.5 pb-1 text-[11.5px] font-bold tracking-wide">
            {group.title}
          </div>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-active={active}
                onClick={() => onSelectTab(item.key)}
                className="sb-nav-item w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors text-right whitespace-nowrap"
              >
                <Icon className="sb-nav-icon w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>

    {/* Compact Typography & Sidebar Appearance Controls */}
    <div className="sb-panel sb-divider px-3 py-2.5 border-t space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="sb-muted text-[11px] font-semibold">حجم الخط</span>
        <div className="sb-input inline-flex rounded-md border overflow-hidden">
          {(
            [
              { id: 'sm', label: 'ص', title: 'حجم كتابة مضغوط' },
              { id: 'md', label: 'ع', title: 'حجم كتابة قياسي' },
              { id: 'lg', label: 'ك', title: 'حجم كتابة كبير ومريح' },
            ] as Array<{ id: UiFontSize; label: string; title: string }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              title={opt.title}
              data-active={uiTypography.fontSize === opt.id}
              aria-pressed={uiTypography.fontSize === opt.id}
              onClick={() => onChangeUiTypography({ ...uiTypography, fontSize: opt.id })}
              className="sb-size-btn px-2 py-0.5 text-[11px] font-bold transition-colors"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="ui-font-select" className="sb-muted text-[11px] font-semibold whitespace-nowrap">
          خط الواجهة
        </label>
        <select
          id="ui-font-select"
          value={uiTypography.fontFamily}
          onChange={(e) =>
            onChangeUiTypography({
              ...uiTypography,
              fontFamily: e.target.value as UiFontFamily,
            })
          }
          className="sb-input text-[11px] font-semibold border rounded-md px-1.5 py-0.5 focus:outline-none max-w-[138px]"
        >
          <option value="ibm_plex">IBM Plex (افتراضي)</option>
          <option value="cairo">Cairo (هندسي)</option>
          <option value="noto_naskh">Noto Naskh (نسخ)</option>
          <option value="amiri">Amiri (أميري)</option>
        </select>
      </div>
      <div className="pt-1 border-t sb-divider space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="sb-muted text-[11px] font-semibold">مظهر القائمة</span>
          <span className="sb-muted text-[10.5px] truncate">{activeThemeMeta.label}</span>
        </div>
        <div className="flex items-center justify-between gap-1.5" role="group" aria-label="اختيار لون القائمة الجانبية">
          {SIDEBAR_COLOR_OPTIONS.map((opt) => {
            const selected = uiTypography.sidebarTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.label}
                aria-label={`مظهر القائمة: ${opt.label}`}
                aria-pressed={selected}
                onClick={() =>
                  onChangeUiTypography({
                    ...uiTypography,
                    sidebarTheme: opt.id,
                  })
                }
                className={`w-6 h-6 rounded-full transition-transform shrink-0 ${opt.swatchClass} ${
                  selected ? 'scale-110 ring-2 ring-amber-400 ring-offset-1' : 'opacity-80 hover:opacity-100 hover:scale-105'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>

    {/* Quiet Teacher Footer */}
    <div className="sb-divider p-3.5 border-t text-xs sb-muted">
      <div className="sb-footer-name font-semibold truncate">{prof}</div>
      <div className="truncate mt-0.5">{lycee}</div>
    </div>
  </div>
  );
};

export default function App() {
  const [state, setState] = useState<SemesterState>(() =>
    loadSemesterState(loadActiveLevelKey())
  );
  const levelKey = CURRICULA[state.levelKey] ? state.levelKey : DEFAULT_LEVEL_KEY;
  const [tab, setTab] = useState<TabKey>('today');
  const [printOptions, setPrintOptionsState] = useState<PrintOptions>(() =>
    (() => {
      const saved = loadSavedPrintOptions(DEFAULT_PRINT_OPTIONS);
      // النطاق القديم «السنة الكاملة (س1 + س2)» لم يعد له معنى في الدفتر السنوي
      return (saved.scope as string) === 'full_year' ? { ...saved, scope: 'semester' as const } : saved;
    })()
  );
  const setPrintOptions = useCallback((next: PrintOptions) => {
    setPrintOptionsState(next);
    savePrintOptions(next);
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hiddenLevelKeys, setHiddenLevelKeys] = useState<string[]>(() =>
    loadHiddenLevelKeys()
  );
  const [selectedAllLevelKeys, setSelectedAllLevelKeys] = useState<string[]>(() =>
    getSavedLevelKeys(loadActiveLevelKey())
  );
  const [langMode, setLangMode] = useState<LangMode>(() => loadLangMode());
  const [uiTypography, setUiTypographyState] = useState<UiTypographyPrefs>(() => loadUiTypography());
  const handleChangeUiTypography = useCallback((next: UiTypographyPrefs) => {
    setUiTypographyState(next);
    saveUiTypography(next);
  }, []);
  const [activeDate, setActiveDate] = useState<string>(() => isoDate(new Date()));
  const [activeClassId, setActiveClassId] = useState<string>(() => {
    const todayIso = isoDate(new Date());
    const auto = pickAutoActiveSession(detectDaySessionsForState(state, todayIso));
    return auto?.classId || state.config.classes[0]?.id || 'A';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  // فشل آخر حفظ (localStorage ممتلئ أو ممنوع، أو تعذر كتابة أوراق الفروض في IndexedDB)
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    setPaperStoreErrorListener(() => setSaveFailed(true));
    return () => setPaperStoreErrorListener(null);
  }, []);
  const [lessonSheetToPrint, setLessonSheetToPrint] =
    useState<LessonPrepSheetData | null>(null);
  const [weeklyReportToPrint, setWeeklyReportToPrint] =
    useState<WeeklyReportPrintPayload | null>(null);
  const [dsScheduleToPrint, setDsScheduleToPrint] =
    useState<DsSchedulePrintPayload | null>(null);

  const curriculum = useMemo(
    () => getBuiltCurriculum(levelKey, state.customChapters),
    [levelKey, state.customChapters]
  );

  const allBundles = useMemo<SemesterBundle[]>(() => {
    if (printOptions.scope !== 'all_classes') return [];
    const keys =
      selectedAllLevelKeys.length > 0 ? selectedAllLevelKeys : [levelKey];
    return keys
      .filter((k) => Boolean(CURRICULA[k]))
      .map((k) => {
        if (k === levelKey) {
          return { state, curriculum };
        }
        const st = loadSemesterState(k);
        const cur = getBuiltCurriculum(k, st.customChapters);
        return { state: st, curriculum: cur };
      });
  }, [printOptions.scope, selectedAllLevelKeys, levelKey, state, curriculum]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2400);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (!lessonSheetToPrint && !weeklyReportToPrint && !dsScheduleToPrint) return;
    const handleAfterPrint = () => {
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setDsScheduleToPrint(null);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [lessonSheetToPrint, weeklyReportToPrint, dsScheduleToPrint]);

  const pendingSaveRef = useRef<SemesterState | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    if (!pending) return true;
    pendingSaveRef.current = null;
    const saved = saveSemesterState(pending);
    setSaveFailed(!saved);
    return saved;
  }, []);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    };
    const onUnload = () => {
      flushPendingSave();
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('visibilitychange', onHide);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const handleUpdateState = useCallback(
    (updater: (prev: SemesterState) => SemesterState) => {
      setState((prev) => {
        const next = updater(prev);
        const safeNext =
          next.levelKey === prev.levelKey
            ? next
            : { ...next, levelKey: prev.levelKey };
        pendingSaveRef.current = safeNext;
        if (saveTimerRef.current !== null) {
          clearTimeout(saveTimerRef.current);
        }
        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          const toSave = pendingSaveRef.current;
          if (!toSave) return;
          pendingSaveRef.current = null;
          const saved = saveSemesterState(toSave);
          // تنبيه دائم (لا toast عابر) ما دام الحفظ متعذرا؛ يختفي عند أول حفظ ناجح
          setSaveFailed(!saved);
        }, 350);
        return safeNext;
      });
    },
    []
  );

  const handleSwitchLevel = useCallback(
    (nextKey: string, preferredClassId?: string) => {
      if (!CURRICULA[nextKey]) return;
      flushPendingSave();
      if (hiddenLevelKeys.includes(nextKey)) {
        setHiddenLevelKeys(restoreHiddenLevelKeys([nextKey]));
      }
      saveActiveLevelKey(nextKey);
      const loaded = loadSemesterState(nextKey);
      setState(loaded);
      setSelectedAllLevelKeys((prev) =>
        prev.includes(nextKey) ? prev : [...prev, nextKey]
      );
      const validPreferred =
        preferredClassId && loaded.config.classes.some((c) => c.id === preferredClassId)
          ? preferredClassId
          : null;
      const autoDetected = pickAutoActiveSession(
        detectDaySessionsForState(loaded, activeDate)
      )?.classId;
      setActiveClassId(validPreferred || autoDetected || loaded.config.classes[0]?.id || 'A');
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setDsScheduleToPrint(null);
      setMobileMenuOpen(false);
      showToast(`تم الانتقال إلى: ${CURRICULA[nextKey].name}`);
    },
    [activeDate, hiddenLevelKeys, showToast]
  );

  const handleLangChange = (mode: LangMode) => {
    setLangMode(mode);
    saveLangMode(mode);
  };

  const handleReplaceState = useCallback(
    (next: SemesterState, switchToKey?: string) => {
      if (saveTimerRef.current !== null) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      pendingSaveRef.current = null;
      const targetKey =
        switchToKey && CURRICULA[switchToKey]
          ? switchToKey
          : CURRICULA[next.levelKey]
            ? next.levelKey
            : levelKey;
      const normalized = normalizeState(next, targetKey);
      saveActiveLevelKey(targetKey);
      const saved = saveSemesterState(normalized);
      setSaveFailed(!saved);
      setState(normalized);
      setHiddenLevelKeys(loadHiddenLevelKeys());
      setSelectedAllLevelKeys(getSavedLevelKeys(targetKey));
      setActiveClassId(normalized.config.classes[0]?.id || 'A');
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setDsScheduleToPrint(null);
    },
    [levelKey, showToast]
  );

  const handleDeleteLevels = useCallback(
    (targetKeys: string[], hideFromList = true) => {
      const validTargets = Array.from(
        new Set(targetKeys.filter((k) => Boolean(CURRICULA[k])))
      );
      if (validTargets.length === 0) return;

      const visibleKeys = Object.keys(CURRICULA).filter(
        (k) => !hiddenLevelKeys.includes(k) || k === levelKey
      );
      const remainingVisible = visibleKeys.filter((k) => !validTargets.includes(k));
      if (hideFromList && remainingVisible.length === 0) {
        showToast('يجب الإبقاء على مستوى واحد على الأقل داخل قائمة التطبيق');
        return;
      }

      const { hiddenKeys, nextActiveKey } = deleteLevelFromWorkspace(
        validTargets,
        hideFromList
      );
      setHiddenLevelKeys(hiddenKeys);

      const deletedActive = validTargets.includes(levelKey);
      const resolvedActiveKey = deletedActive ? nextActiveKey : levelKey;

      if (deletedActive) {
        const nextLoaded = loadSemesterState(resolvedActiveKey);
        setState(nextLoaded);
        const autoDetected = pickAutoActiveSession(
          detectDaySessionsForState(nextLoaded, activeDate)
        )?.classId;
        setActiveClassId(autoDetected || nextLoaded.config.classes[0]?.id || 'A');
        setLessonSheetToPrint(null);
        setWeeklyReportToPrint(null);
        setDsScheduleToPrint(null);
      }

      setSelectedAllLevelKeys((prev) => {
        const filtered = prev.filter((k) => !validTargets.includes(k));
        return filtered.length > 0 ? filtered : getSavedLevelKeys(resolvedActiveKey);
      });

      const names = validTargets
        .map((k) => CURRICULA[k]?.short)
        .filter(Boolean)
        .join('، ');
      showToast(
        hideFromList
          ? `تم حذف المستوى (${names}) وإزالته من القائمة مع حفظ نقطة أمان احتياطية`
          : `تم مسح بيانات المستوى (${names}) المحفوظة مع حفظ نقطة أمان احتياطية`
      );
    },
    [hiddenLevelKeys, levelKey, activeDate, showToast]
  );

  const handleRestoreLevels = useCallback(
    (keysToRestore: string[]) => {
      if (keysToRestore.length === 0) return;
      const nextHidden = restoreHiddenLevelKeys(keysToRestore);
      setHiddenLevelKeys(nextHidden);
      showToast(
        keysToRestore.length === 1
          ? `تمت استعادة ${CURRICULA[keysToRestore[0]]?.name || 'المستوى'} إلى القائمة`
          : `تمت استعادة ${keysToRestore.length} مستويات إلى القائمة`
      );
    },
    [showToast]
  );

  const handleSelectTab = useCallback((nextTab: TabKey) => {
    setTab(nextTab);
    setLessonSheetToPrint(null);
    setWeeklyReportToPrint(null);
    setDsScheduleToPrint(null);
    setMobileMenuOpen(false);
  }, []);

  const handleOpenOutputPreview = useCallback(() => {
    setTab('preview');
    setLessonSheetToPrint(null);
    setWeeklyReportToPrint(null);
    setDsScheduleToPrint(null);
    setMobileMenuOpen(false);
  }, []);

  // Ensure activeClassId always points to a valid class
  useEffect(() => {
    if (!state.config.classes.some((c) => c.id === activeClassId)) {
      setActiveClassId(state.config.classes[0]?.id || 'A');
    }
  }, [state.config.classes, activeClassId]);

  // Keyboard shortcut Ctrl+K / Cmd+K for Global Quick Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const quickSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      kindLabel: string;
      title: string;
      subtitle: string;
      targetTab: TabKey;
      classId?: string;
    }> = [];

    // Chapters & lesson items (including logged exercises/homework)
    curriculum.chapters.forEach((ch) => {
      if (ch.ar.toLowerCase().includes(q) || ch.fr.toLowerCase().includes(q)) {
        results.push({
          id: `ch-${ch.id}`,
          kindLabel: `الدرس ${ch.n}`,
          title: ch.ar,
          subtitle: `${ch.fr} · ${ch.h} س`,
          targetTab: 'book',
        });
      }
      ch.items.forEach((it) => {
        const loggedNotes = state.config.classes
          .map((cls) => {
            const entry = state.real[`${cls.id}|${it.id}`];
            return [entry?.note, entry?.homework].filter(Boolean).join(' · ');
          })
          .filter(Boolean)
          .join(' | ');
        if (
          it.ar.toLowerCase().includes(q) ||
          it.fr.toLowerCase().includes(q) ||
          loggedNotes.toLowerCase().includes(q)
        ) {
          results.push({
            id: `it-${it.id}`,
            kindLabel: it.badge,
            title: it.ar,
            subtitle: loggedNotes || `الدرس ${ch.n}: ${ch.ar}`,
            targetTab: 'book',
          });
        }
      });
    });

    // Evaluations
    curriculum.level.evals.forEach((ev) => {
      if (
        ev.id.toLowerCase().includes(q) ||
        ev.ch.toLowerCase().includes(q) ||
        ev.chFR.toLowerCase().includes(q)
      ) {
        results.push({
          id: `ev-${ev.id}`,
          kindLabel: ev.type === 'DS' ? 'فرض محروس' : 'فرض منزلي',
          title: `${ev.id} — ${ev.ch}`,
          subtitle: ev.chFR,
          targetTab: 'evals',
        });
      }
    });

    // Students
    state.students.forEach((st) => {
      if (
        st.fullName.toLowerCase().includes(q) ||
        st.massarCode.toLowerCase().includes(q)
      ) {
        const clsName = state.config.classes.find((c) => c.id === st.classId)?.nom || '';
        results.push({
          id: `st-${st.id}`,
          kindLabel: 'تلميذ',
          title: st.fullName,
          subtitle: `${clsName} · مسار: ${st.massarCode}`,
          targetTab: 'students',
          classId: st.classId,
        });
      }
    });

    return results.slice(0, 18);
  }, [searchQuery, curriculum, state]);

  const currentTabLabel =
    NAV_ITEMS.find((n) => n.key === tab)?.label || 'دفتر النصوص';
  const sharedPrintAreaClasses = getPrintRootClasses(printOptions);

  return (
    <>
      <div
        id="app-shell"
        data-ui-font={uiTypography.fontFamily}
        data-ui-size={uiTypography.fontSize}
        data-sidebar-theme={uiTypography.sidebarTheme}
        className="min-h-screen flex bg-[#f7f9fa]"
        dir="rtl"
      >
        {/* Desktop Sidebar */}
        <aside className="app-sidebar-shell hidden lg:block w-64 shrink-0 border-l sticky top-0 h-screen">
          <AppSidebar
            levelKey={levelKey}
            hiddenLevelKeys={hiddenLevelKeys}
            tab={tab}
            prof={state.config.prof}
            lycee={state.config.lycee}
            customLogo={state.config.customLogo}
            uiTypography={uiTypography}
            onChangeUiTypography={handleChangeUiTypography}
            onSwitchLevel={handleSwitchLevel}
            onSelectTab={handleSelectTab}
          />
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="app-sidebar-shell w-72 max-w-[85vw] h-full border-l shadow-xl flex flex-col">
              <div className="sb-divider flex justify-end p-2 border-b">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="p-2 sb-muted hover:opacity-80"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <AppSidebar
                  levelKey={levelKey}
                  hiddenLevelKeys={hiddenLevelKeys}
                  tab={tab}
                  prof={state.config.prof}
                  lycee={state.config.lycee}
                  customLogo={state.config.customLogo}
                  uiTypography={uiTypography}
                  onChangeUiTypography={handleChangeUiTypography}
                  onSwitchLevel={handleSwitchLevel}
                  onSelectTab={handleSelectTab}
                />
              </div>
            </div>
            <button
              type="button"
              aria-label="إغلاق الخلفية"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 bg-slate-900/40"
            />
          </div>
        )}

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Clean Top Bar Contract: Breadcrumb + 1 Primary Action */}
          <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sticky top-0 z-30">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="فتح القائمة"
                className="lg:hidden p-1.5 text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="font-bold text-slate-900 whitespace-nowrap shrink-0">
                  {currentTabLabel}
                </span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="text-slate-500 text-xs truncate hidden sm:inline">
                  {curriculum.level.name}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(true);
                }}
                title="بحث سريع في الدروس والتمارين والتلاميذ (Ctrl+K)"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 bg-white rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-teal-800" />
                <span className="hidden md:inline">بحث سريع</span>
              </button>
              {tab !== 'preview' && (
                <button
                  type="button"
                  onClick={handleOpenOutputPreview}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5 text-teal-800" />
                  معاينة الدفتر الكامل
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!Object.values(printOptions.sections).some(Boolean)) {
                    showToast('يرجى تفعيل قسم واحد على الأقل قبل الطباعة');
                    return;
                  }
                  if (lessonSheetToPrint || weeklyReportToPrint || dsScheduleToPrint) {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setDsScheduleToPrint(null);
                    requestAnimationFrame(() => window.print());
                  } else {
                    window.print();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-teal-900 text-white rounded-lg hover:bg-teal-950 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                طباعة / PDF
              </button>
            </div>
          </header>

          {/* Workspace Language / BIOF Mode Toolbar */}
          <div className="px-4 sm:px-6 pt-4 max-w-[1200px] w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-1 tabular-nums">
              <span>الموسم {state.config.annee}</span>
              <span aria-hidden="true">·</span>
              <span>
                {curriculum.totalResourceHours} س موارد +{' '}
                {curriculum.reviewHours > 0 && <>{curriculum.reviewHours} س مراجعة +{' '}</>}
                {curriculum.totalAllHours - curriculum.totalResourceHours - curriculum.reviewHours} س تقويم
              </span>
              {curriculum.level.coefficient !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setTab('norms')}
                    className="font-semibold text-teal-900 hover:underline underline-offset-2"
                  >
                    المعامل {curriculum.level.coefficient} · {curriculum.level.weeklyHours} س/أسبوع · {curriculum.level.dsCount ?? 3} محروس ({curriculum.level.dsDurationHours ?? 2}س)
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
              {(
                [
                  ['bilingual', 'ثنائي AR/FR'],
                  ['ar', 'عربية'],
                  ['biof', 'خيار فرنسية BIOF'],
                ] as Array<[LangMode, string]>
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleLangChange(m)}
                  className={`px-2.5 py-1 rounded-md whitespace-nowrap transition-colors ${
                    langMode === m
                      ? 'bg-white text-teal-950 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {saveFailed && (
            <div
              role="alert"
              className="mx-4 sm:mx-6 mt-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 flex flex-wrap items-center gap-3"
            >
              <div className="flex-1 min-w-[16rem]">
                <div className="font-bold">تنبيه: آخر التعديلات لم تُحفظ في المتصفح</div>
                <div className="text-xs mt-0.5">
                  قد تكون مساحة التخزين ممتلئة أو التخزين ممنوعا (تصفح خاص). ما تراه الآن سيضيع عند إغلاق الصفحة.
                  صدّر نسخة احتياطية JSON فورا، ثم أعد المحاولة.
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSelectTab('data')}
                className="px-3 py-1.5 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
              >
                تصدير نسخة احتياطية
              </button>
              <button
                type="button"
                onClick={() => {
                  const ok = saveSemesterState(state);
                  setSaveFailed(!ok);
                  showToast(ok ? 'تم الحفظ بنجاح' : 'ما زال الحفظ متعذرا');
                }}
                className="px-3 py-1.5 rounded-md border border-red-400 text-red-800 text-xs font-semibold hover:bg-red-100"
              >
                إعادة محاولة الحفظ
              </button>
            </div>
          )}

          {/* Main Active View */}
          <main key={levelKey} className="flex-1 px-4 sm:px-6 py-5 max-w-[1200px] w-full mx-auto">
            <TabErrorBoundary resetKey={`${levelKey}-${tab}`}>
              {tab === 'dashboard' && (
                <DashboardView
                  activeState={state}
                  activeCurriculum={curriculum}
                  onSwitchToLevelClass={(targetLevelKey, targetClassId) => {
                    if (targetLevelKey === levelKey) {
                      setActiveClassId(targetClassId);
                    } else {
                      handleSwitchLevel(targetLevelKey, targetClassId);
                    }
                    handleSelectTab('today');
                  }}
                  onOpenBackupTab={() => handleSelectTab('data')}
                />
              )}

              {tab === 'today' && (
                <TodayView
                  state={state}
                  curriculum={curriculum}
                  activeClassId={activeClassId}
                  setActiveClassId={setActiveClassId}
                  activeDate={activeDate}
                  setActiveDate={setActiveDate}
                  langMode={langMode}
                  onUpdateState={handleUpdateState}
                  onSwitchToLevelClass={(targetLevelKey, targetClassId) => {
                    if (targetLevelKey === levelKey) {
                      setActiveClassId(targetClassId);
                    } else {
                      handleSwitchLevel(targetLevelKey, targetClassId);
                    }
                  }}
                  onToast={showToast}
                  onOpenWeeklyReport={() => setTab('weekly')}
                />
              )}
              {tab === 'weekly' && (
                <WeeklyReportView
                  state={state}
                  curriculum={curriculum}
                  activeDate={activeDate}
                  langMode={langMode}
                  onPrintWeeklyReport={(payload) => {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(payload);
                  }}
                  onToast={showToast}
                />
              )}
              {tab === 'book' && (
                <BookView
                  state={state}
                  curriculum={curriculum}
                  langMode={langMode}
                  onUpdateState={handleUpdateState}
                  onToast={showToast}
                />
              )}
              {tab === 'diagnostic' && (
                <DiagnosticView
                  state={state}
                  curriculum={curriculum}
                  langMode={langMode}
                  onUpdateState={handleUpdateState}
                />
              )}
              {tab === 'evals' && (
                <EvaluationsView
                  state={state}
                  curriculum={curriculum}
                  langMode={langMode}
                  onUpdateState={handleUpdateState}
                  onPrintDsSchedule={(payload) => {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setDsScheduleToPrint(payload);
                  }}
                  onToast={showToast}
                />
              )}
              {tab === 'students' && (
                <StudentsView
                  state={state}
                  curriculum={curriculum}
                  activeClassId={activeClassId}
                  setActiveClassId={setActiveClassId}
                  onUpdateState={handleUpdateState}
                  onToast={showToast}
                />
              )}
              {tab === 'plan' && (
                <PlanView
                  state={state}
                  curriculum={curriculum}
                  langMode={langMode}
                  onPrintDsSchedule={(payload) => {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setDsScheduleToPrint(payload);
                  }}
                  onToast={showToast}
                />
              )}
              {tab === 'norms' && (
                <NormsView
                  curriculum={curriculum}
                  onSwitchLevel={handleSwitchLevel}
                  onToast={showToast}
                />
              )}
              {tab === 'inspection' && (
                <InspectionView
                  state={state}
                  curriculum={curriculum}
                  onUpdateState={handleUpdateState}
                  onPrintLessonSheet={(sheet) => setLessonSheetToPrint(sheet)}
                  onToast={showToast}
                />
              )}
              {tab === 'admin' && (
                <AdminRecordsView
                  state={state}
                  onUpdateState={handleUpdateState}
                  onToast={showToast}
                />
              )}
              {tab === 'setup' && (
                <SetupView
                  state={state}
                  curriculum={curriculum}
                  activeClassId={activeClassId}
                  setActiveClassId={setActiveClassId}
                  hiddenLevelKeys={hiddenLevelKeys}
                  onSwitchLevel={handleSwitchLevel}
                  onDeleteLevels={handleDeleteLevels}
                  onRestoreLevels={handleRestoreLevels}
                  onUpdateState={handleUpdateState}
                  onToast={showToast}
                />
              )}
              {(tab === 'data' || tab === 'preview') && (
                <DataExportView
                  state={state}
                  curriculum={curriculum}
                  langMode={langMode}
                  viewMode={tab === 'preview' ? 'preview' : 'controls'}
                  onViewModeChange={(mode) => setTab(mode === 'preview' ? 'preview' : 'data')}
                  printOptions={printOptions}
                  onChangePrintOptions={setPrintOptions}
                  allBundles={allBundles}
                  selectedAllLevelKeys={selectedAllLevelKeys}
                  onChangeSelectedAllLevelKeys={setSelectedAllLevelKeys}
                  hiddenLevelKeys={hiddenLevelKeys}
                  onDeleteLevels={handleDeleteLevels}
                  onUpdateState={handleUpdateState}
                  onReplaceState={handleReplaceState}
                  onToast={showToast}
                  onOpenWeeklyReport={() => setTab('weekly')}
                />
              )}
            </TabErrorBoundary>
          </main>
        </div>

        {/* Global Quick Search Modal (Ctrl+K) */}
        {searchOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="البحث الشامل في الدفتر"
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-50 bg-slate-900/45 flex items-start justify-center p-4 pt-16"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-xl w-full overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
                <Search className="w-4 h-4 text-teal-800 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن درس، فقرة، تمرين، واجب، فرض أو تلميذ..."
                  className="flex-1 text-sm text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="إغلاق البحث"
                  className="p-1 text-slate-500 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {!searchQuery.trim() ? (
                  <div className="p-5 text-center text-xs text-slate-500">
                    اكتب كلمة مفتاحية للبحث الفوري في الدروس، التمارين، الواجبات المنزلية، الفروض ولوائح التلاميذ ({curriculum.level.short}).
                  </div>
                ) : quickSearchResults.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">
                    لا توجد نتائج مطابقة لعبارة «{searchQuery}».
                  </div>
                ) : (
                  quickSearchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        if (res.classId) setActiveClassId(res.classId);
                        setTab(res.targetTab);
                        setSearchOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-right hover:bg-teal-50/70 transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {res.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {res.subtitle}
                        </div>
                      </div>
                      <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-teal-900 shrink-0">
                        {res.kindLabel}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toastMsg && (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-teal-950 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-lg">
            {toastMsg}
          </div>
        )}
      </div>

      {/* Print-Only Official A4 Document (Full Cahier de Textes, Lesson Prep Sheet, or Weekly Report) */}
      {lessonSheetToPrint ? (
        <div id="print-area" className={sharedPrintAreaClasses} dir="rtl">
          <LessonPrepPrintDocument
            sheet={lessonSheetToPrint}
            state={state}
            curriculum={curriculum}
          />
        </div>
      ) : weeklyReportToPrint ? (
        <div id="print-area" className={sharedPrintAreaClasses} dir="rtl">
          <WeeklyReportPrintDocument
            payload={weeklyReportToPrint}
            state={state}
            curriculum={curriculum}
          />
        </div>
      ) : dsScheduleToPrint ? (
        <div id="print-area" className={sharedPrintAreaClasses} dir="rtl">
          <DsSchedulePrintDocument
            payload={dsScheduleToPrint}
            state={state}
          />
        </div>
      ) : (
        <PrintDocument
          key={`${levelKey}-${printOptions.scope}-${selectedAllLevelKeys.join(',')}`}
          state={state}
          curriculum={curriculum}
          langMode={langMode}
          options={printOptions}
          allBundles={allBundles}
        />
      )}
    </>
  );
}
