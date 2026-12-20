import appIcon from '../assets/app-icon.png';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { getEventName, type BuiltCurriculum, levelPeriodLabel, semesterLabel } from '../data/curricula';
import type { FreeSessionEntry, IndexedItem, LangMode, SemesterState, StudentRecord } from '../types';
import {
  BIN_LABELS,
  computeClassCCAverage,
  computeEvalAbsenceSummary,
  computeEvalStats,
  computeProgress,
  computeStudentCCAverage,
  DAYS_AR,
  formatDateFR,
  freeSessionDetail,
  formatHoursLabel,
  formatSessionDurationAR,
  getChapterFreeSessions,
  getLogEntry,
  getLoggedItemHours,
  getSessionDisplayHours,
  getSharedEvalMeta,
  isItemCompleted,
  sortHolidaysByDate,
  weekRangeLabel,
} from '../utils/schedule';
import { MathText } from './MathText';
import { isSafeImageSrc } from '../utils/sanitize';
import { computeClassRemediationImpact } from '../utils/remediationImpact';

/** semester: المستوى الحالي (الدفتر السنوي)؛ all_classes: كل المستويات المختارة */
export type PrintScope = 'semester' | 'all_classes';

export type PrintBindingMode = 'rtl_single' | 'rtl_duplex' | 'ltr_single' | 'standard';

export type PrintOrientation = 'portrait' | 'landscape';

export type PrintColorTheme = 'official' | 'ink_saver';

/** خريطة ألوان ترويسات الطباعة الرسمية المتوافقة مع الهوية البصرية لوزارة التربية الوطنية */
export type PrintHeaderPalette =
  | 'men_official'
  | 'men_emerald'
  | 'men_aref_blue'
  | 'men_royal_burgundy'
  | 'men_diplomatic_slate';

export interface PrintHeaderPaletteSpec {
  id: PrintHeaderPalette;
  label: string;
  shortLabel: string;
  description: string;
  primary: string;
  accent: string;
  soft: string;
  textDark: string;
  rgbPrimary: [number, number, number];
  rgbSecondary: [number, number, number];
  rgbAccent: [number, number, number];
  rgbSoft: [number, number, number];
  rgbRowAlt: [number, number, number];
  rgbLine: [number, number, number];
}

export const PRINT_HEADER_PALETTES: Record<PrintHeaderPalette, PrintHeaderPaletteSpec> = {
  men_official: {
    id: 'men_official',
    label: 'الهوية البصرية للوزارة (أخضر ملكي وأحمر مغربي)',
    shortLabel: 'هوية الوزارة (أخضر/أحمر)',
    description: 'الأخضر الملكي الرسمي (#006233) مع شريط الأحمر المغربي (#C1272D) والذهبي المؤسساتي',
    primary: '#006233',
    accent: '#C1272D',
    soft: '#ECFDF5',
    textDark: '#064E3B',
    rgbPrimary: [0, 98, 51],
    rgbSecondary: [193, 39, 45],
    rgbAccent: [200, 157, 60],
    rgbSoft: [236, 253, 245],
    rgbRowAlt: [246, 252, 249],
    rgbLine: [172, 198, 185],
  },
  men_emerald: {
    id: 'men_emerald',
    label: 'الأخضر الزمردي والذهبي (الكلاسيكي)',
    shortLabel: 'زمردي وذهبي',
    description: 'الأخضر الزمردي التربوي (#134E4A) مع خط الإبراز الذهبي (#D97706)',
    primary: '#134E4A',
    accent: '#D97706',
    soft: '#F0FDFA',
    textDark: '#042F2E',
    rgbPrimary: [13, 92, 87],
    rgbSecondary: [2, 119, 189],
    rgbAccent: [194, 106, 6],
    rgbSoft: [236, 248, 246],
    rgbRowAlt: [246, 250, 250],
    rgbLine: [176, 194, 204],
  },
  men_aref_blue: {
    id: 'men_aref_blue',
    label: 'الأزرق المؤسساتي والذهبي (الأكاديميات AREF)',
    shortLabel: 'أزرق أكاديمي وذهبي',
    description: 'الأزرق المؤسساتي العميق (#0F3D5E) المعتمد بالأكاديميات الجهوية مع الذهبي (#C89D3C)',
    primary: '#0F3D5E',
    accent: '#C89D3C',
    soft: '#F0F9FF',
    textDark: '#0C2D48',
    rgbPrimary: [15, 61, 94],
    rgbSecondary: [29, 98, 148],
    rgbAccent: [200, 157, 60],
    rgbSoft: [240, 249, 255],
    rgbRowAlt: [247, 251, 254],
    rgbLine: [174, 196, 214],
  },
  men_royal_burgundy: {
    id: 'men_royal_burgundy',
    label: 'العنابي الملكي والذهبي (المذكرات الرسمية)',
    shortLabel: 'عنابي ملكي وذهبي',
    description: 'الأحمر العنابي الرسمي (#7F1D1D) للمذكرات والتقارير التفتيشية مع الذهبي (#C89D3C)',
    primary: '#7F1D1D',
    accent: '#C89D3C',
    soft: '#FEF2F2',
    textDark: '#450A0A',
    rgbPrimary: [127, 29, 29],
    rgbSecondary: [153, 27, 27],
    rgbAccent: [200, 157, 60],
    rgbSoft: [254, 242, 242],
    rgbRowAlt: [253, 248, 248],
    rgbLine: [212, 180, 180],
  },
  men_diplomatic_slate: {
    id: 'men_diplomatic_slate',
    label: 'الأردوازي الرسمي والأخضر الملكي',
    shortLabel: 'أردوازي وأخضر ملكي',
    description: 'الرمادي الدبلوماسي الداكن (#1E293B) مع لمسة الأخضر الملكي (#006233)',
    primary: '#1E293B',
    accent: '#006233',
    soft: '#F8FAFC',
    textDark: '#0F172A',
    rgbPrimary: [30, 41, 59],
    rgbSecondary: [0, 98, 51],
    rgbAccent: [0, 118, 62],
    rgbSoft: [241, 245, 249],
    rgbRowAlt: [248, 250, 252],
    rgbLine: [176, 188, 200],
  },
};

export const PRINT_HEADER_PALETTE_LIST: PrintHeaderPaletteSpec[] = [
  PRINT_HEADER_PALETTES.men_official,
  PRINT_HEADER_PALETTES.men_emerald,
  PRINT_HEADER_PALETTES.men_aref_blue,
  PRINT_HEADER_PALETTES.men_royal_burgundy,
  PRINT_HEADER_PALETTES.men_diplomatic_slate,
];

export type PrintDensity = 'normal' | 'compact';

/** إطار الصفحة المطبوعة (يطابق إطار تصدير LaTeX) */
export type PrintPageFrame = 'none' | 'single' | 'double' | 'academic' | 'moroccan';

/** عائلة الخط للمطبوع والمعاينة A4 */
export type PrintFontFamily = 'amiri' | 'ibm_plex';

/** حجم الكتابة في المطبوع والمعاينة A4 */
export type PrintFontScale = 'sm' | 'md' | 'lg' | 'xl';

/** قالب تنسيق الجداول المطبوعة A4 */
export type PrintTableStyle = 'editorial' | 'booktabs' | 'classic_grid';

/** لون ترويسة الجداول المطبوعة (مواءمة المذكرة الرسمية 142-08 ومعايير الاستنساخ) */
export type PrintTableHeaderTone =
  | 'palette_solid'
  | 'memo_tinted'
  | 'memo_gray'
  | 'memo_white'
  | 'custom';

/** تظليل الصفوف المتناوبة في جداول الطباعة */
export type PrintTableZebraTone =
  | 'soft_slate'
  | 'palette_tint'
  | 'warm_ivory'
  | 'none';

/** لون حدود وشبكة الجداول المطبوعة */
export type PrintTableBorderTone =
  | 'slate_standard'
  | 'memo_black'
  | 'palette_matched'
  | 'soft_gray'
  | 'custom';

/** نمط تلوين صفوف المجاميع والمحاور الفرعية داخل الجداول */
export type PrintTableAccentStyle =
  | 'subtle'
  | 'memo_high_contrast'
  | 'monochrome_clean';

export interface PrintTableMemoPreset {
  id: string;
  label: string;
  description: string;
  tableHeaderTone: PrintTableHeaderTone;
  tableZebraTone: PrintTableZebraTone;
  tableBorderTone: PrintTableBorderTone;
  tableAccentStyle: PrintTableAccentStyle;
  tableStyle?: PrintTableStyle;
}

export const PRINT_TABLE_MEMO_PRESETS: PrintTableMemoPreset[] = [
  {
    id: 'memo_142_official',
    label: 'معيار المذكرة 142-08 (تظليل رسمي + حدود سوداء)',
    description: 'ترويسة مظللة هادئة بلون الهوية مع حدود سوداء واضحة وتمييز بارز لصفوف المجاميع',
    tableHeaderTone: 'memo_tinted',
    tableZebraTone: 'palette_tint',
    tableBorderTone: 'memo_black',
    tableAccentStyle: 'memo_high_contrast',
  },
  {
    id: 'ministry_full_color',
    label: 'الهوية الوزارية الكاملة (ملوّن متكامل)',
    description: 'ترويسة داكنة بلون الهوية الرسمي وتناوب ناعم وحدود متناسقة مع ألوان الوزارة',
    tableHeaderTone: 'palette_solid',
    tableZebraTone: 'palette_tint',
    tableBorderTone: 'palette_matched',
    tableAccentStyle: 'subtle',
  },
  {
    id: 'admin_photocopy',
    label: 'محضر إداري للاستنساخ (رمادي/أسود)',
    description: 'ترويسة رمادية إدارية بلا تظليل صفوف مع حدود سوداء حادة للاستنساخ والتصوير',
    tableHeaderTone: 'memo_gray',
    tableZebraTone: 'none',
    tableBorderTone: 'memo_black',
    tableAccentStyle: 'monochrome_clean',
    tableStyle: 'classic_grid',
  },
  {
    id: 'memo_minimal_white',
    label: 'نموذج أبيض صريح بحد مزدوج',
    description: 'ترويسة بيضاء صافية بحد سفلي مزدوج دون استهلاك حبر الخلفيات (وضوح استنساخ فائق)',
    tableHeaderTone: 'memo_white',
    tableZebraTone: 'none',
    tableBorderTone: 'memo_black',
    tableAccentStyle: 'monochrome_clean',
  },
];

export const PRINT_OFFICIAL_TABLE_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#006233', label: 'أخضر ملكي (الوزارة)' },
  { hex: '#134e4a', label: 'أخضر زمردي' },
  { hex: '#0f3d5e', label: 'أزرق الأكاديميات AREF' },
  { hex: '#7f1d1d', label: 'عنابي المذكرات الرسمية' },
  { hex: '#1e293b', label: 'أردوازي دبلوماسي' },
  { hex: '#374151', label: 'رمادي إداري داكن' },
  { hex: '#dbeafe', label: 'أزرق فاتح للاستنساخ' },
  { hex: '#e2e8f0', label: 'رمادي محضر رسمي' },
];

