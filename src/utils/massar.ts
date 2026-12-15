import * as XLSX from 'xlsx';
import type { StudentRecord } from '../types';
import { computeStudentCCAverage } from './schedule';

export interface MassarColumnMapping {
  headerRowIdx: number;
  startDataRowIdx?: number;
  stopOnEmptyCodeAndName?: boolean;
  internalIdCol?: number;
  codeCol: number;
  fullNameCol: number;
  lastNameCol: number;
  firstNameCol: number;
  birthDateCol?: number;
  genderCol: number;
  noteCol: number;
  gradeCols: Record<string, number>;
}

export interface MassarParsedSheet {
  sheetName: string;
  formatDetected: 'notescc' | 'generic';
  detectedClassName: string;
  detectedLevelName: string;
  detectedSemester?: 1 | 2;
  students: StudentRecord[];
  rawRows: unknown[][];
  mapping: MassarColumnMapping;
  columnHeaders: Array<{ colIdx: number; label: string }>;
  detectedColumns: {
    hasInternalId: boolean;
    hasCode: boolean;
    hasName: boolean;
    hasBirthDate: boolean;
    gradeKeys: string[];
    hasNotes: boolean;
    hasGender: boolean;
  };
  genderCounts: {
    boys: number;
    girls: number;
  };
  warnings: string[];
}

export interface MassarWorkbookAnalysis {
  fileName: string;
  defaultSelectedIdx: number;
  sheets: MassarParsedSheet[];
}

function normalizeDigits(str: string): string {
  return str
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

function cleanText(raw: unknown): string {
  return String(raw ?? '')
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseGradeCell(raw: unknown): number | '' {
  const s = normalizeDigits(cleanText(raw)).replace(',', '.');
  if (!s || s === '-' || s === '—' || s === 'غ' || s === 'abs') return '';
  const parsed = parseFloat(s);
  if (Number.isNaN(parsed) || parsed < 0 || parsed > 20) return '';
  return parsed;
}

function parseBirthDateCell(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const d = String(raw.getDate()).padStart(2, '0');
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const y = raw.getFullYear();
    return `${d}/${m}/${y}`;
  }
  if (typeof raw === 'number' && raw > 1000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const dd = String(parsed.d).padStart(2, '0');
      const mm = String(parsed.m).padStart(2, '0');
      return `${dd}/${mm}/${parsed.y}`;
    }
  }
  return normalizeDigits(cleanText(raw));
}

function isMassarCodePattern(val: string): boolean {
  return /^[A-Za-z]\d{7,11}$/.test(normalizeDigits(val).trim());
}

function isGenericSheetName(name: string): boolean {
  return /^(sheet|feuil|feuille|ورقة|notescc)\s*\d*$/i.test(name.trim());
}

function detectSemesterFromRows(rows: unknown[][]): 1 | 2 | undefined {
  for (let i = 0; i < Math.min(rows.length, 16); i++) {
    const row = rows[i] || [];
    for (let j = 0; j < row.length; j++) {
      const cell = normalizeDigits(cleanText(row[j]));
      if (!cell) continue;
      if (/(?:الدورة|الأسدوس|الأسدس|semestre)\s*(?:[:：\-]?\s*)?(?:الثانية|الثاني|2\b|ii\b)/i.test(cell)) {
        return 2;
      }
      if (/(?:الدورة|الأسدوس|الأسدس|semestre)\s*(?:[:：\-]?\s*)?(?:الأولى|الاولى|الأول|الاول|1\b|i\b)/i.test(cell)) {
        return 1;
      }
    }
  }
  return undefined;
}

function detectClassNameFromRows(rows: unknown[][], sheetName: string): string {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const row = rows[i] || [];
    for (let j = 0; j < row.length; j++) {
      const cell = cleanText(row[j]);
      if (!cell) continue;

      const inlineMatch = cell.match(
        /(?:القسم|الفصل|classe|class|section|groupe)\s*[:：\-]?\s*(.+)$/i
      );
      if (inlineMatch && inlineMatch[1]) {
        const candidate = inlineMatch[1].trim();
        if (candidate && candidate.length <= 40 && !/(الأستاذ|المادة|المستوى)/i.test(candidate)) {
          return candidate;
        }
      }

      if (/^(القسم|الفصل|classe|class|section)\s*[:：]?$/i.test(cell)) {
        for (let k = j + 1; k < Math.min(row.length, j + 5); k++) {
          const val = cleanText(row[k]);
          if (val && val.length <= 40) return val;
        }
      }
    }
  }
  return isGenericSheetName(sheetName) ? '' : sheetName.trim();
}

