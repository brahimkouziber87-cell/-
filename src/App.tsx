import {
  BookOpenText,
  Briefcase,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  Eye,
  FileBarChart2,
  FileCode2,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  Printer,
  Scale,
  Search,
  Settings,
  SlidersHorizontal,
  Stethoscope,
  X,
} from 'lucide-react';
import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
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
import {
  LessonPrepPrintDocument,
  type LessonPrepPrintPayload,
} from './components/LessonPrepPrintDocument';
import { NormsView } from './components/NormsView';
import {
  OnboardingModal,
  type OnboardingCompletePayload,
} from './components/OnboardingModal';
import {
  PeriodicPlanPrintDocument,
  type PeriodicPlanPrintPayload,
} from './components/PeriodicPlanPrintDocument';
import { PlanView } from './components/PlanView';
import {
  DEFAULT_PRINT_OPTIONS,
  PrintDocument,
  getPrintPaletteScopeClasses,
  buildPrintTableCustomColorCss,
  getPrintRootClasses,
  resolveInstitutionLogo,
  type PrintOptions,
  type SemesterBundle,
} from './components/PrintDocument';
import { SetupView } from './components/SetupView';
import { StudentsView } from './components/StudentsView';
import { TodayView } from './components/TodayView';
import {
  UnifiedTimetablePrintDocument,
  type UnifiedTimetablePrintPayload,
} from './components/UnifiedTimetablePrintDocument';
import {
  WeeklyReportPrintDocument,
  type WeeklyReportPrintPayload,
} from './components/WeeklyReportPrintDocument';
import { WeeklyReportView } from './components/WeeklyReportView';
import { CURRICULA, getBuiltCurriculum, DEFAULT_LEVEL_KEY, levelPeriodLabel } from './data/curricula';
import type { LangMode, SemesterState } from './types';

