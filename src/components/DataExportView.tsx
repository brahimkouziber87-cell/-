import {
  Archive,
  BookOpen,
  Building2,
  CalendarRange,
  CheckSquare,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Layers,
  ListOrdered,
  Package,
  Palette,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CURRICULA, type BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import {
  DEFAULT_PRINT_OPTIONS,
  DEFAULT_PRINT_SECTIONS,
  PRINT_HEADER_PALETTES,
  PRINT_HEADER_PALETTE_LIST,
  PRINT_MARGIN_PRESETS,
  PRINT_OFFICIAL_TABLE_SWATCHES,
  PRINT_TABLE_MEMO_PRESETS,
  PrintDocument,
  buildPrintPageIndex,
  buildPrintTableCustomColorCss,
  getPrintRootClasses,
  resolveInstitutionLogo,
  resolvePrintMargins,
  sanitizePrintHexColor,
  type PrintBindingMode,
  type PrintColorTheme,
  type PrintDensity,
  type PrintFontFamily,
  type PrintFontScale,
  type PrintHeaderPalette,
  type PrintMarginPreset,
  type PrintPageFrame,
  type PrintOptions,
  type PrintOrientation,
  type PrintPageIndexEntry,
  type PrintSectionsConfig,
  type PrintTableAccentStyle,
  type PrintTableBorderTone,
  type PrintTableHeaderTone,
  type PrintTableStyle,
  type PrintTableZebraTone,
  type SemesterBundle,
} from './PrintDocument';
import {
  buildStandalonePairTex,
  buildTexData,
  buildTexTemplate,
  type TexArabicEngine,
  type TexArabicNumerals,
  type TexFontPreset,
  type TexFontSizePt,
  type TexTableStyle,
} from '../utils/latexExport';
import { isoDate } from '../utils/schedule';
import { isSafeImageSrc } from '../utils/sanitize';
import { BackupRestoreSection } from './BackupRestoreSection';
import {
  getSavedLevelKeys,
  loadSemesterState as loadLevelState,
  syncInstitutionProfileAcrossSavedLevels,
} from '../utils/storage';
import { triggerBinaryDownload, triggerDownload } from '../utils/download';
import {
  buildCompleteBookStandaloneTex,
  buildFullLatexPackageZip,
} from '../utils/latexPackage';

interface DataExportViewProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode?: LangMode;
  viewMode?: 'controls' | 'preview';
  onViewModeChange?: (mode: 'controls' | 'preview') => void;
  printOptions?: PrintOptions;
  onChangePrintOptions?: (next: PrintOptions) => void;
  allBundles?: SemesterBundle[];
  selectedAllLevelKeys?: string[];
  onChangeSelectedAllLevelKeys?: (keys: string[]) => void;
  hiddenLevelKeys?: string[];
  onDeleteLevels?: (targetKeys: string[], hideFromList?: boolean) => void;
  onUpdateState?: (updater: (prev: SemesterState) => SemesterState) => void;
  onReplaceState: (next: SemesterState, switchLevelKey?: string) => void;
  onToast: (msg: string) => void;
  onOpenWeeklyReport?: () => void;
}

const PRINT_SECTION_LABELS: Array<{ key: keyof PrintSectionsConfig; label: string }> = [
  { key: 'cover', label: 'صفحة الغلاف الرسمية' },
  { key: 'toc', label: 'صفحة الفهرس المطبوعة' },
  { key: 'profile', label: 'البطاقة المهنية وجدول الحصص' },
  { key: 'dividers', label: 'فواصل المستويات والأسدس الثاني' },
  { key: 'studentDirectory', label: 'اللائحة الاسمية للتلاميذ (ر.ت · رقم مسار · الاسم)' },
  { key: 'pacing', label: 'التوزيع الدوري والعطل' },
  { key: 'diagnostic', label: 'بطاقة التقويم التشخيصي' },
  { key: 'lessons', label: 'الدروس والحصص المستقلة' },
  { key: 'evals', label: 'بطاقات الفروض (142-08) والمبيان' },
  { key: 'evalPapers', label: 'نصوص ومرفقات الفروض المستوردة' },
  { key: 'rosters', label: 'لوائح التلاميذ والمراقبة المستمرة' },
  { key: 'bilan', label: 'الحصيلة والملاحظات' },
  { key: 'admin', label: 'السجلات الإدارية (الاجتماعات والرخص)' },
];