function detectGender(raw: string): 'boy' | 'girl' | null {
  const v = cleanText(raw).toLowerCase();
  if (!v) return null;
  if (/^(ذكر|ذ|m|g|masculin|garçon|garcon|boy|male)$/i.test(v)) return 'boy';
  if (/^(أنثى|انثى|أ|ف|f|féminin|feminin|fille|girl|female)$/i.test(v)) return 'girl';
  return null;
}

function colIdxToLetter(idx: number): string {
  let n = idx;
  let out = '';
  while (n >= 0) {
    out = String.fromCharCode((n % 26) + 65) + out;
    n = Math.floor(n / 26) - 1;
  }
  return out;
}

function buildColumnHeaders(
  rows: unknown[][],
  headerRowIdx: number
): Array<{ colIdx: number; label: string }> {
  const maxCols = Math.min(
    30,
    rows.slice(0, 35).reduce((m, r) => Math.max(m, r ? r.length : 0), 0)
  );
  const headerRow = headerRowIdx >= 0 ? rows[headerRowIdx] || [] : [];
  const list: Array<{ colIdx: number; label: string }> = [];
  for (let c = 0; c < maxCols; c++) {
    const title = cleanText(headerRow[c]);
    const letter = colIdxToLetter(c);
    list.push({
      colIdx: c,
      label: title ? `${letter} — ${title}` : `العمود ${letter}`,
    });
  }
  return list;
}

function detectGradeColumnsFromHeader(
  rowCells: string[],
  subHeaderCells: string[] = [],
  startColIdx = 0
): { gradeCols: Record<string, number>; noteCol: number; genderCol: number } {
  const gradeCols: Record<string, number> = {};
  let noteCol = -1;
  let genderCol = -1;

  for (let colIdx = startColIdx; colIdx < rowCells.length; colIdx++) {
    const mainCell = rowCells[colIdx] || '';
    const subCell = subHeaderCells[colIdx] || '';

    // In merged Massar headers (e.g. G16:H16), G16 holds title and H16 is empty while H17 might hold Date/Obs
    const effectiveMain =
      mainCell || (subCell && /(نقط|note)/i.test(subCell) ? rowCells[colIdx - 1] || '' : '');
    const combined = `${effectiveMain} ${subCell}`.trim();
    if (!combined) continue;

    // Skip date/absence sub-columns under merged headers
    if (/(تاريخ|\bdate\b|غياب|غائب|\babs\b)/i.test(subCell) && !/(نقطة|note)/i.test(subCell)) {
      continue;
    }

    const norm = normalizeDigits(combined)
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (
      noteCol < 0 &&
      /(ملاحظة|ملاحظات|تقدير|observation|remarque|appréciation|appreciation)/i.test(norm)
    ) {
      noteCol = colIdx;
      continue;
    }

    if (genderCol < 0 && /(^الجنس$|^النوع$|\bsexe\b|\bgenre\b)/i.test(norm)) {
      genderCol = colIdx;
      continue;
    }

    if (/(moyenne|total|المعدل|المجموع|الرتبة|rang|coeff|معامل)/i.test(norm)) {
      continue;
    }

    const isHomework = /(?:منزلي|\bdm\b|maison)/i.test(norm);
    const matchNum = (n: number, ordRegex: RegExp): boolean =>
      new RegExp(`(?:^|\\D)${n}(?:$|\\D)`).test(norm) || ordRegex.test(norm);

    const nums: Array<[number, RegExp]> = [
      [1, /(?:الأول|الاول|1er|1ère|\bi\b)/i],
      [2, /(?:الثاني|2ème|2eme|2e|\bii\b)/i],
      [3, /(?:الثالث|3ème|3eme|3e|\biii\b)/i],
      [4, /(?:الرابع|4ème|4eme|4e|\biv\b)/i],
      [5, /(?:الخامس|5ème|5eme|5e|\bv\b)/i],
      [6, /(?:السادس|6ème|6eme|6e|\bvi\b)/i],
      [7, /(?:السابع|7ème|7eme|7e|\bvii\b)/i],
      [8, /(?:الثامن|8ème|8eme|8e|\bviii\b)/i],
    ];

    if (isHomework) {
      for (const [n, ordRe] of nums) {
        if (new RegExp(`dm\\s*${n}(?!\\d)`, 'i').test(norm) || matchNum(n, ordRe)) {
          gradeCols[`DM${n}`] = colIdx;
        }
      }
      continue;
    }

    if (
      /(?:\bds\s*\d|\bcc\s*\d|\bc\s*[1-8]\b|devoir|محروس|الفرض|فرض|المراقبة|مراقبة|contr[oô]le|\bnote\s*\d|النقطة)/i.test(
        norm
      )
    ) {
      for (const [n, ordRe] of nums) {
        if (
          new RegExp(`(?:ds|cc|c|note)\\s*${n}(?!\\d)`, 'i').test(norm) ||
          matchNum(n, ordRe)
        ) {
          gradeCols[`DS${n}`] = colIdx;
        }
      }
      continue;
    }

    if (/\bact\b|activités?|activites?|الأنشطة|أنشطة|مواظبة/i.test(norm)) {
      gradeCols['ACT'] = colIdx;
    }
  }

  return { gradeCols, noteCol, genderCol };
}