/** زر اختياري في إشعار التطبيق (مثلا «تراجع») */
export interface ToastAction {
  label: string;
  run: () => void;
}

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
import { blockIfReadOnly, createTabLock, READ_ONLY_MSG, type TabLock } from './utils/tabLock';
import {
  createDefaultState,
  DEFAULT_UI_TYPOGRAPHY,
  deleteLevelFromWorkspace,
  ensureSafetySnapshot,
  factoryResetApplication,
  getSavedLevelKeys,
  getLastBackupTimestamp,
  loadActiveLevelKey,
  loadHiddenLevelKeys,
  loadLangMode,
  loadLevelLangMode,
  loadSavedPrintOptions,
  loadSemesterState,
  loadUiTypography,
  normalizeState,
  restoreHiddenLevelKeys,
  saveActiveLevelKey,
  saveLangMode,
  saveLevelLangMode,
  savePrintOptions,
  saveSemesterState,
  saveUiTypography,
  shouldShowOnboarding,
  type ApplyAssignedClassesResult,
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

type NavIconTone = 'teal' | 'sky' | 'emerald' | 'indigo' | 'amber' | 'slate';

type NavItemDef = {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone: NavIconTone;
};

type DesktopSidebarMode = 'expanded' | 'compact' | 'hidden';
const SIDEBAR_MODE_STORAGE_KEY = 'cdt-sidebar-mode-v1';

function loadDesktopSidebarMode(): DesktopSidebarMode {
  try {
    const raw = localStorage.getItem(SIDEBAR_MODE_STORAGE_KEY);
    if (raw === 'expanded' || raw === 'compact' || raw === 'hidden') return raw;
  } catch {
    // ignore storage errors
  }
  return 'expanded';
}

const NAV_GROUPS: Array<{ title: string; items: NavItemDef[] }> = [
  {
    title: 'العمل اليومي',
    items: [
      { key: 'dashboard', label: 'الرئيسية والجدول الموحد', icon: LayoutDashboard, tone: 'indigo' },
      { key: 'today', label: 'تدوين الحصة', icon: CalendarCheck2, tone: 'teal' },
      { key: 'book', label: 'الدفتر والبرنامج', icon: BookOpenText, tone: 'emerald' },
      { key: 'weekly', label: 'التقرير الأسبوعي', icon: CalendarRange, tone: 'sky' },
    ],
  },
  {
    title: 'التلاميذ والتقويم',
    items: [
      { key: 'evals', label: 'الفروض (142-08)', icon: FileBarChart2, tone: 'amber' },
      { key: 'students', label: 'التلاميذ ومسار', icon: GraduationCap, tone: 'sky' },
      { key: 'diagnostic', label: 'التقويم التشخيصي', icon: Stethoscope, tone: 'teal' },
    ],
  },
  {
    title: 'الطباعة والإعداد',
    items: [
      { key: 'preview', label: 'معاينة وطباعة الدفتر', icon: Eye, tone: 'teal' },
      { key: 'inspection', label: 'الجذاذات والمراقبة', icon: ClipboardCheck, tone: 'emerald' },
      { key: 'setup', label: 'الأقسام والإعداد', icon: Settings, tone: 'slate' },
      { key: 'data', label: 'النسخ الاحتياطي و LaTeX', icon: FileCode2, tone: 'sky' },
    ],
  },
];

const SECONDARY_NAV_ITEMS: NavItemDef[] = [
  { key: 'plan', label: 'التوزيع الدوري', icon: CalendarDays, tone: 'indigo' },
  { key: 'admin', label: 'السجلات الإدارية', icon: Briefcase, tone: 'amber' },
  { key: 'norms', label: 'المعاملات والحصص', icon: Scale, tone: 'slate' },
];

const NAV_ITEMS: NavItemDef[] = [
  ...NAV_GROUPS.flatMap((g) => g.items),
  ...SECONDARY_NAV_ITEMS,
];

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
  compact?: boolean;
  onToggleCompact?: () => void;
  onHideSidebar?: () => void;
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

const ALL_CURRICULA_LIST = Object.values(CURRICULA);

const AppSidebar: React.FC<AppSidebarProps> = React.memo(
  ({
    levelKey,
    hiddenLevelKeys,
    tab,
    prof,
    lycee,
    customLogo,
    uiTypography,
    compact = false,
    onToggleCompact,
    onHideSidebar,
    onChangeUiTypography,
    onSwitchLevel,
    onSelectTab,
  }) => {
    const [appearanceOpen, setAppearanceOpen] = useState(false);
    const isSecondaryActive = SECONDARY_NAV_ITEMS.some((i) => i.key === tab);
    const [secondaryToolsOpen, setSecondaryToolsOpen] = useState(isSecondaryActive);
    const sidebarLogo = useMemo(() => resolveInstitutionLogo(customLogo), [customLogo]);
    const groupedLevels = useMemo(() => {
      const hiddenSet = new Set(hiddenLevelKeys);
      return TRACK_GROUP_ORDER.map((grp) => ({
        ...grp,
        levels: ALL_CURRICULA_LIST.filter(
          (lv) =>
            lv.trackCode === grp.code &&
            (!hiddenSet.has(lv.key) || lv.key === levelKey)
        ),
      })).filter((grp) => grp.levels.length > 0);
    }, [hiddenLevelKeys, levelKey]);

    const activeThemeMeta =
      SIDEBAR_COLOR_OPTIONS.find((t) => t.id === uiTypography.sidebarTheme) ??
      SIDEBAR_COLOR_OPTIONS[0];

    const activeLevelShort = CURRICULA[levelKey]?.short || levelKey;

  return (
    <div className="flex flex-col h-full">
      {/* Brand Lockup & Collapse/Hide Controls */}
      <div
        className={`sb-brand border-b flex items-center ${
          compact ? 'flex-col justify-center gap-2 px-2 py-3' : 'justify-between gap-2 px-3.5 py-3'
        }`}
      >
        <div className={`flex items-center gap-2.5 min-w-0 ${compact ? 'justify-center' : ''}`}>
          {sidebarLogo && (
            <img
              src={sidebarLogo}
              alt="شعار الأستاذ أو المؤسسة"
              referrerPolicy="no-referrer"
              className={`${compact ? 'w-8 h-8' : 'w-9 h-9'} object-contain shrink-0`}
            />
          )}
          {!compact && (
            <div className="min-w-0">
              <div className="sb-brand-title font-bold text-sm leading-tight font-editorial truncate">
                دفتر النصوص التفاعلي
              </div>
              <div className="sb-brand-sub text-2xs mt-0.5 leading-snug">
                الرياضيات · الثانوي التأهيلي
              </div>
            </div>
          )}
        </div>

        {(onToggleCompact || onHideSidebar) && (
          <div className={`flex items-center gap-0.5 shrink-0 ${compact ? 'justify-center' : ''}`}>
            {onToggleCompact && (
              <button
                type="button"
                onClick={onToggleCompact}
                title={compact ? 'توسيع القائمة الجانبية' : 'طيّ القائمة إلى شريط أيقونات'}
                aria-label={compact ? 'توسيع القائمة الجانبية' : 'طيّ القائمة إلى شريط أيقونات'}
                className="sb-ctrl-btn p-1.5 rounded-lg"
              >
                {compact ? (
                  <ChevronsLeft className="w-4 h-4" strokeWidth={2} />
                ) : (
                  <ChevronsRight className="w-4 h-4" strokeWidth={2} />
                )}
              </button>
            )}
            {onHideSidebar && !compact && (
              <button
                type="button"
                onClick={onHideSidebar}
                title="إخفاء القائمة الجانبية (Ctrl+B)"
                aria-label="إخفاء القائمة الجانبية"
                className="sb-ctrl-btn p-1.5 rounded-lg"
              >
                <PanelRightClose className="w-4 h-4" strokeWidth={1.9} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Level Selector (Expanded vs Compact Trigger) */}
      {compact ? (
        <div className="sb-divider px-2 py-2.5 border-b flex justify-center">
          <button
            type="button"
            onClick={() => onToggleCompact?.()}
            title={`المستوى النشط: ${activeLevelShort} — انقر للتبديل`}
            className="sb-nav-item w-11 h-10 rounded-lg flex flex-col items-center justify-center gap-0.5"
          >
            <Layers className="sb-nav-icon w-4 h-4" strokeWidth={1.9} />
            <span className="text-2xs font-mono-num font-bold leading-none truncate max-w-[44px] ltr-inline">
              {CURRICULA[levelKey]?.trackCode || ''}
            </span>
          </button>
        </div>
      ) : (
        <div className="sb-divider px-3 py-2.5 border-b">
          <div className="flex items-center justify-between gap-2 mb-1">
            <label
              htmlFor="level-select"
              className="sb-muted block text-2xs font-medium"
            >
              المستوى الدراسي
            </label>
            {hiddenLevelKeys.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectTab('setup')}
                className="sb-accent-link text-2xs font-semibold hover:underline"
              >
                إدارة ({Object.keys(CURRICULA).length - hiddenLevelKeys.length})
              </button>
            )}
          </div>
          <select
            id="level-select"
            value={levelKey}
            onChange={(e) => onSwitchLevel(e.target.value)}
            className="sb-input w-full text-xs font-semibold border rounded-lg px-2.5 py-1.5 focus:outline-none transition-colors"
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
      )}

      {/* Grouped Institutional Navigation with Upgraded Icon Tiles */}
      <nav
        className={`app-thin-scroll flex-1 overflow-y-auto ${
          compact ? 'px-2 py-2.5 space-y-2.5' : 'px-2.5 py-2.5 space-y-3.5'
        }`}
      >
        {NAV_GROUPS.map((group, gIdx) => (
          <div
            key={group.title}
            className={
              compact && gIdx > 0
                ? 'sb-divider pt-2.5 border-t space-y-1'
                : 'space-y-1'
            }
          >
            {!compact && (
              <div className="sb-group-title px-2 pb-0.5 text-2xs font-semibold tracking-wide opacity-80">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-active={active}
                  title={compact ? item.label : undefined}
                  aria-label={item.label}
                  onClick={() => onSelectTab(item.key)}
                  className={`sb-nav-item w-full flex items-center rounded-xl transition-colors whitespace-nowrap ${
                    compact
                      ? 'justify-center p-1.5'
                      : 'gap-2.5 px-2 py-1.5 text-xs text-right'
                  }`}
                >
                  <span
                    data-tone={item.tone}
                    className={`sb-icon-box flex items-center justify-center shrink-0 rounded-lg ${
                      compact ? 'w-9 h-9' : 'w-7 h-7'
                    }`}
                  >
                    <Icon
                      className={`sb-nav-icon ${compact ? 'w-[18px] h-[18px]' : 'w-[15px] h-[15px]'}`}
                      strokeWidth={active ? 2.15 : 1.85}
                    />
                  </span>
                  {!compact && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}

        {/* Collapsible Secondary Reference & Administrative Tools */}
        <div className={compact ? 'sb-divider pt-2.5 border-t space-y-1' : 'pt-1 space-y-1'}>
          {!compact && (
            <button
              type="button"
              onClick={() => setSecondaryToolsOpen((v) => !v)}
              aria-expanded={secondaryToolsOpen || isSecondaryActive}
              className="sb-group-title w-full flex items-center justify-between px-2 py-1 text-2xs font-semibold tracking-wide opacity-80 hover:opacity-100 rounded-lg transition-opacity"
            >
              <span>أدوات مرجعية وإدارية (3)</span>
              {secondaryToolsOpen || isSecondaryActive ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          )}
          {(compact || secondaryToolsOpen || isSecondaryActive) &&
            SECONDARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-active={active}
                  title={compact ? item.label : undefined}
                  aria-label={item.label}
                  onClick={() => onSelectTab(item.key)}
                  className={`sb-nav-item w-full flex items-center rounded-xl transition-colors whitespace-nowrap ${
                    compact
                      ? 'justify-center p-1.5'
                      : 'gap-2.5 px-2 py-1.5 text-xs text-right'
                  }`}
                >
                  <span
                    data-tone={item.tone}
                    className={`sb-icon-box flex items-center justify-center shrink-0 rounded-lg ${
                      compact ? 'w-9 h-9' : 'w-7 h-7'
                    }`}
                  >
                    <Icon
                      className={`sb-nav-icon ${compact ? 'w-[18px] h-[18px]' : 'w-[15px] h-[15px]'}`}
                      strokeWidth={active ? 2.15 : 1.85}
                    />
                  </span>
                  {!compact && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
        </div>
      </nav>

      {/* Collapsible Appearance & Typography Drawer (expanded mode) */}
      {!compact && appearanceOpen && (
        <div className="sb-panel sb-divider px-3 py-3 border-t space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="sb-muted text-2xs font-semibold">حجم الخط</span>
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
                  className="sb-size-btn px-2.5 py-0.5 text-2xs font-bold transition-colors"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ui-font-select"
              className="sb-muted text-2xs font-semibold whitespace-nowrap"
            >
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
              className="sb-input text-2xs font-semibold border rounded-md px-1.5 py-1 focus:outline-none max-w-[138px]"
            >
              <option value="ibm_plex">IBM Plex (افتراضي)</option>
              <option value="amiri">Amiri (أميري)</option>
            </select>
          </div>

          <div className="pt-2 border-t sb-divider space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="sb-muted text-2xs font-semibold">مظهر القائمة</span>
              <span className="sb-muted text-2xs truncate">{activeThemeMeta.label}</span>
            </div>
            <div
              className="flex items-center justify-between gap-1.5"
              role="group"
              aria-label="اختيار لون القائمة الجانبية"
            >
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
                    className={`w-5 h-5 rounded-full transition-transform shrink-0 ${opt.swatchClass} ${
                      selected
                        ? 'scale-110 ring-2 ring-amber-400 ring-offset-1'
                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quiet Teacher Footer + Appearance Trigger */}
      {compact ? (
        <div className="sb-divider px-2 py-2.5 border-t flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onToggleCompact?.();
              setAppearanceOpen(true);
            }}
            title="تخصيص الخط ومظهر القائمة"
            aria-label="تخصيص الخط ومظهر القائمة"
            className="sb-ctrl-btn p-2 rounded-lg"
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.9} />
          </button>
          {onHideSidebar && (
            <button
              type="button"
              onClick={onHideSidebar}
              title="إخفاء القائمة الجانبية (Ctrl+B)"
              aria-label="إخفاء القائمة الجانبية"
              className="sb-ctrl-btn p-2 rounded-lg"
            >
              <PanelRightClose className="w-4 h-4" strokeWidth={1.9} />
            </button>
          )}
        </div>
      ) : (
        <div className="sb-divider px-3 py-2.5 border-t flex items-center justify-between gap-2">
          <div className="min-w-0 text-xs sb-muted">
            <div className="sb-footer-name font-semibold truncate">{prof}</div>
            <div className="text-2xs truncate opacity-85">{lycee}</div>
          </div>
          <button
            type="button"
            onClick={() => setAppearanceOpen((v) => !v)}
            aria-expanded={appearanceOpen}
            title="تخصيص الخط ومظهر القائمة"
            className={`sb-nav-item inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-2xs font-medium shrink-0 transition-colors ${
              appearanceOpen ? 'opacity-100 font-semibold' : 'opacity-80 hover:opacity-100'
            }`}
          >
            {appearanceOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <SlidersHorizontal className="w-3.5 h-3.5" />
            )}
            <span>المظهر</span>
          </button>
        </div>
      )}
    </div>
  );
});
AppSidebar.displayName = 'AppSidebar';

export default function App() {
  const [state, setState] = useState<SemesterState>(() =>
    loadSemesterState(loadActiveLevelKey())
  );
  const levelKey = CURRICULA[state.levelKey] ? state.levelKey : DEFAULT_LEVEL_KEY;
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [printOptions, setPrintOptionsState] = useState<PrintOptions>(() =>
    (() => {
      const saved = loadSavedPrintOptions(DEFAULT_PRINT_OPTIONS);
      // خطّا Cairo وNoto Naskh حُذفا من الملف: من كان قد اختار أحدهما يعود إلى أميري
      if (saved.fontFamily !== 'amiri' && saved.fontFamily !== 'ibm_plex') {
        saved.fontFamily = 'amiri';
      }
      // النطاق القديم «السنة الكاملة (س1 + س2)» لم يعد له معنى في الدفتر السنوي
      return (saved.scope as string) === 'full_year' ? { ...saved, scope: 'semester' as const } : saved;
    })()
  );
  const setPrintOptions = useCallback((next: PrintOptions) => {
    setPrintOptionsState(next);
    if (!tabReadOnlyRef.current) savePrintOptions(next);
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [resetEpoch, setResetEpoch] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() =>
    shouldShowOnboarding(state)
  );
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
    if (!tabReadOnlyRef.current) saveUiTypography(next);
  }, []);
  const [activeDate, setActiveDate] = useState<string>(() => isoDate(new Date()));
  const [activeClassId, setActiveClassId] = useState<string>(() => {
    const todayIso = isoDate(new Date());
    const auto = pickAutoActiveSession(detectDaySessionsForState(state, todayIso));
    return auto?.classId || state.config.classes[0]?.id || 'A';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarMode, setSidebarModeState] = useState<DesktopSidebarMode>(() =>
    loadDesktopSidebarMode()
  );
  const setSidebarMode = useCallback((next: DesktopSidebarMode) => {
    setSidebarModeState(next);
    if (tabReadOnlyRef.current) return;
    try {
      localStorage.setItem(SIDEBAR_MODE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);
  const handleToggleSidebarVisible = useCallback(() => {
    setSidebarModeState((prev) => {
      const next: DesktopSidebarMode = prev === 'hidden' ? 'expanded' : 'hidden';
      if (!tabReadOnlyRef.current) {
        try {
          localStorage.setItem(SIDEBAR_MODE_STORAGE_KEY, next);
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  }, []);
  const handleToggleSidebarCompact = useCallback(() => {
    setSidebarModeState((prev) => {
      const next: DesktopSidebarMode = prev === 'compact' ? 'expanded' : 'compact';
      if (!tabReadOnlyRef.current) {
        try {
          localStorage.setItem(SIDEBAR_MODE_STORAGE_KEY, next);
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  }, []);
  const handleHideSidebar = useCallback(() => {
    setSidebarMode('hidden');
  }, [setSidebarMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        handleToggleSidebarVisible();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleSidebarVisible]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  // زر اختياري في الإشعار (مثلا «تراجع» بعد الاستنساخ)؛ يبقى الإشعار مدة أطول حين يوجد
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  /**
   * الدفتر الكامل لا يُركَّب في الصفحة إلا لحظة الطباعة (beforeprint) ثم يُزال (afterprint).
   * كان مخفيا ومركبا دائما (67 صفحة ≈ 17 ألف عنصر) فيُعاد بناؤه مع كل حرف يُكتب في أي شاشة.
   */
  const [fullPrintMounted, setFullPrintMounted] = useState(false);
  // فشل آخر حفظ (localStorage ممتلئ أو ممنوع، أو تعذر كتابة أوراق الفروض في IndexedDB)
  const [saveFailed, setSaveFailed] = useState(false);
  // قفل التبويبات: تبويب ثانٍ مفتوح على نفس الدفتر يصبح للقراءة فقط
  const [tabReadOnly, setTabReadOnly] = useState(false);
  const tabReadOnlyRef = useRef(false);
  const tabLockRef = useRef<TabLock | null>(null);
  const reloadFromStorageRef = useRef<() => void>(() => {});
  // بعد رفض تعديل في تبويب للقراءة فقط: لا تُظهَر رسالة نجاح تغطي رسالة الرفض
  const lastRefusalRef = useRef(0);
  useEffect(() => {
    setPaperStoreErrorListener(() => setSaveFailed(true));
    return () => setPaperStoreErrorListener(null);
  }, []);
  const [lessonSheetToPrint, setLessonSheetToPrint] =
    useState<LessonPrepPrintPayload | null>(null);
  const [weeklyReportToPrint, setWeeklyReportToPrint] =
    useState<WeeklyReportPrintPayload | null>(null);
  const [periodicPlanToPrint, setPeriodicPlanToPrint] =
    useState<PeriodicPlanPrintPayload | null>(null);
  const [dsScheduleToPrint, setDsScheduleToPrint] =
    useState<DsSchedulePrintPayload | null>(null);
  const [unifiedTimetableToPrint, setUnifiedTimetableToPrint] =
    useState<UnifiedTimetablePrintPayload | null>(null);

  const curriculum = useMemo(
    () => getBuiltCurriculum(levelKey, state.customChapters),
    [levelKey, state.customChapters]
  );

  const needAllBundles =
    printOptions.scope === 'all_classes' &&
    (tab === 'data' || tab === 'preview' || fullPrintMounted);

  const allBundles = useMemo<SemesterBundle[]>(() => {
    if (!needAllBundles) return [];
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
  }, [needAllBundles, selectedAllLevelKeys, levelKey, state, curriculum]);

  const showToast = useCallback((msg: string, action?: ToastAction) => {
    if (msg === READ_ONLY_MSG) {
      lastRefusalRef.current = Date.now();
    } else if (
      tabReadOnlyRef.current &&
      Date.now() - lastRefusalRef.current < 1500
    ) {
      return;
    }
    setToastMsg(msg);
    setToastAction(action ?? null);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(
      () => {
        setToastMsg(null);
        setToastAction(null);
      },
      toastAction ? 8000 : 2400
    );
    return () => clearTimeout(t);
  }, [toastMsg, toastAction]);

  // تركيب الدفتر الكامل عند الطباعة فقط: زر الطباعة وCtrl+P وأي window.print() تمر كلها بـ beforeprint.
  // flushSync يضمن أن الصفحات موجودة قبل أن يلتقط المتصفح نسخة الطباعة.
  useEffect(() => {
    const mount = () => {
      flushSync(() => setFullPrintMounted(true));
    };
    const unmount = () => setFullPrintMounted(false);
    window.addEventListener('beforeprint', mount);
    window.addEventListener('afterprint', unmount);
    // احتياط للمتصفحات التي لا تطلق beforeprint (Safari القديم)
    const mql = typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;
    const onMql = (e: MediaQueryListEvent) => (e.matches ? mount() : unmount());
    mql?.addEventListener?.('change', onMql);
    return () => {
      window.removeEventListener('beforeprint', mount);
      window.removeEventListener('afterprint', unmount);
      mql?.removeEventListener?.('change', onMql);
    };
  }, []);

  useEffect(() => {
    if (
      !lessonSheetToPrint &&
      !weeklyReportToPrint &&
      !periodicPlanToPrint &&
      !dsScheduleToPrint &&
      !unifiedTimetableToPrint
    ) {
      return;
    }
    const handleAfterPrint = () => {
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setPeriodicPlanToPrint(null);
      setDsScheduleToPrint(null);
      setUnifiedTimetableToPrint(null);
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
  }, [
    lessonSheetToPrint,
    weeklyReportToPrint,
    periodicPlanToPrint,
    dsScheduleToPrint,
    unifiedTimetableToPrint,
  ]);

  // يعيد قراءة الدفتر من التخزين (ما حفظه التبويب الآخر) عند انتقال الكتابة إلى هذا التبويب
  reloadFromStorageRef.current = () => {
    const key = loadActiveLevelKey();
    const lk = CURRICULA[key] ? key : levelKey;
    const loaded = loadSemesterState(lk);
    setState(loaded);
    setHiddenLevelKeys(loadHiddenLevelKeys());
    setSelectedAllLevelKeys(getSavedLevelKeys(lk));
    setActiveClassId((prev) =>
      loaded.config.classes.some((c) => c.id === prev) ? prev : loaded.config.classes[0]?.id || 'A'
    );
  };

  useEffect(() => {
    const lock = createTabLock((readOnly, becameActiveFromOther) => {
      tabReadOnlyRef.current = readOnly;
      setTabReadOnly(readOnly);
      if (!readOnly && becameActiveFromOther) {
        reloadFromStorageRef.current();
        showToast('أصبح هذا التبويب هو تبويب العمل، وحُمّلت آخر المعطيات المحفوظة');
      }
    });
    tabLockRef.current = lock;
    return () => {
      lock?.dispose();
      tabLockRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateState = useCallback(
    (updater: (prev: SemesterState) => SemesterState) => {
      if (tabReadOnlyRef.current) {
        lastRefusalRef.current = Date.now();
        showToast(READ_ONLY_MSG);
        return;
      }
      setState((prev) => {
        const next = updater(prev);
        // لا تغيير فعلي: لا كتابة في التخزين
        if (next === prev) return prev;
        const safeNext =
          next.levelKey === prev.levelKey
            ? next
            : { ...next, levelKey: prev.levelKey };
        const saved = saveSemesterState(safeNext);
        // تنبيه دائم (لا toast عابر) ما دام الحفظ متعذرا؛ يختفي عند أول حفظ ناجح
        queueMicrotask(() => setSaveFailed(!saved));
        return safeNext;
      });
    },
    [showToast]
  );

  const handleSwitchLevel = useCallback(
    (nextKey: string, preferredClassId?: string) => {
      if (!CURRICULA[nextKey]) return;
      const readOnly = tabReadOnlyRef.current;
      if (!readOnly && hiddenLevelKeys.includes(nextKey)) {
        setHiddenLevelKeys(restoreHiddenLevelKeys([nextKey]));
      }
      if (!readOnly) {
        saveActiveLevelKey(nextKey);
      }
      const loaded = loadSemesterState(nextKey);
      const validPreferred =
        preferredClassId && loaded.config.classes.some((c) => c.id === preferredClassId)
          ? preferredClassId
          : null;
      const autoDetected = pickAutoActiveSession(
        detectDaySessionsForState(loaded, activeDate)
      )?.classId;
      const savedLevelLang = loadLevelLangMode(nextKey);
      if (savedLevelLang && !readOnly) {
        saveLangMode(savedLevelLang);
      }
      setMobileMenuOpen(false);
      startTransition(() => {
        setState(loaded);
        setSelectedAllLevelKeys((prev) =>
          prev.includes(nextKey) ? prev : [...prev, nextKey]
        );
        setActiveClassId(validPreferred || autoDetected || loaded.config.classes[0]?.id || 'A');
        if (savedLevelLang) {
          setLangMode(savedLevelLang);
        }
        setLessonSheetToPrint(null);
        setWeeklyReportToPrint(null);
        setPeriodicPlanToPrint(null);
        setDsScheduleToPrint(null);
        setUnifiedTimetableToPrint(null);
      });
      showToast(`تم الانتقال إلى: ${CURRICULA[nextKey].name}`);
    },
    [activeDate, hiddenLevelKeys, showToast]
  );

  const handleLangChange = useCallback(
    (mode: LangMode) => {
      setLangMode(mode);
      if (!tabReadOnlyRef.current) {
        saveLangMode(mode);
        saveLevelLangMode(levelKey, mode);
      }
    },
    [levelKey]
  );

  const handleReplaceState = useCallback(
    (next: SemesterState, switchToKey?: string) => {
      if (tabReadOnlyRef.current) {
        lastRefusalRef.current = Date.now();
        showToast(READ_ONLY_MSG);
        return;
      }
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
      setPeriodicPlanToPrint(null);
      setDsScheduleToPrint(null);
      setUnifiedTimetableToPrint(null);
    },
    [levelKey, showToast]
  );

  const handleDeleteLevels = useCallback(
    async (targetKeys: string[], hideFromList = true) => {
      const validTargets = Array.from(
        new Set(targetKeys.filter((k) => Boolean(CURRICULA[k])))
      );
      if (validTargets.length === 0) return;
      if (blockIfReadOnly(showToast)) return;

      const visibleKeys = Object.keys(CURRICULA).filter(
        (k) => !hiddenLevelKeys.includes(k) || k === levelKey
      );
      const remainingVisible = visibleKeys.filter((k) => !validTargets.includes(k));
      if (hideFromList && remainingVisible.length === 0) {
        showToast('يجب الإبقاء على مستوى واحد على الأقل داخل قائمة التطبيق');
        return;
      }

      const labels = validTargets
        .map((k) => CURRICULA[k]?.short)
        .filter(Boolean)
        .slice(0, 3)
        .join('، ');
      if (!(await ensureSafetySnapshot(`قبل حذف المستوى (${labels || validTargets[0]})`, validTargets[0]))) {
        return;
      }
      const { hiddenKeys, nextActiveKey } = deleteLevelFromWorkspace(
        validTargets,
        hideFromList,
        true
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
        setPeriodicPlanToPrint(null);
        setDsScheduleToPrint(null);
        setUnifiedTimetableToPrint(null);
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
      if (blockIfReadOnly(showToast)) return;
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

  const handleApplyAssignedClasses = useCallback(
    (res: ApplyAssignedClassesResult) => {
      const nextLoaded = loadSemesterState(res.primaryLevelKey);
      setState(nextLoaded);
      setHiddenLevelKeys(res.hiddenKeys);
      setSelectedAllLevelKeys(getSavedLevelKeys(res.primaryLevelKey));
      setActiveClassId(res.primaryClassId);
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setPeriodicPlanToPrint(null);
      setDsScheduleToPrint(null);
      setUnifiedTimetableToPrint(null);
      showToast(
        `تم اعتماد ${res.recognizedKeys.length} مسالك رسمية و ${res.totalClasses} أقسام بنجاح`
      );
    },
    [showToast]
  );

  // تذكير أسبوعي بالنسخ الاحتياطي (مرة واحدة في كل جلسة، بعد فتح التطبيق بقليل)
  const selectTabRef = useRef<(t: TabKey) => void>(() => {});
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (sessionStorage.getItem('cdt-math-v2:backup-reminded')) return;
        if (getSavedLevelKeys().length === 0) return;
        const ts = getLastBackupTimestamp();
        const ageDays = ts ? Math.floor((Date.now() - new Date(ts).getTime()) / 86400000) : Infinity;
        if (ageDays < 7) return;
        sessionStorage.setItem('cdt-math-v2:backup-reminded', '1');
        showToast(
          ts
            ? `مرّ ${ageDays} يوما على آخر نسخة احتياطية: يُنصح بتصدير نسخة جديدة`
            : 'لم تُصدَّر أي نسخة احتياطية بعد: يُنصح بتصدير نسخة تحفظ دفترك خارج المتصفح',
          { label: 'تصدير الآن', run: () => selectTabRef.current('data') }
        );
      } catch {
        // ignore
      }
    }, 5000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectTab = useCallback((nextTab: TabKey) => {
    setMobileMenuOpen(false);
    startTransition(() => {
      setTab(nextTab);
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setPeriodicPlanToPrint(null);
      setDsScheduleToPrint(null);
      setUnifiedTimetableToPrint(null);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);
  selectTabRef.current = handleSelectTab;

  const handleOpenOutputPreview = useCallback(() => {
    setMobileMenuOpen(false);
    startTransition(() => {
      setTab('preview');
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setPeriodicPlanToPrint(null);
      setDsScheduleToPrint(null);
      setUnifiedTimetableToPrint(null);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenWeeklyReport = useCallback(() => {
    handleSelectTab('weekly');
  }, [handleSelectTab]);

  const handleOpenBackupTab = useCallback(() => {
    handleSelectTab('data');
  }, [handleSelectTab]);

  const handleTodaySwitchToLevelClass = useCallback(
    (targetLevelKey: string, targetClassId: string) => {
      if (targetLevelKey === levelKey) {
        setActiveClassId(targetClassId);
      } else {
        handleSwitchLevel(targetLevelKey, targetClassId);
      }
    },
    [levelKey, handleSwitchLevel]
  );

  const handleDashboardSwitchToLevelClass = useCallback(
    (targetLevelKey: string, targetClassId: string, targetDate?: string) => {
      if (targetDate) {
        setActiveDate(targetDate);
      }
      if (targetLevelKey === levelKey) {
        setActiveClassId(targetClassId);
        handleSelectTab('today');
      } else {
        handleSwitchLevel(targetLevelKey, targetClassId);
        handleSelectTab('today');
      }
    },
    [levelKey, handleSwitchLevel, handleSelectTab]
  );

  const handleOpenClassBook = useCallback(
    (targetLevelKey: string, targetClassId: string) => {
      if (targetLevelKey === levelKey) {
        setActiveClassId(targetClassId);
      } else {
        handleSwitchLevel(targetLevelKey, targetClassId);
      }
      handleSelectTab('book');
    },
    [levelKey, handleSwitchLevel, handleSelectTab]
  );

  const handleFactoryReset = useCallback(async () => {
    if (blockIfReadOnly(showToast)) return;
    await factoryResetApplication();
    const fresh = createDefaultState(DEFAULT_LEVEL_KEY);
    setState(fresh);
    setHiddenLevelKeys([]);
    setSelectedAllLevelKeys([DEFAULT_LEVEL_KEY]);
    setActiveClassId(fresh.config.classes[0]?.id || 'A');
    setActiveDate(isoDate(new Date()));
    setLangMode('bilingual');
    setUiTypographyState(DEFAULT_UI_TYPOGRAPHY);
    setPrintOptionsState(DEFAULT_PRINT_OPTIONS);
    setSidebarModeState('expanded');
    setSaveFailed(false);
    setSearchOpen(false);
    setSearchQuery('');
    setMobileMenuOpen(false);
    setLessonSheetToPrint(null);
    setWeeklyReportToPrint(null);
    setPeriodicPlanToPrint(null);
    setDsScheduleToPrint(null);
    setUnifiedTimetableToPrint(null);
    setResetEpoch((n) => n + 1);
    setShowOnboarding(true);
    handleSelectTab('setup');
    showToast('تم تصفير التطبيق وحذف جميع المعطيات التجريبية والمحلية بنجاح — يمكنك البدء من جديد');
  }, [handleSelectTab, showToast]);

  const handleOnboardingComplete = useCallback(
    (payload: OnboardingCompletePayload) => {
      const nextLoaded = loadSemesterState(payload.applied.primaryLevelKey);
      setState(nextLoaded);
      setHiddenLevelKeys(payload.applied.hiddenKeys);
      setSelectedAllLevelKeys(getSavedLevelKeys(payload.applied.primaryLevelKey));
      setActiveClassId(payload.applied.primaryClassId);
      setLangMode(payload.langMode);
      setLessonSheetToPrint(null);
      setWeeklyReportToPrint(null);
      setPeriodicPlanToPrint(null);
      setDsScheduleToPrint(null);
      setUnifiedTimetableToPrint(null);
      setSaveFailed(false);
      setShowOnboarding(false);
      setResetEpoch((n) => n + 1);
      handleSelectTab('dashboard');
      showToast(
        `مرحباً ${payload.teacherName} — تم إعداد ${payload.applied.totalClasses} أقسام بنجاح وفضاء عملك جاهز الآن`
      );
    },
    [handleSelectTab, showToast]
  );

  const handleOnboardingImportedBackup = useCallback(
    (nextState: SemesterState, switchToKey?: string, message?: string) => {
      handleReplaceState(nextState, switchToKey);
      setShowOnboarding(false);
      setResetEpoch((n) => n + 1);
      handleSelectTab('dashboard');
      showToast(message || 'تم استيراد النسخة الاحتياطية بنجاح');
    },
    [handleReplaceState, handleSelectTab, showToast]
  );

  const handleOnboardingSkip = useCallback(() => {
    setShowOnboarding(false);
    handleSelectTab('setup');
    if (!tabReadOnlyRef.current) {
      showToast('يمكنك ضبط بياناتك والأقسام المسندة في أي وقت من صفحة الإعدادات');
    }
  }, [handleSelectTab, showToast]);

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

  const currentTabLabel = useMemo(
    () => NAV_ITEMS.find((n) => n.key === tab)?.label || 'دفتر النصوص',
    [tab]
  );
  const sharedPrintAreaClasses = useMemo(
    () => getPrintRootClasses(printOptions),
    [printOptions]
  );
  const printPaletteScopeClasses = useMemo(
    () => getPrintPaletteScopeClasses(printOptions),
    [printOptions]
  );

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
        {/* Desktop Sidebar (Expandable / Compact Icon Rail / Hidden) */}
        <aside
          dir="rtl"
          aria-hidden={sidebarMode === 'hidden'}
          className={`app-sidebar-shell hidden lg:block shrink-0 sticky top-0 h-screen ${
            sidebarMode === 'hidden'
              ? 'w-0 opacity-0 invisible border-l-0 overflow-hidden pointer-events-none'
              : sidebarMode === 'compact'
                ? 'w-[72px] opacity-100 visible border-l'
                : 'w-64 opacity-100 visible border-l'
          }`}
        >
          <AppSidebar
            levelKey={levelKey}
            hiddenLevelKeys={hiddenLevelKeys}
            tab={tab}
            prof={state.config.prof || state.config.profFR}
            lycee={state.config.lycee}
            customLogo={state.config.customLogo}
            uiTypography={uiTypography}
            compact={sidebarMode === 'compact'}
            onToggleCompact={handleToggleSidebarCompact}
            onHideSidebar={handleHideSidebar}
            onChangeUiTypography={handleChangeUiTypography}
            onSwitchLevel={handleSwitchLevel}
            onSelectTab={handleSelectTab}
          />
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex" dir="rtl">
            <div className="app-sidebar-shell app-drawer-in w-72 max-w-[85vw] h-full border-l shadow-xl flex flex-col">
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
                  prof={state.config.prof || state.config.profFR}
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
          {/* Unified Cohesive Workspace Header */}
          <header
            dir="rtl"
            className="bg-white/95 backdrop-blur-xs border-b border-slate-200/80 px-4 sm:px-6 h-14 flex items-center justify-between gap-3 sticky top-0 z-30"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="فتح القائمة"
                className="lg:hidden p-1.5 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleToggleSidebarVisible}
                title={
                  sidebarMode === 'hidden'
                    ? 'إظهار القائمة الجانبية (Ctrl+B)'
                    : 'إخفاء القائمة الجانبية (Ctrl+B)'
                }
                aria-label={
                  sidebarMode === 'hidden'
                    ? 'إظهار القائمة الجانبية'
                    : 'إخفاء القائمة الجانبية'
                }
                className={`hidden lg:inline-flex items-center gap-1.5 p-1.5 rounded-lg transition-colors shrink-0 whitespace-nowrap ${
                  sidebarMode === 'hidden'
                    ? 'bg-teal-50 text-teal-900 border border-teal-200/80 hover:bg-teal-100/80 px-2.5 text-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {sidebarMode === 'hidden' ? (
                  <>
                    <PanelRightOpen className="w-4 h-4 text-teal-800" strokeWidth={1.9} />
                    <span>القائمة</span>
                  </>
                ) : (
                  <PanelRightClose className="w-4 h-4" strokeWidth={1.9} />
                )}
              </button>

              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-sm font-bold text-slate-900 whitespace-nowrap min-w-0 truncate" title={currentTabLabel}>
                  {currentTabLabel}
                </h1>
                <span className="text-slate-300 hidden sm:inline lg:hidden xl:inline shrink-0" aria-hidden="true">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectTab('norms')}
                  title={`${curriculum.level.name} — الموسم ${state.config.annee}`}
                  className="hidden sm:inline-flex lg:hidden xl:inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-teal-900 transition-colors min-w-0 truncate"
                >
                  <span className="font-medium text-slate-700 ltr-inline truncate">
                    {curriculum.level.short}
                  </span>
                  <span className="hidden 2xl:inline text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden 2xl:inline tabular-nums whitespace-nowrap">
                    {state.config.annee}
                    {curriculum.level.weeklyHours !== undefined &&
                      ` · ${curriculum.level.weeklyHours} س/أسبوع`}
                    {curriculum.level.coefficient !== undefined &&
                      ` · معامل ${curriculum.level.coefficient}`}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Quick Active Class Switcher across tabs */}
              {state.config.classes.length > 1 && (
                <select
                  dir="auto"
                  aria-label="تبديل القسم النشط"
                  title="تبديل سريع بين الأقسام المتوازية"
                  value={activeClassId}
                  onChange={(e) => setActiveClassId(e.target.value)}
                  className="hidden sm:inline-block max-w-[9.5rem] lg:max-w-[11rem] truncate text-2xs font-semibold text-teal-950 bg-teal-50/80 border border-teal-200 rounded-lg px-2 py-1 focus:outline-none focus:border-teal-700"
                >
                  {state.config.classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.nom}
                    </option>
                  ))}
                </select>
              )}

              {/* لغة عرض البرنامج: عرض ثابت يمنع القفزة الأفقية عند التبديل بين العربية وBIOF */}
              <select
                aria-label="لغة عرض البرنامج"
                title="لغة عرض البرنامج"
                value={langMode}
                onChange={(e) => handleLangChange(e.target.value as LangMode)}
                className="hidden md:inline-block w-[6.75rem] text-2xs font-semibold text-slate-700 bg-slate-100 border border-slate-200/80 rounded-lg px-2 py-1 focus:outline-none focus:border-teal-700"
              >
                <option value="bilingual">ثنائي AR/FR</option>
                <option value="ar">عربية</option>
                <option value="biof">BIOF</option>
              </select>

              {/* Quiet Search Trigger */}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(true);
                }}
                title="بحث سريع في الدروس والتمارين والتلاميذ (Ctrl+K)"
                className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs text-slate-500 bg-slate-100/80 hover:bg-slate-100 border border-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden lg:inline">بحث...</span>
                <span className="hidden 2xl:inline text-2xs font-mono-num text-slate-400 ltr-inline">
                  Ctrl+K
                </span>
              </button>

              {tab !== 'preview' && (
                <button
                  type="button"
                  onClick={handleOpenOutputPreview}
                  title="معاينة الدفتر"
                  aria-label="معاينة الدفتر"
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-950 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3.5 h-3.5 text-teal-800" />
                  <span className="hidden 2xl:inline">معاينة الدفتر</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!Object.values(printOptions.sections).some(Boolean)) {
                    showToast('يرجى تفعيل قسم واحد على الأقل قبل الطباعة');
                    return;
                  }
                  if (
                    lessonSheetToPrint ||
                    weeklyReportToPrint ||
                    periodicPlanToPrint ||
                    dsScheduleToPrint ||
                    unifiedTimetableToPrint
                  ) {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setPeriodicPlanToPrint(null);
                    setDsScheduleToPrint(null);
                    setUnifiedTimetableToPrint(null);
                    requestAnimationFrame(() => window.print());
                  } else {
                    window.print();
                  }
                }}
                title="طباعة / PDF"
                aria-label="طباعة / PDF"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold bg-teal-900 text-white rounded-lg hover:bg-teal-950 shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">طباعة / PDF</span>
              </button>
            </div>
          </header>

          {/* Compact Mobile-Only Language Strip */}
          <div dir="rtl" className="md:hidden px-4 pt-3 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-500 ltr-inline truncate">{curriculum.level.short}</span>
            <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-200/70 rounded-lg">
              {(
                [
                  ['bilingual', 'ثنائي AR/FR'],
                  ['ar', 'عربية'],
                  ['biof', 'BIOF'],
                ] as Array<[LangMode, string]>
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleLangChange(m)}
                  className={`px-2 py-0.5 rounded-md whitespace-nowrap transition-colors ${
                    langMode === m
                      ? 'bg-white text-teal-950 font-semibold shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {tabReadOnly && (
            <div
              role="alert"
              className="mx-4 sm:mx-6 mt-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 flex flex-wrap items-center gap-3"
            >
              <div className="flex-1 min-w-[16rem]">
                <div className="font-bold">الدفتر مفتوح في تبويب آخر</div>
                <div className="text-xs mt-0.5">
                  هذا التبويب للقراءة فقط حتى لا يكتب أحد التبويبين فوق تعديلات الآخر.
                </div>
              </div>
              <button
                type="button"
                onClick={() => tabLockRef.current?.takeOver()}
                className="px-3 py-1.5 rounded-md bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
              >
                العمل في هذا التبويب
              </button>
            </div>
          )}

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
                  if (blockIfReadOnly(showToast)) return;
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
          <main className="flex-1 px-4 sm:px-6 py-5 max-w-[1200px] w-full mx-auto">
            <TabErrorBoundary resetKey={`${levelKey}-${tab}-${resetEpoch}`}>
              <div key={`${levelKey}-${tab}-${resetEpoch}`} className="view-fade-in">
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
                  onSwitchToLevelClass={handleTodaySwitchToLevelClass}
                  onToast={showToast}
                  onOpenWeeklyReport={handleOpenWeeklyReport}
                />
              )}
              {tab === 'dashboard' && (
                <DashboardView
                  activeState={state}
                  activeCurriculum={curriculum}
                  activeDate={activeDate}
                  langMode={langMode}
                  onChangeDate={setActiveDate}
                  onSwitchToLevelClass={handleDashboardSwitchToLevelClass}
                  onOpenTab={handleSelectTab}
                  onOpenClassBook={handleOpenClassBook}
                  onOpenBackupTab={handleOpenBackupTab}
                  onApplyAssignedClasses={handleApplyAssignedClasses}
                  onPrintUnifiedTimetable={(payload) => {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setPeriodicPlanToPrint(null);
                    setDsScheduleToPrint(null);
                    setUnifiedTimetableToPrint(payload);
                  }}
                  onToast={showToast}
                />
              )}
              {tab === 'weekly' && (
                <WeeklyReportView
                  state={state}
                  paletteScopeClassName={printPaletteScopeClasses}
                  curriculum={curriculum}
                  activeDate={activeDate}
                  langMode={langMode}
                  onPrintWeeklyReport={(payload) => {
                    setLessonSheetToPrint(null);
                    setPeriodicPlanToPrint(null);
                    setDsScheduleToPrint(null);
                    setUnifiedTimetableToPrint(null);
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
                  paletteScopeClassName={printPaletteScopeClasses}
                  curriculum={curriculum}
                  langMode={langMode}
                  onUpdateState={handleUpdateState}
                  onPrintDsSchedule={(payload) => {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setPeriodicPlanToPrint(null);
                    setUnifiedTimetableToPrint(null);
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
                  printOptions={printOptions}
                  onOpenToday={() => handleSelectTab('today')}
                  onOpenBook={() => handleSelectTab('book')}
                  onPrintPeriodicPlan={(payload) => {
                    setLessonSheetToPrint(null);
                    setWeeklyReportToPrint(null);
                    setDsScheduleToPrint(null);
                    setUnifiedTimetableToPrint(null);
                    setPeriodicPlanToPrint(payload);
                  }}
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
                  printOptions={printOptions}
                  onUpdateState={handleUpdateState}
                  onPrintLessonSheet={(payload) => {
                    setWeeklyReportToPrint(null);
                    setPeriodicPlanToPrint(null);
                    setDsScheduleToPrint(null);
                    setUnifiedTimetableToPrint(null);
                    setLessonSheetToPrint(payload);
                  }}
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
                  onApplyAssignedClasses={handleApplyAssignedClasses}
                  onOpenClassBook={handleOpenClassBook}
                  onFactoryReset={handleFactoryReset}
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
                  onViewModeChange={(mode) => handleSelectTab(mode === 'preview' ? 'preview' : 'data')}
                  printOptions={printOptions}
                  onChangePrintOptions={setPrintOptions}
                  allBundles={allBundles}
                  selectedAllLevelKeys={selectedAllLevelKeys}
                  onChangeSelectedAllLevelKeys={setSelectedAllLevelKeys}
                  hiddenLevelKeys={hiddenLevelKeys}
                  onDeleteLevels={handleDeleteLevels}
                  onFactoryReset={handleFactoryReset}
                  onUpdateState={handleUpdateState}
                  onReplaceState={handleReplaceState}
                  onToast={showToast}
                  onOpenWeeklyReport={handleOpenWeeklyReport}
                />
              )}
              </div>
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
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-start justify-center p-4 pt-16"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-slate-100">
                <Search className="w-4 h-4 text-teal-800 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث عن درس، فقرة، تمرين، واجب، فرض أو تلميذ..."
                  className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="إغلاق البحث"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-md transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="app-thin-scroll max-h-80 overflow-y-auto divide-y divide-slate-100">
                {!searchQuery.trim() ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    اكتب كلمة مفتاحية للبحث الفوري في الدروس، التمارين، الواجبات المنزلية، الفروض ولوائح التلاميذ ({curriculum.level.short}).
                  </div>
                ) : quickSearchResults.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    لا توجد نتائج مطابقة لعبارة «{searchQuery}».
                  </div>
                ) : (
                  quickSearchResults.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        if (res.classId) setActiveClassId(res.classId);
                        handleSelectTab(res.targetTab);
                        setSearchOpen(false);
                      }}
                      className="w-full px-4 py-2.5 text-right hover:bg-teal-50/60 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {res.title}
                        </div>
                        <div className="text-2xs text-slate-500 truncate mt-0.5">
                          {res.subtitle}
                        </div>
                      </div>
                      <span className="text-2xs font-medium text-teal-800 shrink-0">
                        {res.kindLabel}
                      </span>
                    </button>
                  ))
                )}
              </div>
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-2xs text-slate-400">
                <span>اضغط على أي نتيجة للانتقال المباشر</span>
                <span className="ltr-inline font-mono-num">ESC للإغلاق</span>
              </div>
            </div>
          </div>
        )}

        {/* First-Run Onboarding Wizard (2-Step) */}
        {showOnboarding && (
          <OnboardingModal
            currentState={state}
            currentLangMode={langMode}
            isReadOnly={tabReadOnly}
            onComplete={handleOnboardingComplete}
            onImportedBackup={handleOnboardingImportedBackup}
            onSkip={handleOnboardingSkip}
            onSaveFailure={() => setSaveFailed(true)}
            onToast={showToast}
          />
        )}

        {/* Toast Notification */}
        {toastMsg && (
          <div
            role="status"
            className="app-toast fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-3"
          >
            <span>{toastMsg}</span>
            {toastAction && (
              <button
                type="button"
                onClick={() => {
                  const run = toastAction.run;
                  setToastMsg(null);
                  setToastAction(null);
                  run();
                }}
                className="shrink-0 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 font-semibold text-amber-200"
              >
                {toastAction.label}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Custom Table Color CSS Variables shared across all print documents & A4 previews */}
      <style>{buildPrintTableCustomColorCss(printOptions)}</style>

      {/* Print-Only Official A4 Document (Full Cahier de Textes, Lesson Prep Sheet, Periodic Plan, or Weekly Report) */}
      {lessonSheetToPrint ? (
        <div
          id="print-area"
          className={getPrintRootClasses({
            ...printOptions,
            orientation: lessonSheetToPrint.orientation,
            tableStyle: lessonSheetToPrint.tableStyle,
            pageFrame: lessonSheetToPrint.pageFrame,
            bindingMode: 'standard',
          })}
          dir={lessonSheetToPrint.sheet.langVariant === 'biof' ? 'ltr' : 'rtl'}
        >
          <LessonPrepPrintDocument
            sheet={lessonSheetToPrint.sheet}
            state={state}
            curriculum={curriculum}
            orientation={lessonSheetToPrint.orientation}
            tableStyle={lessonSheetToPrint.tableStyle}
            pageFrame={lessonSheetToPrint.pageFrame}
            showOfficialHeader={lessonSheetToPrint.showOfficialHeader}
            printOptions={printOptions}
          />
        </div>
      ) : periodicPlanToPrint ? (
        <div
          id="print-area"
          className={getPrintRootClasses({
            ...printOptions,
            orientation: periodicPlanToPrint.orientation,
            tableStyle: periodicPlanToPrint.tableStyle,
            pageFrame: periodicPlanToPrint.pageFrame,
            bindingMode: 'standard',
          })}
          dir={periodicPlanToPrint.langMode === 'biof' ? 'ltr' : 'rtl'}
        >
          <PeriodicPlanPrintDocument
            payload={periodicPlanToPrint}
            state={state}
            curriculum={curriculum}
            printOptions={printOptions}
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
          <DsSchedulePrintDocument payload={dsScheduleToPrint} state={state} />
        </div>
      ) : unifiedTimetableToPrint ? (
        <div
          id="print-area"
          className={getPrintRootClasses({
            ...printOptions,
            orientation: 'landscape',
            bindingMode: 'standard',
          })}
          dir="rtl"
        >
          <UnifiedTimetablePrintDocument
            payload={unifiedTimetableToPrint}
            state={state}
            printOptions={printOptions}
          />
        </div>
      ) : fullPrintMounted ? (
        <PrintDocument
          key={`${levelKey}-${printOptions.scope}-${selectedAllLevelKeys.join(',')}`}
          state={state}
          curriculum={curriculum}
          langMode={langMode}
          options={printOptions}
          allBundles={allBundles}
        />
      ) : null}
    </>
  );
}