export function sanitizePrintHexColor(hex: string | undefined, fallback: string): string {
  if (!hex || typeof hex !== 'string') return fallback;
  const trimmed = hex.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toLowerCase() : fallback;
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = sanitizePrintHexColor(hex, '#006233').slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function getContrastingTextColor(hex: string): '#ffffff' | '#0f172a' {
  const [r, g, b] = hexToRgbTuple(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.36 ? '#0f172a' : '#ffffff';
}

export function mixHexWithWhite(hex: string, whiteRatio: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  const mix = (c: number) => Math.round(c * (1 - whiteRatio) + 255 * whiteRatio);
  return `#${[mix(r), mix(g), mix(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function buildPrintTableCustomColorCss(options: PrintOptions): string {
  const headHex = sanitizePrintHexColor(options.tableHeaderCustomColor, '#006233');
  const headText = getContrastingTextColor(headHex);
  const headSoft = mixHexWithWhite(headHex, 0.88);
  const headSoftAlt = mixHexWithWhite(headHex, 0.94);
  const headDivider =
    headText === '#ffffff' ? 'rgba(255, 255, 255, 0.34)' : 'rgba(15, 23, 42, 0.28)';
  const borderHex = sanitizePrintHexColor(options.tableBorderCustomColor, '#0f172a');
  const borderSoft = mixHexWithWhite(borderHex, 0.42);
  return `
:is(.a4-preview-sheet, #print-area) {
  --print-custom-th-bg: ${headHex};
  --print-custom-th-text: ${headText};
  --print-custom-th-divider: ${headDivider};
  --print-custom-th-soft: ${headSoft};
  --print-custom-th-soft-alt: ${headSoftAlt};
  --print-custom-border: ${borderHex};
  --print-custom-border-soft: ${borderSoft};
}
`;
}

/** نمط هوامش الصفحة (رسمي / ضيق / واسع / مخصص بالمليمتر) */
export type PrintMarginPreset = 'official' | 'narrow' | 'wide' | 'custom';

export const PRINT_MARGIN_PRESETS: Record<
  Exclude<PrintMarginPreset, 'custom'>,
  { label: string; marginY: number; marginFree: number; marginBind: number }
> = {
  official: { label: 'رسمية قياسية (22/10/9 مم)', marginY: 9, marginFree: 10, marginBind: 22 },
  narrow: { label: 'ضيقة موفرة (16/7/6 مم)', marginY: 6, marginFree: 7, marginBind: 16 },
  wide: { label: 'واسعة مريحة (25/14/13 مم)', marginY: 13, marginFree: 14, marginBind: 25 },
};

const DEFAULT_APP_LOGO: string = appIcon;

export function resolveInstitutionLogo(customLogo?: string): string | null {
  if (customLogo === 'NONE') return null;
  // صورة مضمَّنة فقط: لا رابط خارجي يُحمَّل عند فتح الدفتر أو طباعته
  if (isSafeImageSrc(customLogo)) return customLogo;
  return DEFAULT_APP_LOGO;
}

export interface PrintSectionsConfig {
  cover: boolean;
  toc: boolean;
  profile: boolean;
  dividers: boolean;
  studentDirectory: boolean;
  pacing: boolean;
  diagnostic: boolean;
  lessons: boolean;
  evals: boolean;
  evalPapers: boolean;
  rosters: boolean;
  admin: boolean;
  bilan: boolean;
}

export interface PrintOptions {
  scope: PrintScope;
  /** تصفية الطباعة على قسم منفرد واحد ('ALL' لجميع أقسام المستوى، أو معرّف القسم لطباعة دفتر قسم مستقل للنظارة) */
  classFilterId?: string;
  bindingMode: PrintBindingMode;
  orientation: PrintOrientation;
  colorTheme: PrintColorTheme;
  /** خريطة ألوان الترويسات الرسمية المتوافقة مع الهوية البصرية لوزارة التربية الوطنية */
  headerPalette?: PrintHeaderPalette;
  density: PrintDensity;
  sections: PrintSectionsConfig;
  includeBlankRosters: boolean;
  showPageNumbers?: boolean;
  /** إظهار الترويسة الرسمية للمؤسسة أعلى الصفحات الداخلية */
  showInstitutionHeader?: boolean;
  /** نمط الهوامش أو التخصيص اليدوي */
  marginPreset?: PrintMarginPreset;
  /** الهامش العلوي والسفلي بالمليمتر (4 إلى 25) */
  marginY?: number;
  /** الهامش الجانبي الحر بالمليمتر (4 إلى 25) */
  marginFree?: number;
  /** هامش التسليك/التجليد بالمليمتر (6 إلى 35) */
  marginBind?: number;
  /** إطار الصفحات (الافتراضي: مزدوج) */
  pageFrame?: PrintPageFrame;
  /** عائلة الخط للمطبوع (الافتراضي: أميري) */
  fontFamily?: PrintFontFamily;
  /** حجم الكتابة في المطبوع (الافتراضي: متوسط) */
  fontScale?: PrintFontScale;
  /** قالب تنسيق الجداول في المطبوع A4 */
  tableStyle?: PrintTableStyle;
  /** لون ترويسة الجداول المطبوعة */
  tableHeaderTone?: PrintTableHeaderTone;
  /** لون مخصص لترويسة الجداول (Hex مثل #006233 عند اختيار custom) */
  tableHeaderCustomColor?: string;
  /** تظليل الصفوف المتناوبة في الجداول */
  tableZebraTone?: PrintTableZebraTone;
  /** لون حدود وشبكة الجداول */
  tableBorderTone?: PrintTableBorderTone;
  /** لون مخصص لحدود الجداول (Hex مثل #0f172a عند اختيار custom) */
  tableBorderCustomColor?: string;
  /** نمط إبراز صفوف المجاميع والمحاور الفرعية */
  tableAccentStyle?: PrintTableAccentStyle;
}

export const DEFAULT_PRINT_SECTIONS: PrintSectionsConfig = {
  cover: true,
  toc: true,
  profile: true,
  dividers: true,
  studentDirectory: true,
  pacing: true,
  diagnostic: true,
  lessons: true,
  evals: true,
  evalPapers: true,
  rosters: true,
  admin: true,
  bilan: true,
};

export const DEFAULT_PRINT_OPTIONS: PrintOptions = {
  scope: 'semester',
  classFilterId: 'ALL',
  bindingMode: 'rtl_single',
  orientation: 'portrait',
  colorTheme: 'official',
  headerPalette: 'men_official',
  density: 'normal',
  sections: DEFAULT_PRINT_SECTIONS,
  includeBlankRosters: false,
  showPageNumbers: true,
  showInstitutionHeader: true,
  marginPreset: 'official',
  marginY: 9,
  marginFree: 10,
  marginBind: 22,
  pageFrame: 'double',
  fontFamily: 'amiri',
  fontScale: 'md',
  tableStyle: 'editorial',
  tableHeaderTone: 'palette_solid',
  tableHeaderCustomColor: '#006233',
  tableZebraTone: 'soft_slate',
  tableBorderTone: 'slate_standard',
  tableBorderCustomColor: '#0f172a',
  tableAccentStyle: 'subtle',
};

function clampMm(value: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.round(Math.min(max, Math.max(min, value)) * 10) / 10;
}

export function resolvePrintMargins(options: PrintOptions): {
  preset: PrintMarginPreset;
  marginY: number;
  marginFree: number;
  marginBind: number;
  effectiveBind: number;
  sideInset: number;
  pageFreeMm: number;
  pageBindMm: number;
  bodyMinHPortraitMm: number;
  bodyMinHLandscapeMm: number;
} {
  const preset: PrintMarginPreset =
    options.marginPreset === 'narrow' ||
    options.marginPreset === 'wide' ||
    options.marginPreset === 'custom'
      ? options.marginPreset
      : 'official';
  const base = preset === 'custom' ? PRINT_MARGIN_PRESETS.official : PRINT_MARGIN_PRESETS[preset];
  const marginY = preset === 'custom' ? clampMm(options.marginY, 4, 25, 9) : base.marginY;
  const marginFree = preset === 'custom' ? clampMm(options.marginFree, 4, 25, 10) : base.marginFree;
  const marginBind = preset === 'custom' ? clampMm(options.marginBind, 6, 35, 22) : base.marginBind;
  const effectiveBind = options.bindingMode === 'standard' ? marginFree : marginBind;
  const minSide = Math.min(marginFree, effectiveBind);
  const sideInset = Math.round(Math.min(3.5, Math.max(0, minSide)) * 100) / 100;
  const pageFreeMm = Math.round((marginFree - sideInset) * 100) / 100;
  const pageBindMm = Math.round((effectiveBind - sideInset) * 100) / 100;
  const bodyMinHPortraitMm = Math.round((297 - 2 * marginY - 2) * 100) / 100;
  const bodyMinHLandscapeMm = Math.round((210 - 2 * marginY - 2) * 100) / 100;
  return {
    preset,
    marginY,
    marginFree,
    marginBind,
    effectiveBind,
    sideInset,
    pageFreeMm,
    pageBindMm,
    bodyMinHPortraitMm,
    bodyMinHLandscapeMm,
  };
}

const TOC_ROWS_PER_PAGE = 28;

/** لائحة قسم كامل (حتى 48 تلميذا) في ورقة A4 واحدة؛ أوراق اللوائح لها كثافة خاصة (print-sheet-roster). */
function getRosterRowsPerPage(_density: PrintDensity): number {
  return 48;
}

function chunkArray<T>(items: T[], size: number): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

/** أصناف قالب الألوان وحدها: لمعاينات الوثائق الثانوية داخل الواجهة كي تتبع قالب ألوان الدفتر. */
/** لون وسم نوع العنصر في صفحات الدروس (تعريف، خاصية، مبرهنة…). الأنواع غير المعروفة تأخذ الوسم المحايد. */
const PRINT_BADGE_VARIANT: Record<string, string> = {
  'تذكير': 'rap',
  'نشاط بنائي': 'act',
  'تعريف': 'def',
  'خاصية': 'prop',
  'مبرهنة': 'thm',
  'طريقة': 'meth',
  'تطبيق': 'app',
  TICE: 'tice',
  'نشاط TICE': 'tice',
};

/** رقم قسم داخل بطاقة الفرض: دائرة صغيرة بلون القالب */
const CardNum: React.FC<{ n: number }> = ({ n }) => (
  <span className="print-card-num bg-teal-900 text-white print-exact">{n}</span>
);

/** عنوان قسم مرقّم داخل بطاقة الفرض (سطر مضغوط يحل محل الهامش بين الجداول) */
const CardHeading: React.FC<{ n: number; ar: string; fr: string }> = ({ n, ar, fr }) => (
  <div className="print-card-heading print-head-font text-teal-950 avoid-break">
    <CardNum n={n} />
    <span className="font-bold">{ar}</span>
    <span className="ltr-inline font-normal text-slate-500">{fr}</span>
  </div>
);

const PrintBadge: React.FC<{ label: string }> = ({ label }) => (
  <span className={`print-badge print-badge-${PRINT_BADGE_VARIANT[label] ?? 'other'}`}>{label}</span>
);

export function getPrintPaletteScopeClasses(options: PrintOptions): string {
  const themeClass =
    options.colorTheme === 'ink_saver' ? 'print-theme-ink-saver' : 'print-theme-official';
  const paletteKey: PrintHeaderPalette =
    options.headerPalette && options.headerPalette in PRINT_HEADER_PALETTES
      ? options.headerPalette
      : 'men_official';
  return `print-palette-scope ${themeClass} print-palette-${paletteKey.replace(/_/g, '-')}`;
}

export function getPrintRootClasses(options: PrintOptions): string {
  const bindingClass =
    options.bindingMode === 'rtl_duplex'
      ? 'print-bind-rtl-duplex'
      : options.bindingMode === 'ltr_single'
        ? 'print-bind-ltr-single'
        : options.bindingMode === 'standard'
          ? 'print-bind-standard'
          : 'print-bind-rtl-single';
  const orientClass =
    options.orientation === 'landscape' ? 'print-orient-landscape' : 'print-orient-portrait';
  const themeClass =
    options.colorTheme === 'ink_saver' ? 'print-theme-ink-saver' : 'print-theme-official';
  const paletteKey: PrintHeaderPalette =
    options.headerPalette && options.headerPalette in PRINT_HEADER_PALETTES
      ? options.headerPalette
      : 'men_official';
  const paletteClass = `print-palette-${paletteKey.replace(/_/g, '-')}`;
  const densityClass =
    options.density === 'compact' ? 'print-density-compact' : 'print-density-normal';
  const frameClass = `print-frame-${options.pageFrame ?? 'double'}`;
  const fontClass = `print-font-${options.fontFamily ?? 'amiri'}`;
  const sizeClass = `print-size-${options.fontScale ?? 'md'}`;
  const tableStyleClass =
    options.tableStyle === 'booktabs'
      ? 'print-table-booktabs'
      : options.tableStyle === 'classic_grid'
        ? 'print-table-classic'
        : 'print-table-editorial';
  const tableHeaderTone: PrintTableHeaderTone =
    options.tableHeaderTone === 'memo_tinted' ||
    options.tableHeaderTone === 'memo_gray' ||
    options.tableHeaderTone === 'memo_white' ||
    options.tableHeaderTone === 'custom'
      ? options.tableHeaderTone
      : 'palette_solid';
  const tableHeaderClass = `print-th-${tableHeaderTone.replace(/_/g, '-')}`;
  const tableZebraTone: PrintTableZebraTone =
    options.tableZebraTone === 'palette_tint' ||
    options.tableZebraTone === 'warm_ivory' ||
    options.tableZebraTone === 'none'
      ? options.tableZebraTone
      : 'soft_slate';
  const tableZebraClass = `print-zebra-${tableZebraTone.replace(/_/g, '-')}`;
  const tableBorderTone: PrintTableBorderTone =
    options.tableBorderTone === 'memo_black' ||
    options.tableBorderTone === 'palette_matched' ||
    options.tableBorderTone === 'soft_gray' ||
    options.tableBorderTone === 'custom'
      ? options.tableBorderTone
      : 'slate_standard';
  const tableBorderClass = `print-tborder-${tableBorderTone.replace(/_/g, '-')}`;
  const tableAccentStyle: PrintTableAccentStyle =
    options.tableAccentStyle === 'memo_high_contrast' ||
    options.tableAccentStyle === 'monochrome_clean'
      ? options.tableAccentStyle
      : 'subtle';
  const tableAccentClass = `print-taccent-${tableAccentStyle.replace(/_/g, '-')}`;
  // هوامش أعلى من الرسمية (9 مم): الأوراق الكثيفة تضيق أسطرها قليلا (انظر index.css)
  const marginsClass = resolvePrintMargins(options).marginY > 9 ? ' print-margins-tall' : '';
  return `${bindingClass} ${orientClass} ${themeClass} ${paletteClass} ${densityClass} ${frameClass} ${fontClass} ${sizeClass} ${tableStyleClass} ${tableHeaderClass} ${tableZebraClass} ${tableBorderClass} ${tableAccentClass}${marginsClass}`;
}

export interface SemesterBundle {
  state: SemesterState;
  curriculum: BuiltCurriculum;
}

export interface PrintPageIndexEntry {
  anchorId: string;
  title: string;
  group: string;
  /** صفحة بيضاء مقصودة (ظهر الغلاف، أو قبل فاصل) حتى يبدأ القسم الموالي على وجه في الطباعة على الوجهين */
  blank?: boolean;
}

type LessonTableRowEntry =
  | { kind: 'section'; secIdx: number; ar: string; fr: string }
  | { kind: 'item'; item: IndexedItem }
  | { kind: 'free'; fs: FreeSessionEntry };

interface ChapterPageSlice {
  partIdx: number;
  isFirst: boolean;
  isLast: boolean;
  rows: LessonTableRowEntry[];
}

/** أسماء المستويات بالفرنسية مكتوبة لقالب LaTeX (2\textsuperscript{ème})؛ تُعرض هنا بأس علوي حقيقي. */
function renderLatexFR(text: string): React.ReactNode[] {
  return text
    .split(/\\textsuperscript\{([^}]*)\}/g)
    .map((part, i) => (i % 2 === 1 ? <sup key={i}>{part}</sup> : part));
}

/** الدفتر السنوي: موضع أول درس أو فرض من الأسدس الثاني في الترتيب الزمني (-1 إن لم يكن الدفتر سنويا). */
function findS2StartOrderIdx(cur: BuiltCurriculum): number {
  if (!cur.level.annual) return -1;
  const idx = cur.order.findIndex(([kind, ref]) =>
    kind === 'L'
      ? cur.chapters.find((c) => c.n === ref)?.semester === 2
      : cur.level.evals.find((e) => e.id === ref)?.semester === 2
  );
  return idx > 0 ? idx : -1;
}

/**
 * هل تتجاوز ورقة «الحصيلة الإجمالية» صفحة A4؟ (جدول الدروس + نتائج المراقبة + أثر الدعم + الخلاصة + التوقيعات)
 * تقدير بالبكسل قيس في المعاينة (الخط القياسي 13px: صف الجدول ~28px، جدول نتائج بقسمين 111px، التوقيعات 162px).
 * عند التجاوز تنتقل «أثر الدعم» والخلاصة والتوقيعات إلى ورقة ثانية «(تابع)».
 */
export function bilanNeedsSplit(
  state: SemesterState,
  cur: BuiltCurriculum,
  options: PrintOptions
): boolean {
  const classCount = state.config.classes.length;
  const rowPx = 28.5;
  const groups = cur.level.annual
    ? [1, 2].filter((sem) => cur.level.evals.some((e) => (e.semester ?? 1) === sem)).length
    : cur.level.evals.length > 0
      ? 1
      : 0;
  const remediationRows = state.config.classes.reduce(
    (a, k) => a + computeClassRemediationImpact(state, cur, k.id).length,
    0
  );
  const summaryLines = Math.max(1, Math.ceil((state.bilanSummary || '').length / 110));
  let contentPx =
    24 + // الترويسة
    37 + // شريط العنوان
    31 + (cur.chapters.length + 1) * rowPx + 12 + // جدول الدروس
    groups * (19 + 31 + classCount * 29 + 12) + // نتائج المراقبة المستمرة
    (remediationRows > 0 ? 19 + 31 + remediationRows * 29 + 8 : 0) + // أثر الدعم
    (30 + summaryLines * 18 + 12) + // الخلاصة
    178; // التوقيعات
  const fontMult =
    options.fontScale === 'sm' ? 0.84 : options.fontScale === 'lg' ? 1.11 : options.fontScale === 'xl' ? 1.15 : 1;
  contentPx *= fontMult;
  const margins = resolvePrintMargins(options);
  const pageHeightMm = options.orientation === 'landscape' ? 210 : 297;
  const pxPerMm = 96 / 25.4;
  const headerGain = options.showInstitutionHeader === false ? 24 : 0;
  const budgetPx = (pageHeightMm - 2 * margins.marginY) * pxPerMm - 23 + headerGain;
  return contentPx > budgetPx * 0.98;
}

function paginateChapterForA4(
  ch: BuiltCurriculum['chapters'][number],
  chFree: FreeSessionEntry[],
  state: SemesterState,
  options: PrintOptions,
  langMode: LangMode
): ChapterPageSlice[] {
  const flatRows: Array<{ row: LessonTableRowEntry; weight: number }> = [];
  const baseItemW = langMode === 'bilingual' ? 1.75 : 1.1;

  const classCount = state.config.classes.length;
  // ارتفاع صف التمارين يتبع طول النص (قيس في المعاينة بقسمين: نحو 45px + 0.6px لكل حرف من التمارين والواجب،
  // من 62px لنص قصير إلى 484px لنص طويل). وحدة السعة نحو 41px (930px متاحة للجدول ÷ 22.5). عمود التمارين يضيق مع كل قسم إضافي.
  const notesCharPx = 0.6 * (classCount <= 1 ? 0.85 : 1 + (classCount - 2) * 0.25);
  const notesWeightFromText = (chars: number) => ((45 + notesCharPx * chars) / 41.3) * 1.02;

  ch.sections.forEach((sec, sIdx) => {
    const secItems = ch.items.filter((it) => it.secIdx === sIdx);
    flatRows.push({
      row: { kind: 'section', secIdx: sIdx, ar: sec.ar, fr: sec.fr },
      weight: 1.15,
    });
    secItems.forEach((it) => {
      let notesChars = 0;
      const hasNotes = state.config.classes.reduce((found, k) => {
        const l = getLogEntry(state, k.id, it.id);
        if (!l.note && !l.homework) return found;
        notesChars += (l.note?.length || 0) + (l.homework?.length || 0);
        return true;
      }, false);
      const longText = (it.ar?.length || 0) > 75 || (langMode !== 'ar' && (it.fr?.length || 0) > 85);
      // صف فيه تمارين أو واجب: ارتفاعه تحدده خانات الأقسام (نحو 5 أضعاف صف عنوان الفقرة بالخط القياسي 13px)،
      // لا طول نص العنصر. يزيد قليلا مع كل قسم إضافي لأن الأعمدة تضيق.
      const textW = baseItemW + (longText ? 0.35 : 0);
      // الحد الأدنى هو التقدير القديم: لا تمتلئ أي صفحة أكثر مما كانت؛ النص الطويل فقط يأخذ مساحة أكبر
      const notesW = Math.max(
        3.6 + Math.max(0, classCount - 2) * 0.6,
        notesWeightFromText(notesChars)
      );
      const w = hasNotes ? Math.max(textW, notesW) : textW;
      flatRows.push({ row: { kind: 'item', item: it }, weight: w });
    });
  });

  chFree.forEach((fs) => {
    flatRows.push({
      row: { kind: 'free', fs },
      weight: fs.homework ? 1.45 : 1.15,
    });
  });

  const densityBase = options.density === 'compact' ? 30.5 : 22.5;
  const orientMult = options.orientation === 'landscape' ? 0.63 : 1;
  const fontScaleMult =
    options.fontScale === 'sm'
      ? 1.1
      : options.fontScale === 'lg'
        ? 0.82
        : options.fontScale === 'xl'
          ? 0.72
          : 1;
  // خطوط القاهرة ونوتو نسخ وIBM Plex أطول سطرا من أميري (الخط الافتراضي)؛ بالخطين الكبيرين تتسع الصفحة لصفوف أقل قليلا
  const tallFont = (options.fontFamily ?? 'amiri') !== 'amiri';
  const largeScale = options.fontScale === 'lg' || options.fontScale === 'xl';
  const fontFamilyMult = tallFont && largeScale ? 0.94 : 1;
  const margins = resolvePrintMargins(options);
  const pageHeightMm = options.orientation === 'landscape' ? 210 : 297;
  const defaultContentH = pageHeightMm - 18;
  const headerGainMm = options.showInstitutionHeader === false ? 7 : 0;
  const actualContentH = Math.max(120, pageHeightMm - 2 * margins.marginY + headerGainMm);
  // لا تُرفع السعة فوق المرجع (هوامش رسمية مع الترويسة): تقدير الصفوف تقريبي، وصف التمارين الواحد (~137px)
  // قد يُدفع خارج الورقة. الهوامش الأوسع فقط تُنقص السعة؛ الضيقة وإخفاء الترويسة يتركان فراغا آمنا.
  const marginHMult = Math.min(1, Math.max(0.75, actualContentH / defaultContentH));
  const defaultBindSide = options.bindingMode === 'standard' ? 10 : 22;
  const extraSideMm = margins.marginFree - 10 + (margins.effectiveBind - defaultBindSide);
  const marginWMult = extraSideMm > 4 ? Math.max(0.88, 1 - extraSideMm * 0.004) : 1;
  const pageCapacity = Math.max(
    10,
    densityBase * orientMult * fontScaleMult * fontFamilyMult * marginHMult * marginWMult
  );
  const capCount = (langMode === 'biof' && ch.capacitiesFR.length > 0 ? ch.capacitiesFR : ch.capacities).length;
  const firstPageOverhead = capCount > 0 ? Math.min(4.2, 1.4 + capCount * 0.55) : 0.4;
  // خانة التوقيعات بارتفاع 112px (توقيع الأستاذ والمفتش والإدارة مع الخاتم)
  const tailSignatureOverhead = 6;

  if (flatRows.length === 0) {
    return [{ partIdx: 0, isFirst: true, isLast: true, rows: [] }];
  }

  const rawChunks: LessonTableRowEntry[][] = [];
  let current: LessonTableRowEntry[] = [];
  let used = firstPageOverhead;

  for (let i = 0; i < flatRows.length; i++) {
    const entry = flatRows[i];
    const nextEntry = flatRows[i + 1];
    const effectiveNeeded =
      entry.row.kind === 'section' && nextEntry && nextEntry.row.kind === 'item'
        ? entry.weight + nextEntry.weight
        : entry.weight;

    if (current.length > 0 && used + effectiveNeeded > pageCapacity) {
      rawChunks.push(current);
      current = [entry.row];
      used = entry.weight;
    } else {
      current.push(entry.row);
      used += entry.weight;
    }
  }
  if (current.length > 0) {
    rawChunks.push(current);
  }

  // إذا امتلأت الصفحة الأخيرة تقريباً، نُبقي جزءاً بسيطاً ينتقل لصفحة التوقيعات حتى لا يندفع التذييل لخارج الورقة
  if (used + tailSignatureOverhead > pageCapacity + 1.1 && rawChunks[rawChunks.length - 1].length > 2) {
    const lastChunk = rawChunks[rawChunks.length - 1];
    let cutCount = Math.min(2, Math.floor(lastChunk.length / 2));
    if (cutCount > 0 && lastChunk[lastChunk.length - cutCount]?.kind === 'section') {
      cutCount = Math.max(1, cutCount - 1);
    }
    if (cutCount > 0 && cutCount < lastChunk.length) {
      const moved = lastChunk.splice(lastChunk.length - cutCount, cutCount);
      rawChunks.push(moved);
    }
  }

  return rawChunks.map((rows, partIdx) => ({
    partIdx,
    isFirst: partIdx === 0,
    isLast: partIdx === rawChunks.length - 1,
    rows,
  }));
}

const isDuplexBinding = (options: PrintOptions) => options.bindingMode === 'rtl_duplex';

export function filterBundleByClassOption(
  bundle: SemesterBundle,
  options: PrintOptions
): SemesterBundle {
  if (
    options.scope !== 'semester' ||
    !options.classFilterId ||
    options.classFilterId === 'ALL'
  ) {
    return bundle;
  }
  const matched = bundle.state.config.classes.filter(
    (cls) => cls.id === options.classFilterId
  );
  if (matched.length === 0) return bundle;
  return {
    ...bundle,
    state: {
      ...bundle.state,
      config: {
        ...bundle.state.config,
        classes: matched,
      },
      freeSessions: bundle.state.freeSessions.filter(
        (fs) => fs.classId === options.classFilterId
      ),
      students: bundle.state.students.filter(
        (st) => st.classId === options.classFilterId
      ),
    },
  };
}

export function buildPrintPageIndex(
  primary: SemesterBundle,
  options: PrintOptions = DEFAULT_PRINT_OPTIONS,
  allBundles?: SemesterBundle[],
  langMode: LangMode = 'bilingual'
): PrintPageIndexEntry[] {
  const effectivePrimary = filterBundleByClassOption(primary, options);
  const sec = options.sections;
  const pages: PrintPageIndexEntry[] = [];
  const bundles: Array<{ bundle: SemesterBundle; prefix: string; tag: string; groupLabel: string }> =
    options.scope === 'all_classes' && allBundles && allBundles.length > 0
      ? allBundles.map((b) => {
          const semTag = levelPeriodLabel(b.curriculum.level, 'short');
          return {
            bundle: b,
            prefix: b.curriculum.level.key,
            tag: `${b.curriculum.level.short} (${semTag})`,
            groupLabel: `${b.curriculum.level.short} — ${levelPeriodLabel(b.curriculum.level)}`,
          };
        })
      : [
            {
              bundle: effectivePrimary,
              prefix: 's',
              tag: levelPeriodLabel(effectivePrimary.curriculum.level),
              groupLabel: effectivePrimary.curriculum.level.annual ? 'محتوى الدفتر' : 'محتوى الأسدس',
            },
          ];

  const isMultiBundle = bundles.length > 1;
  const isAllClasses = options.scope === 'all_classes' && bundles.length > 0;
  const rosterPageSize = getRosterRowsPerPage(options.density);

  if (sec.cover) {
    pages.push({
      anchorId: 'print-sec-cover',
      title: isAllClasses
        ? 'الغلاف الرسمي (جميع الأقسام والمستويات)'
        : isMultiBundle
          ? 'الغلاف الرسمي (السنة الكاملة)'
          : 'صفحة الغلاف الرسمية',
      group: 'الافتتاحية',
    });
  }
  const tocInsertIdx = pages.length;
  if (sec.profile) {
    pages.push({
      anchorId: 'print-sec-profile',
      title: isAllClasses ? 'البطاقة المهنية وجدول جميع الأقسام' : 'البطاقة المهنية وجدول الحصص',
      group: 'الافتتاحية',
    });
  }

  bundles.forEach(({ bundle, prefix, tag, groupLabel }) => {
    const { state: st, curriculum: cur } = bundle;
    if (isMultiBundle && sec.dividers) {
      pages.push({
        anchorId: `print-sec-${prefix}-divider`,
        title: `فاصل القسم: ${tag}`,
        group: groupLabel,
      });
    }
    if (sec.studentDirectory) {
      st.config.classes.forEach((cls) => {
        const list = st.students.filter((stu) => stu.classId === cls.id);
        const totalRows =
          list.length > 0
            ? list.length
            : options.includeBlankRosters
              ? Math.max(20, Math.min(48, (Number(cls.g) || 0) + (Number(cls.f) || 0) || 25))
              : 0;
        if (totalRows > 0) {
          const partCount = Math.ceil(totalRows / rosterPageSize);
          for (let partIdx = 0; partIdx < partCount; partIdx++) {
            const suffix = partCount > 1 ? ` — جزء ${partIdx + 1}/${partCount}` : '';
            pages.push({
              anchorId: `print-sec-${prefix}-DIR-${cls.id}${partIdx > 0 ? `-p${partIdx}` : ''}`,
              title: isMultiBundle
                ? `اللائحة الاسمية للتلاميذ — ${cls.nom} (${tag})${suffix}`
                : `اللائحة الاسمية للتلاميذ — ${cls.nom}${suffix}`,
              group: groupLabel,
            });
          }
        }
      });
    }
    if (sec.pacing) {
      const splitAnnualPacing =
        Boolean(cur.level.annual) &&
        typeof cur.level.s2StartWeek === 'number' &&
        cur.level.s2StartWeek > 1 &&
        cur.level.s2StartWeek <= cur.level.weeks.length;
      if (splitAnnualPacing) {
        pages.push({
          anchorId: `print-sec-${prefix}-pacing`,
          title: isMultiBundle
            ? `التوزيع الدوري — الأسدس الأول (${tag})`
            : 'التوزيع الدوري الأسبوعي — الأسدس الأول',
          group: groupLabel,
        });
        pages.push({
          anchorId: `print-sec-${prefix}-pacing-s2`,
          title: isMultiBundle
            ? `التوزيع الدوري والعطل — الأسدس الثاني (${tag})`
            : 'التوزيع الدوري والعطل — الأسدس الثاني',
          group: groupLabel,
        });
      } else {
        pages.push({
          anchorId: `print-sec-${prefix}-pacing`,
          title: isMultiBundle ? `التوزيع الدوري والعطل (${tag})` : 'التوزيع الدوري والعطل',
          group: groupLabel,
        });
      }
    }
    if (sec.diagnostic) {
      pages.push({
        anchorId: `print-sec-${prefix}-diagnostic`,
        title: isMultiBundle ? `التقويم التشخيصي (${tag})` : 'بطاقة التقويم التشخيصي',
        group: groupLabel,
      });
    }
    const s2StartIdx = sec.dividers && (sec.lessons || sec.evals) ? findS2StartOrderIdx(cur) : -1;
    cur.order.forEach(([kind, ref], idx) => {
      if (idx === s2StartIdx) {
        pages.push({
          anchorId: `print-sec-${prefix}-s2-divider`,
          title: 'فاصل: الأسدس الثاني',
          group: groupLabel,
        });
      }
      if (kind === 'L' && sec.lessons) {
        const ch = cur.chapters.find((cItem) => cItem.n === ref);
        if (ch) {
          const chFree = getChapterFreeSessions(st, cur, ch.id);
          const slices = paginateChapterForA4(ch, chFree, st, options, langMode);
          slices.forEach((slice) => {
            const suffix = slices.length > 1 ? ` (${slice.partIdx + 1}/${slices.length})` : '';
            pages.push({
              anchorId: `print-sec-${prefix}-L-${ch.id}-${idx}${slice.partIdx > 0 ? `-p${slice.partIdx}` : ''}`,
              title: `الدرس ${ch.n}: ${ch.ar}${suffix}`,
              group: groupLabel,
            });
          });
        }
      } else if (kind === 'E') {
        const ev = cur.level.evals.find((e) => e.id === ref);
        if (ev) {
          if (sec.evals) {
            pages.push({
              anchorId: `print-sec-${prefix}-E-${ev.id}-${idx}`,
              title: `${ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} ${ev.n} (${ev.id})`,
              group: groupLabel,
            });
          }
          if (sec.evalPapers) {
            const meta = getSharedEvalMeta(st, ev.id);
            const paper = meta.subjectPaper;
            if (paper && paper.includeInPrint !== false) {
              const dmInlineImg = ev.type === 'DM' && sec.evals && paper.pages.length > 0;
              const dmInlineTxt =
                ev.type === 'DM' &&
                sec.evals &&
                paper.pages.length === 0 &&
                Boolean(paper.textContent?.trim());
              paper.pages.forEach((_, pIdx) => {
                if (dmInlineImg && pIdx === 0) return;
                pages.push({
                  anchorId: `print-sec-${prefix}-EP-${ev.id}-${idx}-p${pIdx}`,
                  title: `موضوع ${ev.id} — صفحة ${pIdx + 1}/${paper.pages.length}`,
                  group: groupLabel,
                });
              });
              if (paper.textContent?.trim() && !dmInlineTxt) {
                pages.push({
                  anchorId: `print-sec-${prefix}-EP-${ev.id}-${idx}-txt`,
                  title: `نص موضوع ${ev.id} (صيغة رياضية)`,
                  group: groupLabel,
                });
              }
            }
          }
        }
      }
    });

    if (sec.rosters) {
      const periods: Array<1 | 2 | null> = bundle.curriculum.level.annual ? [1, 2] : [null];
      periods.forEach((period) => st.config.classes.forEach((cls) => {
        const pSuffix = period ? `-S${period}` : '';
        const pLabel = period ? ` — ${semesterLabel(period)}` : '';
        const list = st.students.filter((stu) => stu.classId === cls.id);
        const totalRows =
          list.length > 0
            ? list.length
            : options.includeBlankRosters
              ? Math.max(20, Math.min(48, (Number(cls.g) || 0) + (Number(cls.f) || 0) || 25))
              : 0;
        if (totalRows > 0) {
          const partCount = Math.ceil(totalRows / rosterPageSize);
          for (let partIdx = 0; partIdx < partCount; partIdx++) {
            const suffix = partCount > 1 ? ` — جزء ${partIdx + 1}/${partCount}` : '';
            pages.push({
              anchorId: `print-sec-${prefix}-ST-${cls.id}${pSuffix}${partIdx > 0 ? `-p${partIdx}` : ''}`,
              title: isMultiBundle
                ? `لائحة ${cls.nom} (${tag})${pLabel}${suffix}`
                : `لائحة التلاميذ — ${cls.nom}${pLabel}${suffix}`,
              group: groupLabel,
            });
          }
        }
      }));
    }

    if (sec.bilan) {
      const bilanTitle = isMultiBundle
        ? `حصيلة ${tag}`
        : bundle.curriculum.level.annual
          ? 'الحصيلة الإجمالية للسنة'
          : 'الحصيلة الإجمالية للأسدس';
      pages.push({
        anchorId: `print-sec-${prefix}-bilan`,
        title: bilanTitle,
        group: groupLabel,
      });
      if (bilanNeedsSplit(st, bundle.curriculum, options)) {
        pages.push({
          anchorId: `print-sec-${prefix}-bilan-p2`,
          title: `${bilanTitle} (تابع)`,
          group: groupLabel,
        });
      }
    }
  });

  if (sec.admin) {
    pages.push({
      anchorId: 'print-sec-admin',
      title: 'سجل الاجتماعات والمجالس والرخص',
      group: 'السجلات الإدارية',
    });
  }

  if (sec.toc && pages.length > 0) {
    let tocPages = 1;
    while (Math.ceil((pages.length + tocPages) / TOC_ROWS_PER_PAGE) > tocPages) {
      tocPages++;
    }
    const tocEntriesToInsert: PrintPageIndexEntry[] = Array.from(
      { length: tocPages },
      (_, tIdx) => ({
        anchorId: tIdx === 0 ? 'print-sec-toc' : `print-sec-toc-p${tIdx}`,
        title: tocPages > 1 ? `فهرس محتويات الدفتر (${tIdx + 1}/${tocPages})` : 'فهرس محتويات الدفتر',
        group: 'الافتتاحية',
      })
    );
    pages.splice(tocInsertIdx, 0, ...tocEntriesToInsert);
  }

  // الطباعة على الوجهين (Recto-Verso): الغلاف وحده على ورقته، وكل فاصل يبدأ على وجه (صفحة فردية)
  if (isDuplexBinding(options)) {
    const out: PrintPageIndexEntry[] = [];
    pages.forEach((p) => {
      const startsOnRecto = p.anchorId.endsWith('-divider');
      if (startsOnRecto && out.length % 2 === 1) {
        out.push({ anchorId: `${p.anchorId}-blank`, title: 'صفحة بيضاء (ظهر الورقة)', group: p.group, blank: true });
      }
      out.push(p);
      if (p.anchorId === 'print-sec-cover') {
        out.push({ anchorId: 'print-sec-cover-blank', title: 'ظهر الغلاف (صفحة بيضاء)', group: p.group, blank: true });
      }
    });
    return out;
  }

  return pages;
}

interface PrintDocumentProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode?: LangMode;
  isPreview?: boolean;
  options?: PrintOptions;
  allBundles?: SemesterBundle[];
}

function getPrintScheduleCols(
  scheduleSystem: SemesterState['config']['scheduleSystem'],
  classes: SemesterState['config']['classes']
): string[] {
  if (scheduleSystem === 'continuous') {
    return ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30'];
  }
  if (scheduleSystem === 'custom') {
    const used = new Set<string>();
    classes.forEach((cls) =>
      cls.slots.forEach((s) => {
        const m = s.h.match(/^(\d{1,2}):(\d{2})$/);
        for (let k = 0; k < Math.max(1, s.dur); k++) {
          if (m) {
            used.add(`${String(Number(m[1]) + k).padStart(2, '0')}:${m[2]}`);
          } else {
            used.add(s.h);
          }
        }
      })
    );
    const sorted = [...used].sort();
    if (sorted.length > 0) {
      while (sorted.length < 8) sorted.push('--:--');
      return sorted;
    }
  }
  return ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
}

function formatHourRangeLabel(start: string): string {
  const m = start.match(/^(\d{2}):(\d{2})$/);
  if (!m) return start;
  const endH = String(Number(m[1]) + 1).padStart(2, '0');
  return `${m[1]}:${m[2]}-${endH}:${m[2]}`;
}

const SignatureBlock: React.FC<{ isBiof?: boolean }> = ({ isBiof = false }) => (
  <table className="print-sig-table w-full border-collapse mt-4 text-[length:calc(var(--print-base-size)*0.91)] avoid-break">
    <thead>
      <tr className="bg-teal-50 text-teal-950 print-exact">
        <th className="border border-slate-400 py-1.5 px-2 w-1/3">
          {isBiof ? 'Visa et observations du Professeur' : 'ملاحظات وتوقيع الأستاذ (Professeur)'}
        </th>
        <th className="border border-slate-400 py-1.5 px-2 w-1/3">
          {isBiof ? 'Visa de la Direction / Censeur' : 'تأشيرة السيد المدير / الناظر (Direction)'}
        </th>
        <th className="border border-slate-400 py-1.5 px-2 w-1/3">
          {isBiof ? "Visa et orientations de l'Inspecteur" : 'توجيهات السيد المفتش التربوي (Inspecteur)'}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td className="print-sig-cell border border-slate-400 h-28 p-1.5 align-bottom text-[length:calc(var(--print-base-size)*0.818)] text-slate-500">
          {isBiof ? 'Date et signature : .......................' : 'التاريخ والتوقيع: ..........................'}
        </td>
        <td className="print-sig-cell border border-slate-400 h-28 p-1.5 align-bottom text-[length:calc(var(--print-base-size)*0.818)] text-slate-500">
          {isBiof ? 'Le : ............. Cachet et signature :' : 'بتاريخ: ............... الخاتم والتوقيع:'}
        </td>
        <td className="print-sig-cell border border-slate-400 h-28 p-1.5 align-bottom text-[length:calc(var(--print-base-size)*0.818)] text-slate-500">
          {isBiof ? 'Date et visa : ............................' : 'التاريخ والتأشيرة: ........................'}
        </td>
      </tr>
    </tbody>
  </table>
);

const EvalDistributionSvg: React.FC<{
  series: Array<{ className: string; bins: number[]; total: number; moy: number }>;
}> = ({ series }) => {
  if (!series.length) return null;
  const maxPct = Math.max(
    25,
    ...series.flatMap((s) => s.bins.map((b) => (s.total > 0 ? Math.round((100 * b) / s.total) : 0)))
  );
  const colors = ['#0f766e', '#0369a1', '#b45309', '#4338ca'];
  const legendBgClasses = ['bg-teal-700', 'bg-sky-700', 'bg-amber-700', 'bg-indigo-700'];
  const chartW = 460;
  const chartH = 92;
  const padL = 24;
  const padR = 10;
  const padT = 14;
  const padB = 20;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const groupW = plotW / BIN_LABELS.length;
  const barW = Math.min(22, Math.max(8, (groupW - 12) / Math.max(1, series.length)));

  return (
    <div className="border border-slate-300 rounded p-2 mb-2 bg-white avoid-break print-exact">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[length:calc(var(--print-base-size)*0.818)] mb-1">
        <strong className="text-teal-950">المبيان الإحصائي لتوزيع فئات النقط (% من التلاميذ)</strong>
        <div className="flex flex-wrap items-center gap-3 ltr-inline">
          {series.map((s, si) => (
            <span key={s.className} className="inline-flex items-center gap-1 font-semibold">
              <span
                className={`inline-block w-2.5 h-2.5 rounded-xs print-exact ${legendBgClasses[si % legendBgClasses.length]}`}
              />
              {s.className} (Moy: {s.moy.toFixed(2)})
            </span>
          ))}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        className="w-full h-[74px] block"
        role="img"
        aria-label="توزيع فئات النقط"
      >
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + plotH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                y1={y}
                x2={chartW - padR}
                y2={y}
                stroke="#cbd5e1"
                strokeWidth="0.7"
                strokeDasharray={ratio === 0 ? undefined : '2 2'}
              />
              <text
                x={padL - 3}
                y={y + 3}
                textAnchor="end"
                fontSize="7.5"
                fill="#475569"
              >
                {Math.round(maxPct * ratio)}%
              </text>
            </g>
          );
        })}

        {BIN_LABELS.map((label, bi) => {
          const gx = padL + bi * groupW;
          const totalGroupBarsW = series.length * barW + (series.length - 1) * 3;
          const startX = gx + (groupW - totalGroupBarsW) / 2;
          return (
            <g key={label}>
              {series.map((s, si) => {
                const pct = s.total > 0 ? Math.round((100 * s.bins[bi]) / s.total) : 0;
                const bh = Math.max(pct > 0 ? 2 : 0, (pct / maxPct) * plotH);
                const x = startX + si * (barW + 3);
                const y = padT + plotH - bh;
                return (
                  <g key={`${s.className}-${bi}`}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={bh}
                      rx="1.5"
                      fill={colors[si % colors.length]}
                      className="print-svg-bar"
                    />
                    {pct > 0 && (
                      <text
                        x={x + barW / 2}
                        y={y - 2}
                        textAnchor="middle"
                        fontSize="7"
                        fontWeight="700"
                        fill="#0f172a"
                      >
                        {pct}%
                      </text>
                    )}
                  </g>
                );
              })}
              <text
                x={gx + groupW / 2}
                y={chartH - 5}
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="#0f172a"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const PrintDocument: React.FC<PrintDocumentProps> = ({
  state,
  curriculum,
  langMode = 'bilingual',
  isPreview = false,
  options = DEFAULT_PRINT_OPTIONS,
  allBundles,
}) => {
  const sec = options.sections;
  const primaryBundle: SemesterBundle = filterBundleByClassOption(
    { state, curriculum },
    options
  );

  // المعاينة: كشف الأوراق التي يتجاوز محتواها صفحة A4 (ستُطبع على أكثر من صفحة فيختل الترقيم)
  const previewRootRef = useRef<HTMLDivElement | null>(null);
  const [overflowSheets, setOverflowSheets] = useState<string[]>([]);
  useLayoutEffect(() => {
    if (!isPreview) return;
    const root = previewRootRef.current;
    if (!root) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const found: string[] = [];
      root.querySelectorAll<HTMLElement>('.print-page').forEach((el) => {
        const limit = parseFloat(getComputedStyle(el).minHeight) || 0;
        const over = limit > 0 && el.scrollHeight > limit + 2;
        el.classList.toggle('sheet-overflow', over);
        if (over) found.push(el.dataset.sheetLabel || el.id);
      });
      setOverflowSheets((prev) =>
        prev.length === found.length && prev.every((v, i) => v === found[i]) ? prev : found
      );
    };
    measure();
    // الخطوط وصور الأوراق قد تُحمَّل بعد أول عرض
    const ro = new ResizeObserver(() => measure());
    root.querySelectorAll('.print-page').forEach((el) => ro.observe(el));
    void document.fonts?.ready.then(measure);
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [isPreview, options, state, curriculum, langMode, allBundles]);
  const isAllClasses =
    options.scope === 'all_classes' && Boolean(allBundles && allBundles.length > 0);

  const semesterBundles: Array<{ bundle: SemesterBundle; prefix: string }> = isAllClasses && allBundles
    ? allBundles.map((b) => ({ bundle: b, prefix: b.curriculum.level.key }))
    : [{ bundle: primaryBundle, prefix: 's' }];

  const c = primaryBundle.state.config;
  const lv = curriculum.level;

  // Deduplicated classes across all included tracks (so S1+S2 of the same track doesn't duplicate class rows)
  const mergedClassRows: Array<{
    key: string;
    trackShort: string;
    cls: SemesterState['config']['classes'][number];
  }> = [];
  const seenTrackClass = new Set<string>();
  const uniqueTracks: Array<{ code: string; short: string; cover: string }> = [];
  const seenTrackCodes = new Set<string>();

  semesterBundles.forEach(({ bundle }) => {
    const bLv = bundle.curriculum.level;
    if (!seenTrackCodes.has(bLv.trackCode)) {
      seenTrackCodes.add(bLv.trackCode);
      uniqueTracks.push({ code: bLv.trackCode, short: bLv.short, cover: bLv.cover });
    }
    bundle.state.config.classes.forEach((cls) => {
      const sig = `${bLv.trackCode}::${cls.nom.trim().toLowerCase()}`;
      if (seenTrackClass.has(sig)) return;
      seenTrackClass.add(sig);
      mergedClassRows.push({
        key: `${bLv.key}-${cls.id}`,
        trackShort: bLv.short,
        cls,
      });
    });
  });

  const isMultiTrack = uniqueTracks.length > 1;
  const semAR = levelPeriodLabel(lv);
  const semFR = levelPeriodLabel(lv, 'fr');
  const scheduleCols = getPrintScheduleCols(
    c.scheduleSystem,
    mergedClassRows.map((row) => row.cls)
  );

  /**
   * اسم الأستاذ بخط عربي متصل، والموسم بأرقام لاتينية في عزل LTR.
   * (كانا معا داخل خط أحادي المسافة فيُطبع الاسم بحروف مفككة.)
   */
  const renderProfYear = (extraClass = '') => {
    const prof = (c.prof || '').trim();
    const annee = (c.annee || '').trim();
    if (!prof && !annee) return <span />;
    return (
      <span className={`inline-flex items-center gap-1.5 shrink-0 ${extraClass}`}>
        {prof && <span>{prof}</span>}
        {prof && annee && <span className="text-slate-400">·</span>}
        {annee && <span className="ltr-inline font-mono-num">{annee}</span>}
      </span>
    );
  };

  // خانة فارغة تُملأ باليد عند طباعة دفتر لم تُدخل معطياته بعد
  const DOTS = '..............................';

  const institutionLine = [c.lycee, c.direction].map((s) => (s || '').trim()).filter(Boolean);

  // الترويسة تحمل المؤسسة والموسم، والتذييل يحمل اسم الأستاذ والتأشيرة ورقم الصفحة: لا تكرار بينهما.
  // إذا أُخفيت الترويسة، يعود التذييل إلى حمل المؤسسة والأستاذ والموسم.
  const renderYear = (extraClass = '') => {
    const annee = (c.annee || '').trim();
    return annee ? (
      <span className={`ltr-inline font-mono-num shrink-0 ${extraClass}`}>{annee}</span>
    ) : (
      <span />
    );
  };
  const renderFooterInfo = () =>
    showInstitutionHeader ? (
      <span className="truncate">{(c.prof || '').trim()}</span>
    ) : (
      <span className="truncate">{institutionLine.join(' · ')}</span>
    );
  const renderFooterMiddle = () =>
    showInstitutionHeader ? (
      <span className="shrink-0 text-slate-500">التأشيرة: ....................</span>
    ) : (
      <span className="shrink-0">{renderProfYear()}</span>
    );

  const showInstitutionHeader = options.showInstitutionHeader !== false;
  const margins = resolvePrintMargins(options);

  const renderPageHeader = (curLv: BuiltCurriculum['level'], forceSharedAll = false) => {
    if (!showInstitutionHeader) return null;
    const curSemAR = levelPeriodLabel(curLv);
    return (
      <div className="print-running-header flex items-center justify-between gap-3 border-b-2 border-teal-900 pb-1.5 mb-2.5 text-[length:calc(var(--print-base-size)*0.864)] text-teal-950">
        <div className="min-w-0 truncate">
          {c.lycee && <span className="font-bold">{c.lycee}</span>}
          {c.lycee && c.direction && <span className="mx-1.5 text-slate-400">|</span>}
          {c.direction && <span className="text-slate-600">{c.direction}</span>}
        </div>
        <span className="font-semibold">
          {forceSharedAll && isMultiTrack
            ? `دفتر النصوص الشامل — الرياضيات — جميع الأقسام (${semAR})`
            : `دفتر النصوص — الرياضيات — ${curLv.short} — ${curSemAR}`}
        </span>
        {renderYear('font-bold')}
      </div>
    );
  };

  const PageHeader = () => renderPageHeader(lv, true);

  const SectionBand = ({ ar, fr }: { ar: string; fr: string }) => (
    <div className="print-head-font bg-teal-900 text-white px-3 py-1.5 rounded border-b-2 border-amber-500 flex items-center justify-between mb-2 font-bold text-[length:calc(var(--print-base-size)*0.955)] print-exact avoid-break">
      <span>{ar}</span>
      <span className="ltr-inline text-[length:calc(var(--print-base-size)*1)] font-normal">{fr}</span>
    </div>
  );

  // رأس الدرس: الرقم في دائرة بلون الإبراز، العنوان وتحته الترجمة، والأسابيع والغلاف الزمني في الجهة المقابلة
  const LessonBand = ({
    n,
    title,
    sub,
    meta,
  }: {
    n: number | string;
    title: string;
    sub?: string;
    meta: string[];
  }) => (
    <div className="print-head-font bg-teal-900 text-white rounded border-b-2 border-amber-500 flex items-center gap-3 px-3 py-1.5 mb-2 print-exact avoid-break">
      <span className="print-lesson-num shrink-0 w-8 h-8 rounded-full bg-amber-500 text-teal-950 font-bold flex items-center justify-center font-mono-num text-[length:calc(var(--print-base-size)*1.15)] print-exact">
        {n}
      </span>
      <div className="flex-1 min-w-0">
        <div className="font-bold leading-snug text-[length:calc(var(--print-base-size)*1.08)]">
          <MathText text={title} />
        </div>
        {sub && (
          <div className="ltr-inline text-right font-normal leading-snug text-teal-100 text-[length:calc(var(--print-base-size)*0.82)]">
            <MathText text={sub} />
          </div>
        )}
      </div>
      <div className="shrink-0 text-left leading-snug font-normal text-[length:calc(var(--print-base-size)*0.82)]">
        {meta.map((m) => (
          <div key={m}>{m}</div>
        ))}
      </div>
    </div>
  );

  // Timetable cell lookup [dayIndex 1..6][colIndex] -> class name(s) across all included classes
  const toPrintMins = (hhmm: string) => {
    const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
  };
  const timetableGrid: Record<string, string[]> = {};
  mergedClassRows.forEach(({ cls }) => {
    cls.slots.forEach((s) => {
      const sMin = toPrintMins(s.h);
      const sEnd = sMin >= 0 ? sMin + Math.max(1, Number(s.dur) || 1) * 60 : -1;
      scheduleCols.forEach((colStart, colIdx) => {
        const cMin = toPrintMins(colStart);
        const matches =
          sMin >= 0 && cMin >= 0
            ? sMin < cMin + 60 && cMin < sEnd
            : colStart === s.h;
        if (!matches) return;
        const key = `${s.d}:${colIdx}`;
        if (!timetableGrid[key]) timetableGrid[key] = [];
        if (!timetableGrid[key].includes(cls.nom)) timetableGrid[key].push(cls.nom);
      });
    });
  });

  // Merge meetings & absences cleanly across all included bundles
  const combinedMeetings: SemesterState['meetings'] = [];
  semesterBundles.forEach(({ bundle }, bIdx) => {
    bundle.state.meetings.forEach((m) => {
      const hasContent = Boolean(m.date || m.agenda || m.decisions);
      if (bIdx > 0 && !hasContent) return;
      const dup = combinedMeetings.some(
        (existing) =>
          existing.date === m.date &&
          existing.type === m.type &&
          existing.agenda === m.agenda
      );
      if (!dup) combinedMeetings.push(m);
    });
  });

  const combinedAbsences: SemesterState['absences'] = [];
  semesterBundles.forEach(({ bundle }) => {
    bundle.state.absences.forEach((a) => {
      const dup = combinedAbsences.some(
        (existing) =>
          existing.from === a.from && existing.to === a.to && existing.type === a.type
      );
      if (!dup) combinedAbsences.push(a);
    });
  });

  const rootPrintClasses = getPrintRootClasses(options);
  const logoSrc = resolveInstitutionLogo(c.customLogo);
  const isBiof = langMode === 'biof';
  const showPageNumbers = options.showPageNumbers !== false;
  const fullPageIndex = buildPrintPageIndex(primaryBundle, options, allBundles, langMode);
  const totalPages = fullPageIndex.length;
  const pageNumByAnchor = new Map<string, number>();
  fullPageIndex.forEach((entry, idx) => pageNumByAnchor.set(entry.anchorId, idx + 1));

  const isDuplex = isDuplexBinding(options);
  const tocChunks = sec.toc
    ? chunkArray(
        fullPageIndex.filter((e) => !e.blank),
        TOC_ROWS_PER_PAGE
      )
    : [];
  const rosterPageSize = getRosterRowsPerPage(options.density);
  // بالخطين الكبيرين: بطاقة تتبع الفرض والحصيلة الإجمالية تأخذان كثافة الجداول المرجعية حتى تبقى خانة التوقيعات العالية داخل الورقة
  // الهوامش الأعلى من الرسمية (9 مم) تُنقص ارتفاع الورقة: نفس الكثافة للأوراق الثابتة الطول
  const tallMargins = margins.marginY > 9;
  const largeTextDenseSheet =
    options.fontScale === 'lg' || options.fontScale === 'xl' || tallMargins
      ? { extraClassName: 'print-sheet-dense' }
      : undefined;

  const renderPageFooter = (anchorId: string) => {
    if (!showPageNumbers) return null;
    const pNum = pageNumByAnchor.get(anchorId);
    const pageNumberLabel = pNum ? (
      <>
        صفحة <span className="font-mono-num">{pNum}</span> / <span className="font-mono-num">{totalPages}</span>
      </>
    ) : null;
    return (
      <div className="print-page-footer pt-1.5 border-t border-slate-300 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-[length:calc(var(--print-base-size)*0.773)] text-slate-600 avoid-break">
        {isDuplex && pNum ? (
          // على الوجهين: رقم الصفحة في الحافة الخارجية (بعيدا عن التسليك)
          // الصفحة الفردية تُسلَّك من اليمين فرقمها يسارا، والزوجية بالعكس
          pNum % 2 === 1 ? (
            <>
              {renderFooterInfo()}
              {renderFooterMiddle()}
              <span className="justify-self-end font-bold text-teal-950">{pageNumberLabel}</span>
            </>
          ) : (
            <>
              <span className="font-bold text-teal-950">{pageNumberLabel}</span>
              {renderFooterMiddle()}
              <span className="justify-self-end truncate">{renderFooterInfo()}</span>
            </>
          )
        ) : (
          <>
            {renderFooterInfo()}
            <span className="font-bold text-teal-950 shrink-0">{pNum ? pageNumberLabel : ''}</span>
            <span className="justify-self-end">{renderFooterMiddle()}</span>
          </>
        )}
      </div>
    );
  };

  const renderSheet = (
    sheetKey: string,
    anchorId: string,
    content: React.ReactNode,
    opts?: { extraClassName?: string; dir?: 'rtl' | 'ltr'; omitFooter?: boolean }
  ) => {
    // عمود بارتفاع صفحة A4 على الأقل: التذييل يُدفع إلى أسفل الصفحة بدل أن يلي المحتوى مباشرة
    const body = (
      <div className="print-sheet-body">
        <div className="print-sheet-content">{content}</div>
        {!opts?.omitFooter && renderPageFooter(anchorId)}
      </div>
    );
    return (
      <div
        key={sheetKey}
        id={isPreview ? anchorId : undefined}
        data-sheet-label={
          isPreview && pageNumByAnchor.get(anchorId)
            ? `صفحة ${pageNumByAnchor.get(anchorId)} / ${totalPages}`
            : undefined
        }
        className={`print-page${opts?.extraClassName ? ` ${opts.extraClassName}` : ''}`}
        dir={opts?.dir}
      >
        {isPreview ? (
          body
        ) : (
          <table className="print-layout-frame">
            <thead>
              <tr>
                <td>
                  <span className="print-layout-spacer" />
                </td>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{body}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td>
                  <span className="print-layout-spacer" />
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    );
  };

  /** صفحة بيضاء مقصودة في الطباعة على الوجهين (بلا إطار ولا ترقيم) */
  const renderBlankSheet = (anchorId: string) =>
    pageNumByAnchor.has(anchorId)
      ? renderSheet(anchorId, anchorId, <div className="print-blank-note">صفحة بيضاء — ظهر الورقة</div>, {
          extraClassName: 'print-blank-page',
          omitFooter: true,
        })
      : null;

  const dynamicMarginCss = isPreview
    ? `.a4-preview-sheet { --a4-pad-y: ${margins.marginY}mm; --a4-pad-free: ${margins.marginFree}mm; --a4-pad-bind: ${margins.effectiveBind}mm; }`
    : `@page { margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-rtl-single { size: A4 portrait; margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-rtl-duplex { size: A4 portrait; margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-rtl-duplex:first { margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-rtl-duplex:left { margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-rtl-duplex:right { margin: 0mm ${margins.pageFreeMm}mm 0mm ${margins.pageBindMm}mm; }
@page book-ltr-single { size: A4 portrait; margin: 0mm ${margins.pageFreeMm}mm 0mm ${margins.pageBindMm}mm; }
@page book-standard { size: A4 portrait; margin: 0mm ${margins.pageFreeMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-landscape-rtl { size: A4 landscape; margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-landscape-rtl-duplex { size: A4 landscape; margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-landscape-rtl-duplex:left { margin: 0mm ${margins.pageBindMm}mm 0mm ${margins.pageFreeMm}mm; }
@page book-landscape-rtl-duplex:right { margin: 0mm ${margins.pageFreeMm}mm 0mm ${margins.pageBindMm}mm; }
@page book-landscape-ltr { size: A4 landscape; margin: 0mm ${margins.pageFreeMm}mm 0mm ${margins.pageBindMm}mm; }
@page book-landscape-standard { size: A4 landscape; margin: 0mm ${margins.pageFreeMm}mm 0mm ${margins.pageFreeMm}mm; }
#print-area { --print-margin-y: ${margins.marginY}mm; --print-side-inset: ${margins.sideInset}mm; --print-body-min-h: ${margins.bodyMinHPortraitMm}mm; }
#print-area.print-orient-landscape { --print-body-min-h: ${margins.bodyMinHLandscapeMm}mm; }`;

  return (
    <div
      ref={isPreview ? previewRootRef : undefined}
      id={isPreview ? undefined : 'print-area'}
      className={
        isPreview
          ? `a4-preview-sheet ${rootPrintClasses} text-[length:calc(var(--print-base-size)*1)] leading-relaxed`
          : rootPrintClasses
      }
      dir={isBiof ? 'ltr' : 'rtl'}
    >
      <style media={isPreview ? undefined : 'print'}>{`${dynamicMarginCss}\n${buildPrintTableCustomColorCss(options)}`}</style>
      {isPreview && overflowSheets.length > 0 && (
        <div
          role="status"
          dir="rtl"
          className="mx-auto mb-4 max-w-[210mm] rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[length:calc(var(--print-base-size)*1)] leading-relaxed text-amber-900 font-sans"
        >
          <span className="font-bold">
            {overflowSheets.length === 1
              ? 'ورقة واحدة تتجاوز صفحة A4'
              : `${overflowSheets.length} أوراق تتجاوز صفحة A4`}
          </span>{' '}
          (مؤطرة بالبرتقالي): ستُطبع على صفحتين فيختل ترقيم الصفحات والفهرس. اختر الكثافة «مضغوط» في خيارات الطباعة، أو
          قسّم ملاحظات الحصص الطويلة.
        </div>
      )}
      {/* 1. OFFICIAL MINISTRY COVER PAGE */}
      {sec.cover &&
        renderSheet(
          'cover',
          'print-sec-cover',
          <div className="print-cover-frame border-4 border-double border-teal-900 p-6 min-h-[250mm] flex flex-col text-center">
        {/* المنطقة 1 — رأس إداري متناظر: عمودان بالعرض نفسه والشعار في محور الصفحة تماما */}
        <div className="print-cover-head grid grid-cols-[1fr_6rem_1fr] items-start gap-4 text-[length:calc(var(--print-base-size)*0.955)] leading-relaxed pb-3 border-b border-teal-900/30">
          <div className="text-right">
            <div className="font-bold text-teal-950">المملكة المغربية</div>
            <div className="font-semibold text-slate-900">
              وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل
            </div>
            <div className="text-slate-700">الأكاديمية الجهوية: {c.academie || DOTS}</div>
            <div className="text-slate-700">{c.direction || 'المديرية الإقليمية: ' + DOTS}</div>
          </div>
          <div className="w-24 h-24 flex items-center justify-center">
            {logoSrc && (
              <img
                src={logoSrc}
                alt="شعار المؤسسة أو الأستاذ"
                referrerPolicy="no-referrer"
                className="w-24 h-24 object-contain"
              />
            )}
          </div>
          <div dir="ltr" className="text-left">
            <div className="font-bold text-teal-950">Royaume du Maroc</div>
            <div className="font-semibold text-slate-900">
              Ministère de l&apos;Éducation Nationale, du Préscolaire, de la Formation Professionnelle et de la
              Qualification
            </div>
            {c.directionFR && <div className="text-slate-700">{c.directionFR}</div>}
          </div>
        </div>

        {/* المنطقة 2 — العنوان في وسط المساحة الحرة تماما */}
        <div className="flex-1 flex flex-col justify-center py-6">
          {/* العنوان بخط أميري، وتحته خط ذهبي قصير هو لون الإبراز الوحيد في الغلاف */}
          <h1 className="print-title-font text-6xl font-bold text-teal-950 leading-tight">دفتر النصوص</h1>
          <div className="w-28 mx-auto border-b-[3px] border-amber-500 my-3" />
          <div className="text-base tracking-[0.2em] text-slate-600 ltr-inline mb-6">
            CAHIER DE TEXTES — {isMultiTrack ? 'TOUTES LES CLASSES' : semFR.toUpperCase()}
          </div>

          {/* المادة والمستوى في أسطر منفصلة: العربية ثم الفرنسية بالرمادي */}
          <div className="print-head-font text-2xl font-bold text-slate-900">مادة الرياضيات</div>
          <div className="text-base text-slate-600 ltr-inline mb-2">Mathématiques</div>
          <div className="text-base text-slate-800">السلك الثانوي التأهيلي</div>
          {isMultiTrack ? (
            <>
              <div className="text-base text-slate-800">الدفتر الشامل لجميع المستويات والأقسام المسندة</div>
              <div className="text-sm text-teal-900 font-bold mt-1 ltr-inline">
                {uniqueTracks.map((t) => t.short).join('  ·  ')} ({semAR})
              </div>
            </>
          ) : (
            <>
              <div className="text-base text-slate-800">{lv.cover}</div>
              <div className="text-sm text-teal-900 font-bold mt-1">
                {lv.name} · {semAR}
              </div>
            </>
          )}
        </div>

        {/* المنطقة 3 — المعطيات: المؤسسة والأستاذ والموسم والأقسام في جدول واحد */}
        <div>
        <table dir="rtl" className="print-cover-info w-5/6 mx-auto border-collapse">
          <tbody>
            <tr>
              <th className="border border-teal-900 bg-teal-50/70 print-exact print-head-font text-teal-950 font-bold text-right px-3 py-2 w-[32%] align-middle">المؤسسة</th>
              <td className="border border-teal-900 px-3 py-2 text-right align-middle font-bold">
                {c.lycee || DOTS}
                {c.lyceeFR && <span className="ltr-inline font-normal text-slate-600"> ({c.lyceeFR})</span>}
              </td>
            </tr>
            <tr>
              <th className="border border-teal-900 bg-teal-50/70 print-exact print-head-font text-teal-950 font-bold text-right px-3 py-2 w-[32%] align-middle">الأستاذ(ة)</th>
              <td className="border border-teal-900 px-3 py-2 text-right align-middle font-bold">
                {c.prof || DOTS}
                {c.profFR && <span className="ltr-inline font-normal text-slate-600"> ({c.profFR})</span>}
              </td>
            </tr>
            <tr>
              <th className="border border-teal-900 bg-teal-50/70 print-exact print-head-font text-teal-950 font-bold text-right px-3 py-2 w-[32%] align-middle">الموسم الدراسي</th>
              <td className="border border-teal-900 px-3 py-2 text-right align-middle font-bold ltr-inline font-mono-num">{c.annee || DOTS}</td>
            </tr>
            <tr>
              <th className="border border-teal-900 bg-teal-50/70 print-exact print-head-font text-teal-950 font-bold text-right px-3 py-2 w-[32%] align-middle">الأقسام المسندة ({mergedClassRows.length})</th>
              <td className="border border-teal-900 px-3 py-2 text-right align-middle font-bold ltr-inline">
                {mergedClassRows.map((row) => row.cls.nom).join('  —  ')}
              </td>
            </tr>
            {!isMultiTrack && lv.coefficient !== undefined && (
              <tr>
                <th className="border border-teal-900 bg-teal-50/70 print-exact print-head-font text-teal-950 font-bold text-right px-3 py-2 w-[32%] align-middle">الضوابط التربوية الرسمية</th>
                <td className="border border-teal-900 px-3 py-2 text-right align-middle tabular-nums">
                  المعامل {lv.coefficient} · {lv.weeklyHours} س/أسبوع · {lv.dsCount ?? 3} فروض محروسة ({lv.dsDurationHours ?? 2}س) ·{' '}
                  100% فروض محروسة (معدل حسابي)
                </td>
              </tr>
            )}
            {isMultiTrack && (
              <tr>
                <th className="border border-teal-900 bg-teal-50/70 print-exact print-head-font text-teal-950 font-bold text-right px-3 py-2 w-[32%] align-middle">نطاق الدفتر</th>
                <td className="border border-teal-900 px-3 py-2 text-right align-middle tabular-nums">
                  {uniqueTracks.length} مستويات · {mergedClassRows.length} أقسام · {semesterBundles.length} برامج دراسية ({semAR})
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="mt-5 text-[length:calc(var(--print-base-size)*0.955)] text-slate-700 bg-teal-50/70 border border-teal-900/30 rounded p-3 text-right print-exact">
          <strong>مرجعية تنظيمية (المذكرة 142-08 والتوجيهات التربوية لمادة الرياضيات):</strong> يُعد دفتر النصوص وثيقة رسمية للقيادة البيداغوجية والتتبع الإداري، يوثق الإنجاز الفعلي لفقرات البرنامج، التمارين التطبيقية، الفروض المنزلية والمحروسة وتحليل نتائجها، ويُعرض عند كل مراقبة على الإدارة التربوية وهيئة التأطير والمراقبة التربوية.
        </div>
        </div>
        </div>,
          { extraClassName: 'print-cover-page', dir: 'rtl', omitFooter: true }
        )}
      {sec.cover && renderBlankSheet('print-sec-cover-blank')}

      {/* 1.5 PRINTED OFFICIAL TABLE OF CONTENTS (PAGINATED) */}
      {sec.toc &&
        tocChunks.map((chunk, tIdx) => {
          const tocAnchorId = tIdx === 0 ? 'print-sec-toc' : `print-sec-toc-p${tIdx}`;
          const startIdx = tIdx * TOC_ROWS_PER_PAGE;
          return renderSheet(
            `toc-${tIdx}`,
            tocAnchorId,
            <>
              <PageHeader />
              <SectionBand
                ar={`فهرس محتويات دفتر النصوص الرسمي${tocChunks.length > 1 ? ` (${tIdx + 1}/${tocChunks.length})` : ''}`}
                fr="Table des Matières du Cahier de Textes"
              />
              <div className="text-[length:calc(var(--print-base-size)*0.91)] text-slate-600 mb-2 flex flex-wrap items-center justify-between gap-2">
                <span>
                  إجمالي الأقسام والصفحات المبرمجة في هذا الدفتر:{' '}
                  <strong className="text-teal-950 font-mono-num">{fullPageIndex.length}</strong> صفحة/قسم
                </span>
                <span>{renderProfYear()}</span>
              </div>
              {/* فهرس على طريقة الوثائق الرسمية: بلا شبكة، والعنوان موصول برقم الصفحة بنقاط */}
              <table className="print-toc w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)] mb-3">
                <thead>
                  <tr className="bg-teal-900 text-white print-exact">
                    <th className="p-1 w-10 text-center">رقم</th>
                    <th className="p-1 w-1/4 text-right">المحور / المستوى</th>
                    <th className="p-1 text-right">عنوان الوثيقة أو الدرس</th>
                    <th className="p-1 w-14 text-center">الصفحة</th>
                  </tr>
                </thead>
                <tbody>
                  {chunk.map((entry, localIdx) => {
                    const globalIdx = startIdx + localIdx;
                    // اسم المحور يُكتب مرة واحدة في بداية مجموعته (وفي أول كل صفحة من الفهرس)
                    const groupStart = localIdx === 0 || chunk[localIdx - 1].group !== entry.group;
                    return (
                      <tr key={entry.anchorId} className={groupStart ? 'print-toc-group-start' : undefined}>
                        <td className="p-1 text-center font-mono-num text-slate-500">
                          {String(globalIdx + 1).padStart(2, '0')}
                        </td>
                        <td className="p-1 font-semibold text-teal-950 print-head-font">
                          {groupStart ? entry.group : ''}
                        </td>
                        <td className="p-1">
                          <div className="flex items-baseline gap-1">
                            <span>{entry.title}</span>
                            <span className="print-toc-leader" aria-hidden="true" />
                          </div>
                        </td>
                        <td className="p-1 text-center font-mono-num font-bold text-teal-950">
                          {pageNumByAnchor.get(entry.anchorId) ?? globalIdx + 1}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>,
            { dir: 'rtl' }
          );
        })}

      {/* 2. PROFESSIONAL CARD, CLASS STRUCTURE & WEEKLY TIMETABLE GRID */}
      {sec.profile &&
        renderSheet(
          'profile',
          'print-sec-profile',
          <>
        <PageHeader />
        <SectionBand
          ar="البطاقة المهنية وبنية الأقسام وجدول الحصص الأسبوعي"
          fr="Fiche Professionnelle, Structure & Emploi du Temps"
        />
        <table className="print-grid-table w-full border-collapse text-[length:calc(var(--print-base-size)*0.955)] mb-3">
          <tbody>
            <tr>
              <td className="border border-slate-400 p-1.5 w-1/2">
                <strong>الاسم الكامل :</strong> {c.prof} <span className="ltr-inline">({c.profFR})</span>
              </td>
              <td className="border border-slate-400 p-1.5 w-1/2">
                <strong>الإطار / الدرجة :</strong> {c.grade}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-400 p-1.5">
                <strong>رقم التأجير (PPR) :</strong>{' '}
                <span className="ltr-inline font-mono-num">{c.ppr || '..................'}</span>
              </td>
              <td className="border border-slate-400 p-1.5">
                <strong>رقم ب.و.ت (CIN) :</strong>{' '}
                <span className="ltr-inline font-mono-num">{(c.printPersonalData && c.cin) || '..................'}</span>
              </td>
            </tr>
            <tr>
              <td className="border border-slate-400 p-1.5">
                <strong>مركز التكوين :</strong> {c.centreFormation || '..................'}
              </td>
              <td className="border border-slate-400 p-1.5">
                <strong>تاريخ التعيين :</strong>{' '}
                <span className="ltr-inline font-mono-num">
                  {formatDateFR(c.dateNomination) || '..................'}
                </span>
              </td>
            </tr>
            <tr>
              <td className="border border-slate-400 p-1.5">
                <strong>الهاتف :</strong>{' '}
                <span className="ltr-inline font-mono-num">{(c.printPersonalData && c.phone) || '..................'}</span>
              </td>
              <td className="border border-slate-400 p-1.5">
                <strong>البريد الإلكتروني :</strong>{' '}
                <span className="ltr-inline">{(c.printPersonalData && c.email) || '..................'}</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="print-table-heading font-bold text-teal-900 text-xs mb-1">
          أولاً: البنية التربوية للأقسام المسندة ({mergedClassRows.length} أقسام) :
        </div>
        <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)] mb-3">
          <thead>
            <tr className="bg-teal-900 text-white print-exact">
              {isMultiTrack && <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">المستوى</th>}
              <th className="border border-slate-400 p-1 text-center whitespace-nowrap">القسم</th>
              <th className="border border-slate-400 p-1 w-14 text-center whitespace-nowrap">ذكور</th>
              <th className="border border-slate-400 p-1 w-14 text-center whitespace-nowrap">إناث</th>
              <th className="border border-slate-400 p-1 w-14 text-center whitespace-nowrap">المجموع</th>
              <th className="border border-slate-400 p-1 text-right">الحصص الأسبوعية المقررة</th>
            </tr>
          </thead>
          <tbody>
            {mergedClassRows.map(({ key, trackShort, cls }) => (
              <tr key={key}>
                {isMultiTrack && (
                  <td className="border border-slate-400 p-1 text-center font-semibold ltr-inline whitespace-nowrap bg-slate-50/70">
                    {trackShort}
                  </td>
                )}
                <td className="border border-slate-400 p-1 font-bold ltr-inline text-center whitespace-nowrap">
                  {cls.nom}
                </td>
                <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">{cls.g ?? ''}</td>
                <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">{cls.f ?? ''}</td>
                <td className="border border-slate-400 p-1 text-center font-mono-num font-bold whitespace-nowrap">
                  {(Number(cls.g) || 0) + (Number(cls.f) || 0) || ''}
                </td>
                <td className="border border-slate-400 p-1">
                  {[...cls.slots]
                    .sort((a, b) => Number(a.d) - Number(b.d) || (a.h || '').localeCompare(b.h || ''))
                    .map(
                      (s) =>
                        `${DAYS_AR[s.d]} ${s.h} (${formatSessionDurationAR(Math.max(1, Number(s.dur) || 1))})`
                    )
                    .join(' ، ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-table-heading font-bold text-teal-900 text-xs mb-1">
          ثانياً: جدول الحصص الأسبوعي الرسمي ({c.scheduleSystem === 'continuous' ? 'التوقيت المستمر' : c.scheduleSystem === 'custom' ? 'توقيت مخصص' : 'التوقيت الاعتيادي 08:00-12:00 / 14:00-18:00'}) :
        </div>
        <table className="print-grid-table table-fixed w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)] mb-3 avoid-break">
          <thead>
            <tr className="bg-teal-900 text-white print-exact">
              <th className="border border-slate-400 p-1 w-16 text-center whitespace-nowrap">اليوم</th>
              {scheduleCols.map((col, idx) => (
                <th key={`${col}-${idx}`} className="border border-slate-400 p-1 ltr-inline font-mono-num text-center whitespace-nowrap">
                  {formatHourRangeLabel(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5, 6].map((dayIdx) => (
              <tr key={dayIdx}>
                <td className="border border-slate-400 p-1.5 font-bold bg-teal-50/70 text-teal-950 whitespace-nowrap print-exact">
                  {DAYS_AR[dayIdx]}
                </td>
                {scheduleCols.map((_, colIdx) => {
                  const labels = timetableGrid[`${dayIdx}:${colIdx}`] || [];
                  return (
                    <td
                      key={colIdx}
                      className={`border border-slate-400 p-1 text-center ltr-inline font-semibold ${
                        labels.length > 0 ? 'bg-teal-50/70 text-teal-950 print-exact' : ''
                      }`}
                    >
                      {labels.join(' / ')}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <SignatureBlock isBiof={isBiof} />
          </>
        )}

      {/* 3..6 & 8 PER-SEMESTER CONTENT (SINGLE SEMESTER OR FULL-YEAR S1 + S2) */}
      {semesterBundles.map(({ bundle, prefix }) => {
        const curState = bundle.state;
        const curCurriculum = bundle.curriculum;
        const curCfg = curState.config;
        const curLv = curCurriculum.level;
        const curEvalIds = curLv.evals.map((e) => e.id);
        const curShowAct =
          curState.students.some((st) => st.grades.ACT !== undefined && st.grades.ACT !== '');
        const curSemAR = levelPeriodLabel(curLv);
        const curSemFR = levelPeriodLabel(curLv, 'fr');

        return (
          <React.Fragment key={prefix}>
            {/* OPTIONAL LEVEL / SEMESTER BOOK DIVIDER PAGE (Multi-Bundle Mode) */}
            {semesterBundles.length > 1 && sec.dividers && renderBlankSheet(`print-sec-${prefix}-divider-blank`)}
            {semesterBundles.length > 1 &&
              sec.dividers &&
              renderSheet(
                `${prefix}-divider`,
                `print-sec-${prefix}-divider`,
                <div className="print-divider-frame border-4 border-double border-teal-900 min-h-[250mm] p-8 flex flex-col items-center justify-center text-center gap-6">
                  <div className="text-xs font-bold tracking-wider text-slate-600 uppercase ltr-inline">
                    {curLv.short} · {curSemFR}
                  </div>
                  <div className="w-24 border-b-[3px] border-amber-500" />
                  <h2 className="print-title-font text-4xl font-bold text-teal-950 leading-snug">
                    {curLv.cover}
                  </h2>
                  <div className="text-xl font-bold text-slate-800">{curSemAR}</div>
                  <div className="text-sm text-slate-600 ltr-inline font-semibold">
                    {renderLatexFR(curLv.coverFR)} — {curSemFR}
                  </div>
                  <div className="mt-4 w-4/5 border-2 border-teal-900/40 bg-teal-50/70 rounded-xl p-4 text-xs space-y-2 print-exact">
                    <div>
                      <strong className="text-teal-950">الأقسام المعنية: </strong>
                      <span className="ltr-inline font-bold text-teal-950">
                        {curCfg.classes.map((k) => k.nom).join('  —  ')}
                      </span>
                    </div>
                    <div className="text-slate-700 tabular-nums">
                      الغلاف الأسبوعي: <strong>{curLv.weeklyHours} س</strong>
                      {curLv.coefficient !== undefined ? ` · المعامل: ${curLv.coefficient}` : ''} ·{' '}
                      عدد الدروس: <strong>{curCurriculum.chapters.length}</strong> ·{' '}
                      محطات التقويم: <strong>{curLv.evals.length}</strong>
                    </div>
                  </div>
                </div>,
                { extraClassName: 'print-divider-page', dir: 'rtl', omitFooter: true }
              )}

            {/* 2.5 OFFICIAL NOMINAL STUDENT DIRECTORY (ORDER NO., MASSAR CODE, FULL NAME) */}
            {sec.studentDirectory &&
              curCfg.classes.flatMap((cls) => {
                const list = curState.students.filter((st) => st.classId === cls.id);
                if (!list.length && !options.includeBlankRosters) return [];
                const hasBirthDates = list.some((st) => Boolean(st.birthDate?.trim()));
                const blankCount = Math.max(
                  20,
                  Math.min(48, (Number(cls.g) || 0) + (Number(cls.f) || 0) || 25)
                );

                const rowItems: Array<
                  | { kind: 'student'; st: StudentRecord; num: number }
                  | { kind: 'blank'; num: number }
                > =
                  list.length > 0
                    ? list.map((st, idx) => ({ kind: 'student' as const, st, num: idx + 1 }))
                    : Array.from({ length: blankCount }, (_, idx) => ({
                        kind: 'blank' as const,
                        num: idx + 1,
                      }));

                const chunks = chunkArray(rowItems, rosterPageSize);
                return chunks.map((chunk, partIdx) => {
                  const anchorId = `print-sec-${prefix}-DIR-${cls.id}${partIdx > 0 ? `-p${partIdx}` : ''}`;
                  const isLastChunk = partIdx === chunks.length - 1;
                  const partLabel = chunks.length > 1 ? ` (${partIdx + 1}/${chunks.length})` : '';
                  return renderSheet(
                    `${prefix}-DIR-${cls.id}-p${partIdx}`,
                    anchorId,
                    <>
                      {renderPageHeader(curLv)}
                      <SectionBand
                        ar={`اللائحة الاسمية للتلاميذ (الرقم الترتيبي ورقم مسار) — ${cls.nom}${partLabel}`}
                        fr={`Liste nominative des élèves — ${cls.nom}${partLabel}`}
                      />
                      <div className="text-[length:calc(var(--print-base-size)*0.864)] text-slate-700 mb-2 flex flex-wrap items-center justify-between gap-2 border border-slate-300 bg-teal-50/50 rounded px-2.5 py-1.5 print-exact">
                        <span>
                          <strong>القسم :</strong>{' '}
                          <span className="ltr-inline font-bold text-teal-950">{cls.nom}</span>
                          {' · '}
                          <strong>المستوى :</strong> {curLv.short}
                          {' · '}
                          <strong>العدد الإجمالي :</strong>{' '}
                          <span className="font-mono-num font-bold text-teal-950">
                            {list.length > 0 ? list.length : blankCount}
                          </span>{' '}
                          تلميذ
                        </span>
                        <span>{renderProfYear()}</span>
                      </div>
                      <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)]">
                        <thead>
                          <tr className="bg-teal-900 text-white print-exact">
                            <th className="border border-slate-400 p-1 w-14 text-center whitespace-nowrap">
                              الرقم الترتيبي
                            </th>
                            <th className="border border-slate-400 p-1 w-28 text-center whitespace-nowrap">
                              رقم مسار
                            </th>
                            <th className="border border-slate-400 p-1 text-right">
                              الاسم الكامل
                            </th>
                            {hasBirthDates && (
                              <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">
                                تاريخ الازدياد
                              </th>
                            )}
                            <th className="border border-slate-400 p-1 w-32 text-right">
                              ملاحظات إدارية
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {chunk.map((row) => {
                            if (row.kind === 'student') {
                              const st = row.st;
                              return (
                                <tr key={st.id}>
                                  <td className="border border-slate-400 p-1 text-center font-mono-num font-bold whitespace-nowrap">
                                    {row.num}
                                  </td>
                                  <td className="border border-slate-400 p-1 ltr-inline text-center font-mono-num whitespace-nowrap">
                                    {st.massarCode}
                                  </td>
                                  <td className="border border-slate-400 p-1 font-medium">
                                    {st.fullName}
                                  </td>
                                  {hasBirthDates && (
                                    <td className="border border-slate-400 p-1 ltr-inline text-center font-mono-num whitespace-nowrap">
                                      {st.birthDate || ''}
                                    </td>
                                  )}
                                  <td className="border border-slate-400 p-1">{st.note || ''}</td>
                                </tr>
                              );
                            }
                            return (
                              <tr key={`blank-${row.num}`}>
                                <td className="border border-slate-400 p-1 text-center font-mono-num h-5">
                                  {row.num}
                                </td>
                                <td className="border border-slate-400 p-1" />
                                <td className="border border-slate-400 p-1" />
                                {hasBirthDates && <td className="border border-slate-400 p-1" />}
                                <td className="border border-slate-400 p-1" />
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {/* لا خانة توقيعات في لوائح التلاميذ: الورقة كاملة للائحة */}
                    </>,
                    { extraClassName: tallMargins ? 'print-sheet-roster print-sheet-roster-tight' : 'print-sheet-roster' }
                  );
                });
              })}

            {/* 3. WEEKLY PACING & HOLIDAYS CALENDAR */}
            {sec.pacing &&
              (() => {
                const splitAnnualPacing =
                  Boolean(curLv.annual) &&
                  typeof curLv.s2StartWeek === 'number' &&
                  curLv.s2StartWeek > 1 &&
                  curLv.s2StartWeek <= curLv.weeks.length;
                const pacingSlices = splitAnnualPacing
                  ? [
                      {
                        sheetKey: `${prefix}-pacing`,
                        anchorId: `print-sec-${prefix}-pacing`,
                        startIdx: 0,
                        weeks: curLv.weeks.slice(0, curLv.s2StartWeek! - 1),
                        semLabelAR: 'الأسدس الأول',
                        semLabelFR: 'Semestre 1',
                        showHolidays: false,
                      },
                      {
                        sheetKey: `${prefix}-pacing-s2`,
                        anchorId: `print-sec-${prefix}-pacing-s2`,
                        startIdx: curLv.s2StartWeek! - 1,
                        weeks: curLv.weeks.slice(curLv.s2StartWeek! - 1),
                        semLabelAR: 'الأسدس الثاني',
                        semLabelFR: 'Semestre 2',
                        showHolidays: true,
                      },
                    ]
                  : [
                      {
                        sheetKey: `${prefix}-pacing`,
                        anchorId: `print-sec-${prefix}-pacing`,
                        startIdx: 0,
                        weeks: curLv.weeks,
                        semLabelAR: curSemAR,
                        semLabelFR: curSemFR,
                        showHolidays: true,
                      },
                    ];

                return pacingSlices.map((slice) =>
                  renderSheet(
                    slice.sheetKey,
                    slice.anchorId,
                    <>
                      {renderPageHeader(curLv)}
                      <SectionBand
                        ar={`التوزيع الدوري الأسبوعي الرسمي${isMultiTrack ? ` — ${curLv.short}` : ''} (${slice.semLabelAR})`}
                        fr={`Répartition hebdomadaire${isMultiTrack ? ` — ${curLv.short}` : ''} (${slice.semLabelFR})`}
                      />
                      <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)] mb-3">
                        <thead>
                          <tr className="bg-teal-900 text-white print-exact">
                            <th className="border border-slate-400 p-1 w-9 text-center whitespace-nowrap">ش</th>
                            <th className="border border-slate-400 p-1 text-right">المضمون العلمي</th>
                            <th className="border border-slate-400 p-1 w-12 text-center whitespace-nowrap">س</th>
                            <th className="border border-slate-400 p-1 text-right">محطات التقويم</th>
                            {curCfg.classes.map((k) => (
                              <th key={k.id} className="border border-slate-400 p-1 ltr-inline text-center whitespace-nowrap">
                                {k.nom}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {slice.weeks.map((wk, localIdx) => {
                            const wi = slice.startIdx + localIdx;
                            const lessons = wk.filter(([k]) => k.startsWith('L') || k === 'RV');
                            const evals = wk.filter(([k]) => !k.startsWith('L') && k !== 'RV');
                            const hasDS = evals.some(([k]) => k.startsWith('DS') && !k.endsWith('c'));
                            return (
                              <tr key={wi} className={hasDS ? 'bg-amber-50/40 print-exact' : ''}>
                                <td className="border border-slate-400 p-1 text-center font-bold font-mono-num whitespace-nowrap">
                                  {wi + 1}
                                </td>
                                <td className="border border-slate-400 p-1">
                                  {lessons
                                    .map(([k]) => {
                                      if (k === 'RV') {
                                        return langMode === 'biof'
                                          ? 'Révision et soutien'
                                          : 'مراجعة ودعم';
                                      }
                                      const ch = curCurriculum.chapterMap[k];
                                      if (!ch) return '';
                                      return langMode === 'biof'
                                        ? `Ch.${ch.n}: ${ch.fr}`
                                        : `د${ch.n}: ${ch.ar}`;
                                    })
                                    .filter(Boolean)
                                    .join(' + ') || '—'}
                                </td>
                                <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                  {lessons.map(([, h]) => h).join('+') || '—'}
                                </td>
                                <td className={`border border-slate-400 p-1 ${hasDS ? 'font-semibold text-amber-950' : ''}`}>
                                  {evals
                                    .map(([k]) => getEventName(curLv, k, langMode === 'biof' ? 'fr' : 'ar'))
                                    .join(' · ') || '—'}
                                </td>
                                {curCfg.classes.map((k) => (
                                  <td key={k.id} className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                    {weekRangeLabel(curState, k.id, wi + 1)}
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                          {(() => {
                            const sliceLessonH = slice.weeks.reduce(
                              (acc, wk) =>
                                acc +
                                wk
                                  .filter(([k]) => k.startsWith('L') || k === 'RV')
                                  .reduce((a, [, h]) => a + (Number(h) || 0), 0),
                              0
                            );
                            const sliceEvalH = slice.weeks.reduce(
                              (acc, wk) =>
                                acc +
                                wk
                                  .filter(([k]) => !k.startsWith('L') && k !== 'RV')
                                  .reduce((a, [, h]) => a + (Number(h) || 0), 0),
                              0
                            );
                            return (
                              <tr className="print-total-row bg-teal-50/75 font-bold text-teal-950 print-exact">
                                <td className="border border-slate-400 p-1 text-center whitespace-nowrap">
                                  {isBiof ? 'Tot.' : 'مج'}
                                </td>
                                <td className="border border-slate-400 p-1">
                                  {isBiof
                                    ? `${slice.weeks.length} semaines (${slice.semLabelFR})`
                                    : `المجموع (${slice.weeks.length} أسبوعاً — ${slice.semLabelAR})`}
                                </td>
                                <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                  {sliceLessonH + sliceEvalH}
                                </td>
                                <td className="border border-slate-400 p-1 tabular-nums">
                                  {isBiof
                                    ? `Cours: ${sliceLessonH} h · Éval.: ${sliceEvalH} h`
                                    : `دروس: ${sliceLessonH} س · تقويم: ${sliceEvalH} س`}
                                </td>
                                {curCfg.classes.map((k) => (
                                  <td key={k.id} className="border border-slate-400 p-1 text-center text-slate-500">
                                    —
                                  </td>
                                ))}
                              </tr>
                            );
                          })()}
                        </tbody>
                      </table>

                      {slice.showHolidays && curCfg.holidays.length > 0 && (
                        <div className="mb-2 avoid-break">
                          <div className="print-table-heading font-bold text-teal-900 text-[length:calc(var(--print-base-size)*0.91)] mb-1">
                            العطل وأيام التوقف المعتمدة في برمجة الحصص ({curCfg.holidays.length}) :
                          </div>
                          <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)]">
                            <thead>
                              <tr className="bg-teal-50 text-teal-950 print-exact">
                                <th className="border border-slate-400 p-1 w-9 text-center whitespace-nowrap">ر.ت</th>
                                <th className="border border-slate-400 p-1 text-right">العطلة أو التوقف المعتمد</th>
                                <th className="border border-slate-400 p-1 w-44 text-center">الفترة الزمنية</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sortHolidaysByDate(curCfg.holidays).map((h, hIdx) => (
                                <tr key={`${h.from}-${hIdx}`}>
                                  <td className="border border-slate-400 p-1 text-center font-mono-num">
                                    {hIdx + 1}
                                  </td>
                                  <td className="border border-slate-400 p-1">{h.label}</td>
                                  <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                    {formatDateFR(h.from)}
                                    {h.to && h.to !== h.from ? ` → ${formatDateFR(h.to)}` : ''}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <SignatureBlock isBiof={isBiof} />
                    </>,
                    // جداول التوزيع الدوري مرجعية وكثيفة: كثافة خاصة حتى لا تتجاوز ورقة A4
                    { extraClassName: 'print-sheet-dense' }
                  )
                );
              })()}

            {/* 4. DIAGNOSTIC EVALUATION */}
            {sec.diagnostic &&
              renderSheet(
                `${prefix}-diagnostic`,
                `print-sec-${prefix}-diagnostic`,
                <>
                {renderPageHeader(curLv)}
                <SectionBand
                  ar={`بطاقة التقويم التشخيصي والدعم الوقائي${isMultiTrack ? ` — ${curLv.short}` : ''} (${curSemAR})`}
                  fr={`Évaluation Diagnostique & Remédiation — ${isMultiTrack ? `${curLv.short} · ` : ''}${curSemFR}`}
                />
                <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)] mb-3">
                  <thead>
                    <tr className="bg-teal-900 text-white print-exact">
                      <th className="border border-slate-400 p-1 text-right">المحاور والمكتسبات القبلية</th>
                      <th className="border border-slate-400 p-1 w-1/4 text-right">أنشطة الدعم المنجزة</th>
                      {curCfg.classes.map((k) => (
                        <th key={k.id} className="border border-slate-400 p-1 ltr-inline w-24 text-center whitespace-nowrap">
                          {k.nom}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {curLv.diagnosticItems.map((item) => (
                      <tr key={item.id}>
                        <td className="border border-slate-400 p-1.5">
                          <PrintBadge label={item.badge} />
                          {langMode !== 'biof' && <MathText text={item.ar} />}
                          {langMode === 'bilingual' && (
                            <div className="ltr-inline text-[length:calc(var(--print-base-size)*0.818)] text-slate-600">
                              <MathText text={item.fr} />
                            </div>
                          )}
                          {langMode === 'biof' && (
                            <span className="ltr-inline">
                              <MathText text={item.fr} />
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-400 p-1.5">
                          {curCfg.classes
                            .map((k) => {
                              const n = curState.diagnostic.notes[`${k.id}|${item.id}`];
                              return n ? `${k.nom}: ${n}` : '';
                            })
                            .filter(Boolean)
                            .join(' | ')}
                        </td>
                        {curCfg.classes.map((k) => (
                          <td key={k.id} className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                            {formatDateFR(curState.diagnostic.dates[`${k.id}|${item.id}`])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="print-table-heading font-bold text-teal-900 text-[length:calc(var(--print-base-size)*0.955)] mb-1">
                  تفييء المتعلمين وخطة التدخل والدعم الوقائي :
                </div>
                <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)] mb-2 avoid-break">
                  <thead>
                    <tr className="bg-teal-50 text-teal-950 print-exact">
                      <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">القسم</th>
                      <th className="border border-slate-400 p-1 w-16 text-center whitespace-nowrap">التحكم</th>
                      <th className="border border-slate-400 p-1 w-20 text-center whitespace-nowrap">طور التحكم</th>
                      <th className="border border-slate-400 p-1 w-16 text-center whitespace-nowrap">التعثر</th>
                      <th className="border border-slate-400 p-1 w-20 text-center whitespace-nowrap">مؤشر التحكم</th>
                      <th className="border border-slate-400 p-1 text-right">خطة التدخل والدعم الوقائي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {curCfg.classes.map((k) => {
                      const t = curState.diagnostic.tiers[k.id];
                      const m = Number(t?.mastered) || 0;
                      const d = Number(t?.developing) || 0;
                      const s = Number(t?.struggling) || 0;
                      const tot = m + d + s;
                      const pct = tot > 0 ? Math.round((100 * m) / tot) : null;
                      return (
                        <tr key={k.id}>
                          <td className="border border-slate-400 p-1 text-center font-bold ltr-inline whitespace-nowrap">
                            {k.nom}
                          </td>
                          <td className="border border-slate-400 p-1 text-center font-mono-num">
                            {t && t.mastered !== '' ? t.mastered : '—'}
                          </td>
                          <td className="border border-slate-400 p-1 text-center font-mono-num">
                            {t && t.developing !== '' ? t.developing : '—'}
                          </td>
                          <td className="border border-slate-400 p-1 text-center font-mono-num">
                            {t && t.struggling !== '' ? t.struggling : '—'}
                          </td>
                          <td className="border border-slate-400 p-1 text-center font-bold font-mono-num">
                            {pct !== null ? `${pct}%` : '—'}
                          </td>
                          <td className="border border-slate-400 p-1">{t?.plan || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <SignatureBlock isBiof={isBiof} />
                </>,
                tallMargins && largeTextDenseSheet ? largeTextDenseSheet : undefined
              )}

            {/* 5. CHAPTERS & EVALUATIONS IN CHRONOLOGICAL ORDER */}
            {curCurriculum.order.map(([kind, ref], idx) => [
              // فاصل بداية الأسدس الثاني (الدفتر السنوي)
              sec.dividers &&
              (sec.lessons || sec.evals) &&
              idx === findS2StartOrderIdx(curCurriculum) ? (
                <React.Fragment key={`${prefix}-s2-divider`}>
                  {renderBlankSheet(`print-sec-${prefix}-s2-divider-blank`)}
                  {renderSheet(
                    `${prefix}-s2-divider`,
                    `print-sec-${prefix}-s2-divider`,
                    <div className="print-divider-frame border-4 border-double border-teal-900 min-h-[250mm] p-8 flex flex-col items-center justify-center text-center gap-6">
                      <div className="text-xs font-bold tracking-wider text-slate-600 uppercase ltr-inline">
                        {curLv.short} · Semestre II
                      </div>
                      <div className="w-24 border-b-[3px] border-amber-500" />
                      <h2 className="print-title-font text-5xl font-bold text-teal-950 leading-snug">الأسدس الثاني</h2>
                      <div className="text-xl font-bold text-slate-800">{curLv.cover}</div>
                      <div className="text-sm text-slate-600 ltr-inline font-semibold">
                        {renderLatexFR(curLv.coverFR)} — Semestre II
                      </div>
                      <div className="mt-4 w-4/5 border-2 border-teal-900/40 bg-teal-50/70 rounded-xl p-4 text-xs space-y-2 print-exact">
                        <div>
                          <strong className="text-teal-950">الأقسام المعنية: </strong>
                          <span className="ltr-inline font-bold text-teal-950">
                            {curCfg.classes.map((k) => k.nom).join('  —  ')}
                          </span>
                        </div>
                        {typeof curLv.s2StartWeek === 'number' && (
                          <div className="text-slate-700 tabular-nums">
                            بداية الأسدس الثاني: <strong>الأسبوع {curLv.s2StartWeek}</strong> من التوزيع السنوي
                          </div>
                        )}
                      </div>
                    </div>,
                    { extraClassName: 'print-divider-page', dir: 'rtl', omitFooter: true }
                  )}
                </React.Fragment>
              ) : null,
              (() => {
              if (kind === 'L') {
                if (!sec.lessons) return null;
                const ch = curCurriculum.chapters.find((cItem) => cItem.n === ref);
                if (!ch) return null;
                const chFree = getChapterFreeSessions(curState, curCurriculum, ch.id);
                const capList =
                  langMode === 'biof' && ch.capacitiesFR.length > 0 ? ch.capacitiesFR : ch.capacities;
                const slices = paginateChapterForA4(ch, chFree, curState, options, langMode);

                return slices.map((slice) => {
                  const partLabel = slices.length > 1 ? ` (${slice.partIdx + 1}/${slices.length})` : '';
                  const anchorId = `print-sec-${prefix}-L-${ch.id}-${idx}${slice.partIdx > 0 ? `-p${slice.partIdx}` : ''}`;
                  const sheetKey = `${prefix}-L-${ch.id}-${idx}-p${slice.partIdx}`;

                  return renderSheet(
                    sheetKey,
                    anchorId,
                    <>
                      {renderPageHeader(curLv)}
                      <LessonBand
                        n={ch.n}
                        title={`${langMode === 'biof' ? `Chapitre ${ch.n} : ${ch.fr}` : `الدرس ${ch.n} : ${ch.ar}`}${partLabel}`}
                        sub={langMode === 'bilingual' ? `Chapitre ${ch.n} : ${ch.fr}` : undefined}
                        meta={
                          langMode === 'biof'
                            ? [`Semaines ${ch.w}`, `Volume horaire : ${ch.h} h`]
                            : [`الأسابيع ${ch.w}`, `الغلاف الرسمي: ${ch.h} س`]
                        }
                      />
                      {slice.isFirst && capList.length > 0 && (
                        <div className="text-[length:calc(var(--print-base-size)*0.91)] border border-slate-300 bg-slate-50 rounded px-2.5 py-1.5 mb-2 print-exact avoid-break">
                          <div className="print-head-font font-bold text-teal-950 mb-0.5">
                            {langMode === 'biof' ? 'Capacités attendues' : 'القدرات المنتظرة (التوجيهات التربوية)'}
                          </div>
                          {/* نقاط واضحة في عمودين بدل فقرة متصلة */}
                          <ul
                            dir={langMode === 'biof' ? 'ltr' : 'rtl'}
                            className="grid grid-cols-2 gap-x-5 gap-y-0.5 list-none m-0 p-0"
                          >
                            {capList.map((cap, ci) => (
                              <li key={ci} className="flex items-start gap-1.5 leading-snug">
                                <span className="text-teal-900 font-bold shrink-0">•</span>
                                <span>
                                  <MathText text={cap} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)]">
                        <thead>
                          <tr className="bg-teal-900 text-white print-exact">
                            <th className="border border-slate-400 p-1 text-right">فقرات وعناصر الدرس المنجزة</th>
                            <th
                              className={`border border-slate-400 p-1 text-right ${
                                curCfg.classes.length >= 4 ? 'w-[22%]' : 'w-1/4'
                              }`}
                            >
                              التمارين والواجبات
                            </th>
                            {curCfg.classes.map((k) => (
                              <th
                                key={k.id}
                                className={`border border-slate-400 p-1 ltr-inline text-center whitespace-nowrap ${
                                  curCfg.classes.length >= 4 ? 'w-[76px]' : 'w-24'
                                }`}
                              >
                                {k.nom}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const getClassRowSession = (
                              r: (typeof slice.rows)[number],
                              classId: string
                            ) => {
                              if (r.kind !== 'item') return null;
                              const log = getLogEntry(curState, classId, r.item.id);
                              if (!log.date) return null;
                              const dur = getSessionDisplayHours(
                                r.item,
                                log,
                                curState,
                                classId,
                                curCurriculum.items
                              );
                              return {
                                key: `${log.date}|${dur}`,
                                date: log.date,
                                status: log.status,
                                dur,
                              };
                            };

                            return slice.rows.map((row, rowIdx) => {
                              if (row.kind === 'section') {
                                return (
                                  <tr
                                    key={`sec-${row.secIdx}-${rowIdx}`}
                                    className="print-sec-row bg-teal-50 font-bold text-teal-950 print-exact"
                                  >
                                    <td
                                      colSpan={curCfg.classes.length + 2}
                                      className="border border-slate-400 p-1"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        {langMode !== 'biof' && <MathText text={row.ar} />}
                                        {langMode === 'bilingual' && (
                                          <span className="ltr-inline text-[length:calc(var(--print-base-size)*0.818)] font-normal text-slate-600">
                                            <MathText text={row.fr} />
                                          </span>
                                        )}
                                        {langMode === 'biof' && (
                                          <span className="ltr-inline">
                                            <MathText text={row.fr} />
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              }

                              if (row.kind === 'item') {
                                const it = row.item;
                                return (
                                  <tr key={it.id}>
                                    <td className="border border-slate-400 p-1">
                                      <PrintBadge label={it.badge} />
                                      {langMode !== 'biof' && <MathText text={it.ar} />}
                                      {langMode === 'bilingual' && (
                                        <div className="print-item-fr ltr-inline text-[length:calc(var(--print-base-size)*0.727)] text-slate-500">
                                          <MathText text={it.fr} />
                                        </div>
                                      )}
                                      {langMode === 'biof' && (
                                        <span className="ltr-inline">
                                          <MathText text={it.fr} />
                                        </span>
                                      )}
                                    </td>
                                    <td className="border border-slate-400 p-1">
                                      {curCfg.classes
                                        .map((k) => {
                                          const log = getLogEntry(curState, k.id, it.id);
                                          const txt = [
                                            log.note,
                                            log.homework ? `✎ واجب: ${log.homework}` : '',
                                          ]
                                            .filter(Boolean)
                                            .join(' — ');
                                          return txt
                                            ? curCfg.classes.length > 1
                                              ? `${k.nom}: ${txt}`
                                              : txt
                                            : '';
                                        })
                                        .filter(Boolean)
                                        .join(' | ')}
                                    </td>
                                    {curCfg.classes.map((k) => {
                                      const curInfo = getClassRowSession(row, k.id);
                                      if (!curInfo) {
                                        return (
                                          <td
                                            key={k.id}
                                            className="border border-slate-400 p-1 text-center font-mono-num"
                                          />
                                        );
                                      }
                                      const prevInfo =
                                        rowIdx > 0
                                          ? getClassRowSession(slice.rows[rowIdx - 1], k.id)
                                          : null;
                                      if (prevInfo && prevInfo.key === curInfo.key) {
                                        return null;
                                      }

                                      let spanCount = 1;
                                      let hasInProgress = curInfo.status === 'in_progress';
                                      for (
                                        let nextIdx = rowIdx + 1;
                                        nextIdx < slice.rows.length;
                                        nextIdx++
                                      ) {
                                        const nextInfo = getClassRowSession(
                                          slice.rows[nextIdx],
                                          k.id
                                        );
                                        if (!nextInfo || nextInfo.key !== curInfo.key) break;
                                        spanCount++;
                                        if (nextInfo.status === 'in_progress') {
                                          hasInProgress = true;
                                        }
                                      }

                                      const sessionDurationText = formatSessionDurationAR(
                                        curInfo.dur
                                      );
                                      return (
                                        <td
                                          key={k.id}
                                          rowSpan={spanCount > 1 ? spanCount : undefined}
                                          className={`border border-slate-400 p-1 text-center font-mono-num align-middle ${
                                            spanCount > 1 ? 'print-merged-date' : ''
                                          }`}
                                        >
                                          <div className="leading-tight space-y-0.5">
                                            <div className="ltr-inline whitespace-nowrap">
                                              {formatDateFR(curInfo.date)}
                                              {hasInProgress ? ' (ج)' : ''}
                                            </div>
                                            <div className="text-[length:calc(var(--print-base-size)*0.773)] font-semibold text-teal-900 whitespace-nowrap">
                                              {sessionDurationText}
                                            </div>
                                          </div>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                );
                              }

                              const fs = row.fs;
                              return (
                                <tr key={fs.id} className="bg-amber-50/40 print-exact">
                                  <td className="border border-slate-400 p-1">
                                    <PrintBadge label={fs.kind} />
                                    {fs.title} (
                                    {formatSessionDurationAR(Number(fs.duration) || 1)})
                                    {freeSessionDetail(fs, curState.freeSessions)
                                      ? ` — ${freeSessionDetail(fs, curState.freeSessions)}`
                                      : ''}
                                  </td>
                                  <td className="border border-slate-400 p-1">
                                    {fs.homework ? `✎ ${fs.homework}` : ''}
                                  </td>
                                  {curCfg.classes.map((k) => (
                                    <td
                                      key={k.id}
                                      className="border border-slate-400 p-1 text-center font-mono-num"
                                    >
                                      {k.id === fs.classId ? (
                                        <div className="leading-tight space-y-0.5">
                                          <div className="ltr-inline whitespace-nowrap">{formatDateFR(fs.date)}</div>
                                          <div className="text-[length:calc(var(--print-base-size)*0.773)] font-semibold text-teal-900 whitespace-nowrap">
                                            {formatSessionDurationAR(Number(fs.duration) || 1)}
                                          </div>
                                        </div>
                                      ) : (
                                        ''
                                      )}
                                    </td>
                                  ))}
                                </tr>
                              );
                            });
                          })()}

                          {slice.isLast && (
                            <tr className="print-total-row bg-teal-50/80 font-bold text-teal-950 print-exact">
                              <td className="border border-slate-400 p-1">
                                المجموع المنجز بالدرس (الغلاف الرسمي: {formatHoursLabel(ch.h)} س)
                              </td>
                              <td className="border border-slate-400 p-1 text-center text-[length:calc(var(--print-base-size)*0.773)]">
                                {chFree.length > 0 ? `${chFree.length} حصة دعم/إضافية` : '—'}
                              </td>
                              {curCfg.classes.map((k) => {
                                const doneCnt = ch.items.filter((it) =>
                                  isItemCompleted(getLogEntry(curState, k.id, it.id))
                                ).length;
                                const totalChHours =
                                  ch.items.reduce((acc, it) => {
                                    const log = getLogEntry(curState, k.id, it.id);
                                    return log.date
                                      ? acc +
                                          getLoggedItemHours(
                                            it,
                                            log,
                                            curState,
                                            k.id,
                                            curCurriculum.items
                                          )
                                      : acc;
                                  }, 0) +
                                  chFree
                                    .filter(
                                      (fs) => fs.classId === k.id && fs.kind !== 'تغيب / تعليق'
                                    )
                                    .reduce((acc, fs) => acc + (Number(fs.duration) || 0), 0);
                                return (
                                  <td
                                    key={k.id}
                                    className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap text-[length:calc(var(--print-base-size)*0.773)]"
                                  >
                                    {totalChHours > 0
                                      ? `${doneCnt}/${ch.items.length} · ${formatHoursLabel(totalChHours)} س`
                                      : '—'}
                                  </td>
                                );
                              })}
                            </tr>
                          )}
                        </tbody>
                      </table>
                      {slice.isLast && <SignatureBlock isBiof={isBiof} />}
                    </>
                  );
                });
              }

              if (!sec.evals && !sec.evalPapers) return null;
              const ev = curLv.evals.find((e) => e.id === ref);
              if (!ev) return null;
              const firstMeta = getSharedEvalMeta(curState, ev.id);
              const attachedPaper = firstMeta.subjectPaper;
              const hasEmbeddedPaper = Boolean(
                sec.evalPapers &&
                  attachedPaper &&
                  attachedPaper.includeInPrint !== false &&
                  (attachedPaper.pages.length > 0 || attachedPaper.textContent?.trim())
              );
              // الفرض المنزلي: يُضمَّن موضوعه مباشرة في مكانه داخل البطاقة مع حذف جدول التوقيعات لربح المساحة
              const dmInlineImage = Boolean(
                ev.type === 'DM' && sec.evals && hasEmbeddedPaper && attachedPaper && attachedPaper.pages.length > 0
              );
              const dmInlineText = Boolean(
                ev.type === 'DM' &&
                  sec.evals &&
                  hasEmbeddedPaper &&
                  attachedPaper &&
                  attachedPaper.pages.length === 0 &&
                  attachedPaper.textContent?.trim()
              );
              const dmImgMaxHClass =
                options.orientation === 'landscape'
                  ? curCfg.classes.length > 3 || tallMargins
                    ? 'max-h-[66mm]'
                    : 'max-h-[82mm]'
                  : curCfg.classes.length > 3 || tallMargins
                    ? 'max-h-[140mm]'
                    : 'max-h-[168mm]';
              const firstRec = curState.ev[`${curCfg.classes[0]?.id || 'A'}|${ev.id}`] || {};
              const notifyDate = firstRec.notifyDate || firstMeta.notifyDate;
              const adminDate = firstRec.adminDate || firstMeta.adminDate;
              const classRemarks = curCfg.classes
                .map((k) => {
                  const rem = curState.ev[`${k.id}|${ev.id}`]?.remarks;
                  return rem ? `${k.nom}: ${rem}` : '';
                })
                .filter(Boolean);
              // ترقيم أقسام البطاقة تلقائيا حسب ما يظهر منها (الفرض المنزلي أقسامه أقل)
              let cardSec = 0;
              const nextSec = () => ++cardSec;

              return (
                <React.Fragment key={`${prefix}-E-${ev.id}-${idx}`}>
                {sec.evals &&
                  renderSheet(
                    `${prefix}-E-${ev.id}-${idx}`,
                    `print-sec-${prefix}-E-${ev.id}-${idx}`,
                    <>
                  {renderPageHeader(curLv)}
                  <SectionBand
                    ar={`بطاقة تتبع واستثمار ${ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} رقم ${ev.n} (${ev.id})`}
                    fr={ev.type === 'DS' ? `Analyse du DS N° ${ev.n} (Note 142-08)` : `Devoir à la Maison N° ${ev.n}`}
                  />
                  <div className="text-[length:calc(var(--print-base-size)*0.91)] mb-1 space-y-1 border border-slate-300 rounded px-2 py-1 bg-slate-50/60 print-exact avoid-break">
                    <div>
                      <strong>الدروس المستهدفة:</strong>{' '}
                      {langMode === 'biof' ? ev.chFR : ev.ch}
                      <span className="mr-3">
                        <strong>المدة الرسمية:</strong>{' '}
                        {ev.type === 'DS'
                          ? (ev.durationHours ?? curLv.dsDurationHours ?? 2) === 1
                            ? 'ساعة واحدة (1س)'
                            : 'ساعتان (2س)'
                          : 'ساعة واحدة للتصحيح (1س)'}
                      </span>
                      {firstMeta.subjectRef && (
                        <span className="mr-3">
                          <strong>مرجع الموضوع:</strong>{' '}
                          <span className="ltr-inline">{firstMeta.subjectRef}</span>
                        </span>
                      )}
                    </div>

                  {ev.type === 'DS' && (
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-slate-800">
                        <span>
                          <strong>المواصفات (142-08):</strong> التغطية {firstMeta.coveragePct || '—'}% ·
                          م1: {firstMeta.l1Pct || '—'}% · م2: {firstMeta.l2Pct || '—'}% ·
                          م3: {firstMeta.l3Pct || '—'}%
                        </span>
                        <span>
                          <strong>تاريخ الإخبار:</strong>{' '}
                          <span className="ltr-inline font-mono-num">{formatDateFR(notifyDate) || '—'}</span>
                        </span>
                        <span>
                          <strong>تسليم النقط للإدارة:</strong>{' '}
                          <span className="ltr-inline font-mono-num">{formatDateFR(adminDate) || '—'}</span>
                        </span>
                        <span>
                          <strong>حصة الدعم:</strong>{' '}
                          <span className="ltr-inline font-mono-num">
                            {formatDateFR(firstMeta.remediationDate) || '—'}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Rubric / Component Weights Table (Note 142-08) */}
                  {ev.type === 'DS' && ev.comp && ev.comp.length > 0 && (
                    <CardHeading n={nextSec()} ar="مواصفات الفرض ومكوناته" fr="Spécifications" />
                  )}
                  {ev.type === 'DS' && ev.comp && ev.comp.length > 0 && (
                    <table className="print-ds-table w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)] mb-1 avoid-break">
                      <thead>
                        <tr className="bg-teal-50 text-teal-950 print-exact">
                          <th className="border border-slate-400 p-1 text-right">المكون / المحور</th>
                          <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">نسبة الأهمية</th>
                          <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">النقطة (/20)</th>
                          <th className="border border-slate-400 p-1 w-32 text-center whitespace-nowrap">التمارين الموافقة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ev.comp.map(([compName, pct]) => (
                          <tr key={compName}>
                            <td className="border border-slate-400 p-1">{compName}</td>
                            <td className="border border-slate-400 p-1 text-center font-bold ltr-inline whitespace-nowrap">
                              {pct}%
                            </td>
                            <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                              {firstMeta.compPoints?.[compName] ?? ''}
                            </td>
                            <td className="border border-slate-400 p-1 text-center">
                              {firstMeta.compExercises?.[compName] ?? ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {/* Evaluation Results Table */}
                  <CardHeading n={nextSec()} ar="النتائج حسب الأقسام" fr="Résultats par classe" />
                  <table className="print-ds-table w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)] mb-1 avoid-break">
                    <thead>
                      <tr className="bg-teal-900 text-white print-exact">
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">القسم</th>
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">تاريخ الإنجاز</th>
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">تاريخ التصحيح</th>
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">
                          {ev.type === 'DS' ? 'الحاضرون' : 'المسلمون'}
                        </th>
                        <th className="border border-slate-400 p-1 text-center">
                          {ev.type === 'DS' ? 'المتغيبون (م/غ.م) · استدراك' : 'غير المسلمون'}
                        </th>
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">أعلى / أدنى</th>
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">المعدل</th>
                        <th className="border border-slate-400 p-1 text-center whitespace-nowrap">نسبة النجاح</th>
                      </tr>
                    </thead>
                    <tbody>
                      {curCfg.classes.map((k) => {
                        const st = computeEvalStats(curState, k.id, ev.id);
                        const rec = curState.ev[`${k.id}|${ev.id}`] || {};
                        const absSummary = computeEvalAbsenceSummary(rec);
                        const absJust = absSummary.justified;
                        const absUnjust = absSummary.unjustified;
                        const makeup = absSummary.makeup;
                        const absLabel =
                          ev.type === 'DS'
                            ? absJust || absUnjust || makeup
                              ? `${absJust}/${absUnjust}${makeup ? ` · إ:${makeup}` : ''}`
                              : '0'
                            : String(rec.dmNotSubmitted ?? '');

                        return (
                          <tr key={k.id}>
                            <td className="border border-slate-400 p-1 font-bold ltr-inline text-center whitespace-nowrap">
                              {k.nom}
                            </td>
                            <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                              {formatDateFR(curState.ev[`${k.id}|${ev.g}`]?.date)}
                            </td>
                            <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                              {formatDateFR(curState.ev[`${k.id}|${ev.c}`]?.date)}
                            </td>
                            <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                              {st ? st.n : ''}
                            </td>
                            <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                              {absLabel}
                            </td>
                            <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                              {st ? `${st.max} / ${st.min}` : ''}
                            </td>
                            <td className="border border-slate-400 p-1 text-center font-bold font-mono-num whitespace-nowrap">
                              {st ? st.moy.toFixed(2) : ''}
                            </td>
                            <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                              {st ? `${st.succ.toFixed(1)}%` : ''}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {ev.type === 'DS' &&
                    curCfg.classes.some(
                      (k) =>
                        computeEvalAbsenceSummary(curState.ev[`${k.id}|${ev.id}`]).named.length > 0
                    ) && (
                      <div className="border border-slate-300 bg-slate-50/70 rounded px-2 py-1 mb-2 text-[length:calc(var(--print-base-size)*0.818)] leading-snug avoid-break print-exact">
                        <strong className="text-teal-950">المتغيبون بالأسماء: </strong>
                        {curCfg.classes
                          .map((k) => {
                            const named = computeEvalAbsenceSummary(
                              curState.ev[`${k.id}|${ev.id}`]
                            ).named;
                            if (!named.length) return '';
                            const listStr = named
                              .map((ab) => {
                                const status = ab.justified
                                  ? ab.makeupDone
                                    ? `بمبرر — استدراك ✓${ab.makeupDate ? ` ${formatDateFR(ab.makeupDate)}` : ''}`
                                    : 'بمبرر'
                                  : 'بدون مبرر — 0';
                                return `${ab.fullName} (${status})`;
                              })
                              .join('، ');
                            return curCfg.classes.length > 1 ? `${k.nom}: ${listStr}` : listStr;
                          })
                          .filter(Boolean)
                          .join(' | ')}
                      </div>
                    )}

                  {ev.type === 'DS' && (
                    <>
                      <CardHeading n={nextSec()} ar="توزيع النقط حسب الفئات" fr="Répartition des notes" />
                      <table className="print-ds-table w-full border-collapse text-[length:calc(var(--print-base-size)*0.818)] mb-1 avoid-break">
                        <thead>
                          <tr className="bg-slate-100 print-exact">
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">الفئات</th>
                            {BIN_LABELS.map((b) => (
                              <th key={b} className="border border-slate-400 p-1 ltr-inline text-center whitespace-nowrap">
                                {b}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {curCfg.classes.map((k) => {
                            const st = computeEvalStats(curState, k.id, ev.id);
                            return (
                              <tr key={k.id}>
                                <td className="border border-slate-400 p-1 font-bold ltr-inline text-center whitespace-nowrap">
                                  {k.nom}
                                </td>
                                {BIN_LABELS.map((b, bi) => (
                                  <td key={b} className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                                    {st
                                      ? `${st.bins[bi]} (${Math.round((100 * st.bins[bi]) / st.n)}%)`
                                      : ''}
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>

                      <EvalDistributionSvg
                        series={curCfg.classes
                          .map((k) => {
                            const st = computeEvalStats(curState, k.id, ev.id);
                            return st
                              ? { className: k.nom, bins: st.bins, total: st.n, moy: st.moy }
                              : null;
                          })
                          .filter(
                            (
                              x
                            ): x is {
                              className: string;
                              bins: number[];
                              total: number;
                              moy: number;
                            } => Boolean(x)
                          )}
                      />

                      <CardHeading n={nextSec()} ar="تحليل الأخطاء وأنشطة المعالجة" fr="Analyse et remédiation" />
                      <table className="print-ds-table w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)] mb-1 avoid-break">
                        <thead>
                          <tr className="bg-teal-50 print-exact">
                            <th className="border border-slate-400 p-1 w-20 text-center whitespace-nowrap">التمرين</th>
                            <th className="border border-slate-400 p-1 text-right">الصعوبات والأخطاء المرصودة</th>
                            <th className="border border-slate-400 p-1 text-right">أنشطة الدعم والمعالجة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(
                            firstMeta.exercises ||
                            [1, 2, 3, 4].map((ex) => ({ ex, difficulties: '', remediation: '' }))
                          ).map((ex) => (
                            <tr key={ex.ex}>
                              <td className="border border-slate-400 p-1 text-center font-bold whitespace-nowrap">
                                التمرين {ex.ex}
                              </td>
                              <td className="border border-slate-400 p-1">{ex.difficulties}</td>
                              <td className="border border-slate-400 p-1">{ex.remediation}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}

                  <div className="border border-slate-400 rounded p-2 text-[length:calc(var(--print-base-size)*0.864)] bg-teal-50/30 mb-2 print-exact avoid-break">
                    <strong className="print-head-font text-teal-950">
                      <CardNum n={nextSec()} />
                      قرارات التعديل البيداغوجي وملاحظات القسم:{' '}
                    </strong>
                    {classRemarks.length > 0
                      ? classRemarks.join(' | ')
                      : '....................................................................................'}
                  </div>

                  {ev.type === 'DM' ? (
                    dmInlineImage && attachedPaper ? (
                      <div className="print-dm-inline-box border border-slate-300 rounded bg-white p-1.5 mt-1 flex flex-col flex-1 min-h-0">
                        <div className="flex items-center justify-between gap-2 text-[length:calc(var(--print-base-size)*0.82)] text-teal-950 border-b border-slate-200 pb-1 mb-1.5 px-1">
                          <span className="font-bold">
                            موضوع الفرض المنزلي رقم {ev.n} ({ev.id})
                          </span>
                          <span className="text-slate-600 ltr-inline font-mono-num">
                            {attachedPaper.fileName}
                            {attachedPaper.pages.length > 1
                              ? ` · ص 1/${attachedPaper.pages.length}`
                              : ''}
                          </span>
                        </div>
                        <div className="flex-1 flex items-center justify-center min-h-0">
                          <img
                            src={attachedPaper.pages[0]}
                            alt={`موضوع ${ev.id} صفحة 1`}
                            className={`w-full ${dmImgMaxHClass} object-contain mx-auto block`}
                          />
                        </div>
                      </div>
                    ) : dmInlineText && attachedPaper?.textContent?.trim() ? (
                      <div className="print-dm-inline-box border border-slate-400 rounded p-3 bg-white text-[length:calc(var(--print-base-size)*0.95)] leading-relaxed whitespace-pre-line mt-1 flex-1">
                        <div className="font-bold text-teal-950 border-b border-slate-200 pb-1 mb-2 text-[length:calc(var(--print-base-size)*0.88)]">
                          نص موضوع الفرض المنزلي رقم {ev.n} ({ev.id}) :
                        </div>
                        <MathText text={attachedPaper.textContent} />
                      </div>
                    ) : (
                      <div
                        className={`print-dm-inline-box border border-dashed border-slate-400 rounded flex-1 ${
                          options.orientation === 'landscape' ? 'min-h-[42mm]' : 'min-h-[75mm]'
                        } flex items-center justify-center text-slate-500 text-[length:calc(var(--print-base-size)*0.91)] mt-1.5`}
                      >
                        يُلصق هنا نص موضوع الفرض المنزلي رقم {ev.n}
                      </div>
                    )
                  ) : (
                    <>
                      {hasEmbeddedPaper && attachedPaper ? (
                        <div className="border border-teal-800/40 bg-teal-50/50 rounded p-2.5 text-center text-teal-950 text-[length:calc(var(--print-base-size)*0.91)] mt-1 avoid-break print-exact">
                          <strong>موضوع الفرض المحروس مضمَّن مباشرة في الصفحة الموالية:</strong>{' '}
                          <span className="ltr-inline font-mono-num">{attachedPaper.fileName}</span>{' '}
                          {attachedPaper.pages.length > 0 && `(${attachedPaper.pages.length} صفحة)`}
                        </div>
                      ) : (
                        <div className="border border-dashed border-slate-400 h-10 flex items-center justify-center text-slate-500 text-[length:calc(var(--print-base-size)*0.91)] mt-1 avoid-break">
                          يُلصق هنا نص موضوع الفرض وعناصر الإجابة وسلم التنقيط
                        </div>
                      )}
                      <SignatureBlock isBiof={isBiof} />
                    </>
                  )}
                  </>,
                  ev.type === 'DM'
                    ? {
                        extraClassName: largeTextDenseSheet
                          ? 'print-sheet-dense print-sheet-dm'
                          : 'print-sheet-dm',
                      }
                    : largeTextDenseSheet
                )}

                {/* Embedded Exam Paper Pages (PDF/Image Scans) */}
                {hasEmbeddedPaper &&
                  attachedPaper?.pages.map((src, pIdx) =>
                    dmInlineImage && pIdx === 0
                      ? null
                      : renderSheet(
                          `${prefix}-EP-${ev.id}-${idx}-p${pIdx}`,
                          `print-sec-${prefix}-EP-${ev.id}-${idx}-p${pIdx}`,
                          <>
                            {renderPageHeader(curLv)}
                            <SectionBand
                              ar={`نص موضوع ${ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} ${ev.n} (${ev.id}) — صفحة ${pIdx + 1}/${attachedPaper.pages.length}`}
                              fr={`${ev.id} · Page ${pIdx + 1}/${attachedPaper.pages.length}`}
                            />
                            <div className="border border-slate-300 rounded bg-white p-1.5 flex items-center justify-center">
                              <img
                                src={src}
                                alt={`موضوع ${ev.id} صفحة ${pIdx + 1}`}
                                className={`w-full ${
                                  options.orientation === 'landscape'
                                    ? 'max-h-[145mm]'
                                    : tallMargins
                                      ? 'max-h-[214mm]'
                                      : 'max-h-[234mm]'
                                } object-contain mx-auto block`}
                              />
                            </div>
                          </>
                        )
                  )}

                {/* Embedded Exam Text/LaTeX Content */}
                {hasEmbeddedPaper &&
                  attachedPaper?.textContent?.trim() &&
                  !dmInlineText &&
                  renderSheet(
                    `${prefix}-EP-${ev.id}-${idx}-txt`,
                    `print-sec-${prefix}-EP-${ev.id}-${idx}-txt`,
                    <>
                      {renderPageHeader(curLv)}
                      <SectionBand
                        ar={`نص موضوع ${ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} ${ev.n} (${ev.id})`}
                        fr={`Énoncé — ${ev.id}`}
                      />
                      <div className="border border-slate-400 rounded p-4 bg-white text-[length:calc(var(--print-base-size)*1)] leading-relaxed whitespace-pre-line mb-3">
                        <MathText text={attachedPaper.textContent} />
                      </div>
                      {ev.type !== 'DM' && <SignatureBlock isBiof={isBiof} />}
                    </>
                  )}
                </React.Fragment>
              );
              })(),
            ])}

            {/* 6. STUDENT ROSTERS (POPULATED OR BLANK PRINTABLE TEMPLATE — PAGINATED) */}
            {sec.rosters &&
              (curLv.annual ? ([1, 2] as const) : ([null] as const)).flatMap((period) =>
              curCfg.classes.flatMap((cls) => {
                // الدفتر السنوي: لائحة ومعدل لكل أسدس (المذكرة 142-08)
                const periodEvalIds = period
                  ? curLv.evals.filter((e) => (e.semester ?? 1) === period).map((e) => e.id)
                  : curEvalIds;
                const periodRosterKeys = curShowAct ? [...periodEvalIds, 'ACT'] : periodEvalIds;
                const pSuffix = period ? `-S${period}` : '';
                const periodAR = period ? semesterLabel(period) : curSemAR;
                const periodFR = period ? semesterLabel(period, 'fr') : curSemFR;
                const list = curState.students.filter((st) => st.classId === cls.id);
                if (!list.length && !options.includeBlankRosters) return [];
                const clsCC = list.length ? computeClassCCAverage(curState, cls.id, periodEvalIds) : null;
                const blankCount = Math.max(
                  20,
                  Math.min(48, (Number(cls.g) || 0) + (Number(cls.f) || 0) || 25)
                );

                const rowItems: Array<
                  | { kind: 'student'; st: StudentRecord; num: number }
                  | { kind: 'blank'; num: number }
                > =
                  list.length > 0
                    ? list.map((st, idx) => ({ kind: 'student' as const, st, num: idx + 1 }))
                    : Array.from({ length: blankCount }, (_, idx) => ({
                        kind: 'blank' as const,
                        num: idx + 1,
                      }));

                const chunks = chunkArray(rowItems, rosterPageSize);
                return chunks.map((chunk, partIdx) => {
                  const anchorId = `print-sec-${prefix}-ST-${cls.id}${pSuffix}${partIdx > 0 ? `-p${partIdx}` : ''}`;
                  const isLastChunk = partIdx === chunks.length - 1;
                  const partLabel = chunks.length > 1 ? ` (${partIdx + 1}/${chunks.length})` : '';
                  return renderSheet(
                    `${prefix}-ST-${cls.id}${pSuffix}-p${partIdx}`,
                    anchorId,
                    <>
                      {renderPageHeader(curLv)}
                      <SectionBand
                        ar={`لائحة التلاميذ ونقط المراقبة المستمرة — ${cls.nom} (${periodAR})${partLabel}`}
                        fr={`Liste des élèves & CC — ${cls.nom} (${periodFR})${partLabel}`}
                      />
                      <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.864)]">
                        <thead>
                          <tr className="bg-teal-900 text-white print-exact">
                            <th className="border border-slate-400 p-1 w-8 text-center whitespace-nowrap">ر.ت</th>
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">رقم مسار</th>
                            <th className="border border-slate-400 p-1 text-right">الاسم الكامل</th>
                            {periodEvalIds.map((id) => (
                              <th key={id} className="border border-slate-400 p-1 ltr-inline text-center whitespace-nowrap">
                                {id}
                              </th>
                            ))}
                            {curShowAct && <th className="border border-slate-400 p-1 text-center whitespace-nowrap">أنشطة</th>}
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">المعدل</th>
                            <th className="border border-slate-400 p-1 text-right">ملاحظات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {chunk.map((row) => {
                            if (row.kind === 'student') {
                              const st = row.st;
                              const avg = computeStudentCCAverage(st, curCfg.activitiesWeight, periodEvalIds);
                              return (
                                <tr key={st.id}>
                                  <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                                    {row.num}
                                  </td>
                                  <td className="border border-slate-400 p-1 ltr-inline text-center font-mono-num whitespace-nowrap">
                                    {st.massarCode}
                                  </td>
                                  <td className="border border-slate-400 p-1">{st.fullName}</td>
                                  {periodRosterKeys.map((k) => (
                                    <td key={k} className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                                      {st.grades[k] ?? ''}
                                    </td>
                                  ))}
                                  <td className="border border-slate-400 p-1 text-center font-bold font-mono-num whitespace-nowrap">
                                    {avg !== null ? avg.toFixed(2) : ''}
                                  </td>
                                  <td className="border border-slate-400 p-1">{st.note || ''}</td>
                                </tr>
                              );
                            }
                            return (
                              <tr key={`blank-${row.num}`}>
                                <td className="border border-slate-400 p-1 text-center font-mono-num h-5">
                                  {row.num}
                                </td>
                                <td className="border border-slate-400 p-1" />
                                <td className="border border-slate-400 p-1" />
                                {periodRosterKeys.map((k) => (
                                  <td key={k} className="border border-slate-400 p-1" />
                                ))}
                                <td className="border border-slate-400 p-1" />
                                <td className="border border-slate-400 p-1" />
                              </tr>
                            );
                          })}
                          {isLastChunk && (
                            <tr className="print-total-row bg-teal-50 font-bold print-exact">
                              <td colSpan={periodRosterKeys.length + 3} className="border border-slate-400 p-1 text-left">
                                المعدل العام للمراقبة المستمرة ({list.length > 0 ? `${list.length} تلميذ` : 'نموذج للتعبئة اليدوية'}) :
                              </td>
                              <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                                {clsCC !== null ? clsCC.toFixed(2) : '—'}
                              </td>
                              <td className="border border-slate-400 p-1" />
                            </tr>
                          )}
                        </tbody>
                      </table>
                      {/* لا خانة توقيعات في لوائح التلاميذ: الورقة كاملة للائحة */}
                    </>,
                    { extraClassName: tallMargins ? 'print-sheet-roster print-sheet-roster-tight' : 'print-sheet-roster' }
                  );
                });
              }))}

            {/* 8. END-OF-SEMESTER BILAN (ورقة ثانية «تابع» إذا تجاوزت A4) */}
            {sec.bilan && (() => {
              const bilanSplit = bilanNeedsSplit(curState, curCurriculum, options);
              const bilanTail = (
                <>
                {(() => {
                  const classRemediations = curCfg.classes
                    .map((k) => ({
                      cls: k,
                      transitions: computeClassRemediationImpact(curState, curCurriculum, k.id),
                    }))
                    .filter((item) => item.transitions.length > 0);
                  if (!classRemediations.length) return null;
                  return (
                    <div className="mb-2 avoid-break">
                      <div className="print-table-heading font-bold text-teal-900 text-[length:calc(var(--print-base-size)*0.955)] mb-1">
                        قياس أثر الدعم البيداغوجي بين الفروض المحروسة :
                      </div>
                      <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.818)]">
                        <thead>
                          <tr className="bg-teal-50 text-teal-950 print-exact">
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">القسم</th>
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">الانتقال</th>
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">متوسط التطور</th>
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">متعثرون (&lt;10)</th>
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">استدركوا (≥10)</th>
                            <th className="border border-slate-400 p-1 text-center whitespace-nowrap">تحسن فئة التعثر</th>
                          </tr>
                        </thead>
                        <tbody>
                          {classRemediations.flatMap(({ cls, transitions }) =>
                            transitions.map((tr) => {
                              const sign = tr.avgDelta >= 0 ? '+' : '';
                              const sSign =
                                tr.strugglingAvgDelta !== null && tr.strugglingAvgDelta >= 0 ? '+' : '';
                              return (
                                <tr key={`${cls.id}-${tr.fromEvalId}-${tr.toEvalId}`}>
                                  <td className="border border-slate-400 p-1 text-center font-bold ltr-inline whitespace-nowrap">
                                    {cls.nom}
                                  </td>
                                  <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                    {tr.fromEvalId} → {tr.toEvalId}
                                  </td>
                                  <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num font-bold whitespace-nowrap">
                                    {sign}
                                    {tr.avgDelta.toFixed(2)}
                                  </td>
                                  <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                                    {tr.strugglingBefore}
                                  </td>
                                  <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                    {tr.recoveredCount}
                                    {tr.recoveryPct !== null ? ` (${tr.recoveryPct}%)` : ''}
                                  </td>
                                  <td className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                                    {tr.improvedStrugglingCount}
                                    {tr.strugglingAvgDelta !== null
                                      ? ` (${sSign}${tr.strugglingAvgDelta.toFixed(2)})`
                                      : ''}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

                <div className="border border-slate-400 rounded p-2.5 text-[length:calc(var(--print-base-size)*0.955)] mb-3 min-h-[48px] avoid-break">
                  <strong>خلاصة الحصيلة والتعديلات البيداغوجية المقترحة: </strong>
                  {curState.bilanSummary || '............................................................................................'}
                </div>

                <SignatureBlock isBiof={isBiof} />
                </>
              );
              return (
                <>
                  {renderSheet(
                    `${prefix}-bilan`,
                    `print-sec-${prefix}-bilan`,
                    <>

                {renderPageHeader(curLv)}
                <SectionBand
                  ar={`الحصيلة الإجمالية لتنفيذ البرنامج ونتائج التقويم${isMultiTrack ? ` — ${curLv.short}` : ''} (${curSemAR})`}
                  fr={`Bilan Pédagogique & Évaluation — ${isMultiTrack ? `${curLv.short} · ` : ''}${curSemFR}`}
                />
                <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)] mb-3">
                  <thead>
                    <tr className="bg-teal-900 text-white print-exact">
                      <th className="border border-slate-400 p-1 text-right">الدرس</th>
                      <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">الغلاف الرسمي (س)</th>
                      {curCfg.classes.map((k) => (
                        <th key={k.id} className="border border-slate-400 p-1 ltr-inline text-center whitespace-nowrap">
                          {k.nom} (المنجز)
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {curCurriculum.chapters.map((ch) => (
                      <tr key={ch.id}>
                        <td className="border border-slate-400 p-1">
                          {ch.n}. {langMode === 'biof' ? ch.fr : ch.ar}
                        </td>
                        <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">{ch.h}</td>
                        {curCfg.classes.map((k) => {
                          const doneH = ch.items.reduce((a, it) => {
                            const log = getLogEntry(curState, k.id, it.id);
                            return log.date
                              ? a +
                                  getLoggedItemHours(
                                    it,
                                    log,
                                    curState,
                                    k.id,
                                    curCurriculum.items
                                  )
                              : a;
                          }, 0);
                          return (
                            <td key={k.id} className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                              {formatHoursLabel(doneH)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr className="print-total-row bg-teal-50 font-bold print-exact">
                      <td className="border border-slate-400 p-1">المجموع العام ونسبة الإنجاز</td>
                      <td className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                        {curCurriculum.totalResourceHours}
                      </td>
                      {curCfg.classes.map((k) => {
                        const p = computeProgress(curState, curCurriculum, k.id);
                        return (
                          <td key={k.id} className="border border-slate-400 p-1 text-center ltr-inline font-mono-num whitespace-nowrap">
                            {formatHoursLabel(p.hours)} h ({p.pct}%)
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>

                {(curLv.annual
                  ? [
                      {
                        key: 'S1',
                        title: 'نتائج المراقبة المستمرة — الأسدس الأول',
                        evals: curLv.evals.filter((e) => (e.semester ?? 1) === 1),
                      },
                      {
                        key: 'S2',
                        title: 'نتائج المراقبة المستمرة — الأسدس الثاني',
                        evals: curLv.evals.filter((e) => e.semester === 2),
                      },
                    ]
                  : [{ key: 'ALL', title: '', evals: curLv.evals }]
                )
                  .filter((grp) => grp.evals.length > 0)
                  .map((grp) => {
                    const grpIds = grp.evals.map((e) => e.id);
                    return (
                      <div key={grp.key} className="mb-3 avoid-break">
                        {grp.title && (
                          <div className="print-table-heading font-bold text-teal-900 text-[length:calc(var(--print-base-size)*0.955)] mb-1">
                            {grp.title} :
                          </div>
                        )}
                        <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)]">
                          <thead>
                            <tr className="bg-teal-50 text-teal-950 print-exact">
                              <th className="border border-slate-400 p-1 text-center whitespace-nowrap">القسم</th>
                              {grp.evals.map((e) => (
                                <th key={e.id} className="border border-slate-400 p-1 ltr-inline text-center whitespace-nowrap">
                                  {e.id}
                                </th>
                              ))}
                              <th className="border border-slate-400 p-1 text-center whitespace-nowrap">معدل المراقبة</th>
                            </tr>
                          </thead>
                          <tbody>
                            {curCfg.classes.map((k) => {
                              const ccAvg = computeClassCCAverage(curState, k.id, grpIds);
                              return (
                                <tr key={k.id}>
                                  <td className="border border-slate-400 p-1 font-bold ltr-inline text-center whitespace-nowrap">
                                    {k.nom}
                                  </td>
                                  {grp.evals.map((e) => {
                                    const st = computeEvalStats(curState, k.id, e.id);
                                    return (
                                      <td key={e.id} className="border border-slate-400 p-1 text-center font-mono-num whitespace-nowrap">
                                        {st ? st.moy.toFixed(2) : ''}
                                      </td>
                                    );
                                  })}
                                  <td className="border border-slate-400 p-1 text-center font-bold font-mono-num whitespace-nowrap">
                                    {ccAvg !== null ? ccAvg.toFixed(2) : ''}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    );
                  })}

                {!bilanSplit && bilanTail}
                    </>,
                    largeTextDenseSheet
                  )}
                  {bilanSplit &&
                    renderSheet(
                      `${prefix}-bilan-p2`,
                      `print-sec-${prefix}-bilan-p2`,
                      <>
                        {renderPageHeader(curLv)}
                <SectionBand
                  ar={`الحصيلة الإجمالية لتنفيذ البرنامج ونتائج التقويم${isMultiTrack ? ` — ${curLv.short}` : ''} (${curSemAR}) — تابع`}
                  fr={`Bilan Pédagogique & Évaluation — ${isMultiTrack ? `${curLv.short} · ` : ''}${curSemFR} (suite)`}
                />
                        {bilanTail}
                      </>,
                      largeTextDenseSheet
                    )}
                </>
              );
            })()}
          </React.Fragment>
        );
      })}

      {/* 7. ADMINISTRATIVE REGISTERS: MEETINGS & ABSENCES */}
      {sec.admin &&
        renderSheet(
          'admin',
          'print-sec-admin',
          <>
        <PageHeader />
        <SectionBand
          ar="سجل الاجتماعات والمجالس التربوية وسجل الرخص والتغيبات"
          fr="Registre des Réunions, Conseils & Absences"
        />

        <div className="print-table-heading font-bold text-teal-900 text-xs mb-1">
          أولاً: سجل الاجتماعات واللقاءات والمجالس التربوية :
        </div>
        <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)] mb-4">
          <thead>
            <tr className="bg-teal-900 text-white print-exact">
              <th className="border border-slate-400 p-1 w-9 text-center whitespace-nowrap">ر.ت</th>
              <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">التاريخ</th>
              <th className="border border-slate-400 p-1 w-1/4 text-right">نوع المجلس / اللقاء</th>
              <th className="border border-slate-400 p-1 text-right">جدول الأعمال والتوصيات والقرارات</th>
              <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">الإمضاء</th>
            </tr>
          </thead>
          <tbody>
            {(combinedMeetings.length > 0
              ? combinedMeetings
              : [
                  {
                    id: 'EMPTY_M',
                    date: '',
                    type: 'المجلس التعليمي لمادة الرياضيات',
                    agenda: '',
                    decisions: '',
                  },
                ]
            ).map((m, idx) => (
              <tr key={`${m.id}-${idx}`}>
                <td className="border border-slate-400 p-1.5 text-center font-mono-num whitespace-nowrap">
                  {idx + 1}
                </td>
                <td className="border border-slate-400 p-1.5 text-center ltr-inline font-mono-num whitespace-nowrap">
                  {formatDateFR(m.date)}
                </td>
                <td className="border border-slate-400 p-1.5 font-semibold">{m.type}</td>
                <td className="border border-slate-400 p-1.5">
                  {[m.agenda, m.decisions].filter(Boolean).join(' — ')}
                </td>
                <td className="border border-slate-400 p-1.5" />
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-table-heading font-bold text-teal-900 text-xs mb-1">
          ثانياً: سجل الرخص والتغيبات الإدارية المبررة :
        </div>
        <table className="w-full border-collapse text-[length:calc(var(--print-base-size)*0.91)] mb-3">
          <thead>
            <tr className="bg-teal-900 text-white print-exact">
              <th className="border border-slate-400 p-1 w-9 text-center whitespace-nowrap">ر.ت</th>
              <th className="border border-slate-400 p-1 w-1/4 text-right">نوع الرخصة / التغيب</th>
              <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">من</th>
              <th className="border border-slate-400 p-1 w-24 text-center whitespace-nowrap">إلى</th>
              <th className="border border-slate-400 p-1 w-16 text-center whitespace-nowrap">الأيام</th>
              <th className="border border-slate-400 p-1 text-right">المرجع الإداري / الوثيقة</th>
            </tr>
          </thead>
          <tbody>
            {(combinedAbsences.length > 0
              ? combinedAbsences
              : [{ id: 'EMPTY_A', type: '— لا توجد رخص مسجلة —', from: '', to: '', days: '', reference: '' }]
            ).map((a, idx) => (
              <tr key={`${a.id}-${idx}`}>
                <td className="border border-slate-400 p-1.5 text-center font-mono-num whitespace-nowrap">
                  {idx + 1}
                </td>
                <td className="border border-slate-400 p-1.5">{a.type}</td>
                <td className="border border-slate-400 p-1.5 text-center ltr-inline font-mono-num whitespace-nowrap">
                  {formatDateFR(a.from)}
                </td>
                <td className="border border-slate-400 p-1.5 text-center ltr-inline font-mono-num whitespace-nowrap">
                  {formatDateFR(a.to)}
                </td>
                <td className="border border-slate-400 p-1.5 text-center font-mono-num whitespace-nowrap">
                  {a.days}
                </td>
                <td className="border border-slate-400 p-1.5">{a.reference}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <SignatureBlock isBiof={isBiof} />
          </>
        )}
    </div>
  );
};
