import { levelPeriodLabel, semesterLabel, type BuiltCurriculum } from '../data/curricula';
import type { SemesterState } from '../types';
import {
  computeClassCCAverage,
  computeEvalStats,
  computeProgress,
  computeStudentCCAverage,
  formatDateFR,
  getLogEntry,
  getSharedEvalMeta,
  isItemCompleted,
  weekRangeLabel,
} from './schedule';

const BB_MAP: Record<string, string> = {
  'ℕ': 'N',
  'ℤ': 'Z',
  '𝔻': 'D',
  'ℚ': 'Q',
  'ℝ': 'R',
  'ℂ': 'C',
};

function tx(s: unknown): string {
  return String(s ?? '')
    .replace(/[\\{}$&#^_%~]/g, (c) => {
      const m: Record<string, string> = {
        '\\': '\\textbackslash{}',
        '{': '\\{',
        '}': '\\}',
        $: '\\$',
        '&': '\\&',
        '#': '\\#',
        '^': '\\^{}',
        _: '\\_',
        '%': '\\%',
        '~': '\\~{}',
      };
      return m[c] || c;
    })
    .replace(/\r?\n/g, ' \\newline ');
}

function texifyMath(s: string): string {
  return String(s)
    .replace(/[ℕℤℚℝℂ]|𝔻/gu, (c) => `$\\mathbb{${BB_MAP[c] || c}}$`)
    .replace(/\$\$/g, '');
}

function hoursAR(h: number): string {
  if (h === 1) return 'ساعة واحدة';
  if (h === 2) return 'ساعتان';
  if (h <= 10) return `${h} ساعات`;
  return `${h} ساعة`;
}

function addHoursToSlot(start: string, offset: number): string {
  const m = start.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return start;
  const hh = Number(m[1]) + offset;
  return `${String(hh).padStart(2, '0')}:${m[2]}`;
}

function getScheduleColumns(state: SemesterState): string[] {
  if (state.config.scheduleSystem === 'continuous') {
    return ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30'];
  }
  if (state.config.scheduleSystem === 'custom') {
    const used = new Set<string>();
    state.config.classes.forEach((cls) =>
      cls.slots.forEach((s) => {
        for (let k = 0; k < Math.max(1, s.dur); k++) {
          used.add(addHoursToSlot(s.h, k));
        }
      })
    );
    const sorted = [...used].sort();
    if (sorted.length > 0 && sorted.length <= 8) {
      while (sorted.length < 8) sorted.push('--:--');
      return sorted;
    }
  }
  return ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
}

function slotHeaderLabel(start: string): string {
  if (!/^\d\d:\d\d$/.test(start)) return start;
  const [hh, mm] = start.split(':').map(Number);
  const endH = String(hh + 1).padStart(2, '0');
  return `${String(hh).padStart(2, '0')}h${String(mm).padStart(2, '0')}--${endH}h${String(mm).padStart(2, '0')}`;
}

/**
 * Builds donnees_cahier.tex with COMPLETE data (profile, timetable, diagnostic,
 * lessons, free sessions, full Note 142-08 evaluations, student lists, meetings, absences, bilan).
 */
