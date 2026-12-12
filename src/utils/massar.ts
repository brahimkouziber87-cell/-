import * as XLSX from 'xlsx';
import type { StudentRecord } from '../types';
import { computeStudentCCAverage } from './schedule';

/**
 * Parses a Massar Excel (.xlsx/.xls) or CSV export and extracts students and optional grades.
 * Handles both Arabic and French Massar headers flexibly.
 */
export async function importMassarFile(
  file: File,
  classId: string
): Promise<StudentRecord[]> {
  const buf = await file.arrayBuffer();
  return parseMassarArrayBuffer(buf, classId);
}

function parseMassarArrayBuffer(
  buf: ArrayBuffer,
  classId: string
): StudentRecord[] {
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
  });

  if (!rows.length) return [];

  // Locate header row (Massar files often have metadata rows at the top before column headers)
  let headerIdx = -1;
  let codeCol = -1;
  let fullNameCol = -1;
  let lastNameCol = -1;
  let firstNameCol = -1;
  const gradeCols: Record<string, number> = {};

  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const row = rows[i].map((c) => String(c ?? '').trim().toLowerCase());
    const foundCode = row.findIndex(
      (c) =>
        c.includes('massar') ||
        c.includes('مسار') ||
        c === 'code' ||
        c.includes('رقم التلميذ') ||
        c.includes('cne')
    );
    const foundName = row.findIndex(
      (c) =>
        c.includes('الاسم الكامل') ||
        c.includes('nom complet') ||
        c.includes('الاسم والنسب') ||
        c === 'الاسم' ||
        c === 'nom'
    );

    if (foundCode >= 0 || foundName >= 0) {
      headerIdx = i;
      codeCol = foundCode;

      const nomCol = row.findIndex((c) => c === 'النسب' || c === 'nom');
      const prenomCol = row.findIndex(
        (c) => c === 'الاسم' || c === 'prénom' || c === 'prenom'
      );

      if (nomCol >= 0 && prenomCol >= 0 && nomCol !== prenomCol) {
        lastNameCol = nomCol;
        firstNameCol = prenomCol;
      } else {
        fullNameCol = foundName >= 0 ? foundName : foundCode + 1;
      }

      row.forEach((cell, colIdx) => {
        const norm = cell.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
        const isHomework = /(?:منزلي|\bdm\b|maison)/i.test(norm);

        const matchNum = (n: number, ordRegex: RegExp): boolean =>
          new RegExp(`(?:^|\\D)${n}(?:$|\\D)`).test(norm) || ordRegex.test(norm);

        const nums: Array<[number, RegExp]> = [
          [1, /(?:الأول|الاول|1er|1ère)/i],
          [2, /(?:الثاني|2ème|2eme|2e)/i],
          [3, /(?:الثالث|3ème|3eme|3e)/i],
          [4, /(?:الرابع|4ème|4eme|4e)/i],
        ];

        if (isHomework) {
          for (const [n, ordRe] of nums) {
            if (new RegExp(`dm\\s*${n}(?!\\d)`, 'i').test(norm) || matchNum(n, ordRe)) {
              gradeCols[`DM${n}`] = colIdx;
            }
          }
          return;
        }

        if (
          /(?:\bds\s*\d|\bcc\s*\d|devoir|محروس|الفرض|فرض|المراقبة|مراقبة)/i.test(norm)
        ) {
          for (const [n, ordRe] of nums) {
            if (
              new RegExp(`(?:ds|cc)\\s*${n}(?!\\d)`, 'i').test(norm) ||
              matchNum(n, ordRe)
            ) {
              gradeCols[`DS${n}`] = colIdx;
            }
          }
        }

        if (/\bact\b|activités?|الأنشطة|أنشطة/i.test(norm)) {
          gradeCols['ACT'] = colIdx;
        }
      });
      break;
    }
  }

  // Fallback if simple 2-column sheet without recognized headers
  if (headerIdx < 0) {
    headerIdx = 0;
    codeCol = 0;
    fullNameCol = 1;
  }

  const students: StudentRecord[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row.length) continue;

    const massarCode = codeCol >= 0 ? String(row[codeCol] ?? '').trim() : '';
    let fullName = '';
    if (lastNameCol >= 0 && firstNameCol >= 0) {
      fullName = `${String(row[lastNameCol] ?? '').trim()} ${String(row[firstNameCol] ?? '').trim()}`.trim();
    } else if (fullNameCol >= 0) {
      fullName = String(row[fullNameCol] ?? '').trim();
    }

    if (!fullName && !massarCode) continue;
    // Skip summary/footer rows
    if (/^(المجموع|المعدل|total|moyenne)/i.test(fullName)) continue;

    const grades: Record<string, number | ''> = {};
    Object.entries(gradeCols).forEach(([gKey, colIdx]) => {
      const rawVal = String(row[colIdx] ?? '').replace(',', '.').trim();
      const parsed = parseFloat(rawVal);
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 20) {
        grades[gKey] = parsed;
      }
    });

    students.push({
      id: `ST_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      classId,
      massarCode,
      fullName: fullName || massarCode,
      grades,
      note: '',
    });
  }

  return students;
}

export function exportClassToExcel(
  className: string,
  students: StudentRecord[],
  activitiesWeight: number,
  evalIds: string[] = ['DM1', 'DS1', 'DM2', 'DS2', 'DM3', 'DS3']
): void {
  const header = [
    'ر.ت',
    'رقم مسار',
    'الاسم الكامل',
    ...evalIds,
    'الأنشطة المندمجة',
    'معدل المراقبة المستمرة',
    'ملاحظات',
  ];

  const data = students.map((st, idx) => {
    const avg = computeStudentCCAverage(st, activitiesWeight, evalIds);
    return [
      idx + 1,
      st.massarCode,
      st.fullName,
      ...evalIds.map((id) => st.grades[id] ?? ''),
      st.grades.ACT ?? '',
      avg !== null ? Number(avg.toFixed(2)) : '',
      st.note || '',
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, className.slice(0, 31) || 'Notes');
  XLSX.writeFile(wb, `notes_massar_${className.replace(/\s+/g, '_')}.xlsx`);
}