export function reparseMassarSheetWithMapping(
  rows: unknown[][],
  sheetName: string,
  defaultClassId: string,
  mapping: MassarColumnMapping,
  warnings: string[] = [],
  options?: {
    formatDetected?: 'notescc' | 'generic';
    detectedClassName?: string;
    detectedLevelName?: string;
    detectedSemester?: 1 | 2;
  }
): MassarParsedSheet {
  const formatDetected = options?.formatDetected ?? 'generic';
  const detectedClassName =
    options?.detectedClassName || detectClassNameFromRows(rows, sheetName);
  const detectedLevelName = options?.detectedLevelName || '';
  const detectedSemester = options?.detectedSemester ?? detectSemesterFromRows(rows);

  const {
    headerRowIdx,
    startDataRowIdx,
    stopOnEmptyCodeAndName = false,
    internalIdCol = -1,
    codeCol,
    fullNameCol,
    lastNameCol,
    firstNameCol,
    birthDateCol = -1,
    genderCol,
    noteCol,
    gradeCols,
  } = mapping;

  const firstDataIdx =
    typeof startDataRowIdx === 'number'
      ? Math.max(0, startDataRowIdx)
      : Math.max(0, headerRowIdx + 1);

  const students: StudentRecord[] = [];
  const seenKeys = new Set<string>();
  let boys = 0;
  let girls = 0;

  for (let i = firstDataIdx; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row.length) {
      if (stopOnEmptyCodeAndName) break;
      continue;
    }

    const rawCodeCell = codeCol >= 0 ? row[codeCol] : '';
    const massarCode =
      codeCol >= 0 ? normalizeDigits(cleanText(rawCodeCell)).toUpperCase() : '';

    let fullName = '';
    if (lastNameCol >= 0 && firstNameCol >= 0 && lastNameCol !== firstNameCol) {
      const last = cleanText(row[lastNameCol]);
      const first = cleanText(row[firstNameCol]);
      fullName = `${last} ${first}`.replace(/\s+/g, ' ').trim();
    } else if (fullNameCol >= 0) {
      // For merged D:E (e.g. NotesCC), read Column D ONLY and ignore Column E
      fullName = cleanText(row[fullNameCol]);
    }

    // NotesCC exact specification: stop immediately when BOTH Column C (code) & Column D (name) are empty
    if (stopOnEmptyCodeAndName && !massarCode && !fullName) {
      break;
    }

    if (!fullName && !massarCode) continue;

    if (
      /^(المجموع|المعدل|أعلى|أدنى|نسبة|عدد التلاميذ|total|moyenne|max|min|taux|nom complet|الاسم الكامل)$/i.test(
        fullName
      ) ||
      /^(رمز مسار|رقم مسار|رقم التلميذ|code massar|cne)$/i.test(massarCode)
    ) {
      continue;
    }

    const dedupKey = (massarCode || fullName).trim().toLowerCase();
    if (!dedupKey || seenKeys.has(dedupKey)) continue;
    seenKeys.add(dedupKey);

    const internalId = internalIdCol >= 0 ? cleanText(row[internalIdCol]) : '';
    const birthDate = birthDateCol >= 0 ? parseBirthDateCell(row[birthDateCol]) : '';

    if (genderCol >= 0) {
      const g = detectGender(cleanText(row[genderCol]));
      if (g === 'boy') boys++;
      else if (g === 'girl') girls++;
    }

    const grades: Record<string, number | ''> = {};
    Object.entries(gradeCols).forEach(([gKey, colIdx]) => {
      if (colIdx < 0) return;
      const val = parseGradeCell(row[colIdx]);
      if (val !== '') {
        grades[gKey] = val;
      }
    });

    const note = noteCol >= 0 ? cleanText(row[noteCol]) : '';

    students.push({
      id: `ST_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      classId: defaultClassId,
      massarCode,
      fullName: fullName || massarCode,
      ...(internalId ? { internalId } : {}),
      ...(birthDate ? { birthDate } : {}),
      grades,
      note,
    });
  }

  return {
    sheetName,
    formatDetected,
    detectedClassName,
    detectedLevelName,
    ...(detectedSemester ? { detectedSemester } : {}),
    students,
    rawRows: rows,
    mapping,
    columnHeaders: buildColumnHeaders(rows, headerRowIdx),
    detectedColumns: {
      hasInternalId: internalIdCol >= 0,
      hasCode: codeCol >= 0,
      hasName:
        fullNameCol >= 0 ||
        (lastNameCol >= 0 && firstNameCol >= 0 && lastNameCol !== firstNameCol),
      hasBirthDate: birthDateCol >= 0,
      gradeKeys: Object.entries(gradeCols)
        .filter(([, idx]) => idx >= 0)
        .map(([k]) => k),
      hasNotes: noteCol >= 0,
      hasGender: genderCol >= 0,
    },
    genderCounts: { boys, girls },
    warnings,
  };
}

function isNotesCCStructure(sheetName: string, rows: unknown[][]): boolean {
  if (sheetName.trim().toLowerCase() === 'notescc') return true;
  if (rows.length < 18) return false;
  const r16c = cleanText(rows[15]?.[2]).toLowerCase();
  const r16d = cleanText(rows[15]?.[3]).toLowerCase();
  const r16e = cleanText(rows[15]?.[4]);
  const r18c = cleanText(rows[17]?.[2]);
  return (
    r16e === '' &&
    (r16c.includes('رقم') || r16c.includes('مسار') || r16c.includes('code') || isMassarCodePattern(r18c)) &&
    (r16d.includes('اسم') || r16d.includes('nom') || r16d.includes('تلميذ'))
  );
}

function parseNotesCCSheet(
  rows: unknown[][],
  sheetName: string,
  defaultClassId: string
): MassarParsedSheet {
  // NotesCC specification:
  // - I9 (row 8, col 8) = Class name
  // - D9 (row 8, col 3) = Level name
  // - Row 16 (index 15) = Header row; ignore rows 1..17
  // - Student rows start at Row 18 (index 17) downwards, stop when BOTH C (col 2) & D (col 3) are empty
  // - B (col 1) = internalId (optional), C (col 2) = massarCode, D (col 3) = fullName (ignore merged col E), F (col 5) = birthDate
  const classFromI9 = cleanText(rows[8]?.[8]);
  const levelFromD9 = cleanText(rows[8]?.[3]);
  const detectedClassName = classFromI9 || detectClassNameFromRows(rows, sheetName);

  const row16 = (rows[15] || []).map((c) => cleanText(c).toLowerCase());
  const row17 = (rows[16] || []).map((c) => cleanText(c).toLowerCase());
  const { gradeCols, noteCol, genderCol } = detectGradeColumnsFromHeader(row16, row17, 6);

  return reparseMassarSheetWithMapping(
    rows,
    sheetName,
    defaultClassId,
    {
      headerRowIdx: 15,
      startDataRowIdx: 17,
      stopOnEmptyCodeAndName: true,
      internalIdCol: 1, // Column B
      codeCol: 2, // Column C
      fullNameCol: 3, // Column D ONLY (Column E ignored)
      lastNameCol: -1,
      firstNameCol: -1,
      birthDateCol: 5, // Column F
      genderCol,
      noteCol,
      gradeCols,
    },
    [],
    {
      formatDetected: 'notescc',
      detectedClassName,
      detectedLevelName: levelFromD9,
    }
  );
}

function parseSheetToStudents(
  rows: unknown[][],
  sheetName: string,
  defaultClassId: string
): MassarParsedSheet {
  if (rows.length > 0 && isNotesCCStructure(sheetName, rows)) {
    return parseNotesCCSheet(rows, sheetName, defaultClassId);
  }

  const warnings: string[] = [];
  const detectedClassName = detectClassNameFromRows(rows, sheetName);

  const emptyMapping: MassarColumnMapping = {
    headerRowIdx: 0,
    internalIdCol: -1,
    codeCol: -1,
    fullNameCol: -1,
    lastNameCol: -1,
    firstNameCol: -1,
    birthDateCol: -1,
    genderCol: -1,
    noteCol: -1,
    gradeCols: {},
  };

  if (!rows.length) {
    return {
      sheetName,
      formatDetected: 'generic',
      detectedClassName,
      detectedLevelName: '',
      students: [],
      rawRows: [],
      mapping: emptyMapping,
      columnHeaders: [],
      detectedColumns: {
        hasInternalId: false,
        hasCode: false,
        hasName: false,
        hasBirthDate: false,
        gradeKeys: [],
        hasNotes: false,
        hasGender: false,
      },
      genderCounts: { boys: 0, girls: 0 },
      warnings: ['الورقة فارغة ولا تحتوي على صفوف'],
    };
  }

  let headerIdx = -1;
  let internalIdCol = -1;
  let codeCol = -1;
  let fullNameCol = -1;
  let lastNameCol = -1;
  let firstNameCol = -1;
  let birthDateCol = -1;
  let noteCol = -1;
  let genderCol = -1;
  let gradeCols: Record<string, number> = {};

  for (let i = 0; i < Math.min(rows.length, 35); i++) {
    const row = (rows[i] || []).map((c) => cleanText(c).toLowerCase());
    if (row.every((c) => !c)) continue;

    const foundCode = row.findIndex(
      (c) =>
        c.includes('massar') ||
        c.includes('مسار') ||
        c === 'cne' ||
        c === 'code' ||
        c === 'الرمز' ||
        c.includes('رمز التلميذ') ||
        c.includes('رقم التلميذ') ||
        c.includes('identifiant')
    );

    const foundInternal = row.findIndex(
      (c) =>
        c.includes('المعرف') ||
        c.includes('الرقم الترتيبي') ||
        c === 'ر.ت' ||
        c === 'n°' ||
        c === 'num'
    );

    const foundBirth = row.findIndex(
      (c) =>
        c.includes('تاريخ الازدياد') ||
        c.includes('الازدياد') ||
        c.includes('الميلاد') ||
        c.includes('date de naissance') ||
        c.includes('naissance')
    );

    const nomCol = row.findIndex(
      (c) => c === 'النسب' || c === 'اللقب' || c === 'nom' || c === 'last name'
    );
    const prenomCol = row.findIndex(
      (c) =>
        c === 'الاسم' ||
        c === 'الاسم الشخصي' ||
        c === 'prénom' ||
        c === 'prenom' ||
        c === 'first name'
    );
    const foundFullName = row.findIndex(
      (c) =>
        c.includes('الاسم الكامل') ||
        c.includes('الاسم والنسب') ||
        c.includes('النسب والاسم') ||
        c.includes('إسم التلميذ') ||
        c.includes('اسم التلميذ') ||
        c.includes('nom complet') ||
        c.includes('nom et prénom') ||
        c.includes('nom et prenom') ||
        c.includes('المتعلم') ||
        c === 'التلميذ' ||
        c === 'élève' ||
        c === 'eleve' ||
        (nomCol < 0 && (c === 'الاسم' || c === 'nom'))
    );

    const hasNameSignal = foundFullName >= 0 || (nomCol >= 0 && prenomCol >= 0);

    if (foundCode >= 0 || hasNameSignal) {
      headerIdx = i;
      internalIdCol = foundInternal;
      codeCol = foundCode;
      birthDateCol = foundBirth;

      if (nomCol >= 0 && prenomCol >= 0 && nomCol !== prenomCol) {
        lastNameCol = nomCol;
        firstNameCol = prenomCol;
      } else {
        fullNameCol = foundFullName >= 0 ? foundFullName : foundCode >= 0 ? foundCode + 1 : 1;
      }

      const subHeader = (rows[i + 1] || []).map((c) => cleanText(c).toLowerCase());
      const detected = detectGradeColumnsFromHeader(row, subHeader, 0);
      gradeCols = detected.gradeCols;
      noteCol = detected.noteCol;
      genderCol = detected.genderCol;
      break;
    }
  }

  if (headerIdx < 0) {
    let detectedPatternRow = -1;
    let detectedPatternCodeCol = -1;

    for (let i = 0; i < Math.min(rows.length, 25); i++) {
      const row = rows[i] || [];
      const colMatch = row.findIndex((c) => isMassarCodePattern(cleanText(c)));
      if (colMatch >= 0) {
        detectedPatternRow = i;
        detectedPatternCodeCol = colMatch;
        break;
      }
    }

    if (detectedPatternRow >= 0) {
      headerIdx = detectedPatternRow - 1;
      codeCol = detectedPatternCodeCol;
      const sampleRow = rows[detectedPatternRow] || [];
      const textCols = sampleRow
        .map((c, idx) => ({ idx, val: cleanText(c) }))
        .filter(
          (x) =>
            x.idx !== codeCol &&
            x.val.length >= 3 &&
            !/^\d+([.,]\d+)?$/.test(normalizeDigits(x.val)) &&
            !isMassarCodePattern(x.val)
        );
      if (
        textCols.length >= 2 &&
        textCols[0].val.split(/\s+/).length === 1 &&
        textCols[1].val.split(/\s+/).length === 1
      ) {
        lastNameCol = textCols[0].idx;
        firstNameCol = textCols[1].idx;
      } else if (textCols.length >= 1) {
        fullNameCol = textCols[0].idx;
      } else {
        fullNameCol = codeCol + 1;
      }
      warnings.push('تم التعرف على التلاميذ تلقائياً عبر صيغة رقم مسار بدون ترويسة قياسية');
    } else {
      const firstRowTexts = (rows[0] || []).map((c) => cleanText(c));
      const looksLikeDataRow =
        firstRowTexts.some((v) => v.length >= 3) &&
        !firstRowTexts.some((v) => /^(ر\.ت|n°|num|code|nom|الاسم|رقم)/i.test(v));
      headerIdx = looksLikeDataRow ? -1 : 0;
      codeCol = 0;
      fullNameCol = 1;
      warnings.push('لم تُعثر ترويسة مسار قياسية؛ تم اعتماد قراءة الأعمدة الأساسية');
    }
  }

  return reparseMassarSheetWithMapping(
    rows,
    sheetName,
    defaultClassId,
    {
      headerRowIdx: headerIdx,
      internalIdCol,
      codeCol,
      fullNameCol,
      lastNameCol,
      firstNameCol,
      birthDateCol,
      genderCol,
      noteCol,
      gradeCols,
    },
    warnings
  );
}

export function buildAnonymizedSheetStructureReport(sheet: MassarParsedSheet): string {
  const headerIdx = sheet.mapping.headerRowIdx;
  const maxRows = Math.min(sheet.rawRows.length, Math.max(20, headerIdx + 4));
  const lines: string[] = [
    `Sheet: ${sheet.sheetName} (${sheet.formatDetected}) | Class: ${sheet.detectedClassName || '—'} | Level: ${sheet.detectedLevelName || '—'} | HeaderRow: ${headerIdx + 1}`,
    `Mapping: code=${sheet.mapping.codeCol}, fullName=${sheet.mapping.fullNameCol}, internalId=${sheet.mapping.internalIdCol ?? -1}, birthDate=${sheet.mapping.birthDateCol ?? -1}, grades=${JSON.stringify(sheet.mapping.gradeCols)}`,
    '--- Top Rows (Anonymized) ---',
  ];

  for (let r = 0; r < maxRows; r++) {
    const row = sheet.rawRows[r] || [];
    const cells = row
      .map((cell, cIdx) => {
        const val = cleanText(cell);
        if (!val) return '';
        if (r <= headerIdx + (sheet.formatDetected === 'notescc' ? 1 : 0)) {
          return `[${colIdxToLetter(cIdx)}:${val}]`;
        }
        if (isMassarCodePattern(val)) {
          return `[${colIdxToLetter(cIdx)}:<MASSAR_CODE>]`;
        }
        const num = parseGradeCell(val);
        if (num !== '') {
          return `[${colIdxToLetter(cIdx)}:<NUM:${num}>]`;
        }
        const g = detectGender(val);
        if (g) {
          return `[${colIdxToLetter(cIdx)}:${val}]`;
        }
        return `[${colIdxToLetter(cIdx)}:<TEXT>]`;
      })
      .filter(Boolean);
    if (cells.length > 0) {
      lines.push(`Row ${r + 1}: ${cells.join(' | ')}`);
    }
  }
  return lines.join('\n');
}

function decodeCsvText(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  try {
    const utf8Text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (!utf8Text.includes('\uFFFD')) {
      return utf8Text;
    }
  } catch {
    // Fallback to Windows-1256 (common Arabic CSV export encoding)
  }
  try {
    return new TextDecoder('windows-1256').decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

export const MAX_MASSAR_FILE_BYTES = 5 * 1024 * 1024;

export class MassarFileTooLargeError extends Error {
  constructor() {
    super('حجم الملف كبير جدا (الأقصى 5 ميغابايت)؛ صدّر لائحة القسم وحدها من مسار');
  }
}

export async function analyzeMassarFile(
  file: File,
  defaultClassId: string
): Promise<MassarWorkbookAnalysis> {
  // لائحة مسار لا تتجاوز بضع مئات من الكيلوبايت: حدّ الحجم يقي من ملف ضخم أو مصنوع يجمّد المتصفح
  if (file.size > MAX_MASSAR_FILE_BYTES) {
    throw new MassarFileTooLargeError();
  }
  const buf = await file.arrayBuffer();
  const isCsv = /\.(csv|txt)$/i.test(file.name);
  // قراءة القيم فقط: لا صيغ ولا تنسيقات ولا شيفرات VBA
  const readOpts = { cellFormula: false, cellHTML: false, cellStyles: false, bookVBA: false } as const;
  const wb = isCsv
    ? XLSX.read(decodeCsvText(buf), { type: 'string', ...readOpts })
    : XLSX.read(buf, { type: 'array', ...readOpts });

  const exactNotesCCSheet = wb.SheetNames.find(
    (n) => n.trim().toLowerCase() === 'notescc'
  );

  // If the official "NotesCC" sheet exists, open it specifically (matching Massar export standard)
  const targetSheetNames = exactNotesCCSheet
    ? [exactNotesCCSheet]
    : wb.SheetNames;

  const sheets: MassarParsedSheet[] = targetSheetNames
    .map((sheetName) => {
      const sheet = wb.Sheets[sheetName];
      const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: '',
      });
      return parseSheetToStudents(rows, sheetName, defaultClassId);
    })
    .filter((s) => s.rawRows.some((r) => r.some((c) => cleanText(c) !== '')));

  const notesCCIdx = sheets.findIndex((s) => s.formatDetected === 'notescc');

  return {
    fileName: file.name,
    defaultSelectedIdx: notesCCIdx >= 0 ? notesCCIdx : 0,
    sheets,
  };
}

function normClassMatchToken(str: string): string {
  return normalizeDigits(str)
    .toLowerCase()
    .replace(/[\s\-_./\\()]+/g, '')
    .trim();
}

export function remapSheetForAnnualSemester(
  sheet: MassarParsedSheet,
  targetSemester: 1 | 2,
  levelEvals: ReadonlyArray<{ id: string; type: 'DS' | 'DM'; semester?: 1 | 2 }>,
  defaultClassId: string
): MassarParsedSheet {
  const s1Ds = levelEvals.filter((e) => e.type === 'DS' && (e.semester ?? 1) === 1).map((e) => e.id);
  const s2Ds = levelEvals.filter((e) => e.type === 'DS' && e.semester === 2).map((e) => e.id);
  const s1Dm = levelEvals.filter((e) => e.type === 'DM' && (e.semester ?? 1) === 1).map((e) => e.id);
  const s2Dm = levelEvals.filter((e) => e.type === 'DM' && e.semester === 2).map((e) => e.id);

  if (!s2Ds.length && !s2Dm.length) return sheet;

  const currentCols = sheet.mapping.gradeCols;
  const currentKeys = Object.keys(currentCols);
  if (!currentKeys.length) return sheet;

  const keyMap: Record<string, string> = {};
  if (targetSemester === 2) {
    const alreadyHasS2 = currentKeys.some((k) => s2Ds.includes(k) || s2Dm.includes(k));
    if (!alreadyHasS2) {
      s1Ds.forEach((fromKey, idx) => {
        if (s2Ds[idx]) keyMap[fromKey] = s2Ds[idx];
      });
      s1Dm.forEach((fromKey, idx) => {
        if (s2Dm[idx]) keyMap[fromKey] = s2Dm[idx];
      });
    }
  } else {
    const alreadyHasS1 = currentKeys.some((k) => s1Ds.includes(k) || s1Dm.includes(k));
    if (!alreadyHasS1) {
      s2Ds.forEach((fromKey, idx) => {
        if (s1Ds[idx]) keyMap[fromKey] = s1Ds[idx];
      });
      s2Dm.forEach((fromKey, idx) => {
        if (s1Dm[idx]) keyMap[fromKey] = s1Dm[idx];
      });
    }
  }

  if (!Object.keys(keyMap).length) return sheet;

  const nextGradeCols: Record<string, number> = {};
  Object.entries(currentCols).forEach(([k, colIdx]) => {
    nextGradeCols[keyMap[k] || k] = colIdx;
  });

  return reparseMassarSheetWithMapping(
    sheet.rawRows,
    sheet.sheetName,
    defaultClassId,
    {
      ...sheet.mapping,
      gradeCols: nextGradeCols,
    },
    sheet.warnings,
    {
      formatDetected: sheet.formatDetected,
      detectedClassName: sheet.detectedClassName,
      detectedLevelName: sheet.detectedLevelName,
      detectedSemester: sheet.detectedSemester,
    }
  );
}

export function findBestClassMatch(
  sheet: MassarParsedSheet,
  classes: ReadonlyArray<{ id: string; nom: string }>
): string | null {
  if (!classes.length) return null;
  const candidates = [sheet.detectedClassName, sheet.sheetName]
    .map(normClassMatchToken)
    .filter(Boolean);

  for (const cand of candidates) {
    const exact = classes.find((c) => normClassMatchToken(c.nom) === cand);
    if (exact) return exact.id;
  }

  for (const cand of candidates) {
    const partial = classes.find((c) => {
      const clsNorm = normClassMatchToken(c.nom);
      return clsNorm.length >= 2 && (cand.includes(clsNorm) || clsNorm.includes(cand));
    });
    if (partial) return partial.id;
  }

  for (const cand of candidates) {
    const tailDigit = cand.match(/(\d+)$/)?.[1];
    if (tailDigit) {
      const digitMatches = classes.filter((c) =>
        normClassMatchToken(c.nom).endsWith(tailDigit)
      );
      if (digitMatches.length === 1) return digitMatches[0].id;
    }
  }

  return null;
}

export function exportClassToExcel(
  className: string,
  students: StudentRecord[],
  activitiesWeight: number,
  evalIds: string[] = ['DM1', 'DS1', 'DM2', 'DS2', 'DM3', 'DS3']
): void {
  const header = [
    'ر.ت',
    'المعرف الداخلي',
    'رقم مسار',
    'الاسم الكامل',
    'تاريخ الازدياد',
    ...evalIds,
    'الأنشطة المندمجة',
    'معدل المراقبة المستمرة',
    'ملاحظات',
  ];

  const data = students.map((st, idx) => {
    const avg = computeStudentCCAverage(st, activitiesWeight, evalIds);
    return [
      idx + 1,
      st.internalId || '',
      st.massarCode,
      st.fullName,
      st.birthDate || '',
      ...evalIds.map((id) => st.grades[id] ?? ''),
      st.grades.ACT ?? '',
      avg !== null ? Number(avg.toFixed(2)) : '',
      st.note || '',
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
  const wb = XLSX.utils.book_new();
  // Excel يرفض / \ ? * [ ] : في اسم الورقة (اسم قسم مثل «2BAC PC/1» كان يُفشل التصدير)
  const sheetName = className.replace(/[\\/?*[\]:]/g, '-').trim().slice(0, 31) || 'Notes';
  const fileSafe = className.replace(/[\\/?*[\]:"<>|]/g, '-').replace(/\s+/g, '_');
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `notes_massar_${fileSafe}.xlsx`);
}

export function downloadMassarTemplate(
  className: string,
  evalIds: string[] = ['DM1', 'DS1', 'DM2', 'DS2']
): void {
  const header = [
    'رقم مسار',
    'الاسم الكامل',
    'الجنس',
    ...evalIds,
    'الأنشطة المندمجة',
    'ملاحظات',
  ];
  const blankCols = Array<string>(evalIds.length + 2).fill('');
  const sampleRows = [
    ['D134567890', 'نموذج: أمين العلمي', 'ذكر', ...blankCols],
    ['D134567891', 'نموذج: سلمى بنعلي', 'أنثى', ...blankCols],
  ];
  const ws = XLSX.utils.aoa_to_sheet([header, ...sampleRows]);
  const wb = XLSX.utils.book_new();
  const sheetName = (className || 'Massar').replace(/[\\/?*[\]:]/g, '-').trim().slice(0, 31) || 'Massar';
  const fileSafe = (className || 'classe').replace(/[\\/?*[\]:"<>|]/g, '-').replace(/\s+/g, '_');
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `modele_massar_${fileSafe}.xlsx`);
}