export function buildTexData(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  selectedClassIds?: string[]
): string {
  const c = state.config;
  const picked =
    selectedClassIds && selectedClassIds.length > 0
      ? c.classes.filter((k) => selectedClassIds.includes(k.id)).slice(0, 2)
      : c.classes.slice(0, 2);

  const pos = ['A', 'B'] as const;
  const nf = (v: unknown) => `\\textfrench{${v}}`;
  const lines: string[] = [];
  const set = (k: string, v: unknown) => {
    if (v !== '' && v !== null && v !== undefined) {
      lines.push(`\\SetCC{${k}}{${v}}`);
    }
  };

  lines.push(`% Fichier généré par دفتر النصوص التفاعلي — ${new Date().toLocaleString('fr-FR')}`);
  lines.push(`% Placez-le à côté de ${curriculum.level.file}.tex puis compilez avec XeLaTeX.`);
  lines.push('');

  const rn = (macro: string, val?: string) => {
    if (val) lines.push(`\\renewcommand{\\${macro}}{${tx(val)}}`);
  };
  rn('ProfAR', c.prof);
  rn('ProfFR', c.profFR);
  rn('LyceeAR', c.lycee);
  rn('LyceeFR', c.lyceeFR);
  rn('AcademieAR', c.academie);
  rn('DirectionAR', c.direction);
  rn('DirectionFR', c.directionFR);
  if (c.annee) lines.push(`\\renewcommand{\\AnneeScolaire}{${tx(c.annee)}}`);
  rn('ClasseA', picked[0]?.nom || ' ');
  rn('ClasseB', picked[1]?.nom || ' ');

  // Professional Card (CIN/tel/mail only when printPersonalData is enabled)
  const showPersonal = !!c.printPersonalData;
  lines.push('', '% --- Fiche professionnelle ---');
  set('PROF:ppr', nf(tx(c.ppr)));
  set('PROF:cin', showPersonal ? nf(tx(c.cin)) : '');
  set('PROF:grade', tx(c.grade));
  set('PROF:centre', tx(c.centreFormation));
  set('PROF:nom', formatDateFR(c.dateNomination));
  set('PROF:tel', showPersonal ? nf(tx(c.phone)) : '');
  set('PROF:mail', showPersonal ? nf(tx(c.email)) : '');

  // Timetable & Structure
  lines.push('', '% --- Structure des classes et emploi du temps ---');
  const cols = getScheduleColumns(state);
  const et: Record<string, string> = {};
  picked.forEach((cls, i) => {
    const P = pos[i];
    if (cls.g !== '' && cls.g !== undefined) set(`CL:${P}:g`, nf(cls.g));
    if (cls.f !== '' && cls.f !== undefined) set(`CL:${P}:f`, nf(cls.f));
    const tot = (Number(cls.g) || 0) + (Number(cls.f) || 0);
    if (tot) set(`CL:${P}:t`, nf(tot));

    cls.slots.forEach((s) => {
      const colIdx = cols.indexOf(s.h);
      if (colIdx < 0) return;
      for (let h = 0; h < s.dur; h++) {
        const slotTime = addHoursToSlot(s.h, h);
        const targetIdx =
          state.config.scheduleSystem === 'custom' ? cols.indexOf(slotTime) : colIdx + h;
        if (targetIdx < 0 || targetIdx >= 8) continue;
        const key = `${s.d}:${targetIdx + 1}`;
        et[key] = et[key] ? `${et[key]} / ${cls.nom}` : cls.nom;
      }
    });
  });
  Object.entries(et).forEach(([k, v]) => set(`ET:${k}`, tx(v)));

  // Diagnostic Evaluation (D.1..D.7 + tiers)
  lines.push('', '% --- Évaluation diagnostique ---');
  curriculum.level.diagnosticItems.forEach((dItem, idx) => {
    const keyNum = `D.${idx + 1}`;
    picked.forEach((cls, i) => {
      const dt = state.diagnostic.dates[`${cls.id}|${dItem.id}`];
      if (dt) set(`${keyNum}:${pos[i]}`, formatDateFR(dt));
    });
    const dNotes = picked
      .map((cls) => {
        const n = state.diagnostic.notes[`${cls.id}|${dItem.id}`];
        return n ? `\\textbf{\\LR{${tx(cls.nom)}}}: ${tx(n)}` : '';
      })
      .filter(Boolean);
    if (dNotes.length) set(`${keyNum}:N`, dNotes.join(' \\newline '));
  });
  const tierPlans = picked
    .map((cls) => {
      const t = state.diagnostic.tiers[cls.id];
      if (!t) return '';
      const counts =
        t.mastered !== '' || t.developing !== '' || t.struggling !== ''
          ? ` (تحكم: ${t.mastered || 0}، طور التحكم: ${t.developing || 0}، تعثر: ${t.struggling || 0})`
          : '';
      return t.plan || counts
        ? `\\textbf{\\LR{${tx(cls.nom)}}}${counts}: ${tx(t.plan)}`
        : '';
    })
    .filter(Boolean);
  if (tierPlans.length) set('DIAG:plan', tierPlans.join(' \\newline '));

  // Weekly Dates
  lines.push('', '% --- Répartition hebdomadaire ---');
  picked.forEach((cls, i) => {
    curriculum.level.weeks.forEach((_, wi) => {
      const rng = weekRangeLabel(state, cls.id, wi + 1);
      // الشرطة ملتصقة بالتاريخ الأول: سطران بدل ثلاثة في عمود التاريخ الضيق
      if (rng !== '—') set(`W${wi + 1}:${pos[i]}`, rng.split(' → ').join('~-- '));
    });
  });

  // Lessons Dates, Exercises & Homework
  lines.push('', '% --- Leçons : dates, exercices et devoirs ---');
  curriculum.items.forEach((it) => {
    picked.forEach((cls, i) => {
      const log = getLogEntry(state, cls.id, it.id);
      if (log.date) {
        const suffix = log.status === 'in_progress' ? ' (ج)' : '';
        set(`${it.id}:${pos[i]}`, formatDateFR(log.date) + suffix);
      }
    });
    const notes = picked
      .map((cls) => {
        const log = getLogEntry(state, cls.id, it.id);
        const parts = [
          log.note ? tx(log.note) : '',
          log.homework ? `واجب: ${tx(log.homework)}` : '',
        ].filter(Boolean);
        return parts.length
          ? `\\textbf{\\LR{${tx(cls.nom)}}}: ${parts.join(' -- ')}`
          : '';
      })
      .filter(Boolean);
    if (notes.length) set(`${it.id}:N`, notes.join(' \\newline '));
  });

  // Contrôle continu (Note 142-08 complete)
  lines.push('', '% --- Contrôle continu (Note 142-08) ---');
  Object.keys(curriculum.evUnit).forEach((ek) => {
    picked.forEach((cls, i) => {
      const d = state.ev[`${cls.id}|${ek}`]?.date;
      if (d) set(`${ek}:${pos[i]}`, formatDateFR(d));
    });
  });

  const evalIds = curriculum.level.evals.map((e) => e.id);

  curriculum.level.evals.forEach((e) => {
    const sharedMeta = getSharedEvalMeta(state, e.id);
    const firstRec = state.ev[`${picked[0]?.id || 'A'}|${e.id}`] || {};
    if (sharedMeta.l1Pct !== '' && sharedMeta.l1Pct !== undefined) set(`${e.id}:l1`, nf(`${sharedMeta.l1Pct}\\%`));
    if (sharedMeta.l2Pct !== '' && sharedMeta.l2Pct !== undefined) set(`${e.id}:l2`, nf(`${sharedMeta.l2Pct}\\%`));
    if (sharedMeta.l3Pct !== '' && sharedMeta.l3Pct !== undefined) set(`${e.id}:l3`, nf(`${sharedMeta.l3Pct}\\%`));
    if (sharedMeta.coveragePct !== '' && sharedMeta.coveragePct !== undefined) {
      set(`${e.id}:cov`, nf(`${sharedMeta.coveragePct}\\%`));
    }
    const notifyDate = firstRec.notifyDate || sharedMeta.notifyDate;
    const adminDate = firstRec.adminDate || sharedMeta.adminDate;
    if (notifyDate) set(`${e.id}:notify`, formatDateFR(notifyDate));
    if (adminDate) set(`${e.id}:admin`, formatDateFR(adminDate));
    if (sharedMeta.remediationDate) set(`${e.id}:remdate`, formatDateFR(sharedMeta.remediationDate));

    (sharedMeta.exercises || []).forEach((ex) => {
      if (ex.difficulties) set(`${e.id}:ex${ex.ex}:d`, tx(ex.difficulties));
      if (ex.remediation) set(`${e.id}:ex${ex.ex}:r`, tx(ex.remediation));
    });

    const rems: string[] = [];
    picked.forEach((cls, i) => {
      const P = pos[i];
      const rec = state.ev[`${cls.id}|${e.id}`] || {};
      const st = computeEvalStats(state, cls.id, e.id);
      if (st) {
        set(`${e.id}:${P}:n`, nf(st.n));
        set(`${e.id}:${P}:moy`, nf(st.moy.toFixed(2)));
        if (e.type === 'DS') {
          set(`${e.id}:${P}:max`, nf(st.max));
          set(`${e.id}:${P}:min`, nf(st.min));
          set(`${e.id}:${P}:succ`, nf(`${st.succ.toFixed(1)}\\%`));
          st.bins.forEach((b, bi) =>
            set(`${e.id}:${P}:b${bi + 1}`, nf(`${b} (${Math.round((100 * b) / st.n)}\\%)`))
          );
          const absTot =
            (Number(rec.absentJustified) || 0) + (Number(rec.absentUnjustified) || 0);
          if (absTot > 0) set(`${e.id}:${P}:abs`, nf(absTot));
        } else if (rec.dmNotSubmitted !== '' && rec.dmNotSubmitted !== undefined) {
          set(`${e.id}:${P}:nosub`, nf(rec.dmNotSubmitted));
        }
      }
      if (rec.remarks) rems.push(`\\textbf{\\LR{${tx(cls.nom)}}}: ${tx(rec.remarks)}`);
    });
    if (rems.length) set(`${e.id}:rem`, rems.join(' \\newline '));
  });

  // Bilan & CC Averages
  lines.push('', '% --- Bilan du semestre ---');
  picked.forEach((cls, i) => {
    const P = pos[i];
    curriculum.chapters.forEach((ch) => {
      const h = ch.items
        .filter((it) => isItemCompleted(getLogEntry(state, cls.id, it.id)))
        .reduce((a, it) => a + it.hours, 0);
      if (h > 0) set(`B:${ch.id}:${P}`, nf(h.toFixed(1)));
    });
    const p = computeProgress(state, curriculum, cls.id);
    if (p.doneCount > 0) {
      set(`B:tot:${P}`, `\\textfrench{${p.hours.toFixed(1)} h / ${p.pct}\\%}`);
    }
    const ccMoy = computeClassCCAverage(state, cls.id, evalIds);
    if (ccMoy !== null) set(`CC:${P}:moy`, nf(ccMoy.toFixed(2)));
  });
  if (state.bilanSummary.trim()) {
    set('BILAN:summary', tx(state.bilanSummary.trim()));
  }

  return lines.join('\n') + '\n';
}

export interface TexExportLayoutOptions {
  bindingMode?: 'rtl_single' | 'rtl_duplex' | 'ltr_single' | 'standard';
  colorTheme?: 'official' | 'ink_saver';
  /** إطار الصفحات الداخلية (نفس خيار الطباعة من المتصفح) */
  pageFrame?: 'none' | 'single' | 'double';
}

/**
 * Generates a complete, standalone XeLaTeX template (.tex) tailored dynamically
 * to ANY level and semester (S1 or S2), synchronized with A4 Book binding margins.
 */