export const DataExportView: React.FC<DataExportViewProps> = ({
  state,
  curriculum,
  langMode = 'bilingual',
  viewMode: controlledViewMode,
  onViewModeChange,
  printOptions: controlledPrintOptions,
  onChangePrintOptions,
  allBundles = [],
  selectedAllLevelKeys = [],
  onChangeSelectedAllLevelKeys,
  hiddenLevelKeys = [],
  onDeleteLevels,
  onUpdateState,
  onReplaceState,
  onToast,
  onOpenWeeklyReport,
}) => {
  const [internalViewMode, setInternalViewMode] = useState<'controls' | 'preview'>('controls');
  const viewMode = controlledViewMode ?? internalViewMode;
  const setViewMode = (mode: 'controls' | 'preview') => {
    setInternalViewMode(mode);
    onViewModeChange?.(mode);
  };

  const [internalPrintOptions, setInternalPrintOptions] =
    useState<PrintOptions>(DEFAULT_PRINT_OPTIONS);
  const printOptions = controlledPrintOptions ?? internalPrintOptions;
  const updatePrintOptions = (next: PrintOptions) => {
    setInternalPrintOptions(next);
    onChangePrintOptions?.(next);
  };

  const [zoom, setZoom] = useState<75 | 90 | 100>(90);
  // معاينة الصفحات المتقابلة (كتاب مفتوح) — مفيدة للطباعة على الوجهين
  const [spreadView, setSpreadView] = useState(false);
  const isDuplex = printOptions.bindingMode === 'rtl_duplex';
  const showSpread = isDuplex && spreadView;
  const margins = resolvePrintMargins(printOptions);
  const showInstitutionHeader = printOptions.showInstitutionHeader !== false;
  const activeHeaderPalette: PrintHeaderPalette =
    printOptions.headerPalette && printOptions.headerPalette in PRINT_HEADER_PALETTES
      ? printOptions.headerPalette
      : 'men_official';
  const [showSectionFilter, setShowSectionFilter] = useState(false);
  const [showTableColorEditor, setShowTableColorEditor] = useState(false);
  const [showMarginEditor, setShowMarginEditor] = useState(
    () => printOptions.marginPreset === 'custom'
  );
  const activeTableHeaderTone: PrintTableHeaderTone =
    printOptions.tableHeaderTone ?? 'palette_solid';
  const activeTableZebraTone: PrintTableZebraTone =
    printOptions.tableZebraTone ?? 'soft_slate';
  const activeTableBorderTone: PrintTableBorderTone =
    printOptions.tableBorderTone ?? 'slate_standard';
  const activeTableAccentStyle: PrintTableAccentStyle =
    printOptions.tableAccentStyle ?? 'subtle';
  const activeTableHeaderCustomColor = sanitizePrintHexColor(
    printOptions.tableHeaderCustomColor,
    '#006233'
  );
  const activeTableBorderCustomColor = sanitizePrintHexColor(
    printOptions.tableBorderCustomColor,
    '#0f172a'
  );
  const hasCustomTableColors =
    activeTableHeaderTone !== 'palette_solid' ||
    activeTableZebraTone !== 'soft_slate' ||
    activeTableBorderTone !== 'slate_standard' ||
    activeTableAccentStyle !== 'subtle';
  const [marginDraft, setMarginDraft] = useState<{
    marginY?: string;
    marginFree?: string;
    marginBind?: string;
  }>({});
  const [showAllLevelsPicker, setShowAllLevelsPicker] = useState(false);
  const [showQuickSetupModal, setShowQuickSetupModal] = useState(false);
  const [quickForm, setQuickForm] = useState({
    lycee: state.config.lycee,
    lyceeFR: state.config.lyceeFR,
    academie: state.config.academie,
    direction: state.config.direction,
    directionFR: state.config.directionFR,
    prof: state.config.prof,
    profFR: state.config.profFR,
    annee: state.config.annee,
    customLogo: state.config.customLogo || '',
    applyToAllLevels: true,
  });
  const [activeAnchorId, setActiveAnchorId] = useState<string>('');
  const [showTexCodeModal, setShowTexCodeModal] = useState(false);
  const [texPreviewTarget, setTexPreviewTarget] = useState<'complete' | 'pair'>('complete');
  const [latexClassA, setLatexClassA] = useState(state.config.classes[0]?.id || '');
  const [latexClassB, setLatexClassB] = useState(state.config.classes[1]?.id || '');
  const [texTableStyle, setTexTableStyle] = useState<TexTableStyle>('editorial_booktabs');
  const [texArabicEngine, setTexArabicEngine] = useState<TexArabicEngine>('arabxetex_polyglossia');
  const [texArabicNumerals, setTexArabicNumerals] = useState<TexArabicNumerals>('maghrib');
  const [texEnableHarfBuzz, setTexEnableHarfBuzz] = useState(true);
  const [texFontPreset, setTexFontPreset] = useState<TexFontPreset>('amiri_ibm');
  const [texFontSizePt, setTexFontSizePt] = useState<TexFontSizePt>(10);
  const [texArabicScale, setTexArabicScale] = useState<number>(1.08);
  const [texIncludeCharts, setTexIncludeCharts] = useState(true);
  const [texIncludeThumbTabs, setTexIncludeThumbTabs] = useState(true);
  const [texIncludePrintedToc, setTexIncludePrintedToc] = useState(true);
  const [texIncludeEditorialPolish, setTexIncludeEditorialPolish] = useState(true);
  const [texEnablePdfAttachments, setTexEnablePdfAttachments] = useState(true);
  const [texRectoSectionStarts, setTexRectoSectionStarts] = useState(true);
  const [texPackageScope, setTexPackageScope] = useState<'current_level' | 'all_levels'>('current_level');
  const [texPkgIncludeExams, setTexPkgIncludeExams] = useState(true);
  const [texPkgIncludeLessonPreps, setTexPkgIncludeLessonPreps] = useState(true);
  const [texPkgIncludeStandalone, setTexPkgIncludeStandalone] = useState(true);

  useEffect(() => {
    if (!showTexCodeModal && !showQuickSetupModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTexCodeModal(false);
        setShowQuickSetupModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showTexCodeModal, showQuickSetupModal]);

  const openQuickSetupModal = () => {
    setQuickForm({
      lycee: state.config.lycee,
      lyceeFR: state.config.lyceeFR,
      academie: state.config.academie,
      direction: state.config.direction,
      directionFR: state.config.directionFR,
      prof: state.config.prof,
      profFR: state.config.profFR,
      annee: state.config.annee,
      customLogo: state.config.customLogo || '',
      applyToAllLevels: true,
    });
    setShowQuickSetupModal(true);
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 600 * 1024) {
      onToast('حجم صورة الشعار كبير (الأقصى 600 كيلوبايت)');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (isSafeImageSrc(reader.result)) {
        const logo = reader.result;
        setQuickForm((prev) => ({ ...prev, customLogo: logo }));
      } else {
        onToast('الشعار يجب أن يكون صورة (PNG أو JPG أو SVG أو WebP)');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveQuickSetup = (e: React.FormEvent) => {
    e.preventDefault();
    const patch = {
      lycee: quickForm.lycee.trim() || state.config.lycee,
      lyceeFR: quickForm.lyceeFR.trim() || state.config.lyceeFR,
      academie: quickForm.academie.trim(),
      direction: quickForm.direction.trim(),
      directionFR: quickForm.directionFR.trim(),
      prof: quickForm.prof.trim() || state.config.prof,
      profFR: quickForm.profFR.trim() || state.config.profFR,
      annee: quickForm.annee.trim() || state.config.annee,
      customLogo: quickForm.customLogo || '',
    };

    if (quickForm.applyToAllLevels) {
      syncInstitutionProfileAcrossSavedLevels(patch, state.levelKey);
    }

    if (onUpdateState) {
      onUpdateState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          ...patch,
        },
      }));
    } else {
      onReplaceState({
        ...state,
        config: {
          ...state.config,
          ...patch,
        },
      });
    }

    setShowQuickSetupModal(false);
    onToast(
      quickForm.applyToAllLevels
        ? 'تم تحديث معطيات المؤسسة والشعار وتعميمها على جميع المستويات'
        : 'تم تحديث معطيات المؤسسة والشعار في المعاينة والطباعة'
    );
  };

  useEffect(() => {
    const validIds = new Set(state.config.classes.map((c) => c.id));
    if (!latexClassA || !validIds.has(latexClassA)) {
      setLatexClassA(state.config.classes[0]?.id || '');
    }
    if (latexClassB && !validIds.has(latexClassB)) {
      setLatexClassB(state.config.classes[1]?.id || '');
    }
  }, [state.config.classes, latexClassA, latexClassB]);

  const pageIndex = useMemo(
    () => buildPrintPageIndex({ state, curriculum }, printOptions, allBundles, langMode),
    [state, curriculum, printOptions, allBundles, langMode]
  );

  const toggleAllLevelKey = (k: string) => {
    if (!onChangeSelectedAllLevelKeys) return;
    const exists = selectedAllLevelKeys.includes(k);
    if (exists) {
      if (selectedAllLevelKeys.length <= 1) {
        onToast('يجب الإبقاء على مستوى واحد على الأقل للطباعة');
        return;
      }
      onChangeSelectedAllLevelKeys(selectedAllLevelKeys.filter((item) => item !== k));
    } else {
      const next = Object.keys(CURRICULA).filter(
        (key) => key === k || selectedAllLevelKeys.includes(key)
      );
      onChangeSelectedAllLevelKeys(next);
    }
  };

  const totalAllModeClasses = useMemo(() => {
    const seen = new Set<string>();
    allBundles.forEach((b) => {
      b.state.config.classes.forEach((cls) => {
        seen.add(`${b.curriculum.level.trackCode}::${cls.nom.trim().toLowerCase()}`);
      });
    });
    return seen.size;
  }, [allBundles]);

  const groupedPageIndex = useMemo(() => {
    const groups: Array<{
      group: string;
      items: Array<PrintPageIndexEntry & { pageNumber: number }>;
    }> = [];
    const map = new Map<string, Array<PrintPageIndexEntry & { pageNumber: number }>>();
    pageIndex.forEach((entry, idx) => {
      if (entry.blank) return; // الصفحات البيضاء (الطباعة على الوجهين) لا تظهر في قائمة التنقل
      const list = map.get(entry.group) || [];
      if (!map.has(entry.group)) {
        map.set(entry.group, list);
        groups.push({ group: entry.group, items: list });
      }
      list.push({ ...entry, pageNumber: idx + 1 });
    });
    return groups;
  }, [pageIndex]);

  const enabledSectionsCount = useMemo(
    () => Object.values(printOptions.sections).filter(Boolean).length,
    [printOptions.sections]
  );

  const toggleSection = (key: keyof PrintSectionsConfig) => {
    updatePrintOptions({
      ...printOptions,
      sections: {
        ...printOptions.sections,
        [key]: !printOptions.sections[key],
      },
    });
  };

  const applyMarginPreset = (nextPreset: PrintMarginPreset) => {
    setMarginDraft({});
    if (nextPreset === 'custom') {
      updatePrintOptions({
        ...printOptions,
        marginPreset: 'custom',
        marginY: margins.marginY,
        marginFree: margins.marginFree,
        marginBind: margins.marginBind,
      });
      setShowMarginEditor(true);
      return;
    }
    const vals = PRINT_MARGIN_PRESETS[nextPreset];
    updatePrintOptions({
      ...printOptions,
      marginPreset: nextPreset,
      marginY: vals.marginY,
      marginFree: vals.marginFree,
      marginBind: vals.marginBind,
    });
  };

  const marginLimits = (field: 'marginY' | 'marginFree' | 'marginBind') =>
    field === 'marginBind' ? { min: 6, max: 35 } : { min: 4, max: 25 };

  const updateMarginValue = (
    field: 'marginY' | 'marginFree' | 'marginBind',
    nextNum: number
  ) => {
    if (!Number.isFinite(nextNum)) return;
    const limits = marginLimits(field);
    const clamped = Math.round(Math.min(limits.max, Math.max(limits.min, nextNum)) * 10) / 10;
    updatePrintOptions({
      ...printOptions,
      marginPreset: 'custom',
      marginY: field === 'marginY' ? clamped : margins.marginY,
      marginFree: field === 'marginFree' ? clamped : margins.marginFree,
      marginBind: field === 'marginBind' ? clamped : margins.marginBind,
    });
  };

  const handleMarginInputChange = (
    field: 'marginY' | 'marginFree' | 'marginBind',
    raw: string
  ) => {
    setMarginDraft((prev) => ({ ...prev, [field]: raw }));
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    const { min, max } = marginLimits(field);
    if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
      updateMarginValue(field, parsed);
    }
  };

  const commitMarginInput = (field: 'marginY' | 'marginFree' | 'marginBind') => {
    const raw = marginDraft[field];
    setMarginDraft((prev) => ({ ...prev, [field]: undefined }));
    if (raw === undefined || raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      updateMarginValue(field, parsed);
    }
  };

  const handlePrintNow = () => {
    if (pageIndex.length === 0) {
      onToast('يرجى تفعيل قسم واحد على الأقل قبل الطباعة');
      return;
    }
    window.print();
  };

  const handleJumpToPage = (anchorId: string) => {
    setActiveAnchorId(anchorId);
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const zoomClass =
    zoom === 75 ? 'a4-zoom-75' : zoom === 100 ? 'a4-zoom-100' : 'a4-zoom-90';

  const selectedIds = Array.from(new Set([latexClassA, latexClassB].filter(Boolean)));

  // Pair groups for teachers managing > 2 classes
  const classPairs = useMemo(() => {
    const pairs: Array<Array<{ id: string; nom: string }>> = [];
    for (let i = 0; i < state.config.classes.length; i += 2) {
      pairs.push(state.config.classes.slice(i, i + 2));
    }
    return pairs;
  }, [state.config.classes]);

  const texLayoutOptions = useMemo(
    () => ({
      bindingMode: printOptions.bindingMode,
      colorTheme: printOptions.colorTheme,
      headerPalette: activeHeaderPalette,
      showInstitutionHeader,
      marginY: margins.marginY,
      marginFree: margins.marginFree,
      marginBind: margins.effectiveBind,
      pageFrame: printOptions.pageFrame,
      tableStyle: texTableStyle,
      tableHeaderTone: activeTableHeaderTone,
      tableHeaderCustomColor: activeTableHeaderCustomColor,
      tableZebraTone: activeTableZebraTone,
      tableBorderTone: activeTableBorderTone,
      tableBorderCustomColor: activeTableBorderCustomColor,
      tableAccentStyle: activeTableAccentStyle,
      arabicEngine: texArabicEngine,
      arabicNumerals: texArabicNumerals,
      enableArabicHarfBuzz: texEnableHarfBuzz,
      fontPreset: texFontPreset,
      fontSizePt: texFontSizePt,
      arabicScale: texArabicScale,
      includeCharts: texIncludeCharts,
      includeThumbTabs: texIncludeThumbTabs,
      includePrintedToc: texIncludePrintedToc,
      includeEditorialPolish: texIncludeEditorialPolish,
      enablePdfAttachments: texEnablePdfAttachments,
      rectoSectionStarts: texRectoSectionStarts,
    }),
    [
      printOptions.bindingMode,
      printOptions.colorTheme,
      activeHeaderPalette,
      showInstitutionHeader,
      margins.marginY,
      margins.marginFree,
      margins.effectiveBind,
      printOptions.pageFrame,
      texTableStyle,
      activeTableHeaderTone,
      activeTableHeaderCustomColor,
      activeTableZebraTone,
      activeTableBorderTone,
      activeTableBorderCustomColor,
      activeTableAccentStyle,
      texArabicEngine,
      texArabicNumerals,
      texEnableHarfBuzz,
      texFontPreset,
      texFontSizePt,
      texArabicScale,
      texIncludeCharts,
      texIncludeThumbTabs,
      texIncludePrintedToc,
      texIncludeEditorialPolish,
      texEnablePdfAttachments,
      texRectoSectionStarts,
    ]
  );

  const texPackageBundles = useMemo(() => {
    if (texPackageScope === 'all_levels' && allBundles.length > 0) {
      return allBundles;
    }
    return [{ state, curriculum }];
  }, [texPackageScope, allBundles, state, curriculum]);

  const handleDownloadFullLatexPackageZip = () => {
    try {
      const result = buildFullLatexPackageZip(texPackageBundles, texLayoutOptions, {
        includeExamAssets: texPkgIncludeExams,
        includeLessonPreps: texPkgIncludeLessonPreps,
        includeStandaloneCopies: texPkgIncludeStandalone,
        langMode,
      });
      const slug =
        texPackageScope === 'all_levels' && texPackageBundles.length > 1
          ? `cahier_textes_integral_latex_${isoDate(new Date())}.zip`
          : `${curriculum.level.file}_latex_package_${isoDate(new Date())}.zip`;
      triggerBinaryDownload(slug, result.zipBytes, 'application/zip');
      onToast(
        `تم تنزيل حزمة LaTeX الاحترافية (${result.fileCount} ملفاً · ${result.levelCount} مستوى · ${result.classCount} أقسام)`
      );
    } catch {
      onToast('تعذر إنشاء حزمة LaTeX المضغوطة، يرجى المحاولة مجدداً');
    }
  };

  const handleDownloadCompleteStandaloneTex = () => {
    const tex = buildCompleteBookStandaloneTex(texPackageBundles, texLayoutOptions);
    const filename =
      texPackageScope === 'all_levels' && texPackageBundles.length > 1
        ? `cahier_textes_integral_${isoDate(new Date())}.tex`
        : `${curriculum.level.file}_integral_${isoDate(new Date())}.tex`;
    triggerDownload(filename, tex);
    onToast('تم تنزيل ملف XeLaTeX الشامل الموحد لجميع الأقسام المختارة');
  };

  const handleExportAllLatexPairs = () => {
    classPairs.forEach((pair, idx) => {
      const ids = pair.map((c) => c.id);
      const slug = pair.map((c) => c.nom.replace(/\s+/g, '_')).join('_');
      setTimeout(() => {
        triggerDownload(
          `${curriculum.level.file}_${slug || `G${idx + 1}`}.tex`,
          buildStandalonePairTex(state, curriculum, ids, texLayoutOptions)
        );
      }, idx * 180);
    });
    onToast(`تم تصدير ${classPairs.length} ملفات LaTeX مدمجة مطابقة لإعدادات التسليك`);
  };

  const standaloneTexPreview = useMemo(() => {
    if (!showTexCodeModal) return '';
    if (texPreviewTarget === 'complete') {
      return buildCompleteBookStandaloneTex(texPackageBundles, texLayoutOptions);
    }
    return buildStandalonePairTex(state, curriculum, selectedIds, texLayoutOptions);
  }, [
    showTexCodeModal,
    texPreviewTarget,
    texPackageBundles,
    state,
    curriculum,
    selectedIds,
    texLayoutOptions,
  ]);

  const paletteSwatchClasses: Record<PrintHeaderPalette, { primary: string; accent: string }> = {
    men_official: { primary: 'bg-[#006233]', accent: 'bg-[#C1272D]' },
    men_emerald: { primary: 'bg-[#134E4A]', accent: 'bg-[#D97706]' },
    men_aref_blue: { primary: 'bg-[#0F3D5E]', accent: 'bg-[#C89D3C]' },
    men_royal_burgundy: { primary: 'bg-[#7F1D1D]', accent: 'bg-[#C89D3C]' },
    men_diplomatic_slate: { primary: 'bg-[#1E293B]', accent: 'bg-[#006233]' },
  };

  const renderMinistryPaletteStrip = (compact = false) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 ml-1 whitespace-nowrap">
        <Palette className="w-3.5 h-3.5 text-teal-800 shrink-0" />
        خريطة ألوان ترويسات الوزارة:
      </span>
      {PRINT_HEADER_PALETTE_LIST.map((pal) => {
        const isSelected = printOptions.colorTheme !== 'ink_saver' && activeHeaderPalette === pal.id;
        const swatch = paletteSwatchClasses[pal.id];
        return (
          <button
            key={pal.id}
            type="button"
            title={pal.description}
            aria-pressed={isSelected}
            onClick={() =>
              updatePrintOptions({
                ...printOptions,
                colorTheme: 'official',
                headerPalette: pal.id,
              })
            }
            className={`inline-flex items-center gap-1.5 ${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
            } rounded-md border font-semibold transition-colors whitespace-nowrap ${
              isSelected
                ? 'border-teal-900 bg-teal-50 text-teal-950 ring-1 ring-teal-800/30'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center -space-x-1 rtl:space-x-reverse shrink-0">
              <span className={`w-3 h-3 rounded-full border border-white shadow-2xs ${swatch.primary}`} />
              <span className={`w-3 h-3 rounded-full border border-white shadow-2xs ${swatch.accent}`} />
            </span>
            <span>{pal.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );

  const officialSwatchBgClass: Record<string, string> = {
    '#006233': 'bg-[#006233]',
    '#134e4a': 'bg-[#134e4a]',
    '#0f3d5e': 'bg-[#0f3d5e]',
    '#7f1d1d': 'bg-[#7f1d1d]',
    '#1e293b': 'bg-[#1e293b]',
    '#374151': 'bg-[#374151]',
    '#dbeafe': 'bg-[#dbeafe]',
    '#e2e8f0': 'bg-[#e2e8f0]',
  };

  const renderTableColorCustomizer = (showMiniPreview = false) => {
    const applyMemoPreset = (preset: (typeof PRINT_TABLE_MEMO_PRESETS)[number]) => {
      updatePrintOptions({
        ...printOptions,
        colorTheme:
          preset.tableHeaderTone === 'memo_tinted' ||
          preset.tableHeaderTone === 'palette_solid'
            ? 'official'
            : printOptions.colorTheme,
        tableHeaderTone: preset.tableHeaderTone,
        tableZebraTone: preset.tableZebraTone,
        tableBorderTone: preset.tableBorderTone,
        tableAccentStyle: preset.tableAccentStyle,
        ...(preset.tableStyle ? { tableStyle: preset.tableStyle } : {}),
      });
    };

    const resetTableColors = () => {
      updatePrintOptions({
        ...printOptions,
        tableHeaderTone: 'palette_solid',
        tableHeaderCustomColor: '#006233',
        tableZebraTone: 'soft_slate',
        tableBorderTone: 'slate_standard',
        tableBorderCustomColor: '#0f172a',
        tableAccentStyle: 'subtle',
      });
    };

    return (
      <div className="w-full rounded-lg border border-slate-200 bg-slate-50/85 p-3 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-bold text-teal-950">
            <Palette className="w-3.5 h-3.5 text-teal-800 shrink-0" />
            <span>تخصيص ألوان جداول الطباعة وفق المذكرة الرسمية (142-08)</span>
          </div>
          {hasCustomTableColors && (
            <button
              type="button"
              onClick={resetTableColors}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-teal-950 hover:bg-white rounded border border-slate-300/80 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              استعادة الافتراضي
            </button>
          )}
        </div>

        {/* قوالب سريعة للجداول وفق المذكرات الرسمية */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-600 ml-1 whitespace-nowrap">
            نماذج المذكرة الجاهزة:
          </span>
          {PRINT_TABLE_MEMO_PRESETS.map((preset) => {
            const isMatched =
              activeTableHeaderTone === preset.tableHeaderTone &&
              activeTableZebraTone === preset.tableZebraTone &&
              activeTableBorderTone === preset.tableBorderTone &&
              activeTableAccentStyle === preset.tableAccentStyle;
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.description}
                aria-pressed={isMatched}
                onClick={() => applyMemoPreset(preset)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  isMatched
                    ? 'border-teal-900 bg-teal-900 text-white shadow-2xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-teal-50/70 hover:border-teal-700/40'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* ضوابط الألوان التفصيلية للأجزاء الأربعة للجدول */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-slate-700">ترويسة الجداول:</span>
            <select
              aria-label="لون ترويسة الجداول المطبوعة"
              value={activeTableHeaderTone}
              onChange={(e) => {
                const nextTone = e.target.value as PrintTableHeaderTone;
                updatePrintOptions({
                  ...printOptions,
                  colorTheme:
                    nextTone === 'memo_tinted' ||
                    nextTone === 'palette_solid' ||
                    nextTone === 'custom'
                      ? 'official'
                      : printOptions.colorTheme,
                  tableHeaderTone: nextTone,
                });
              }}
              className="border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-900 font-medium focus:outline-none focus:border-teal-700"
            >
              <option value="palette_solid">ملونة داكنة (لون الهوية الرسمي)</option>
              <option value="memo_tinted">مظللة هادئة (نمط المذكرة 142-08)</option>
              <option value="memo_gray">رمادي إداري محايد (للاستنساخ)</option>
              <option value="memo_white">أبيض صريح بحد سفلي مزدوج</option>
              <option value="custom">لون مخصص لترويسة الجدول...</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-slate-700">تظليل الصفوف المتناوبة:</span>
            <select
              aria-label="تظليل الصفوف المتناوبة في الجداول"
              value={activeTableZebraTone}
              onChange={(e) => {
                const nextZebra = e.target.value as PrintTableZebraTone;
                updatePrintOptions({
                  ...printOptions,
                  colorTheme:
                    nextZebra === 'palette_tint' || nextZebra === 'warm_ivory'
                      ? 'official'
                      : printOptions.colorTheme,
                  tableZebraTone: nextZebra,
                });
              }}
              className="border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-900 font-medium focus:outline-none focus:border-teal-700"
            >
              <option value="soft_slate">رمادي خفيف قياسي</option>
              <option value="palette_tint">تناوب بلون الهوية الخفيف</option>
              <option value="warm_ivory">عاجي / رملي هادئ</option>
              <option value="none">بدون تظليل (أبيض صافي)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-slate-700">لون حدود وشبكة الجداول:</span>
            <select
              aria-label="لون حدود وشبكة الجداول"
              value={activeTableBorderTone}
              onChange={(e) => {
                const nextBorder = e.target.value as PrintTableBorderTone;
                updatePrintOptions({
                  ...printOptions,
                  colorTheme:
                    nextBorder === 'palette_matched' || nextBorder === 'custom'
                      ? 'official'
                      : printOptions.colorTheme,
                  tableBorderTone: nextBorder,
                });
              }}
              className="border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-900 font-medium focus:outline-none focus:border-teal-700"
            >
              <option value="slate_standard">رمادي داكن قياسي</option>
              <option value="memo_black">أسود رسمي حاد (المذكرة)</option>
              <option value="palette_matched">متناسقة مع لون الهوية</option>
              <option value="soft_gray">رمادي ناعم تحريري</option>
              <option value="custom">لون حدود مخصص...</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-slate-700">صفوف المجاميع والمحاور:</span>
            <select
              aria-label="نمط تلوين صفوف المجاميع والمحاور"
              value={activeTableAccentStyle}
              onChange={(e) => {
                const nextAccent = e.target.value as PrintTableAccentStyle;
                updatePrintOptions({
                  ...printOptions,
                  colorTheme:
                    nextAccent === 'memo_high_contrast' ? 'official' : printOptions.colorTheme,
                  tableAccentStyle: nextAccent,
                });
              }}
              className="border border-slate-300 rounded-md px-2 py-1.5 bg-white text-slate-900 font-medium focus:outline-none focus:border-teal-700"
            >
              <option value="subtle">تظليل متوازن</option>
              <option value="memo_high_contrast">إبراز رسمي عالي التباين</option>
              <option value="monochrome_clean">أحادي محايد (بدون تلوين داخلي)</option>
            </select>
          </label>
        </div>

        {/* منتقيات الألوان المخصصة عند اختيار custom */}
        {(activeTableHeaderTone === 'custom' || activeTableBorderTone === 'custom') && (
          <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-4">
            {activeTableHeaderTone === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <span>لون الترويسة:</span>
                  <input
                    type="color"
                    aria-label="اختيار لون ترويسة الجدول"
                    value={activeTableHeaderCustomColor}
                    onChange={(e) =>
                      updatePrintOptions({
                        ...printOptions,
                        colorTheme: 'official',
                        tableHeaderTone: 'custom',
                        tableHeaderCustomColor: e.target.value,
                      })
                    }
                    className="w-7 h-7 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                  />
                  <span className="ltr-inline font-mono-num text-[11px] text-slate-600 uppercase">
                    {activeTableHeaderCustomColor}
                  </span>
                </label>
                <div className="inline-flex items-center gap-1">
                  {PRINT_OFFICIAL_TABLE_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      aria-label={sw.label}
                      onClick={() =>
                        updatePrintOptions({
                          ...printOptions,
                          colorTheme: 'official',
                          tableHeaderTone: 'custom',
                          tableHeaderCustomColor: sw.hex,
                        })
                      }
                      className={`w-5 h-5 rounded-full border transition-transform hover:scale-110 ${
                        officialSwatchBgClass[sw.hex] ?? 'bg-teal-900'
                      } ${
                        activeTableHeaderCustomColor === sw.hex
                          ? 'ring-2 ring-teal-700 ring-offset-1 border-white'
                          : 'border-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTableBorderTone === 'custom' && (
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <span>لون الحدود:</span>
                <input
                  type="color"
                  aria-label="اختيار لون حدود الجدول"
                  value={activeTableBorderCustomColor}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      colorTheme: 'official',
                      tableBorderTone: 'custom',
                      tableBorderCustomColor: e.target.value,
                    })
                  }
                  className="w-7 h-7 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                />
                <span className="ltr-inline font-mono-num text-[11px] text-slate-600 uppercase">
                  {activeTableBorderCustomColor}
                </span>
              </label>
            )}
          </div>
        )}

        {/* معاينة حية مصغرة لجدول مطبوع */}
        {showMiniPreview && (
          <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500">
              معاينة فورية لشكل الجدول المطبوع (تُطبَّق على جميع صفحات الدفتر والتقارير وجدول الحصص):
            </div>
            <div className="bg-white border border-slate-200 rounded-md p-2.5 overflow-x-auto">
              <div className={`a4-preview-sheet ${getPrintRootClasses(printOptions)}`} dir="rtl">
                <style>{buildPrintTableCustomColorCss(printOptions)}</style>
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-teal-900 text-white print-exact">
                      <th className="p-1 text-right">فقرة الدرس / العنصر</th>
                      <th className="p-1 text-center w-20">التاريخ</th>
                      <th className="p-1 text-center w-16">الغلاف</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-teal-50/70 print-exact">
                      <td colSpan={3} className="p-1 font-bold text-teal-950">
                        المحور 1: الاتصال والاشتقاق — Continuité et dérivabilité
                      </td>
                    </tr>
                    <tr>
                      <td className="p-1">اتصال دالة عددية في نقطة وعلى مجال</td>
                      <td className="p-1 text-center ltr-inline font-mono-num">14/09/2026</td>
                      <td className="p-1 text-center font-mono-num">2 س</td>
                    </tr>
                    <tr>
                      <td className="p-1">مبرهنة القيم الوسيطية وتطبيقاتها</td>
                      <td className="p-1 text-center ltr-inline font-mono-num">16/09/2026</td>
                      <td className="p-1 text-center font-mono-num">2 س</td>
                    </tr>
                    <tr className="print-total-row bg-teal-50/50 print-exact">
                      <td className="p-1 font-bold">المجموع المنجز بالدرس</td>
                      <td className="p-1 text-center">—</td>
                      <td className="p-1 text-center font-mono-num">4 س</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const handleCopyFullTex = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(standaloneTexPreview);
      } else {
        const ta = document.createElement('textarea');
        ta.value = standaloneTexPreview;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      onToast('تم نسخ كود XeLaTeX الرسمي إلى الحافظة');
    } catch {
      onToast('تعذر النسخ التلقائي — يمكنك التحديد والنسخ يدويا');
    }
  };

  return (
    <div className="space-y-5">
      {/* Output Mode Switcher Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'preview'
                ? 'bg-white text-teal-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5 text-teal-700" />
            معاينة وطباعة الدفتر الكامل (A4)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('controls')}
            className={`px-3.5 py-2 rounded-md font-semibold transition-colors whitespace-nowrap ${
              viewMode === 'controls'
                ? 'bg-white text-teal-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            التصدير (LaTeX) والنسخ الاحتياطي
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600 tabular-nums px-2">
            {pageIndex.length} صفحة A4
          </span>
          <button
            type="button"
            onClick={handlePrintNow}
            disabled={pageIndex.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-900 text-white rounded-lg hover:bg-teal-950 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            طباعة الدفتر كاملاً / حفظ PDF
          </button>
          {onOpenWeeklyReport && (
            <button
              type="button"
              onClick={onOpenWeeklyReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-800 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <CalendarRange className="w-3.5 h-3.5 text-teal-800" />
              التقرير الأسبوعي
            </button>
          )}
        </div>
      </div>

      {viewMode === 'preview' ? (
        <div className="space-y-4">
          {/* Print Studio Control Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Scope Selector: Current Semester, Full Academic Year (S1+S2), or ALL Classes/Levels */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">نطاق الطباعة:</span>
                <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      updatePrintOptions({ ...printOptions, scope: 'semester' })
                    }
                    className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                      printOptions.scope === 'semester'
                        ? 'bg-white text-teal-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    المستوى الحالي (الدفتر السنوي)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updatePrintOptions({ ...printOptions, scope: 'all_classes' })
                    }
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                      printOptions.scope === 'all_classes'
                        ? 'bg-teal-900 text-white shadow-xs'
                        : 'text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    جميع الأقسام والمستويات
                  </button>
                </div>

                {printOptions.scope === 'semester' && state.config.classes.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 mr-1 pl-1 border-r border-slate-200 pr-2.5 text-xs">
                    <span className="font-semibold text-slate-600">القسم المطبوع:</span>
                    <select
                      aria-label="تخصيص الطباعة لقسم منفرد أو جميع أقسام المستوى"
                      value={
                        printOptions.classFilterId &&
                        state.config.classes.some((c) => c.id === printOptions.classFilterId)
                          ? printOptions.classFilterId
                          : 'ALL'
                      }
                      onChange={(e) =>
                        updatePrintOptions({
                          ...printOptions,
                          classFilterId: e.target.value,
                        })
                      }
                      className="border border-teal-300 bg-teal-50/50 text-teal-950 font-semibold rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="ALL">جميع أقسام المستوى (مشترك)</option>
                      {state.config.classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          دفتر قسم منفرد: {cls.nom}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Quick Institution Setup + Zoom + Section Customizer */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openQuickSetupModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-teal-800/40 bg-teal-50/70 text-teal-950 hover:bg-teal-100/80 transition-colors whitespace-nowrap shrink-0"
                >
                  <Building2 className="w-3.5 h-3.5 text-teal-800" />
                  تعديل المؤسسة والأكاديمية
                </button>

                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg text-xs tabular-nums">
                  {([75, 90, 100] as const).map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZoom(z)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                        zoom === z
                          ? 'bg-white text-teal-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {z}%
                    </button>
                  ))}
                </div>

                {isDuplex && (
                  <button
                    type="button"
                    aria-pressed={spreadView}
                    onClick={() => setSpreadView((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      spreadView
                        ? 'border-teal-800 bg-teal-50 text-teal-950'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                    title="عرض كل صفحتين متقابلتين كما في الدفتر المسلَّك المفتوح"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-teal-800" />
                    صفحات متقابلة
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={showInstitutionHeader}
                  onClick={() =>
                    updatePrintOptions({
                      ...printOptions,
                      showInstitutionHeader: !showInstitutionHeader,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    showInstitutionHeader
                      ? 'border-teal-800 bg-teal-50 text-teal-950'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  title="إظهار أو إخفاء الترويسة الرسمية للمؤسسة أعلى الصفحات الداخلية"
                >
                  {showInstitutionHeader ? (
                    <Eye className="w-3.5 h-3.5 text-teal-800" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  )}
                  الترويسة الرسمية: {showInstitutionHeader ? 'ظاهرة' : 'مخفية'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSectionFilter((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    showSectionFilter
                      ? 'border-teal-800 bg-teal-50 text-teal-950'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-teal-800" />
                  تخصيص الأقسام ({enabledSectionsCount}/{PRINT_SECTION_LABELS.length})
                </button>
              </div>
            </div>

            {/* Book-Binding, Orientation, Ink-Saver & Table Density Strip */}
            <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 whitespace-nowrap">
                  <BookOpen className="w-3.5 h-3.5 text-teal-800" />
                  تخطيط الكتاب والتسليك:
                </span>
                <select
                  aria-label="تخطيط تسليك وتجليد الكتاب A4"
                  value={printOptions.bindingMode}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      bindingMode: e.target.value as PrintBindingMode,
                    })
                  }
                  className="text-xs font-semibold text-teal-950 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="rtl_single">عربي وجه واحد — تسليك يمين 22مم</option>
                  <option value="rtl_duplex">عربي وجهين Recto-Verso — 22مم</option>
                  <option value="ltr_single">فرنسي BIOF — تسليك يسار 22مم</option>
                  <option value="standard">هوامش عادية متماثلة (10مم)</option>
                </select>

                <select
                  aria-label="اتجاه الورقة A4"
                  value={printOptions.orientation}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      orientation: e.target.value as PrintOrientation,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="portrait">عمودي A4</option>
                  <option value="landscape">أفقي A4 (للجداول العريضة)</option>
                </select>

                <select
                  aria-label="النمط اللوني للطباعة"
                  value={printOptions.colorTheme}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      colorTheme: e.target.value as PrintColorTheme,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="official">نمط رسمي ملوّن</option>
                  <option value="ink_saver">اقتصادي للحبر (أبيض وأسود)</option>
                </select>

                <select
                  aria-label="كثافة الجداول"
                  value={printOptions.density}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      density: e.target.value as PrintDensity,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="normal">كثافة عادية</option>
                  <option value="compact">مضغوط (للوائح 35–42 تلميذ)</option>
                </select>

                <select
                  aria-label="إطار الصفحات"
                  value={printOptions.pageFrame ?? 'double'}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      pageFrame: e.target.value as PrintPageFrame,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="double">إطار مزدوج رسمي (أخضر + ذهبي)</option>
                  <option value="moroccan">إطار مغربي مزخرف بالزوايا</option>
                  <option value="academic">إطار أكاديمي ثلاثي الخطوط</option>
                  <option value="single">إطار بسيط نظيف</option>
                  <option value="none">بدون إطار</option>
                </select>

                <select
                  aria-label="خط المطبوع"
                  value={printOptions.fontFamily ?? 'amiri'}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      fontFamily: e.target.value as PrintFontFamily,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="amiri">أميري + عناوين IBM Plex (رسمي)</option>
                  <option value="noto_naskh">نوتو نسخ + عناوين القاهرة (طباعة واضحة)</option>
                  <option value="ibm_plex">IBM Plex عربي (كامل)</option>
                  <option value="cairo">القاهرة (كامل)</option>
                </select>

                <select
                  aria-label="حجم كتابة المطبوع"
                  value={printOptions.fontScale ?? 'md'}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      fontScale: e.target.value as PrintFontScale,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  {/* الأحجام الفعلية على الورق بالنقطة كما في برامج معالجة النصوص (13px ≈ 10pt) */}
                  <option value="sm">حجم الكتابة: صغير (≈ 8pt)</option>
                  <option value="md">حجم الكتابة: متوسط (≈ 10pt)</option>
                  <option value="lg">حجم الكتابة: كبير (≈ 10.5pt)</option>
                  <option value="xl">حجم الكتابة: كبير جداً (≈ 11pt)</option>
                </select>

                <select
                  aria-label="قالب تنسيق الجداول A4"
                  value={printOptions.tableStyle ?? 'editorial'}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      tableStyle: e.target.value as PrintTableStyle,
                    })
                  }
                  className="text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="editorial">جداول: تحريري احترافي</option>
                  <option value="booktabs">جداول: Booktabs أكاديمي</option>
                  <option value="classic_grid">جداول: شبكة إدارية كاملة</option>
                </select>

                <select
                  aria-label="هوامش الصفحة A4"
                  value={margins.preset}
                  onChange={(e) => applyMarginPreset(e.target.value as PrintMarginPreset)}
                  className="text-xs font-semibold text-teal-950 border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-teal-700"
                >
                  <option value="official">الهوامش: {PRINT_MARGIN_PRESETS.official.label}</option>
                  <option value="narrow">الهوامش: {PRINT_MARGIN_PRESETS.narrow.label}</option>
                  <option value="wide">الهوامش: {PRINT_MARGIN_PRESETS.wide.label}</option>
                  <option value="custom">
                    الهوامش: مخصصة ({margins.effectiveBind}/{margins.marginFree}/{margins.marginY} مم)
                  </option>
                </select>

                <button
                  type="button"
                  aria-expanded={showMarginEditor}
                  onClick={() => setShowMarginEditor((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    showMarginEditor || margins.preset === 'custom'
                      ? 'border-teal-800 bg-teal-50 text-teal-950'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  تخصيص الهوامش (مم)
                </button>

                <button
                  type="button"
                  aria-expanded={showTableColorEditor}
                  onClick={() => setShowTableColorEditor((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    showTableColorEditor || hasCustomTableColors
                      ? 'border-teal-800 bg-teal-50 text-teal-950'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 text-teal-800" />
                  ألوان الجداول (المذكرة)
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 ml-1">قوالب جاهزة:</span>
                <button
                  type="button"
                  onClick={() =>
                    updatePrintOptions({
                      ...printOptions,
                      bindingMode: 'rtl_single',
                      orientation: 'portrait',
                      colorTheme: 'official',
                      headerPalette: 'men_official',
                      density: 'normal',
                      pageFrame: 'double',
                      tableStyle: 'editorial',
                      tableHeaderTone: 'palette_solid',
                      tableZebraTone: 'soft_slate',
                      tableBorderTone: 'slate_standard',
                      tableAccentStyle: 'subtle',
                      showInstitutionHeader: true,
                      marginPreset: 'official',
                      marginY: PRINT_MARGIN_PRESETS.official.marginY,
                      marginFree: PRINT_MARGIN_PRESETS.official.marginFree,
                      marginBind: PRINT_MARGIN_PRESETS.official.marginBind,
                    })
                  }
                  className="px-2.5 py-1 text-[11px] font-semibold border border-emerald-800/30 bg-emerald-50/70 text-emerald-950 rounded-md hover:bg-emerald-100 whitespace-nowrap"
                >
                  الهوية الرسمية للوزارة
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePrintOptions({
                      ...printOptions,
                      bindingMode: 'rtl_single',
                      orientation: 'portrait',
                      colorTheme: 'official',
                      headerPalette: activeHeaderPalette,
                      density: 'normal',
                      pageFrame: 'double',
                      tableStyle: 'classic_grid',
                      tableHeaderTone: 'memo_tinted',
                      tableZebraTone: 'palette_tint',
                      tableBorderTone: 'memo_black',
                      tableAccentStyle: 'memo_high_contrast',
                      showInstitutionHeader: true,
                    })
                  }
                  className="px-2.5 py-1 text-[11px] font-semibold border border-amber-700/35 bg-amber-50/80 text-amber-950 rounded-md hover:bg-amber-100 whitespace-nowrap"
                >
                  معيار المذكرة 142-08
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePrintOptions({
                      ...printOptions,
                      colorTheme: 'ink_saver',
                      density: 'compact',
                      pageFrame: 'single',
                      tableStyle: 'classic_grid',
                      tableHeaderTone: 'memo_gray',
                      tableZebraTone: 'none',
                      tableBorderTone: 'memo_black',
                      tableAccentStyle: 'monochrome_clean',
                    })
                  }
                  className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap"
                >
                  اقتصادي للحبر (أبيض/أسود)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePrintOptions({
                      ...printOptions,
                      bindingMode: 'rtl_duplex',
                      orientation: 'portrait',
                      colorTheme: 'official',
                      headerPalette: activeHeaderPalette,
                      density: 'normal',
                      pageFrame: 'moroccan',
                      tableStyle: 'booktabs',
                      tableHeaderTone: 'palette_solid',
                      tableZebraTone: 'palette_tint',
                      tableBorderTone: 'palette_matched',
                      tableAccentStyle: 'subtle',
                    })
                  }
                  className="px-2.5 py-1 text-[11px] font-semibold border border-sky-700/30 bg-sky-50/70 text-sky-950 rounded-md hover:bg-sky-100 whitespace-nowrap"
                >
                  تسليك وجهين + زخرفي
                </button>
              </div>

              <div className="w-full pt-1 border-t border-slate-200/70">
                {renderMinistryPaletteStrip(true)}
              </div>

              {showTableColorEditor && renderTableColorCustomizer(false)}

              {showMarginEditor && (
                <div className="w-full rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold text-teal-950 whitespace-nowrap">
                      ضبط الهوامش (بالمليمتر):
                    </span>

                    <div className="inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                      <span className="font-semibold">أعلى وأسفل:</span>
                      <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                        <button
                          type="button"
                          aria-label="إنقاص الهامش العلوي والسفلي"
                          onClick={() => {
                            setMarginDraft((p) => ({ ...p, marginY: undefined }));
                            updateMarginValue('marginY', margins.marginY - 1);
                          }}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={4}
                          max={25}
                          step={1}
                          aria-label="الهامش العلوي والسفلي بالمليمتر"
                          value={marginDraft.marginY ?? String(margins.marginY)}
                          onChange={(e) => handleMarginInputChange('marginY', e.target.value)}
                          onBlur={() => commitMarginInput('marginY')}
                          className="w-12 py-1 text-center font-mono-num font-bold bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="زيادة الهامش العلوي والسفلي"
                          onClick={() => {
                            setMarginDraft((p) => ({ ...p, marginY: undefined }));
                            updateMarginValue('marginY', margins.marginY + 1);
                          }}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-500">مم</span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                      <span className="font-semibold">
                        {printOptions.bindingMode === 'standard' ? 'الجانبان المتماثلان:' : 'الجانب الحر:'}
                      </span>
                      <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                        <button
                          type="button"
                          aria-label="إنقاص الهامش الجانبي الحر"
                          onClick={() => {
                            setMarginDraft((p) => ({ ...p, marginFree: undefined }));
                            updateMarginValue('marginFree', margins.marginFree - 1);
                          }}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={4}
                          max={25}
                          step={1}
                          aria-label="الهامش الجانبي الحر بالمليمتر"
                          value={marginDraft.marginFree ?? String(margins.marginFree)}
                          onChange={(e) => handleMarginInputChange('marginFree', e.target.value)}
                          onBlur={() => commitMarginInput('marginFree')}
                          className="w-12 py-1 text-center font-mono-num font-bold bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="زيادة الهامش الجانبي الحر"
                          onClick={() => {
                            setMarginDraft((p) => ({ ...p, marginFree: undefined }));
                            updateMarginValue('marginFree', margins.marginFree + 1);
                          }}
                          className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-500">مم</span>
                    </div>

                    {printOptions.bindingMode !== 'standard' && (
                      <div className="inline-flex items-center gap-1.5 text-slate-700 whitespace-nowrap">
                        <span className="font-semibold">هامش التسليك:</span>
                        <div className="inline-flex items-center rounded-md border border-slate-300 bg-white overflow-hidden">
                          <button
                            type="button"
                            aria-label="إنقاص هامش التسليك"
                            onClick={() => {
                              setMarginDraft((p) => ({ ...p, marginBind: undefined }));
                              updateMarginValue('marginBind', margins.marginBind - 1);
                            }}
                            className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={6}
                            max={35}
                            step={1}
                            aria-label="هامش التسليك بالمليمتر"
                            value={marginDraft.marginBind ?? String(margins.marginBind)}
                            onChange={(e) => handleMarginInputChange('marginBind', e.target.value)}
                            onBlur={() => commitMarginInput('marginBind')}
                            className="w-12 py-1 text-center font-mono-num font-bold bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label="زيادة هامش التسليك"
                            onClick={() => {
                              setMarginDraft((p) => ({ ...p, marginBind: undefined }));
                              updateMarginValue('marginBind', margins.marginBind + 1);
                            }}
                            className="px-2 py-1 text-slate-600 hover:bg-slate-100 font-bold"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-[11px] text-slate-500">مم</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500 hidden sm:inline">
                      ينطبق فورا على المعاينة والطباعة الورقية (A4)
                    </span>
                    <button
                      type="button"
                      onClick={() => applyMarginPreset('official')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-teal-900 bg-white border border-teal-700/30 rounded-md hover:bg-teal-50 whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      استعادة الرسمي (22/10/9)
                    </button>
                  </div>
                </div>
              )}

              {isDuplex && (
                <div className="w-full rounded-lg border border-sky-200 bg-sky-50/60 px-3 py-2 text-[11.5px] leading-relaxed text-sky-950">
                  <strong>الطباعة على الوجهين:</strong> هامش التسليك ({margins.effectiveBind} مم) يمين الصفحات الفردية ويسار الزوجية، ورقم الصفحة
                  في الحافة الخارجية، والغلاف وحده على ورقته وكل فاصل يبدأ على وجه. في نافذة الطباعة اختر:{' '}
                  <strong>الطباعة على الوجهين ← القلب على الحافة الطويلة</strong> · المقياس <strong>100%</strong> · الهوامش{' '}
                  <strong>افتراضية</strong> · تفعيل <strong>رسومات الخلفية</strong>. الأوراق المؤطرة بالبرتقالي تتجاوز صفحة
                  A4 فتُخل بتناوب الوجهين: عالجها قبل الطباعة.
                </div>
              )}
            </div>

            {/* All-Classes / Multi-Level Selector Bar */}
            {printOptions.scope === 'all_classes' && onChangeSelectedAllLevelKeys && (
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-slate-700">
                    <strong>المستويات المضمنة في الدفتر الشامل:</strong>{' '}
                    <span className="font-semibold text-teal-900 tabular-nums">
                      {allBundles.length} مستويات · {totalAllModeClasses} أقسام مسندة
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSelectedAllLevelKeys(getSavedLevelKeys(state.levelKey))
                      }
                      className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      المستويات المحفوظة فقط
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const hiddenSet = new Set(hiddenLevelKeys);
                        onChangeSelectedAllLevelKeys(
                          Object.keys(CURRICULA).filter((k) => !hiddenSet.has(k) || k === state.levelKey)
                        );
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      كل المستويات
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAllLevelsPicker((v) => !v)}
                      className="px-2.5 py-1 text-[11px] font-semibold border border-teal-800/30 bg-teal-50 text-teal-950 rounded-md hover:bg-teal-100 whitespace-nowrap"
                    >
                      {showAllLevelsPicker ? 'إخفاء قائمة المستويات' : 'اختيار المستويات يدوياً'}
                    </button>
                  </div>
                </div>

                {showAllLevelsPicker && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1">
                    {Object.values(CURRICULA)
                      .filter(
                        (lv) =>
                          !hiddenLevelKeys.includes(lv.key) || lv.key === state.levelKey
                      )
                      .map((lv) => {
                      const checked = selectedAllLevelKeys.includes(lv.key);
                      return (
                        <label
                          key={lv.key}
                          className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg border cursor-pointer select-none ${
                            checked
                              ? 'border-teal-700 bg-teal-50/70 text-teal-950 font-semibold'
                              : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-100/70'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAllLevelKey(lv.key)}
                            className="accent-teal-800 w-3.5 h-3.5 shrink-0"
                          />
                          <span className="truncate">{lv.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Expandable Section Filter Panel */}
            {showSectionFilter && (
              <div className="pt-3 border-t border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {PRINT_SECTION_LABELS.map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex items-center gap-2 text-xs text-slate-800 px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={printOptions.sections[key]}
                        onChange={() => toggleSection(key)}
                        className="accent-teal-800 w-3.5 h-3.5 shrink-0"
                      />
                      <span className="truncate font-medium">{label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={showInstitutionHeader}
                        onChange={(e) =>
                          updatePrintOptions({
                            ...printOptions,
                            showInstitutionHeader: e.target.checked,
                          })
                        }
                        className="accent-teal-800 w-3.5 h-3.5 shrink-0"
                      />
                      <span>
                        إظهار الترويسة الرسمية للمؤسسة أعلى الصفحات الداخلية
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={printOptions.showPageNumbers !== false}
                        onChange={(e) =>
                          updatePrintOptions({
                            ...printOptions,
                            showPageNumbers: e.target.checked,
                          })
                        }
                        className="accent-teal-800 w-3.5 h-3.5 shrink-0"
                      />
                      <span>
                        إظهار ترقيم الصفحات الرسمي أسفل الأوراق (صفحة X / Y)
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={printOptions.includeBlankRosters}
                        onChange={(e) =>
                          updatePrintOptions({
                            ...printOptions,
                            includeBlankRosters: e.target.checked,
                          })
                        }
                        className="accent-teal-800 w-3.5 h-3.5 shrink-0"
                      />
                      <span>
                        تضمين لوائح تلاميذ فارغة للطباعة اليدوية (في حالة عدم استيراد لائحة مسار)
                      </span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updatePrintOptions({
                        ...printOptions,
                        sections: { ...DEFAULT_PRINT_SECTIONS },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-teal-900 border border-teal-200 bg-teal-50/70 rounded-md hover:bg-teal-100 whitespace-nowrap"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    تحديد جميع أقسام الدفتر
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
              <span>
                <strong>المعاينة المطابقة للطباعة:</strong>{' '}
                {printOptions.scope === 'all_classes' && allBundles.length > 0
                  ? `الدفتر الشامل لجميع الأقسام (${totalAllModeClasses} أقسام عبر ${allBundles.length} برامج)`
                  : curriculum.level.name}{' '}
                · اللغة:{' '}
                {langMode === 'biof'
                  ? 'خيار فرنسية BIOF'
                  : langMode === 'ar'
                    ? 'العربية'
                    : 'ثنائي AR/FR'}
              </span>
              <span>
                الطباعة نظيفة بحجم A4 بدون رابط المتصفح أسفل الورقة — فعّل «رسومات الخلفية» في نافذة الطباعة.
              </span>
            </div>
          </div>

          {/* Two-Column Preview Workspace: Sticky TOC + Live A4 Pages */}
          <div className="flex flex-col xl:flex-row gap-5 items-start">
            {/* Interactive Table of Contents Sidebar */}
            <aside className="w-full xl:w-64 shrink-0 xl:sticky xl:top-20 bg-white border border-slate-200 rounded-xl p-3.5 max-h-[75vh] overflow-y-auto space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <ListOrdered className="w-4 h-4 text-teal-800 shrink-0" />
                  <span>فهرس صفحات الدفتر</span>
                </div>
                <span className="text-[11px] font-semibold text-teal-900 tabular-nums">
                  {pageIndex.length} ص
                </span>
              </div>

              {groupedPageIndex.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  لا توجد صفحات مفعّلة حالياً.
                </p>
              ) : (
                <div className="space-y-3">
                  {groupedPageIndex.map((grp) => (
                    <div key={grp.group} className="space-y-1">
                      <div className="text-[10.5px] font-bold text-slate-500 px-1.5">
                        {grp.group}
                      </div>
                      {grp.items.map((item) => {
                        const isActive = activeAnchorId === item.anchorId;
                        return (
                          <button
                            key={item.anchorId}
                            type="button"
                            onClick={() => handleJumpToPage(item.anchorId)}
                            className={`w-full flex items-start gap-2 px-2 py-1.5 rounded-lg text-right text-xs transition-colors ${
                              isActive
                                ? 'bg-teal-900 text-white font-semibold'
                                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                            }`}
                          >
                            <span
                              className={`font-mono-num text-[10.5px] shrink-0 mt-0.5 ${
                                isActive ? 'text-amber-300' : 'text-slate-500'
                              }`}
                            >
                              {String(item.pageNumber).padStart(2, '0')}
                            </span>
                            <span className="leading-snug">{item.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </aside>

            {/* Live Official A4 Paper Stream */}
            <div className="flex-1 min-w-0 w-full bg-slate-200/70 border border-slate-300 rounded-xl p-3 sm:p-5 overflow-x-auto">
              {pageIndex.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-800">
                    لم يتم تحديد أي قسم لمعاينته أو طباعته
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      updatePrintOptions({
                        ...printOptions,
                        sections: { ...DEFAULT_PRINT_SECTIONS },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-900 text-white rounded-lg hover:bg-teal-950"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    استعادة جميع أقسام الدفتر
                  </button>
                </div>
              ) : (
                <div
                  className={`${
                    showSpread ? 'a4-spread-scroll' : printOptions.orientation === 'landscape' ? 'max-w-[297mm]' : 'max-w-[215mm]'
                  } mx-auto ${showSpread ? 'a4-spread a4-zoom-spread' : zoomClass}`}
                >
                  <PrintDocument
                    state={state}
                    curriculum={curriculum}
                    langMode={langMode}
                    isPreview={true}
                    options={printOptions}
                    allBundles={allBundles}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Official Print / PDF */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Printer className="w-5 h-5 text-teal-800" />
              <h2 className="text-base font-bold text-slate-900">
                الطباعة الرسمية ومعاينة الدفتر الكامل (A4)
              </h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              يُنتج الدفتر كاملا وجاهزا للمعاينة والطباعة — للأسدس الحالي أو للسنة الدراسية كاملة أو لجميع الأقسام والمستويات — وفق معايير وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل والمذكرة 142-08: صفحة الغلاف بشعارك الشخصي، البطاقة المهنية وجدول الحصص، التوزيع الدوري، التقويم التشخيصي، الدروس والقدرات المنتظرة والحصص المستقلة، بطاقات الفروض، لوائح التلاميذ، السجلات الإدارية، وحصيلة الأسدس.
            </p>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
              {renderMinistryPaletteStrip(false)}
              <p className="text-[11px] text-slate-600">
                {PRINT_HEADER_PALETTES[activeHeaderPalette].description} — تُطبَّق تلقائياً على صفحة الغلاف والترويسات الجارية وعناوين الدروس والجداول وملفات XeLaTeX.
              </p>
            </div>
            {renderTableColorCustomizer(true)}
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-teal-900 text-white rounded-lg hover:bg-teal-950 whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                معاينة الدفتر الكامل ({pageIndex.length} صفحة A4)
              </button>
              <button
                type="button"
                onClick={handlePrintNow}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-teal-800 text-teal-900 bg-teal-50/60 rounded-lg hover:bg-teal-100/70 whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                طباعة الدفتر / حفظ PDF مباشرة
              </button>
              <span className="text-xs text-slate-500">
                اختر «حفظ بصيغة PDF» وحجم الورق A4 مع تفعيل «رسومات الخلفية».
              </span>
            </div>
          </div>

      {/* XeLaTeX Official Export */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FileCode2 className="w-5 h-5 text-sky-800" />
          <h2 className="text-base font-bold text-slate-900">
            النسخة الرسمية بـ XeLaTeX (لجميع المستويات والأسدسين)
          </h2>
        </div>
        <p className="text-sm text-slate-600">
          يولّد ملف <span className="ltr-inline font-mono text-xs">.tex</span> كاملاً ومستقلاً قابلاً للترجمة الفورية عبر <span className="ltr-inline font-mono text-xs">XeLaTeX</span> (في Overleaf أو TeXstudio أو TeX Live)، مع دعم حزم التنسيق العربية المتقدمة (<span className="ltr-inline font-mono text-xs">ArabXeTeX / ArabTeX</span> و<span className="ltr-inline font-mono text-xs">Polyglossia</span> و<span className="ltr-inline font-mono text-xs">Babel RTL</span>)، خريطة ألوان ترويسات وزارة التربية الوطنية، جداول <span className="ltr-inline font-mono text-xs">booktabs</span>/<span className="ltr-inline font-mono text-xs">tabularray</span>، ومبيانات <span className="ltr-inline font-mono text-xs">pgfplots</span>.
        </p>

        {/* Advanced XeLaTeX Packages & Table Templates */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="font-bold text-slate-800">
              خيارات حزم التنسيق العربية المتقدمة، الهوية اللونية، الخطوط والجداول (XeLaTeX)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-arabic-engine" className="font-semibold text-slate-700 whitespace-nowrap">
                  حزمة العربية:
                </label>
                <select
                  id="tex-arabic-engine"
                  value={texArabicEngine}
                  onChange={(e) => setTexArabicEngine(e.target.value as TexArabicEngine)}
                  className="border border-teal-700/40 rounded-md px-2 py-1 bg-white text-teal-950 font-semibold"
                >
                  <option value="arabxetex_polyglossia">ArabXeTeX (ArabTeX) + Polyglossia (موصى به)</option>
                  <option value="polyglossia_bidi">Polyglossia + Bidi القياسي</option>
                  <option value="babel_rtl">Babel RTL الحديث لـ XeLaTeX</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-arabic-numerals" className="font-semibold text-slate-700 whitespace-nowrap">
                  الأرقام:
                </label>
                <select
                  id="tex-arabic-numerals"
                  value={texArabicNumerals}
                  onChange={(e) => setTexArabicNumerals(e.target.value as TexArabicNumerals)}
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium"
                >
                  <option value="maghrib">مغربية رسمية (0–9)</option>
                  <option value="mashriq">مشرقية (٠–٩)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-header-palette" className="font-semibold text-slate-700 whitespace-nowrap">
                  خريطة ألوان الوزارة:
                </label>
                <select
                  id="tex-header-palette"
                  value={activeHeaderPalette}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      colorTheme: 'official',
                      headerPalette: e.target.value as PrintHeaderPalette,
                    })
                  }
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium"
                >
                  {PRINT_HEADER_PALETTE_LIST.map((pal) => (
                    <option key={pal.id} value={pal.id}>
                      {pal.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-table-style" className="font-semibold text-slate-700 whitespace-nowrap">
                  الجداول:
                </label>
                <select
                  id="tex-table-style"
                  value={texTableStyle}
                  onChange={(e) => setTexTableStyle(e.target.value as TexTableStyle)}
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium"
                >
                  <option value="editorial_booktabs">booktabs احترافي (متوافق 100%)</option>
                  <option value="tabularray_modern">tabularray حديث (TeX Live 2022+)</option>
                  <option value="classic_grid">شبكة إدارية تقليدية</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-font-preset" className="font-semibold text-slate-700 whitespace-nowrap">
                  الخط:
                </label>
                <select
                  id="tex-font-preset"
                  value={texFontPreset}
                  onChange={(e) => setTexFontPreset(e.target.value as TexFontPreset)}
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium"
                >
                  <option value="amiri_ibm">Amiri + عناوين IBM Plex (افتراضي)</option>
                  <option value="noto_naskh">Noto Naskh + عناوين Cairo</option>
                  <option value="ibm_plex">IBM Plex Sans Arabic (كامل)</option>
                  <option value="cairo">Cairo هندسي (كامل)</option>
                  <option value="traditional">Traditional Arabic (تقليدي)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-font-size" className="font-semibold text-slate-700 whitespace-nowrap">
                  الحجم:
                </label>
                <select
                  id="tex-font-size"
                  value={texFontSizePt}
                  onChange={(e) => setTexFontSizePt(Number(e.target.value) as TexFontSizePt)}
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium ltr-inline"
                >
                  <option value={10}>10pt (قياسي)</option>
                  <option value={11}>11pt (متوسط مريح)</option>
                  <option value={12}>12pt (كبير واضح)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-page-frame" className="font-semibold text-slate-700 whitespace-nowrap">
                  الإطار:
                </label>
                <select
                  id="tex-page-frame"
                  value={printOptions.pageFrame ?? 'double'}
                  onChange={(e) =>
                    updatePrintOptions({
                      ...printOptions,
                      pageFrame: e.target.value as PrintPageFrame,
                    })
                  }
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium"
                >
                  <option value="double">مزدوج رسمي (هوية الوزارة)</option>
                  <option value="moroccan">مغربي مزخرف بالزوايا</option>
                  <option value="academic">أكاديمي ثلاثي الخطوط</option>
                  <option value="single">بسيط نظيف</option>
                  <option value="none">بدون إطار</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="tex-ar-scale" className="font-semibold text-slate-700 whitespace-nowrap">
                  مقياس العربي:
                </label>
                <select
                  id="tex-ar-scale"
                  value={texArabicScale}
                  onChange={(e) => setTexArabicScale(Number(e.target.value))}
                  className="border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-800 font-medium ltr-inline"
                >
                  <option value={1.04}>1.04x (مدمج)</option>
                  <option value={1.08}>1.08x (متوازن)</option>
                  <option value={1.15}>1.15x (أكبر)</option>
                  <option value={1.22}>1.22x (كبير جداً)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-slate-200/80">
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texEnableHarfBuzz}
                onChange={(e) => setTexEnableHarfBuzz(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>تشكيل وربط خطي عربي متقدم (HarfBuzz OpenType)</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texIncludeCharts}
                onChange={(e) => setTexIncludeCharts(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>مبيانات pgfplots وأشرطة التقدم (DS والحصيلة)</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texIncludeEditorialPolish}
                onChange={(e) => setTexIncludeEditorialPolish(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>بطاقات KPI، قدرات الدروس والزخرفة المغربية</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texIncludeThumbTabs}
                onChange={(e) => setTexIncludeThumbTabs(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>ألسنة الفهرسة الجانبية الملوّنة (Thumb Tabs)</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texIncludePrintedToc}
                onChange={(e) => setTexIncludePrintedToc(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>فهرس محتويات مطبوع تلقائي (titletoc)</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texEnablePdfAttachments}
                onChange={(e) => setTexEnablePdfAttachments(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>إدراج تلقائي لأوراق الفروض PDF (pdfpages)</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texRectoSectionStarts}
                onChange={(e) => setTexRectoSectionStarts(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>بدء الأقسام على وجه فردي (الطباعة على الوجهين)</span>
            </label>
          </div>
        </div>

        {state.config.classes.length > 2 && (
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-700">
                اختر القسمين المراد تضمينهما في عمودي قالب LaTeX:
              </span>
              <select
                value={latexClassA}
                onChange={(e) => setLatexClassA(e.target.value)}
                className="ltr-inline border border-slate-300 rounded px-2 py-1 bg-white"
              >
                {state.config.classes.map((k) => (
                  <option key={k.id} value={k.id}>
                    العمود A: {k.nom}
                  </option>
                ))}
              </select>
              <select
                value={latexClassB}
                onChange={(e) => setLatexClassB(e.target.value)}
                className="ltr-inline border border-slate-300 rounded px-2 py-1 bg-white"
              >
                <option value="">بدون عمود ثانٍ</option>
                {state.config.classes.map((k) => (
                  <option key={k.id} value={k.id} disabled={k.id === latexClassA}>
                    العمود B: {k.nom}
                  </option>
                ))}
              </select>
            </div>
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-600">
                لديك {state.config.classes.length} أقسام مسندة ({classPairs.length} ثنائيات) — يمكنك تصدير جميع الأقسام دفعة واحدة:
              </span>
              <button
                type="button"
                onClick={handleExportAllLatexPairs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-900 text-white rounded-md font-semibold hover:bg-teal-950 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                تصدير ملفات مدمجة لجميع الأقسام ({classPairs.length})
              </button>
            </div>
          </div>
        )}

        {/* Full Official Moroccan Mathematics LaTeX Package (.zip) */}
        <div className="p-4 bg-teal-50/60 border border-teal-200 rounded-xl space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-teal-800 shrink-0" />
              <span className="font-bold text-teal-950 text-sm">
                تصدير حزمة LaTeX الاحترافية الكاملة (.zip) — متوافقة مع Overleaf و XeLaTeX
              </span>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-white border border-teal-200 rounded-lg">
              <button
                type="button"
                onClick={() => setTexPackageScope('current_level')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  texPackageScope === 'current_level'
                    ? 'bg-teal-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                المستوى الحالي ({state.config.classes.length} أقسام)
              </button>
              {allBundles.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTexPackageScope('all_levels')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                    texPackageScope === 'all_levels'
                      ? 'bg-teal-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  جميع المستويات ({allBundles.length} مستويات · {totalAllModeClasses} أقسام)
                </button>
              )}
            </div>
          </div>

          <p className="text-slate-700 leading-relaxed">
            تجمع الحزمة دفتر النصوص كاملاً في بنية مشروع LaTeX احترافية جاهزة للرفع مباشرة إلى Overleaf أو التجميع المحلي عبر{' '}
            <span className="ltr-inline font-mono text-[11px]">latexmk -xelatex</span>: ملف{' '}
            <span className="ltr-inline font-mono text-[11px]">main.tex</span> الجامع، حزمة التنسيق المغربية{' '}
            <span className="ltr-inline font-mono text-[11px]">preamble_maroc_maths.sty</span> (مع اختصارات الرياضيات المغربية والإطار المختار)، ملفات البيانات والمقاطع المفصولة، شعار المؤسسة، وإعداد{' '}
            <span className="ltr-inline font-mono text-[11px]">latexmkrc</span> + دليل التجميع <span className="ltr-inline font-mono text-[11px]">README.md</span>.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
            <label className="flex items-center gap-1.5 text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texPkgIncludeExams}
                onChange={(e) => setTexPkgIncludeExams(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>تضمين صفحات الفروض المستوردة (annexes/sujets_devoirs)</span>
            </label>
            <label className="flex items-center gap-1.5 text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texPkgIncludeLessonPreps}
                onChange={(e) => setTexPkgIncludeLessonPreps(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>تضمين جذاذات الدروس الرسمية (annexes/fiches_pedagogiques)</span>
            </label>
            <label className="flex items-center gap-1.5 text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={texPkgIncludeStandalone}
                onChange={(e) => setTexPkgIncludeStandalone(e.target.checked)}
                className="accent-teal-800 w-3.5 h-3.5 shrink-0"
              />
              <span>تضمين نسخ مستقلة لكل ثنائية أقسام (standalone/)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadCompleteStandaloneTex}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-teal-900 text-white rounded-lg hover:bg-teal-950 shadow-xs"
            >
              <FileCode2 className="w-4 h-4" />
              تنزيل ملف .tex كامل قابل للترجمة الفورية (XeLaTeX)
            </button>
            <button
              type="button"
              onClick={handleDownloadFullLatexPackageZip}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border border-teal-700 text-teal-950 bg-white rounded-lg hover:bg-teal-50"
            >
              <Package className="w-4 h-4 text-teal-800" />
              تنزيل الحزمة الاحترافية الكاملة (.zip)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              triggerDownload(
                'donnees_cahier.tex',
                buildTexData(state, curriculum, selectedIds)
              );
              onToast('تم تنزيل ملف البيانات donnees_cahier.tex');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-sky-800 text-white rounded-lg hover:bg-sky-900"
          >
            <Download className="w-4 h-4" />
            تنزيل ملف البيانات donnees_cahier.tex
          </button>

          <button
            type="button"
            onClick={() => {
              triggerDownload(
                `${curriculum.level.file}.tex`,
                buildTexTemplate(state, curriculum, selectedIds, false, texLayoutOptions)
              );
              onToast(`تم تنزيل القالب ${curriculum.level.file}.tex`);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            تنزيل القالب {curriculum.level.file}.tex
          </button>

          <button
            type="button"
            onClick={() => {
              triggerDownload(
                `${curriculum.level.file}_complet.tex`,
                buildStandalonePairTex(state, curriculum, selectedIds, texLayoutOptions)
              );
              onToast('تم تنزيل ملف LaTeX المدمج الجاهز للتجميع الفوري');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-sky-300 text-sky-900 bg-sky-50 rounded-lg hover:bg-sky-100"
          >
            <FileCode2 className="w-4 h-4" />
            ملف موحد للثنائية المختارة (.tex)
          </button>

          <button
            type="button"
            onClick={() => setShowTexCodeModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50"
          >
            <Eye className="w-4 h-4 text-sky-800" />
            معاينة ونسخ كود XeLaTeX
          </button>
        </div>
      </div>

      <BackupRestoreSection
        state={state}
        curriculum={curriculum}
        hiddenLevelKeys={hiddenLevelKeys}
        onReplaceState={onReplaceState}
        onDeleteLevels={onDeleteLevels}
        onToast={onToast}
      />
        </>
      )}

      {/* Full XeLaTeX Source Preview Modal */}
      {showTexCodeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="معاينة الشيفرة الكاملة لـ XeLaTeX"
          onClick={() => setShowTexCodeModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900">
                  معاينة الشيفرة الكاملة لـ XeLaTeX (
                  {texPreviewTarget === 'complete'
                    ? `${curriculum.level.file}_integral.tex`
                    : `${curriculum.level.file}_complet.tex`}
                  )
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ملف واحد مستقل قابل للترجمة الفورية عبر XeLaTeX ·{' '}
                  {texArabicEngine === 'arabxetex_polyglossia'
                    ? 'ArabXeTeX (ArabTeX) + Polyglossia'
                    : texArabicEngine === 'babel_rtl'
                      ? 'Babel RTL'
                      : 'Polyglossia + Bidi'}{' '}
                  · {PRINT_HEADER_PALETTES[activeHeaderPalette].shortLabel}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-0.5 p-0.5 bg-white border border-slate-300 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => setTexPreviewTarget('complete')}
                    className={`px-2 py-1 rounded font-semibold whitespace-nowrap ${
                      texPreviewTarget === 'complete'
                        ? 'bg-teal-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    الملف الشامل
                  </button>
                  <button
                    type="button"
                    onClick={() => setTexPreviewTarget('pair')}
                    className={`px-2 py-1 rounded font-semibold whitespace-nowrap ${
                      texPreviewTarget === 'pair'
                        ? 'bg-teal-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    الثنائية المختارة
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleCopyFullTex}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  نسخ الكود
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const name =
                      texPreviewTarget === 'complete'
                        ? `${curriculum.level.file}_integral_${isoDate(new Date())}.tex`
                        : `${curriculum.level.file}_complet.tex`;
                    triggerDownload(name, standaloneTexPreview);
                    onToast('تم تنزيل ملف XeLaTeX الكامل الجاهز للترجمة الفورية');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-900 text-white hover:bg-teal-950 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  تنزيل .tex
                </button>
                <button
                  type="button"
                  onClick={() => setShowTexCodeModal(false)}
                  aria-label="إغلاق"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-950">
              <pre
                dir="ltr"
                className="text-left text-xs leading-relaxed text-slate-100 font-mono whitespace-pre-wrap select-all"
              >
                {standaloneTexPreview}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Quick Institutional Setup Modal (Lycée, Academy, Delegation) */}
      {showQuickSetupModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="التعديل السريع لمعطيات المؤسسة والأكاديمية والمديرية"
          onClick={() => setShowQuickSetupModal(false)}
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <Building2 className="w-4 h-4 text-teal-800 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">
                    التعديل السريع لمعطيات المؤسسة والأكاديمية والمديرية
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    تُحدَّث صفحة الغلاف وترويسات جميع صفحات المعاينة والطباعة فوراً
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickSetupModal(false)}
                aria-label="إغلاق"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickSetup} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    اسم المؤسسة (بالعربية)
                  </label>
                  <input
                    type="text"
                    value={quickForm.lycee}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, lycee: e.target.value }))
                    }
                    placeholder="الثانوية التأهيلية..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    اسم المؤسسة (بالفرنسية)
                  </label>
                  <input
                    type="text"
                    value={quickForm.lyceeFR}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, lyceeFR: e.target.value }))
                    }
                    placeholder="Lycée Qualifiant..."
                    className="w-full ltr-inline border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    الأكاديمية الجهوية للتربية والتكوين
                  </label>
                  <input
                    type="text"
                    value={quickForm.academie}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, academie: e.target.value }))
                    }
                    placeholder="جهة طنجة - تطوان - الحسيمة"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    المديرية الإقليمية (بالعربية)
                  </label>
                  <input
                    type="text"
                    value={quickForm.direction}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, direction: e.target.value }))
                    }
                    placeholder="المديرية الإقليمية : ..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    المديرية الإقليمية (بالفرنسية)
                  </label>
                  <input
                    type="text"
                    value={quickForm.directionFR}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, directionFR: e.target.value }))
                    }
                    placeholder="Direction Provinciale : ..."
                    className="w-full ltr-inline border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    الأستاذ(ة) (بالعربية)
                  </label>
                  <input
                    type="text"
                    value={quickForm.prof}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, prof: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    الأستاذ(ة) (بالفرنسية)
                  </label>
                  <input
                    type="text"
                    value={quickForm.profFR}
                    onChange={(e) =>
                      setQuickForm((prev) => ({ ...prev, profFR: e.target.value }))
                    }
                    className="w-full ltr-inline border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                  />
                </div>
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      الموسم الدراسي
                    </label>
                    <input
                      type="text"
                      value={quickForm.annee}
                      onChange={(e) =>
                        setQuickForm((prev) => ({ ...prev, annee: e.target.value }))
                      }
                      className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      شعار المؤسسة / الأستاذ (للغلاف والوثائق)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {resolveInstitutionLogo(quickForm.customLogo) && (
                        <img
                          src={resolveInstitutionLogo(quickForm.customLogo)!}
                          alt="معاينة الشعار"
                          className="w-9 h-9 object-contain border border-slate-200 rounded p-0.5 bg-slate-50 shrink-0"
                        />
                      )}
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5 text-teal-800" />
                        رفع شعار
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handleLogoFileChange}
                          className="hidden"
                        />
                      </label>
                      {quickForm.customLogo && (
                        <button
                          type="button"
                          onClick={() => setQuickForm((prev) => ({ ...prev, customLogo: '' }))}
                          className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 whitespace-nowrap"
                        >
                          الافتراضي
                        </button>
                      )}
                      {quickForm.customLogo !== 'NONE' && (
                        <button
                          type="button"
                          onClick={() => setQuickForm((prev) => ({ ...prev, customLogo: 'NONE' }))}
                          className="px-2 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 whitespace-nowrap"
                        >
                          بدون شعار
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2 border-t border-slate-100 text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={quickForm.applyToAllLevels}
                  onChange={(e) =>
                    setQuickForm((prev) => ({
                      ...prev,
                      applyToAllLevels: e.target.checked,
                    }))
                  }
                  className="accent-teal-800 w-3.5 h-3.5 shrink-0"
                />
                <span>
                  تعميم هذه المعطيات تلقائياً على جميع المستويات والأقسام المحفوظة
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowQuickSetupModal(false)}
                  className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-teal-900 text-white hover:bg-teal-950 whitespace-nowrap"
                >
                  حفظ وتحديث المعاينة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