export function buildTexTemplate(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  selectedClassIds?: string[],
  inlineData?: boolean,
  layoutOptions: TexExportLayoutOptions = {}
): string {
  const lv = curriculum.level;
  const evalIds = lv.evals.map((e) => e.id);
  const semAR = levelPeriodLabel(lv);
  const semFR = levelPeriodLabel(lv, 'fr');
  const semShort = lv.annual ? 'Annuel' : lv.semester === 1 ? 'S1' : 'S2';
  const cols = getScheduleColumns(state);
  const bindingMode = layoutOptions.bindingMode || 'rtl_single';
  const isInkSaver = layoutOptions.colorTheme === 'ink_saver';
  const isDuplex = bindingMode === 'rtl_duplex';
  const pageFrame = layoutOptions.pageFrame ?? 'double';
  // مواضع إطار الصفحة من حافة الورقة [يسار، يمين]: 5 مم من الحافة الحرة و17 مم من جهة التسليك (22 مم)
  const frameSides = (side: 'odd' | 'even'): [string, string] => {
    if (bindingMode === 'standard') return ['0.5cm', '0.5cm'];
    if (bindingMode === 'ltr_single') return ['1.7cm', '0.5cm'];
    if (isDuplex && side === 'even') return ['1.7cm', '0.5cm'];
    return ['0.5cm', '1.7cm']; // الصفحة الفردية العربية تُسلَّك من اليمين
  };
  const [frameOddL, frameOddR] = frameSides('odd');
  const [frameEvenL, frameEvenR] = frameSides('even');
  const docClassOpts =
    bindingMode === 'rtl_duplex' ? 'a4paper,10pt,twoside' : 'a4paper,10pt';
  const geometryOpts =
    bindingMode === 'rtl_duplex'
      ? 'inner=2.2cm, outer=1cm, top=1cm, bottom=0.9cm, includeheadfoot, headheight=16pt, headsep=4mm, footskip=7mm'
      : bindingMode === 'ltr_single'
        ? 'left=2.2cm, right=1cm, top=1cm, bottom=0.9cm, includeheadfoot, headheight=16pt, headsep=4mm, footskip=7mm'
        : bindingMode === 'standard'
          ? 'left=1cm, right=1cm, top=1cm, bottom=0.9cm, includeheadfoot, headheight=16pt, headsep=4mm, footskip=7mm'
          : 'left=1cm, right=2.2cm, top=1cm, bottom=0.9cm, includeheadfoot, headheight=16pt, headsep=4mm, footskip=7mm';
  const coverShiftL = bindingMode === 'ltr_single' ? '2.0cm' : '0.7cm';
  const coverShiftR =
    bindingMode === 'rtl_single' || bindingMode === 'rtl_duplex' ? '-2.0cm' : '-0.7cm';
  const coverInnerL = bindingMode === 'ltr_single' ? '2.18cm' : '0.88cm';
  const coverInnerR =
    bindingMode === 'rtl_single' || bindingMode === 'rtl_duplex' ? '-2.18cm' : '-0.88cm';
  const picked =
    selectedClassIds && selectedClassIds.length > 0
      ? state.config.classes.filter((k) => selectedClassIds.includes(k.id)).slice(0, 2)
      : state.config.classes.slice(0, 2);

  const wkOf = (k: string) =>
    lv.weeks.findIndex((w) => w.some(([x]) => x === k)) + 1;

  const evalCell = (wk: Array<[string, number]>, prefix: 'DM' | 'DS') =>
    wk
      .filter(([k]) => k.startsWith(prefix))
      .map(([k]) => {
        const e = lv.evals.find((x) => k.startsWith(x.id));
        if (!e) return '';
        const dsDur = e.durationHours ?? lv.dsDurationHours ?? 2;
        if (k.endsWith('g')) return `{\\scriptsize إعطاء \\LR{${e.id}}}`;
        if (k.endsWith('c'))
          return `{\\scriptsize تصحيح \\LR{${e.id}} (${prefix === 'DS' ? dsDur : 1}س)}`;
        return `{\\scriptsize إنجاز \\LR{${e.id}} (${dsDur}س)}`;
      })
      .join(' ');

  const weekRows = lv.weeks
    .map((wk, i) => {
      const ls = wk.filter(([k]) => k.startsWith('L') || k === 'RV');
      const hh =
        ls.length > 1
          ? `\\LR{${ls.map(([, h]) => h).join('+')}}`
          : ls[0]
            ? String(ls[0][1])
            : '';
      const content = texifyMath(
        ls
          .map(([k]) => (k === 'RV' ? 'مراجعة ودعم' : curriculum.chapterMap[k]?.ar || k))
          .join(' + ')
      );
      return `\t\\rowcolor{white}${i + 1} & ${content} & ${hh} & ${evalCell(wk, 'DM')} & ${evalCell(wk, 'DS')} & \\LR{\\scriptsize\\CC{W${i + 1}:A}} & \\LR{\\scriptsize\\CC{W${i + 1}:B}} \\\\${i < lv.weeks.length - 1 ? '*' : ''} \\hline`;
    })
    .join('\n');

  const diagRows = lv.diagnosticItems
    .map(
      (d, idx) =>
        `\t\\LigneCours{D.${idx + 1}}{${tx(d.badge)}}{${texifyMath(d.ar)}}{${texifyMath(d.fr)}}`
    )
    .join('\n');

  const studentTable = (clsId: string, clsLabel: string, period: 1 | 2 | null = null) => {
    const list = state.students.filter((s) => s.classId === clsId);
    const includeAct =
      list.some((st) => st.grades.ACT !== undefined && st.grades.ACT !== '');
    // الدفتر السنوي: لائحة ومعدل لكل أسدس (المذكرة 142-08)، كما في الطباعة من المتصفح
    const periodEvalIds = period
      ? lv.evals.filter((e) => (e.semester ?? 1) === period).map((e) => e.id)
      : evalIds;
    const periodAR = period ? ` -- ${semesterLabel(period, 'ar')}` : '';
    const periodFR = period ? ` -- ${semesterLabel(period, 'fr')}` : '';
    const tableCols = includeAct ? [...periodEvalIds, 'ACT'] : periodEvalIds;
    const rows: string[] = [];
    const count = Math.max(list.length, 32);
    const colW = tableCols.length <= 4 ? '1.15cm' : tableCols.length <= 6 ? '0.92cm' : '0.8cm';
    const fixedColsSum = (0.7 + 2.1 + 1.3 + tableCols.length * parseFloat(colW)).toFixed(2);
    const nameW = `\\dimexpr\\textwidth-${fixedColsSum}cm-${(tableCols.length + 4) * 2}\\tabcolsep-${((tableCols.length + 4) * 0.5).toFixed(1)}pt\\relax`;
    const emptyCells = tableCols.map(() => ' ').join('&');
    for (let i = 0; i < count; i++) {
      const st = list[i];
      if (st) {
        const avg = computeStudentCCAverage(st, state.config.activitiesWeight, periodEvalIds);
        // \textfrench يمنع انقلاب الأرقام العشرية في جدول عربي (12.67 كانت تظهر 67.12)
        const cells = tableCols
          .map((id) => {
            const g = st.grades[id];
            return typeof g === 'number' ? `\\textfrench{${g}}` : '';
          })
          .join(' & ');
        rows.push(
          `\t\t\\rowcolor{white}${i + 1} & ${tx(st.fullName)} & \\LR{\\scriptsize ${tx(st.massarCode)}} & ${cells} & ${avg !== null ? `\\textfrench{\\textbf{${avg.toFixed(2)}}}` : ''} \\\\ \\hline`
        );
      } else {
        rows.push(`\t\t\\rowcolor{white}${i + 1} & & &${emptyCells}& \\\\ \\hline`);
      }
    }
    const headerCells = tableCols
      .map((id) => (id === 'ACT' ? '\\textbf{\\scriptsize أنشطة}' : `\\textbf{\\LR{${id}}}`))
      .join(' & ');
    return `\\BandeauSection{لائحة التلاميذ وتتبع نقط المراقبة المستمرة -- \\LR{${tx(clsLabel)}}${periodAR}}{Liste des élèves \\& notes -- ${tx(clsLabel)}${periodFR}}
{\\footnotesize
\\renewcommand{\\arraystretch}{1.18}%
\\begin{longtable}{|>{\\centering\\arraybackslash}p{0.7cm}|p{${nameW}}|>{\\centering\\arraybackslash}p{2.1cm}|*{${tableCols.length}}{>{\\centering\\arraybackslash}p{${colW}}|}>{\\centering\\arraybackslash}p{1.3cm}|}
\t\\hline
\t\\rowcolor{softbg}
\t\\textbf{ر.ت} & \\textbf{الاسم الكامل} & \\textbf{رقم مسار} & ${headerCells} & \\textbf{المعدل} \\\\ \\hline
\t\\endhead
${rows.join('\n')}
\\end{longtable}}
\\newpage`;
  };

  const lessonsAndEvals = curriculum.order
    .map(([kind, ref]) => {
      if (kind === 'L') {
        const ch = curriculum.chapters.find((c) => c.n === ref);
        if (!ch) return '';
        const chFree = state.freeSessions.filter((fs) => fs.chapterId === ch.id);
        const freeTex = chFree
          .map((fs) => {
            const clsPos = picked.findIndex((k) => k.id === fs.classId);
            const colA = clsPos === 0 ? `\\LR{\\scriptsize ${formatDateFR(fs.date)}}` : '';
            const colB = clsPos === 1 ? `\\LR{\\scriptsize ${formatDateFR(fs.date)}}` : '';
            return `\t\\rowcolor{white}\\chkok\\ \\badge{${tx(fs.kind)}}\\ {\\small ${tx(fs.title)}} & {\\scriptsize ${tx(fs.homework || '')}} & ${colA} & ${colB} \\\\ \\hline`;
          })
          .join('\n');

        const secs = ch.sections
          .map((s) => {
            const itemsTex = s.items
              .map(
                (it) =>
                  `\t\\LigneCours{${it.id}}{${tx(it.badge)}}{${texifyMath(it.ar)}}{${texifyMath(it.fr)}}`
              )
              .join('\n');
            return `\t\\SousTitreCours{${texifyMath(s.ar)}}{${texifyMath(s.fr)}}\n${itemsTex}`;
          })
          .join('\n');

        return `\\BandeauLecon{${ch.n}}{${texifyMath(ch.ar)}}{${texifyMath(ch.fr)}}{${ch.w.replace('–', '--')}}{${hoursAR(ch.h)}}
\\DebutTableauLecon{${ch.n}}
${secs}
${freeTex}
\\FinTableauLecon`;
      }
      const ev = lv.evals.find((e) => e.id === ref)!;
      const firstMeta = getSharedEvalMeta(state, ev.id);
      const paper = firstMeta.subjectPaper;
      const attachedTexNote =
        paper && paper.includeInPrint !== false && paper.textContent?.trim()
          ? `\n\\BandeauSection{نص موضوع ${ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} ${ev.n} \\LR{(${ev.id})}}{Énoncé -- ${ev.id}}\n\\begin{tcolorbox}[enhanced, colback=white, colframe=navy!60, arc=1.5mm]\n${texifyMath(paper.textContent.replace(/\r?\n/g, ' \\newline '))}\n\\end{tcolorbox}\n\\vfill\\BlocSignatures\\newpage`
          : '';
      if (ev.type === 'DM') {
        return `\\CarteDM{${ev.n}}{${wkOf(ev.g)}}{${wkOf(ev.c)}}{${texifyMath(ev.ch)}}${attachedTexNote}`;
      }
      const comps = (ev.comp || [])
        .map(([name, pct]) => {
          const pts = firstMeta.compPoints?.[name] ?? '';
          const exs = firstMeta.compExercises?.[name] ?? '';
          return `\t\\rowcolor{white}${texifyMath(name)} & \\textbf{${pct}\\%} & ${pts} & ${tx(exs)} \\\\ \\hline`;
        })
        .join('\n');
      return `\\CarteDS{${ev.n}}{${wkOf(ev.g)}}{${wkOf(ev.c)}}{${texifyMath(ev.ch)}}{\n${comps}}${attachedTexNote}`;
    })
    .join('\n\n');

  const meetingsRows = (state.meetings.length ? state.meetings : [{ id: '1', date: '', type: 'المجلس التعليمي', agenda: '', decisions: '' }])
    .map(
      (m, i) =>
        `\t\\rowcolor{white}${i + 1} & \\LR{\\scriptsize ${formatDateFR(m.date)}} & {\\scriptsize ${tx(m.type)}} & {\\scriptsize ${tx([m.agenda, m.decisions].filter(Boolean).join(' -- '))}} & \\\\ \\hline`
    )
    .join('\n');

  const absencesRows = (state.absences.length ? state.absences : [{ id: '1', type: '', from: '', to: '', days: '', reference: '' }])
    .map(
      (a, i) =>
        `\t\\rowcolor{white}${i + 1} & ${tx(a.type)} & \\LR{${formatDateFR(a.from)}} & \\LR{${formatDateFR(a.to)}} & ${a.days} & ${tx(a.reference)} \\\\ \\hline`
    )
    .join('\n');

  return `% !TEX TS-program = xelatex
% ==============================================================================
% دفتر النصوص -- الرياضيات -- ${lv.name}
% مطابق للتوزيع الدوري الرسمي وللمذكرة 142-08
% ==============================================================================
\\documentclass[${docClassOpts}]{article}
\\usepackage[${geometryOpts}]{geometry}
\\usepackage{amsmath,amssymb,amsthm,mathtools}
\\usepackage[dvipsnames,x11names,table]{xcolor}
\\usepackage{graphicx}
\\usepackage{array,longtable,booktabs}
\\usepackage{fancyhdr}
\\usepackage{lastpage}
\\usepackage[most]{tcolorbox}
\\usepackage{tikz}
\\usetikzlibrary{calc,positioning}
\\usepackage[protrusion=true,expansion=false]{microtype}
% فهرس PDF تفاعلي (علامات جانبية) وبيانات الوثيقة؛ يُحمَّل قبل polyglossia/bidi
\\usepackage[unicode,hidelinks,pdfdisplaydoctitle]{hyperref}
\\usepackage{bookmark}
\\hypersetup{pdftitle={Cahier de textes -- Mathématiques -- ${tx(lv.nameFR)}}, pdfsubject={${tx(semFR)}}, pdfkeywords={cahier de textes, mathématiques}, pdfstartview=FitH${isDuplex ? ', pdfpagelayout=TwoPageRight' : ''}}
\\usepackage{polyglossia}
\\setdefaultlanguage[numerals=maghrib]{arabic}
\\setotherlanguage{french}

\\IfFontExistsTF{Amiri}{%
  \\setmainfont[Script=Arabic,Scale=1.08]{Amiri}%
  \\newfontfamily\\arabicfont[Script=Arabic,Scale=1.08]{Amiri}%
}{%
  \\setmainfont[Script=Arabic,Scale=1.08]{Traditional Arabic}%
  \\newfontfamily\\arabicfont[Script=Arabic,Scale=1.08]{Traditional Arabic}%
}
\\IfFontExistsTF{Times New Roman}{%
  \\newfontfamily\\frenchfont{Times New Roman}%
}{%
  \\newfontfamily\\frenchfont{Latin Modern Roman}%
}
\\tcbset{before upper=\\setRL, before lower=\\setRL}

${
  isInkSaver
    ? `\\definecolor{navy}{RGB}{30, 41, 59}
\\definecolor{tealaccent}{RGB}{51, 65, 85}
\\definecolor{gold}{RGB}{71, 85, 105}
\\definecolor{softbg}{RGB}{241, 245, 249}
\\definecolor{linegray}{RGB}{148, 163, 184}
\\definecolor{tagbg}{RGB}{241, 245, 249}
\\definecolor{dsbg}{RGB}{248, 250, 252}`
    : `\\definecolor{navy}{RGB}{13, 92, 87}
\\definecolor{tealaccent}{RGB}{2, 119, 189}
\\definecolor{gold}{RGB}{217, 119, 6}
\\definecolor{softbg}{RGB}{236, 248, 246}
\\definecolor{linegray}{RGB}{165, 182, 196}
\\definecolor{tagbg}{RGB}{224, 242, 254}
\\definecolor{dsbg}{RGB}{254, 243, 226}`
}

\\newcommand{\\AnneeScolaire}{${tx(state.config.annee)}}
\\newcommand{\\AcademieAR}{${tx(state.config.academie)}}
\\newcommand{\\DirectionAR}{${tx(state.config.direction)}}
\\newcommand{\\DirectionFR}{${tx(state.config.directionFR)}}
\\newcommand{\\LyceeAR}{${tx(state.config.lycee)}}
\\newcommand{\\LyceeFR}{${tx(state.config.lyceeFR)}}
\\newcommand{\\ProfAR}{${tx(state.config.prof)}}
\\newcommand{\\ProfFR}{${tx(state.config.profFR)}}
\\newcommand{\\ClasseA}{${tx(picked[0]?.nom || lv.defaultClasses[0])}}
\\newcommand{\\ClasseB}{${tx(picked[1]?.nom || lv.defaultClasses[1] || ' ')}}

\\pagestyle{fancy}
\\fancyhf{}
\\renewcommand{\\headrulewidth}{0.7pt}
\\renewcommand{\\headrule}{\\hbox to\\headwidth{\\color{navy}\\leaders\\hrule height \\headrulewidth\\hfill}}
\\renewcommand{\\footrulewidth}{0.5pt}
\\renewcommand{\\footrule}{\\hbox to\\headwidth{\\color{gold}\\leaders\\hrule height \\footrulewidth\\hfill}}
% على الوجهين: رقم الصفحة والسنة في الحافة الخارجية، والمؤسسة والأستاذ في جهة التسليك
% (الصفحة الفردية تُسلَّك من اليمين والزوجية من اليسار)
\\fancyhead[${isDuplex ? 'RO,LE' : 'R'}]{\\footnotesize\\bfseries\\textcolor{navy}{\\LyceeAR}}
\\fancyhead[C]{\\footnotesize\\textcolor{tealaccent}{\\textbf{دفتر النصوص -- ${semAR}} \\LR{| Cahier de Textes (${semShort})}}}
\\fancyhead[${isDuplex ? 'LO,RE' : 'L'}]{\\footnotesize\\LR{\\textbf{\\AnneeScolaire}}}
\\fancyfoot[${isDuplex ? 'RO,LE' : 'R'}]{\\footnotesize\\ProfAR\\ \\LR{(\\ProfFR)}}
\\fancyfoot[C]{\\footnotesize\\textcolor{navy}{\\textbf{الرياضيات} \\LR{-- ${tx(lv.nameFR)}}}}
\\fancyfoot[${isDuplex ? 'LO,RE' : 'L'}]{\\footnotesize\\LR{\\textbf{\\thepage\\,/\\,\\pageref{LastPage}}}}
${
  pageFrame === 'none'
    ? ''
    : `
% إطار الصفحات الداخلية (مثل الطباعة من المتصفح): متناظر على الوجهين، ولا يُرسم على الغلاف ولا على الصفحات البيضاء
\\newif\\ifSansCadre
% #1 بُعد الإطار عن الحافة اليسرى، #2 عن اليمنى، #3 إزاحة نحو الداخل، #4 نمط الخط
% (tikz بإحداثيات الصفحة: لا يتأثر بانعكاس الاتجاه العربي في bidi)
\\newcommand{\\CadreRect}[4]{\\begin{tikzpicture}[remember picture, overlay]
  \\draw[#4] ($(current page.south west)+(#1,0.55cm)+(#3,#3)$) rectangle ($(current page.north east)-(#2,0.55cm)-(#3,#3)$);
\\end{tikzpicture}}
\\newcommand{\\CadrePage}{%
  \\ifSansCadre\\global\\SansCadrefalse\\else\\ifnum\\value{page}>1
    \\ifodd\\value{page}\\def\\cadreL{${frameOddL}}\\def\\cadreR{${frameOddR}}\\else\\def\\cadreL{${frameEvenL}}\\def\\cadreR{${frameEvenR}}\\fi
    \\CadreRect{\\cadreL}{\\cadreR}{0pt}{navy, line width=1.1pt, rounded corners=1mm}%
    ${pageFrame === 'double' ? '\\CadreRect{\\cadreL}{\\cadreR}{1.1mm}{gold, line width=0.45pt, rounded corners=0.6mm}%' : ''}
  \\fi\\fi}
\\AddToHook{shipout/background}{\\put(0,0){\\CadrePage}}
`
}

\\setlength{\\parindent}{0pt}
\\setlength{\\tabcolsep}{4pt}
\\setlength{\\arrayrulewidth}{0.7pt}
\\setlength{\\LTpre}{0pt}
\\setlength{\\LTpost}{0pt}

\\newlength{\\sigcolw}\\setlength{\\sigcolw}{\\dimexpr 0.33333\\textwidth - 2\\tabcolsep - 0.8pt\\relax}
\\newlength{\\halfcolw}\\setlength{\\halfcolw}{\\dimexpr 0.5\\textwidth - 2\\tabcolsep - 0.8pt\\relax}
\\newlength{\\hourcolw}\\setlength{\\hourcolw}{\\dimexpr 0.125\\textwidth - 0.2625cm - 2\\tabcolsep - 0.6pt\\relax}
\\newlength{\\statcolw}\\setlength{\\statcolw}{\\dimexpr 0.16666\\textwidth - 2\\tabcolsep - 0.6pt\\relax}
\\newlength{\\diagcolw}\\setlength{\\diagcolw}{\\dimexpr 0.5\\textwidth - 1.1cm - 3\\tabcolsep - 1.0pt\\relax}
\\newlength{\\quartcolw}\\setlength{\\quartcolw}{\\dimexpr (\\textwidth - 8\\tabcolsep - 3.5pt)/4\\relax}
\\newlength{\\brackw}\\setlength{\\brackw}{\\dimexpr (\\textwidth - 5.2cm - 18\\tabcolsep - 6.0pt)/7\\relax}
\\newlength{\\semdatew}\\setlength{\\semdatew}{\\dimexpr (\\textwidth - 12.6cm - 14\\tabcolsep - 5.0pt)/2\\relax}
\\newlength{\\lessonmainw}\\setlength{\\lessonmainw}{\\dimexpr \\textwidth - 7.3cm - 8\\tabcolsep - 3.5pt\\relax}

\\newcommand{\\SetCC}[2]{\\expandafter\\gdef\\csname cc@#1\\endcsname{#2}}
\\newcommand{\\CC}[1]{\\ifcsname cc@#1\\endcsname\\csname cc@#1\\endcsname\\fi}
\\newcommand{\\CCor}[2]{\\ifcsname cc@#1\\endcsname\\csname cc@#1\\endcsname\\else #2\\fi}
\\newcommand{\\CCd}[1]{\\ifcsname cc@#1\\endcsname\\LR{\\csname cc@#1\\endcsname}\\else\\dots\\dots\\dots\\fi}
\\newcounter{itemno}
\\gdef\\curlesson{D}
\\newcommand{\\chk}{\\raisebox{-0.2ex}{\\tikz\\draw[navy,line width=0.75pt,rounded corners=0.8pt] (0,0) rectangle (0.28,0.28);}}
\\newcommand{\\chkok}{\\raisebox{-0.2ex}{\\tikz{\\draw[navy,line width=0.75pt,rounded corners=0.8pt] (0,0) rectangle (0.28,0.28);\\draw[gold,line width=1.2pt] (0.05,0.15)--(0.12,0.05)--(0.26,0.25);}}}
\\newcommand{\\pointilles}{{\\color{linegray}\\dotfill}}
\\newcommand{\\badge}[1]{\\tikz[baseline=(X.base)]{\\node[fill=tagbg,draw=tealaccent!70,rounded corners=1.5pt,inner xsep=3.2pt,inner ysep=1.2pt,font=\\scriptsize\\bfseries\\color{tealaccent}] (X) {#1};}}

% علامة في فهرس PDF الجانبي لكل قسم (بالفرنسية: تُعرض سليمة في كل قارئات PDF)
\\newcounter{signet}
\\newcommand{\\Signet}[1]{\\stepcounter{signet}\\pdfbookmark[1]{#1}{signet.\\arabic{signet}}}
\\newcommand{\\BandeauSection}[2]{\\Signet{#2}\\begin{tcolorbox}[enhanced, colback=navy, colframe=navy, arc=1.5mm, left=3mm, right=3mm, top=1.6mm, bottom=1.6mm, boxrule=0pt, borderline south={1.5pt}{0pt}{gold}, after skip=2.5mm]\\color{white}\\textbf{\\large #1} \\hfill \\LR{\\textbf{\\normalsize #2}}\\end{tcolorbox}}
\\newcommand{\\BandeauLecon}[5]{\\Signet{Chapitre #1 : #3}\\begin{tcolorbox}[enhanced, colback=navy, colframe=navy, arc=2mm, left=3mm, right=3mm, top=1.8mm, bottom=1.8mm, boxrule=0pt, borderline south={1.8pt}{0pt}{gold}, after skip=1.5mm]\\color{white}\\textbf{\\large الدرس #1 : #2} \\hfill \\LR{\\textbf{\\normalsize Chapitre #1 : #3}}\\\\[1mm]{\\footnotesize\\color{gold!25!white} ${semAR} \\quad|\\quad الأسابيع : #4 \\quad|\\quad الغلاف الزمني الرسمي : #5}\\end{tcolorbox}}
\\newcommand{\\SousTitreCours}[2]{\\rowcolor{softbg}\\multicolumn{4}{|>{\\columncolor{softbg}}p{\\dimexpr \\textwidth - 2\\tabcolsep - 1.4pt\\relax}|}{\\textbf{\\textcolor{navy}{\\small $\\blacktriangleleft$ #1}} \\hfill \\LR{\\textbf{\\textcolor{tealaccent}{\\footnotesize #2}}}}\\\\ \\hline}

\\newcommand{\\LigneCours}[4]{\\rowcolor{white}\\xdef\\curkey{#1}\\ifcsname cc@\\curkey:A\\endcsname\\chkok\\else\\ifcsname cc@\\curkey:B\\endcsname\\chkok\\else\\chk\\fi\\fi\\ \\badge{#2}\\ {\\small\\color{black} #3}\\newline\\hspace*{5mm}\\LR{\\footnotesize\\color{black!75}#4} & \\ifcsname cc@\\curkey:N\\endcsname{\\scriptsize\\csname cc@\\curkey:N\\endcsname}\\else\\pointilles\\newline\\pointilles\\fi & \\LR{\\scriptsize\\CC{\\curkey:A}} & \\LR{\\scriptsize\\CC{\\curkey:B}} \\\\ \\hline}
\\newcommand{\\LigneLibre}[1]{\\rowcolor{white}\\chk\\ \\textbf{\\footnotesize\\textcolor{gold}{#1 :}} \\pointilles\\newline\\pointilles & \\pointilles\\newline\\pointilles & & \\\\ \\hline}
\\newcommand{\\BlocSignatures}{\\vspace{2mm}\\renewcommand{\\arraystretch}{1.35}\\begin{longtable}{|>{\\centering\\arraybackslash}p{\\sigcolw}|>{\\centering\\arraybackslash}p{\\sigcolw}|>{\\centering\\arraybackslash}p{\\sigcolw}|}\\hline\\rowcolor{softbg}\\textbf{\\footnotesize\\color{navy} ملاحظات وتوقيع الأستاذ} & \\textbf{\\footnotesize\\color{navy} ملاحظات السيد المدير / الناظر} & \\textbf{\\footnotesize\\color{navy} ملاحظات السيد المفتش التربوي} \\\\* \\hline\\rowcolor{white}\\rule{0pt}{1.05cm} & & \\\\ \\hline\\end{longtable}}
\\newcommand{\\DebutTableauLecon}[1]{\\setcounter{itemno}{0}\\gdef\\curlesson{L#1}\\renewcommand{\\arraystretch}{1.08}\\begin{longtable}{|p{\\lessonmainw}|p{3.4cm}|>{\\centering\\arraybackslash}p{1.95cm}|>{\\centering\\arraybackslash}p{1.95cm}|}\\hline\\rowcolor{navy}\\textcolor{white}{\\textbf{\\footnotesize فقرات وعناصر الدرس المنجزة}} & \\textcolor{white}{\\textbf{\\footnotesize التمارين والواجبات}} & \\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} & \\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseB}}} \\\\ \\hline\\endfirsthead\\hline\\rowcolor{navy}\\textcolor{white}{\\textbf{\\footnotesize تابع الدرس #1}} & \\textcolor{white}{\\textbf{\\footnotesize التمارين والواجبات}} & \\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} & \\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseB}}} \\\\ \\hline\\endhead}
\\newcommand{\\FinTableauLecon}{\\LigneLibre{دعم / تصحيح سلسلة}\\end{longtable}\\vfill\\BlocSignatures\\newpage}

\\newcommand{\\CarteDS}[5]{%
  \\BandeauSection{بطاقة تتبع واستثمار نتائج الفرض المحروس رقم #1 \\LR{(DS#1)}}{Rapport \\& Analyse du DS N° #1}
  \\renewcommand{\\arraystretch}{1.35}
  \\begin{longtable}{|>{\\raggedleft\\arraybackslash}p{\\halfcolw}|>{\\raggedleft\\arraybackslash}p{\\halfcolw}|}\\hline
  \\rowcolor{white}\\textbf{\\textcolor{navy}{الإنجاز :}} الأسبوع #2 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DS#1:A} \\quad \\LR{\\ClasseB}: \\CCd{DS#1:B}} & \\textbf{\\textcolor{navy}{التصحيح :}} الأسبوع #3 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DS#1c:A} \\quad \\LR{\\ClasseB}: \\CCd{DS#1c:B}} \\\\ \\hline
  \\rowcolor{white}\\textbf{\\textcolor{navy}{إخبار التلاميذ :}} \\CCd{DS#1:notify} & \\textbf{\\textcolor{navy}{تسليم النقط للإدارة :}} \\CCd{DS#1:admin} \\\\ \\hline
  \\rowcolor{white}\\multicolumn{2}{|>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-2\\tabcolsep-0.8pt\\relax}|}{\\textbf{\\textcolor{navy}{الدروس المستهدفة :}} #4} \\\\ \\hline
  \\end{longtable}\\vspace{2mm}
  \\begin{longtable}{|>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-9cm-8\\tabcolsep-2.5pt\\relax}|>{\\centering\\arraybackslash}p{3cm}|>{\\centering\\arraybackslash}p{3cm}|>{\\centering\\arraybackslash}p{3cm}|}\\hline
  \\rowcolor{softbg}\\textbf{\\scriptsize المكون} & \\textbf{\\scriptsize نسبة الأهمية} & \\textbf{\\scriptsize النقطة (/20)} & \\textbf{\\scriptsize التمارين} \\\\* \\hline #5 \\end{longtable}\\vspace{1.2mm}
  \\begin{longtable}{|*{4}{>{\\centering\\arraybackslash}p{\\quartcolw}|}}\\hline
  \\rowcolor{softbg}\\textbf{\\scriptsize المستوى 1} & \\textbf{\\scriptsize المستوى 2} & \\textbf{\\scriptsize المستوى 3 (10\\%--20\\%)} & \\textbf{\\scriptsize التغطية ($\\geq 75\\%$)} \\\\* \\hline
  \\rowcolor{white}\\CCor{DS#1:l1}{\\dots} & \\CCor{DS#1:l2}{\\dots} & \\CCor{DS#1:l3}{\\dots} & \\CCor{DS#1:cov}{\\dots} \\\\ \\hline\\end{longtable}\\vspace{2mm}
  \\begin{longtable}{|*{6}{>{\\centering\\arraybackslash}p{\\statcolw}|}}\\hline
  \\rowcolor{softbg}\\textbf{\\scriptsize القسم} & \\textbf{\\scriptsize الحاضرون} & \\textbf{\\scriptsize أعلى} & \\textbf{\\scriptsize أدنى} & \\textbf{\\scriptsize المعدل} & \\textbf{\\scriptsize النجاح} \\\\* \\hline
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\CC{DS#1:A:n} & \\CC{DS#1:A:max} & \\CC{DS#1:A:min} & \\CC{DS#1:A:moy} & \\CC{DS#1:A:succ} \\\\* \\hline
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\CC{DS#1:B:n} & \\CC{DS#1:B:max} & \\CC{DS#1:B:min} & \\CC{DS#1:B:moy} & \\CC{DS#1:B:succ} \\\\ \\hline\\end{longtable}\\vspace{1.2mm}
  \\begin{longtable}{|>{\\centering\\arraybackslash}p{3cm}|*{7}{>{\\centering\\arraybackslash}p{\\brackw}|}>{\\centering\\arraybackslash}p{2.2cm}|}\\hline
  \\rowcolor{softbg}\\textbf{\\scriptsize الفئات} & \\LR{\\scriptsize $[0;5[$} & \\LR{\\scriptsize $[5;8[$} & \\LR{\\scriptsize $[8;10[$} & \\LR{\\scriptsize $[10;12[$} & \\LR{\\scriptsize $[12;14[$} & \\LR{\\scriptsize $[14;16[$} & \\LR{\\scriptsize $[16;20]$} & \\textbf{\\scriptsize المتغيبون} \\\\* \\hline
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\LR{\\scriptsize\\CC{DS#1:A:b1}} & \\LR{\\scriptsize\\CC{DS#1:A:b2}} & \\LR{\\scriptsize\\CC{DS#1:A:b3}} & \\LR{\\scriptsize\\CC{DS#1:A:b4}} & \\LR{\\scriptsize\\CC{DS#1:A:b5}} & \\LR{\\scriptsize\\CC{DS#1:A:b6}} & \\LR{\\scriptsize\\CC{DS#1:A:b7}} & \\CC{DS#1:A:abs} \\\\* \\hline
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\LR{\\scriptsize\\CC{DS#1:B:b1}} & \\LR{\\scriptsize\\CC{DS#1:B:b2}} & \\LR{\\scriptsize\\CC{DS#1:B:b3}} & \\LR{\\scriptsize\\CC{DS#1:B:b4}} & \\LR{\\scriptsize\\CC{DS#1:B:b5}} & \\LR{\\scriptsize\\CC{DS#1:B:b6}} & \\LR{\\scriptsize\\CC{DS#1:B:b7}} & \\CC{DS#1:B:abs} \\\\ \\hline\\end{longtable}\\vspace{2mm}
  \\begin{longtable}{|>{\\centering\\arraybackslash}p{2.2cm}|>{\\raggedleft\\arraybackslash}p{\\diagcolw}|>{\\raggedleft\\arraybackslash}p{\\diagcolw}|}\\hline
  \\rowcolor{softbg}\\textbf{\\footnotesize التمرين} & \\textbf{\\footnotesize الصعوبات والأخطاء الشائعة} & \\textbf{\\footnotesize أنشطة الدعم والمعالجة} \\\\* \\hline
  \\rowcolor{white}\\textbf{\\footnotesize التمرين 1} & \\CC{DS#1:ex1:d} & \\CC{DS#1:ex1:r} \\\\* \\hline
  \\rowcolor{white}\\textbf{\\footnotesize التمرين 2} & \\CC{DS#1:ex2:d} & \\CC{DS#1:ex2:r} \\\\* \\hline
  \\rowcolor{white}\\textbf{\\footnotesize التمرين 3} & \\CC{DS#1:ex3:d} & \\CC{DS#1:ex3:r} \\\\* \\hline
  \\rowcolor{white}\\textbf{\\footnotesize التمرين 4} & \\CC{DS#1:ex4:d} & \\CC{DS#1:ex4:r} \\\\ \\hline\\end{longtable}\\vspace{2mm}
  \\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!50, arc=1.5mm]\\textbf{\\footnotesize\\textcolor{navy}{قرارات التعديل البيداغوجي (حصة الدعم: \\CCd{DS#1:remdate}) :}} \\CCor{DS#1:rem}{\\pointilles}\\end{tcolorbox}
  \\vfill\\BlocSignatures\\newpage}

\\newcommand{\\CarteDM}[4]{%
  \\BandeauSection{بطاقة الفرض المنزلي رقم #1 \\LR{(DM#1)}}{Devoir à la Maison N° #1}
  \\begin{longtable}{|>{\\raggedleft\\arraybackslash}p{\\halfcolw}|>{\\raggedleft\\arraybackslash}p{\\halfcolw}|}\\hline
  \\rowcolor{white}\\textbf{\\textcolor{navy}{إعطاء الموضوع :}} الأسبوع #2 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DM#1g:A} \\quad \\LR{\\ClasseB}: \\CCd{DM#1g:B}} & \\textbf{\\textcolor{navy}{التصحيح (1س) :}} الأسبوع #3 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DM#1c:A} \\quad \\LR{\\ClasseB}: \\CCd{DM#1c:B}} \\\\ \\hline
  \\rowcolor{white}\\multicolumn{2}{|>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-2\\tabcolsep-0.8pt\\relax}|}{\\textbf{\\textcolor{navy}{الدروس المستهدفة :}} #4} \\\\ \\hline\\end{longtable}\\vspace{2mm}
  \\begin{longtable}{|*{4}{>{\\centering\\arraybackslash}p{\\quartcolw}|}}\\hline
  \\rowcolor{softbg}\\textbf{\\scriptsize القسم} & \\textbf{\\scriptsize المسلِّمون} & \\textbf{\\scriptsize غير المسلِّمين} & \\textbf{\\scriptsize معدل القسم} \\\\* \\hline
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\CC{DM#1:A:n} & \\CC{DM#1:A:nosub} & \\CC{DM#1:A:moy} \\\\* \\hline
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\CC{DM#1:B:n} & \\CC{DM#1:B:nosub} & \\CC{DM#1:B:moy} \\\\ \\hline\\end{longtable}\\vspace{2mm}
  \\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!50, arc=1.5mm]\\textbf{\\footnotesize\\textcolor{navy}{أبرز الصعوبات وإجراءات المعالجة :}} \\CCor{DM#1:rem}{\\pointilles}\\end{tcolorbox}
  \\vfill\\BlocSignatures\\newpage}

${inlineData ? buildTexData(state, curriculum, selectedClassIds) : '\\InputIfFileExists{donnees_cahier.tex}{}{}'}

\\begin{document}
\\pdfbookmark[0]{Cahier de textes -- ${tx(lv.nameFR)}}{couverture}
\\thispagestyle{empty}
\\begin{tikzpicture}[remember picture, overlay]
  \\draw[navy, line width=2.2pt] ([shift={(${coverShiftL},-0.7cm)}]current page.north west) rectangle ([shift={(${coverShiftR},0.7cm)}]current page.south east);
  \\draw[gold, line width=0.9pt] ([shift={(${coverInnerL},-0.88cm)}]current page.north west) rectangle ([shift={(${coverInnerR},0.88cm)}]current page.south east);
\\end{tikzpicture}
\\vspace*{0.8cm}
\\begin{center}
  {\\large\\bfseries المملكة المغربية — وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل}\\\\[1.5mm]
  {\\normalsize \\AcademieAR\\ — \\DirectionAR}\\\\[4mm]
  \\begin{tcolorbox}[enhanced, width=0.88\\textwidth, colback=softbg, colframe=navy, boxrule=1.2pt, arc=3mm, halign=center]
    {\\large\\bfseries\\textcolor{navy}{\\LyceeAR}}\\\\[1.5mm]
    \\LR{\\normalsize\\bfseries\\textcolor{tealaccent}{\\LyceeFR}}
  \\end{tcolorbox}
  \\vspace{1.5cm}
  {\\fontsize{34}{40}\\selectfont\\bfseries\\textcolor{navy}{دفتر النصوص}}\\\\[3.5mm]
  \\LR{\\fontsize{20}{24}\\selectfont\\bfseries\\textcolor{gold}{CAHIER DE TEXTES -- ${semFR.toUpperCase()}}}\\\\[6mm]
  {\\LARGE\\bfseries مادة الرياضيات \\quad\\LR{| Mathématiques}}\\\\[2.5mm]
  {\\large ${lv.cover} \\quad\\textfrench{(${lv.coverFR})}}\\\\[1.2cm]
  \\begin{tcolorbox}[enhanced, width=0.84\\textwidth, colback=white, colframe=gold, borderline={0.6pt}{2pt}{navy}, arc=2.5mm]
    \\textbf{\\textcolor{navy}{الأستاذ :}} \\textbf{\\large \\ProfAR} \\quad\\LR{(\\ProfFR)}\\\\[3mm]
    \\textbf{\\textcolor{navy}{الموسم الدراسي :}} \\textbf{\\large \\LR{\\AnneeScolaire}}\\\\[3mm]
    \\textbf{\\textcolor{navy}{الأقسام المسندة :}} \\LR{\\textbf{\\large \\textcolor{tealaccent}{\\ClasseA} -- \\textcolor{tealaccent}{\\ClasseB}}}
  \\end{tcolorbox}
\\end{center}
\\newpage${
  isDuplex
    ? `
% ظهر الغلاف أبيض: تبدأ الوثائق على وجه (صفحة فردية) في الطباعة على الوجهين
\\null\\thispagestyle{empty}${pageFrame === 'none' ? '' : '\\global\\SansCadretrue'}\\newpage`
    : ''
}

\\BandeauSection{البطاقة المهنية وجدول الحصص}{Fiche Professionnelle \\& Emploi du Temps}
\\renewcommand{\\arraystretch}{1.4}
\\begin{longtable}{|>{\\raggedleft\\arraybackslash}p{\\halfcolw}|>{\\raggedleft\\arraybackslash}p{\\halfcolw}|}\\hline
\\rowcolor{white}\\textbf{الإطار والدرجة :} \\CCor{PROF:grade}{\\pointilles} & \\textbf{الاسم الكامل :} \\ProfAR\\\\*
\\rowcolor{white}\\textbf{رقم التأجير (PPR) :} \\CCor{PROF:ppr}{\\pointilles} & \\textbf{رقم ب.و.ت (CIN) :} \\CCor{PROF:cin}{\\pointilles}\\\\*
\\rowcolor{white}\\textbf{مركز التكوين :} \\CCor{PROF:centre}{\\pointilles} & \\textbf{الهاتف :} \\CCor{PROF:tel}{\\pointilles}\\\\*
\\rowcolor{white}\\textbf{تاريخ التعيين :} \\CCor{PROF:nom}{\\pointilles} & \\textbf{البريد الإلكتروني :} \\CCor{PROF:mail}{\\pointilles}\\\\ \\hline
\\end{longtable}\\vspace{3mm}

\\begin{longtable}{|>{\\centering\\arraybackslash}p{1.8cm}|*{8}{>{\\centering\\arraybackslash}p{\\hourcolw}|}}\\hline
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\footnotesize اليوم}} & ${cols.map((col) => `\\textcolor{white}{\\LR{\\scriptsize ${slotHeaderLabel(col)}}}`).join(' & ')} \\\\* \\hline
${['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  .map(
    (day, dIdx) =>
      `\\rowcolor{white}\\cellcolor{softbg}\\textbf{\\footnotesize ${day}} & ${[1, 2, 3, 4, 5, 6, 7, 8].map((hIdx) => `\\LR{\\scriptsize\\CC{ET:${dIdx + 1}:${hIdx}}}`).join(' & ')} \\\\ \\hline`
  )
  .join('\n')}
\\end{longtable}
\\vfill\\BlocSignatures\\newpage

\\BandeauSection{التوزيع الدوري الأسبوعي (${semAR})}{Répartition hebdomadaire (${semShort})}
\\begin{longtable}{|>{\\centering\\arraybackslash}p{1.1cm}|>{\\raggedleft\\arraybackslash}p{4.7cm}|>{\\centering\\arraybackslash}p{1.2cm}|>{\\centering\\arraybackslash}p{2.4cm}|>{\\centering\\arraybackslash}p{2.4cm}|>{\\centering\\arraybackslash}p{\\semdatew}|>{\\centering\\arraybackslash}p{\\semdatew}|}\\hline
\\rowcolor{navy}\\textcolor{white}{\\scriptsize الأسبوع} & \\textcolor{white}{\\scriptsize المضمون} & \\textcolor{white}{\\scriptsize س} & \\textcolor{white}{\\scriptsize المنزلي} & \\textcolor{white}{\\scriptsize المحروس} & \\textcolor{white}{\\LR{\\scriptsize\\ClasseA}} & \\textcolor{white}{\\LR{\\scriptsize\\ClasseB}} \\\\* \\hline
${weekRows}
\\end{longtable}
\\vfill\\BlocSignatures\\newpage

\\BandeauSection{بطاقة التقويم التشخيصي والدعم الوقائي}{Évaluation Diagnostique}
\\setcounter{itemno}{0}\\gdef\\curlesson{D}
\\begin{longtable}{|p{\\lessonmainw}|p{3.4cm}|>{\\centering\\arraybackslash}p{1.95cm}|>{\\centering\\arraybackslash}p{1.95cm}|}\\hline
\\rowcolor{navy}\\textcolor{white}{\\footnotesize المحاور والمكتسبات القبلية} & \\textcolor{white}{\\footnotesize أنشطة الدعم} & \\textcolor{white}{\\LR{\\scriptsize\\ClasseA}} & \\textcolor{white}{\\LR{\\scriptsize\\ClasseB}} \\\\* \\hline
${diagRows}
\\end{longtable}\\vspace{2mm}
\\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!50, arc=1.5mm]\\textbf{\\footnotesize\\textcolor{navy}{تفييء المتعلمين وخطة التدخل :}} \\CCor{DIAG:plan}{\\pointilles}\\end{tcolorbox}
\\vfill\\BlocSignatures\\newpage

${lessonsAndEvals}

${(lv.annual ? ([1, 2] as const) : ([null] as const))
  .flatMap((period) => picked.map((cls) => studentTable(cls.id, cls.nom, period)))
  .join('\n')}

\\BandeauSection{سجل الاجتماعات واللقاءات التربوية والرخص}{Registre des réunions \\& absences}
\\begin{longtable}{|>{\\centering\\arraybackslash}p{0.8cm}|>{\\centering\\arraybackslash}p{2.4cm}|>{\\raggedleft\\arraybackslash}p{4cm}|>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-10cm-10\\tabcolsep-2.4pt\\relax}|>{\\centering\\arraybackslash}p{2.8cm}|}\\hline
\\rowcolor{navy}\\textcolor{white}{\\scriptsize ر.ت} & \\textcolor{white}{\\scriptsize التاريخ} & \\textcolor{white}{\\scriptsize نوع اللقاء} & \\textcolor{white}{\\scriptsize جدول الأعمال والقرارات} & \\textcolor{white}{\\scriptsize الإمضاء} \\\\* \\hline
${meetingsRows}
\\end{longtable}\\vspace{4mm}
\\begin{longtable}{|>{\\centering\\arraybackslash}p{0.8cm}|>{\\centering\\arraybackslash}p{3.4cm}|>{\\centering\\arraybackslash}p{2.6cm}|>{\\centering\\arraybackslash}p{2.6cm}|>{\\centering\\arraybackslash}p{1.6cm}|>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-11cm-12\\tabcolsep-2.8pt\\relax}|}\\hline
\\rowcolor{softbg}\\textbf{\\scriptsize ر.ت} & \\textbf{\\scriptsize نوع الرخصة} & \\textbf{\\scriptsize من} & \\textbf{\\scriptsize إلى} & \\textbf{\\scriptsize الأيام} & \\textbf{\\scriptsize مرجع} \\\\* \\hline
${absencesRows}
\\end{longtable}
\\vfill\\BlocSignatures\\newpage

\\BandeauSection{حصيلة ${lv.annual ? 'السنة الدراسية' : semAR}}{Bilan ${lv.annual ? 'de l\'année' : `du ${semFR}`}}
\\begin{longtable}{|>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-10cm-8\\tabcolsep-2.5pt\\relax}|>{\\centering\\arraybackslash}p{2.5cm}|>{\\centering\\arraybackslash}p{3.75cm}|>{\\centering\\arraybackslash}p{3.75cm}|}\\hline
\\rowcolor{navy}\\textcolor{white}{\\scriptsize الدرس} & \\textcolor{white}{\\scriptsize الغلاف الرسمي} & \\textcolor{white}{\\LR{\\scriptsize\\ClasseA}} & \\textcolor{white}{\\LR{\\scriptsize\\ClasseB}} \\\\* \\hline
${curriculum.chapters.map((ch) => `\\rowcolor{white}${texifyMath(ch.ar)} & ${ch.h} & \\CC{B:${ch.id}:A} & \\CC{B:${ch.id}:B} \\\\* \\hline`).join('\n')}
\\rowcolor{softbg}\\textbf{المجموع / نسبة الإنجاز} & \\textbf{${curriculum.totalResourceHours}} & \\CCor{B:tot:A}{\\dots} & \\CCor{B:tot:B}{\\dots} \\\\ \\hline
\\end{longtable}\\vspace{3mm}
\\begin{longtable}{|>{\\centering\\arraybackslash}p{2.6cm}|*{${evalIds.length}}{>{\\centering\\arraybackslash}p{\\dimexpr(\\textwidth-6.3cm-${(evalIds.length + 2) * 2}\\tabcolsep-${((evalIds.length + 2) * 0.45).toFixed(1)}pt)/${evalIds.length}\\relax}|}>{\\centering\\arraybackslash}p{3.4cm}|}\\hline
\\rowcolor{softbg}\\textbf{\\scriptsize القسم} & ${evalIds.map((id) => `\\LR{\\scriptsize ${id}}`).join(' & ')} & \\textbf{\\scriptsize معدل المراقبة} \\\\* \\hline
\\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & ${evalIds.map((id) => `\\CC{${id}:A:moy}`).join(' & ')} & \\CC{CC:A:moy} \\\\* \\hline
\\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseB}} & ${evalIds.map((id) => `\\CC{${id}:B:moy}`).join(' & ')} & \\CC{CC:B:moy} \\\\ \\hline
\\end{longtable}\\vspace{3mm}
\\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!50, arc=1.5mm]\\textbf{\\footnotesize\\textcolor{navy}{خلاصة الحصيلة والتعديلات المقترحة :}} \\CCor{BILAN:summary}{\\pointilles}\\end{tcolorbox}
\\vfill\\BlocSignatures
\\end{document}
`;
}

export function buildStandalonePairTex(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  selectedClassIds: string[],
  layoutOptions: TexExportLayoutOptions = {}
): string {
  return buildTexTemplate(state, curriculum, selectedClassIds, true, layoutOptions);
}
