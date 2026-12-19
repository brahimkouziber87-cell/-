import { levelPeriodLabel, semesterLabel, type BuiltCurriculum } from '../data/curricula';
import type { SemesterState } from '../types';
import {
  computeClassCCAverage,
  computeEvalAbsenceSummary,
  computeEvalStats,
  computeProgress,
  computeStudentCCAverage,
  DAYS_AR,
  formatDateFR,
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
} from './schedule';
import { escapePlainTex, texifyInlineMath } from './texHelpers';

// نص عادي: تُهرَّب رموز LaTeX الخاصة. نص بصيغ رياضية: تُحفظ $...$ (منقّاة) ويُهرَّب الباقي.
const tx = escapePlainTex;
const texifyMath = texifyInlineMath;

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

export function getScheduleColumns(state: SemesterState): string[] {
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

export function safeTexFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export type TexTableStyle = 'editorial_booktabs' | 'tabularray_modern' | 'classic_grid';

export type TexFontPreset = 'amiri_ibm' | 'ibm_plex' | 'noto_naskh' | 'cairo' | 'traditional';

export type TexFontSizePt = 10 | 11 | 12;

export type TexPageFrame = 'none' | 'single' | 'double' | 'academic' | 'moroccan';

/** حزمة التنسيق العربية المتقدمة في ملف XeLaTeX */
export type TexArabicEngine = 'arabxetex_polyglossia' | 'polyglossia_bidi' | 'babel_rtl';

/** نظام الأرقام في النص العربي (مغربي 0-9 رسمي أو مشرقي ٠-٩) */
export type TexArabicNumerals = 'maghrib' | 'mashriq';

/** خريطة الألوان الرسمية لترويسات الطباعة (متوافقة مع الهوية البصرية لوزارة التربية الوطنية) */
export type TexHeaderPalette =
  | 'men_official'
  | 'men_emerald'
  | 'men_aref_blue'
  | 'men_royal_burgundy'
  | 'men_diplomatic_slate';

export interface TexExportLayoutOptions {
  bindingMode?: 'rtl_single' | 'rtl_duplex' | 'ltr_single' | 'standard';
  colorTheme?: 'official' | 'ink_saver';
  /** خريطة ألوان الترويسات الرسمية المتوافقة مع الهوية البصرية للوزارة */
  headerPalette?: TexHeaderPalette;
  /** إظهار الترويسة الجارية أعلى الصفحات الداخلية */
  showInstitutionHeader?: boolean;
  /** هوامش الصفحة بالمليمتر (متزامنة اختيارياً مع معاينة الطباعة) */
  marginY?: number;
  marginFree?: number;
  marginBind?: number;
  /** إطار الصفحات الداخلية والغلاف والفواصل (نفس خيار الطباعة من المتصفح) */
  pageFrame?: TexPageFrame;
  /** نمط الجداول: booktabs تحريري أنيق (متوافق 100%)، أو tabularray الحديث، أو الشبكة الكلاسيكية */
  tableStyle?: TexTableStyle;
  /** لون ترويسة الجداول المطبوعة (مواءمة المذكرة الرسمية 142-08) */
  tableHeaderTone?: 'palette_solid' | 'memo_tinted' | 'memo_gray' | 'memo_white' | 'custom';
  /** لون مخصص لترويسة الجداول (Hex مثل #006233) */
  tableHeaderCustomColor?: string;
  /** تظليل الصفوف المتناوبة في الجداول */
  tableZebraTone?: 'soft_slate' | 'palette_tint' | 'warm_ivory' | 'none';
  /** لون حدود وشبكة الجداول */
  tableBorderTone?: 'slate_standard' | 'memo_black' | 'palette_matched' | 'soft_gray' | 'custom';
  /** لون مخصص لحدود الجداول (Hex مثل #0f172a) */
  tableBorderCustomColor?: string;
  /** نمط تلوين صفوف المجاميع والمحاور الفرعية */
  tableAccentStyle?: 'subtle' | 'memo_high_contrast' | 'monochrome_clean';
  /** حزمة التنسيق العربية المتقدمة (ArabXeTeX/ArabTeX أو Polyglossia+Bidi أو Babel RTL) */
  arabicEngine?: TexArabicEngine;
  /** نظام الأرقام العربية: مغربي (0-9) معتمد رسمياً أو مشرقي (٠-٩) */
  arabicNumerals?: TexArabicNumerals;
  /** تفعيل محرك التشكيل والربط الخطي العربي المتقدم (HarfBuzz / OpenType Arabic) */
  enableArabicHarfBuzz?: boolean;
  /** زوج الخطوط العربية والفرنسية في ملف XeLaTeX */
  fontPreset?: TexFontPreset;
  /** حجم الخط الأساسي للوثيقة (10pt / 11pt / 12pt) */
  fontSizePt?: TexFontSizePt;
  /** مقياس بصري للخط العربي نسبةً للفرنسي (افتراضي: 1.08) */
  arabicScale?: number;
  /** تضمين مبيانات pgfplots وأشرطة التقدم البصرية في بطاقات الفروض والحصيلة */
  includeCharts?: boolean;
  /** ألسنة الفهرسة الجانبية الملوّنة على الحافة الخارجية للورقة */
  includeThumbTabs?: boolean;
  /** الفهرس المطبوع التلقائي (Table of Contents) داخل ملف PDF */
  includePrintedToc?: boolean;
  /** بطاقات KPI العلوية والزخرفة الهندسية المغربية والأيقونات المتجهية وقدرات الدروس */
  includeEditorialPolish?: boolean;
  /** دعم حزمة pdfpages وإدراج أوراق الفروض المرفقة تلقائياً عند توفرها */
  enablePdfAttachments?: boolean;
  /** إجبار بدء الأقسام الرئيسية على وجه فردي (Recto) في الطباعة على الوجهين */
  rectoSectionStarts?: boolean;
}

export interface TexBundleInput {
  state: SemesterState;
  curriculum: BuiltCurriculum;
}

export interface TexSectionRenderOptions {
  /** بادئة معرّف مفاتيح \SetCC لمنع تداخل البيانات بين المستويات أو الثنائيات */
  dataPrefix?: string;
  /** مسار ملف صور الفروض المرفقة داخل الحزمة، مثلاً annexes/sujets_devoirs */
  examAssetsPrefix?: string;
  /** خريطة أسماء ملفات الصور المستخرجة لكل فرض (evId -> array of relative asset paths) */
  examPageImagePaths?: Record<string, string[]>;
  /** تضمين البطاقة المهنية وجدول الحصص في بداية هذا المقطع */
  includeProfileSection?: boolean;
  /** تضمين سجل الاجتماعات والرخص في هذا المقطع */
  includeAdminSection?: boolean;
  /** تضمين فاصل رسمي للمستوى قبل بدء المقاطع */
  includeLevelDivider?: boolean;
  /** عنوان إضافي للثنائية (عند تعدد الأقسام في نفس المستوى) */
  pairTag?: string;
}

/**
 * Builds donnees_cahier.tex with COMPLETE data (profile, timetable, diagnostic,
 * lessons, free sessions, full Note 142-08 evaluations, raw chart metrics,
 * student lists, meetings, absences, and per-semester bilan averages).
 * Supports an optional `dataPrefix` so multi-level / multi-class master packages
 * never collide across classes or levels.
 */
export function buildTexData(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  selectedClassIds?: string[],
  dataPrefix = ''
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
  lines.push(`% Niveau : ${curriculum.level.nameFR} (${curriculum.level.key})`);
  lines.push('');

  if (dataPrefix) {
    lines.push(`\\gdef\\CCPrefix{${dataPrefix}}`);
  }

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
  rn('LevelNameFR', curriculum.level.nameFR);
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

  // Timetable & Structure (includes ALL classes in this level so timetable is complete)
  lines.push('', '% --- Structure des classes et emploi du temps ---');
  const cols = getScheduleColumns(state);
  const et: Record<string, string> = {};
  picked.forEach((cls, i) => {
    const P = pos[i];
    if (cls.g !== '' && cls.g !== undefined) set(`CL:${P}:g`, nf(cls.g));
    if (cls.f !== '' && cls.f !== undefined) set(`CL:${P}:f`, nf(cls.f));
    const tot = (Number(cls.g) || 0) + (Number(cls.f) || 0);
    if (tot) set(`CL:${P}:t`, nf(tot));
  });
  const toTexMins = (hhmm: string) => {
    const m = (hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : -1;
  };
  c.classes.forEach((cls) => {
    cls.slots.forEach((s) => {
      const sMin = toTexMins(s.h);
      const sEnd = sMin >= 0 ? sMin + Math.max(1, Number(s.dur) || 1) * 60 : -1;
      cols.forEach((colStart, colIdx) => {
        const cMin = toTexMins(colStart);
        const matches =
          sMin >= 0 && cMin >= 0
            ? sMin < cMin + 60 && cMin < sEnd
            : colStart === s.h;
        if (!matches) return;
        const key = `${s.d}:${colIdx + 1}`;
        if (!et[key]) et[key] = cls.nom;
        else if (!et[key].split(' / ').includes(cls.nom)) et[key] = `${et[key]} / ${cls.nom}`;
      });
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
  picked.forEach((cls, i) => {
    const P = pos[i];
    const t = state.diagnostic.tiers[cls.id];
    if (!t) return;
    const m = Number(t.mastered) || 0;
    const d = Number(t.developing) || 0;
    const s = Number(t.struggling) || 0;
    const tot = m + d + s;
    if (t.mastered !== '') set(`DIAG:${P}:m`, nf(m));
    if (t.developing !== '') set(`DIAG:${P}:d`, nf(d));
    if (t.struggling !== '') set(`DIAG:${P}:s`, nf(s));
    if (tot > 0) {
      set(`DIAG:${P}:tot`, nf(tot));
      set(`DIAG:${P}:mpct`, Math.round((100 * m) / tot));
    }
    if (t.plan) set(`DIAG:${P}:plan`, tx(t.plan));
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
      if (rng !== '—') set(`W${wi + 1}:${pos[i]}`, rng.split(' → ').join('~-- '));
    });
  });

  // Lessons Dates, Session Hours, Exercises & Homework
  lines.push('', '% --- Leçons : dates, heures effectives, exercices et devoirs ---');
  curriculum.items.forEach((it) => {
    picked.forEach((cls, i) => {
      const log = getLogEntry(state, cls.id, it.id);
      if (log.date) {
        const hrsText = formatSessionDurationAR(
          getSessionDisplayHours(it, log, state, cls.id, curriculum.items)
        );
        const statusTag = log.status === 'in_progress' ? ' (ج)' : '';
        set(`${it.id}:${pos[i]}`, formatDateFR(log.date));
        set(`${it.id}:${pos[i]}:s`, `${hrsText}${statusTag}`);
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

  // Per-chapter logged totals (items + chapter free sessions)
  curriculum.chapters.forEach((ch) => {
    const chFree = getChapterFreeSessions(state, curriculum, ch.id);
    picked.forEach((cls, i) => {
      const P = pos[i];
      const doneCnt = ch.items.filter((it) =>
        isItemCompleted(getLogEntry(state, cls.id, it.id))
      ).length;
      const totalChHours =
        ch.items.reduce((acc, it) => {
          const log = getLogEntry(state, cls.id, it.id);
          return log.date
            ? acc + getLoggedItemHours(it, log, state, cls.id, curriculum.items)
            : acc;
        }, 0) +
        chFree
          .filter((fs) => fs.classId === cls.id && fs.kind !== 'تغيب / تعليق')
          .reduce((acc, fs) => acc + (Number(fs.duration) || 0), 0);
      if (totalChHours > 0 || doneCnt > 0) {
        set(`CH:${ch.id}:${P}:sum`, `${doneCnt}/${ch.items.length} (${formatHoursLabel(totalChHours)} س)`);
      }
    });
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
      const absSummary = computeEvalAbsenceSummary(rec);
      if (st) {
        set(`${e.id}:${P}:n`, nf(st.n));
        set(`${e.id}:${P}:moy`, nf(st.moy.toFixed(2)));
        if (e.type === 'DS') {
          set(`${e.id}:${P}:max`, nf(st.max));
          set(`${e.id}:${P}:min`, nf(st.min));
          set(`${e.id}:${P}:succ`, nf(`${st.succ.toFixed(1)}\\%`));
          set(`${e.id}:${P}:succn`, Math.round(st.succ));
          st.bins.forEach((b, bi) => {
            set(`${e.id}:${P}:b${bi + 1}`, nf(`${b} (${Math.round((100 * b) / st.n)}\\%)`));
            set(`${e.id}:${P}:b${bi + 1}n`, b);
          });
          const absTot = absSummary.justified + absSummary.unjustified;
          if (absTot > 0) set(`${e.id}:${P}:abs`, nf(absTot));
        } else if (rec.dmNotSubmitted !== '' && rec.dmNotSubmitted !== undefined) {
          set(`${e.id}:${P}:nosub`, nf(rec.dmNotSubmitted));
        }
      }
      if (e.type === 'DS' && absSummary.named.length > 0) {
        const absText = absSummary.named
          .map((ab) => {
            const stLabel = ab.justified
              ? ab.makeupDone
                ? `بمبرر - استدراك${ab.makeupDate ? ` ${formatDateFR(ab.makeupDate)}` : ''}`
                : 'بمبرر'
              : 'بدون مبرر (0)';
            return `${ab.fullName} (${stLabel})`;
          })
          .join('، ');
        rems.push(`\\textbf{\\LR{${tx(cls.nom)}} (المتغيبون)}: ${tx(absText)}`);
      }
      if (rec.remarks) rems.push(`\\textbf{\\LR{${tx(cls.nom)}}}: ${tx(rec.remarks)}`);
    });
    if (rems.length) set(`${e.id}:rem`, rems.join(' \\newline '));
  });

  // Bilan & CC Averages
  lines.push('', '% --- Bilan du semestre / année ---');
  picked.forEach((cls, i) => {
    const P = pos[i];
    curriculum.chapters.forEach((ch) => {
      const h = ch.items.reduce((a, it) => {
        const log = getLogEntry(state, cls.id, it.id);
        return log.date
          ? a + getLoggedItemHours(it, log, state, cls.id, curriculum.items)
          : a;
      }, 0);
      if (h > 0) {
        const chPct = ch.h > 0 ? Math.min(100, Math.round((100 * h) / ch.h)) : 0;
        set(`B:${ch.id}:${P}`, nf(formatHoursLabel(h)));
        set(`B:${ch.id}:${P}:h`, formatHoursLabel(h));
        set(`B:${ch.id}:${P}:pct`, chPct);
      }
    });
    const p = computeProgress(state, curriculum, cls.id);
    if (p.doneCount > 0 || p.hours > 0) {
      set(`B:tot:${P}`, `\\textfrench{${formatHoursLabel(p.hours)} h / ${p.pct}\\%}`);
      set(`B:tot:${P}:pct`, Math.min(100, Math.round(p.pct)));
    }
    const ccMoy = computeClassCCAverage(state, cls.id, evalIds);
    if (ccMoy !== null) set(`CC:${P}:moy`, nf(ccMoy.toFixed(2)));
    if (curriculum.level.annual) {
      ([1, 2] as const).forEach((sem) => {
        const semEvalIds = curriculum.level.evals
          .filter((e) => (e.semester ?? 1) === sem)
          .map((e) => e.id);
        const semMoy = computeClassCCAverage(state, cls.id, semEvalIds);
        if (semMoy !== null) set(`CC:S${sem}:${P}:moy`, nf(semMoy.toFixed(2)));
      });
    }
  });
  if (state.bilanSummary.trim()) {
    set('BILAN:summary', tx(state.bilanSummary.trim()));
  }

  return lines.join('\n') + '\n';
}

function resolveNormalizedLayout(layoutOptions: TexExportLayoutOptions = {}) {
  const bindingMode = layoutOptions.bindingMode || 'rtl_single';
  const isInkSaver = layoutOptions.colorTheme === 'ink_saver';
  const headerPalette: TexHeaderPalette = layoutOptions.headerPalette ?? 'men_official';
  const showInstitutionHeader = layoutOptions.showInstitutionHeader ?? true;
  const isDuplex = bindingMode === 'rtl_duplex';
  const pageFrame: TexPageFrame = layoutOptions.pageFrame ?? 'double';
  const tableStyle: TexTableStyle = layoutOptions.tableStyle ?? 'editorial_booktabs';
  const tableHeaderTone = layoutOptions.tableHeaderTone ?? 'palette_solid';
  const tableHeaderCustomColor = layoutOptions.tableHeaderCustomColor ?? '#006233';
  const tableZebraTone = layoutOptions.tableZebraTone ?? 'soft_slate';
  const tableBorderTone = layoutOptions.tableBorderTone ?? 'slate_standard';
  const tableBorderCustomColor = layoutOptions.tableBorderCustomColor ?? '#0f172a';
  const tableAccentStyle = layoutOptions.tableAccentStyle ?? 'subtle';
  const arabicEngine: TexArabicEngine = layoutOptions.arabicEngine ?? 'arabxetex_polyglossia';
  const arabicNumerals: TexArabicNumerals = layoutOptions.arabicNumerals ?? 'maghrib';
  const enableArabicHarfBuzz = layoutOptions.enableArabicHarfBuzz ?? true;
  const fontPreset: TexFontPreset = layoutOptions.fontPreset ?? 'amiri_ibm';
  const fontSizePt: TexFontSizePt = layoutOptions.fontSizePt ?? 10;
  const arabicScaleNum = Number(layoutOptions.arabicScale ?? 1.08);
  const arabicScale = (
    Number.isFinite(arabicScaleNum) ? Math.min(1.3, Math.max(0.95, arabicScaleNum)) : 1.08
  ).toFixed(2);
  const headScale = Math.max(0.92, Number(arabicScale) - 0.08).toFixed(2);
  const lineSpread = fontSizePt >= 12 ? '1.14' : fontSizePt === 11 ? '1.08' : '1.02';
  const includeCharts = layoutOptions.includeCharts ?? true;
  const includeThumbTabs = layoutOptions.includeThumbTabs ?? true;
  const includePrintedToc = layoutOptions.includePrintedToc ?? true;
  const includeEditorialPolish = layoutOptions.includeEditorialPolish ?? true;
  const enablePdfAttachments = layoutOptions.enablePdfAttachments ?? true;
  const rectoSectionStarts = layoutOptions.rectoSectionStarts ?? true;

  const clampMmOpt = (v: number | undefined, min: number, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.round(Math.min(max, Math.max(min, v)) * 10) / 10
      : fallback;
  const marginYMm = clampMmOpt(layoutOptions.marginY, 5, 25, 10);
  const marginFreeMm = clampMmOpt(layoutOptions.marginFree, 5, 25, 10.5);
  const marginBindMm = clampMmOpt(layoutOptions.marginBind, 8, 35, 22);

  const isBooktabs = tableStyle === 'editorial_booktabs';
  const isTabularray = tableStyle === 'tabularray_modern';
  const isClassic = tableStyle === 'classic_grid';

  return {
    bindingMode,
    isInkSaver,
    headerPalette,
    showInstitutionHeader,
    isDuplex,
    pageFrame,
    tableStyle,
    tableHeaderTone,
    tableHeaderCustomColor,
    tableZebraTone,
    tableBorderTone,
    tableBorderCustomColor,
    tableAccentStyle,
    arabicEngine,
    arabicNumerals,
    enableArabicHarfBuzz,
    fontPreset,
    fontSizePt,
    arabicScale,
    headScale,
    lineSpread,
    includeCharts,
    includeThumbTabs,
    includePrintedToc,
    includeEditorialPolish,
    enablePdfAttachments,
    rectoSectionStarts,
    marginYMm,
    marginFreeMm,
    marginBindMm,
    isBooktabs,
    isTabularray,
    isClassic,
  };
}

/**
 * Generates the reusable Moroccan Mathematics XeLaTeX preamble / style commands.
 * When `asStyPackage` is true, wraps it as a valid LaTeX2e `.sty` package (`preamble_maroc_maths.sty`)
 * using `\RequirePackage`; otherwise emits `\documentclass` + `\usepackage` for standalone `.tex` files.
 */
export function buildTexPreamble(
  primaryState: SemesterState,
  primaryCurriculum: BuiltCurriculum,
  layoutOptions: TexExportLayoutOptions = {},
  options: {
    asStyPackage?: boolean;
    pdfTitle?: string;
    pdfSubject?: string;
    defaultClassA?: string;
    defaultClassB?: string;
  } = {}
): string {
  const cfg = resolveNormalizedLayout(layoutOptions);
  const lv = primaryCurriculum.level;
  const semAR = levelPeriodLabel(lv);
  const semFR = levelPeriodLabel(lv, 'fr');
  const semShort = lv.annual ? 'Annuel' : lv.semester === 1 ? 'S1' : 'S2';
  const pkg = options.asStyPackage ? '\\RequirePackage' : '\\usepackage';

  const frameSides = (side: 'odd' | 'even'): [string, string] => {
    if (cfg.bindingMode === 'standard') return ['0.5cm', '0.5cm'];
    if (cfg.bindingMode === 'ltr_single') return ['1.7cm', '0.5cm'];
    if (cfg.isDuplex && side === 'even') return ['1.7cm', '0.5cm'];
    return ['0.5cm', '1.7cm'];
  };
  const [frameOddL, frameOddR] = frameSides('odd');
  const [frameEvenL, frameEvenR] = frameSides('even');

  const docClassOpts =
    cfg.bindingMode === 'rtl_duplex'
      ? `a4paper,${cfg.fontSizePt}pt,twoside`
      : `a4paper,${cfg.fontSizePt}pt`;

  const topCm = (cfg.marginYMm / 10).toFixed(2);
  const botCm = (Math.max(0.55, cfg.marginYMm / 10 - 0.08)).toFixed(2);
  const freeCm = (cfg.marginFreeMm / 10).toFixed(2);
  const bindCm = (cfg.marginBindMm / 10).toFixed(2);
  const headOpts = cfg.showInstitutionHeader
    ? 'includeheadfoot, headheight=17pt, headsep=4mm, footskip=7mm'
    : 'includefoot, headheight=0pt, headsep=0mm, footskip=7mm';

  const geometryOpts =
    cfg.bindingMode === 'rtl_duplex'
      ? `inner=${bindCm}cm, outer=${freeCm}cm, top=${topCm}cm, bottom=${botCm}cm, ${headOpts}`
      : cfg.bindingMode === 'ltr_single'
        ? `left=${bindCm}cm, right=${freeCm}cm, top=${topCm}cm, bottom=${botCm}cm, ${headOpts}`
        : cfg.bindingMode === 'standard'
          ? `left=${freeCm}cm, right=${freeCm}cm, top=${topCm}cm, bottom=${botCm}cm, ${headOpts}`
          : `left=${freeCm}cm, right=${bindCm}cm, top=${topCm}cm, bottom=${botCm}cm, ${headOpts}`;

  // Cover & divider frame coordinates (left inset, right inset)
  const coverL = cfg.bindingMode === 'ltr_single' ? '2.0cm' : '0.7cm';
  const coverR =
    cfg.bindingMode === 'rtl_single' || cfg.bindingMode === 'rtl_duplex' ? '2.0cm' : '0.7cm';

  const vSep = cfg.isClassic ? '|' : '';
  const rowSep = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}';
  const topRule = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{navy}\\toprule[1.1pt]\\arrayrulecolor{black}';
  const midRule = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{navy}\\midrule[0.65pt]\\arrayrulecolor{black}';
  const botRule = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{navy}\\bottomrule[1.1pt]\\arrayrulecolor{black}';

  const arabicFontFeatures = cfg.enableArabicHarfBuzz
    ? `Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=${cfg.arabicScale}`
    : `Script=Arabic,Scale=${cfg.arabicScale}`;
  const arabicHeadFeatures = cfg.enableArabicHarfBuzz
    ? `Script=Arabic,Language=Arabic,Renderer=HarfBuzz,Scale=${cfg.headScale}`
    : `Script=Arabic,Scale=${cfg.headScale}`;

  const texFontsBlock = (() => {
    const bodyPrimary =
      cfg.fontPreset === 'ibm_plex'
        ? 'IBM Plex Sans Arabic'
        : cfg.fontPreset === 'noto_naskh'
          ? 'Noto Naskh Arabic'
          : cfg.fontPreset === 'cairo'
            ? 'Cairo'
            : cfg.fontPreset === 'traditional'
              ? 'Traditional Arabic'
              : 'Amiri';
    const bodyFallback = bodyPrimary === 'Amiri' ? 'Noto Naskh Arabic' : 'Amiri';
    const headPrimary =
      cfg.fontPreset === 'cairo' || cfg.fontPreset === 'noto_naskh'
        ? 'Cairo'
        : cfg.fontPreset === 'traditional'
          ? 'Traditional Arabic'
          : 'IBM Plex Sans Arabic';
    const frenchPrimary =
      cfg.fontPreset === 'ibm_plex' || cfg.fontPreset === 'cairo'
        ? 'TeX Gyre Heros'
        : 'Times New Roman';

    const setArabicFamily = (fontName: string) =>
      cfg.arabicEngine === 'babel_rtl'
        ? `\\babelfont[arabic]{rm}[${arabicFontFeatures}]{${fontName}}%\n  \\newfontfamily\\arabicfont[${arabicFontFeatures}]{${fontName}}%`
        : `\\setmainfont[${arabicFontFeatures}]{${fontName}}%\n  \\newfontfamily\\arabicfont[${arabicFontFeatures}]{${fontName}}%`;

    const setFrenchFamily = (fontName: string) =>
      cfg.arabicEngine === 'babel_rtl'
        ? `\\babelfont[french]{rm}{${fontName}}%\n  \\newfontfamily\\frenchfont{${fontName}}%`
        : `\\newfontfamily\\frenchfont{${fontName}}%`;

    return `% تدرج آمن للخطوط العربية والفرنسية (${cfg.fontPreset}) بحجم ${cfg.fontSizePt}pt — متوافق مع Overleaf و TeX Live و MiKTeX
\\IfFontExistsTF{${bodyPrimary}}{%
  ${setArabicFamily(bodyPrimary)}
}{%
  \\IfFontExistsTF{${bodyFallback}}{%
    ${setArabicFamily(bodyFallback)}
  }{%
    \\IfFontExistsTF{Noto Naskh Arabic}{%
      ${setArabicFamily('Noto Naskh Arabic')}
    }{%
      \\IfFontExistsTF{FreeSerif}{%
        ${setArabicFamily('FreeSerif')}
      }{%
        \\IfFontExistsTF{Traditional Arabic}{%
          ${setArabicFamily('Traditional Arabic')}
        }{%
          ${setArabicFamily('DejaVu Sans')}
        }%
      }%
    }%
  }%
}
\\IfFontExistsTF{${headPrimary}}{%
  \\newfontfamily\\arheadfont[${arabicHeadFeatures}]{${headPrimary}}%
}{%
  \\IfFontExistsTF{Cairo}{%
    \\newfontfamily\\arheadfont[${arabicHeadFeatures}]{Cairo}%
  }{%
    \\let\\arheadfont\\arabicfont
  }%
}
\\IfFontExistsTF{${frenchPrimary}}{%
  ${setFrenchFamily(frenchPrimary)}
}{%
  \\IfFontExistsTF{TeX Gyre Termes}{%
    ${setFrenchFamily('TeX Gyre Termes')}
  }{%
    \\IfFontExistsTF{Times New Roman}{%
      ${setFrenchFamily('Times New Roman')}
    }{%
      ${setFrenchFamily('Latin Modern Roman')}
    }%
  }%
}
\\linespread{${cfg.lineSpread}}`;
  })();

  // Safe TikZ Moroccan corner ornament using \coordinate + calc (no syntax errors!)
  const moroccanCornerMacro = `\\newcommand{\\CoinMarocain}[2][0.38]{%
  \\coordinate (coin@pt) at (#2);
  \\begin{scope}[shift={(coin@pt)}, scale=#1]
    \\draw[gold, line width=0.65pt] (0,0.9)--(0.9,0)--(0,-0.9)--(-0.9,0)--cycle;
    \\draw[navy, line width=0.6pt] (0.64,0.64)--(-0.64,0.64)--(-0.64,-0.64)--(0.64,-0.64)--cycle;
    \\fill[gold] (0,0) circle (0.14);
  \\end{scope}%
}`;

  const coverFrameTikzMacro = (() => {
    if (cfg.pageFrame === 'none') {
      return `\\newcommand{\\CadreCouverture}{%
  \\begin{tikzpicture}[remember picture, overlay]
    \\fill[navy] ($(current page.north west)+(${coverL},-0.65cm)$) rectangle ($(current page.north east)+(-${coverR},-0.82cm)$);
    \\fill[gold] ($(current page.north west)+(${coverL},-0.82cm)$) rectangle ($(current page.north east)+(-${coverR},-0.90cm)$);
  \\end{tikzpicture}%
}`;
    }
    if (cfg.pageFrame === 'single') {
      return `\\newcommand{\\CadreCouverture}{%
  \\begin{tikzpicture}[remember picture, overlay]
    \\draw[navy, line width=1.6pt, rounded corners=1.2mm] ($(current page.north west)+(${coverL},-0.7cm)$) rectangle ($(current page.south east)+(-${coverR},0.7cm)$);
  \\end{tikzpicture}%
}`;
    }
    if (cfg.pageFrame === 'academic') {
      return `\\newcommand{\\CadreCouverture}{%
  \\begin{tikzpicture}[remember picture, overlay]
    \\draw[navy, line width=2.2pt, rounded corners=1.2mm] ($(current page.north west)+(${coverL},-0.7cm)$) rectangle ($(current page.south east)+(-${coverR},0.7cm)$);
    \\draw[gold, line width=0.8pt, rounded corners=0.8mm] ($(current page.north west)+(${coverL},-0.7cm)+(0.16cm,-0.16cm)$) rectangle ($(current page.south east)+(-${coverR},0.7cm)+(-0.16cm,0.16cm)$);
    \\draw[navy!80, line width=0.55pt, rounded corners=0.5mm] ($(current page.north west)+(${coverL},-0.7cm)+(0.28cm,-0.28cm)$) rectangle ($(current page.south east)+(-${coverR},0.7cm)+(-0.28cm,0.28cm)$);
  \\end{tikzpicture}%
}`;
    }
    const drawCorners = cfg.pageFrame === 'moroccan' || cfg.includeEditorialPolish;
    return `\\newcommand{\\CadreCouverture}{%
  \\begin{tikzpicture}[remember picture, overlay]
    \\draw[navy, line width=2.1pt, rounded corners=1.4mm] ($(current page.north west)+(${coverL},-0.7cm)$) rectangle ($(current page.south east)+(-${coverR},0.7cm)$);
    \\draw[gold, line width=0.85pt, rounded corners=0.9mm] ($(current page.north west)+(${coverL},-0.7cm)+(0.18cm,-0.18cm)$) rectangle ($(current page.south east)+(-${coverR},0.7cm)+(-0.18cm,0.18cm)$);${
      drawCorners
        ? `
    \\CoinMarocain[0.36]{$(current page.north west)+(${coverL},-0.7cm)+(0.68cm,-0.68cm)$}
    \\CoinMarocain[0.36]{$(current page.north east)+(-${coverR},-0.7cm)+(-0.68cm,-0.68cm)$}
    \\CoinMarocain[0.36]{$(current page.south west)+(${coverL},0.7cm)+(0.68cm,0.68cm)$}
    \\CoinMarocain[0.36]{$(current page.south east)+(-${coverR},0.7cm)+(-0.68cm,0.68cm)$}`
        : ''
    }
  \\end{tikzpicture}%
}`;
  })();

  const interiorFrameDrawBody = (() => {
    if (cfg.pageFrame === 'none') return '';
    if (cfg.pageFrame === 'single') {
      return `\\CadreRect{\\cadreL}{\\cadreR}{0pt}{navy, line width=0.95pt, rounded corners=1mm}%`;
    }
    if (cfg.pageFrame === 'double') {
      return `\\CadreRect{\\cadreL}{\\cadreR}{0pt}{navy, line width=1.15pt, rounded corners=1mm}%
    \\CadreRect{\\cadreL}{\\cadreR}{1.1mm}{gold, line width=0.45pt, rounded corners=0.6mm}%`;
    }
    if (cfg.pageFrame === 'academic') {
      return `\\CadreRect{\\cadreL}{\\cadreR}{0pt}{navy, line width=1.4pt, rounded corners=0.8mm}%
    \\CadreRect{\\cadreL}{\\cadreR}{0.95mm}{gold, line width=0.5pt, rounded corners=0.5mm}%
    \\CadreRect{\\cadreL}{\\cadreR}{1.75mm}{navy!80, line width=0.35pt, rounded corners=0.3mm}%`;
    }
    // moroccan: double frame + 4 geometric corner rosettes
    return `\\CadreRect{\\cadreL}{\\cadreR}{0pt}{navy, line width=1.2pt, rounded corners=1mm}%
    \\CadreRect{\\cadreL}{\\cadreR}{1.15mm}{gold, line width=0.48pt, rounded corners=0.6mm}%
    \\begin{tikzpicture}[remember picture, overlay]
      \\CoinMarocain[0.21]{$(current page.north west)+(\\cadreL,-0.55cm)+(0.38cm,-0.38cm)$}
      \\CoinMarocain[0.21]{$(current page.north east)+(-\\cadreR,-0.55cm)+(-0.38cm,-0.38cm)$}
      \\CoinMarocain[0.21]{$(current page.south west)+(\\cadreL,0.55cm)+(0.38cm,0.38cm)$}
      \\CoinMarocain[0.21]{$(current page.south east)+(-\\cadreR,0.55cm)+(-0.38cm,0.38cm)$}
    \\end{tikzpicture}%`;
  })();

  const thumbSideOdd = cfg.bindingMode === 'ltr_single' ? 'east' : 'west';
  const thumbSideEven = cfg.isDuplex ? 'east' : thumbSideOdd;

  const thumbTabsPreamble = cfg.includeThumbTabs
    ? `
% ألسنة الفهرسة الجانبية (Thumb Tabs) على الحافة الخارجية للورقة لتسهيل التصفح أثناء المراقبة
\\newcounter{ongletidx}\\setcounter{ongletidx}{0}
\\gdef\\OngletNom{الافتتاحية}
\\def\\tabWestCheck{west}
\\newcommand{\\SetOnglet}[2]{\\setcounter{ongletidx}{#1}\\gdef\\OngletNom{#2}}
\\newcommand{\\OngletPage}{%
  \\begin{tikzpicture}[remember picture, overlay]
    \\pgfmathsetmacro{\\tabY}{3.8 + \\value{ongletidx}*3.35}
    \\ifodd\\value{page}
      \\def\\tabAnchor{${thumbSideOdd}}
    \\else
      \\def\\tabAnchor{${thumbSideEven}}
    \\fi
    \\ifx\\tabAnchor\\tabWestCheck
      \\fill[navy!88, rounded corners=1.2pt] ($(current page.north west)+(0,-\\tabY cm)$) rectangle ($(current page.north west)+(0.44cm,-\\tabY cm - 2.90cm)$);
      \\fill[gold] ($(current page.north west)+(0.40cm,-\\tabY cm)$) rectangle ($(current page.north west)+(0.46cm,-\\tabY cm - 2.90cm)$);
      \\node[rotate=90, text=white, font=\\tiny\\bfseries] at ($(current page.north west)+(0.21cm,-\\tabY cm - 1.45cm)$) {\\OngletNom};
    \\else
      \\fill[navy!88, rounded corners=1.2pt] ($(current page.north east)+(0,-\\tabY cm)$) rectangle ($(current page.north east)+(-0.44cm,-\\tabY cm - 2.90cm)$);
      \\fill[gold] ($(current page.north east)+(-0.40cm,-\\tabY cm)$) rectangle ($(current page.north east)+(-0.46cm,-\\tabY cm - 2.90cm)$);
      \\node[rotate=-90, text=white, font=\\tiny\\bfseries] at ($(current page.north east)+(-0.21cm,-\\tabY cm - 1.45cm)$) {\\OngletNom};
    \\fi
  \\end{tikzpicture}%
}`
    : `\\newcommand{\\SetOnglet}[2]{}
\\newcommand{\\OngletPage}{}`;

  const rectoCommand =
    cfg.isDuplex && cfg.rectoSectionStarts
      ? `\\newcommand{\\NouvelleSectionRecto}{\\clearpage\\ifodd\\value{page}\\else\\null\\thispagestyle{empty}\\global\\SansCadretrue\\clearpage\\fi}`
      : `\\newcommand{\\NouvelleSectionRecto}{\\clearpage}`;

  const printedTocPreamble = cfg.includePrintedToc
    ? `${pkg}{titletoc}
\\setcounter{tocdepth}{2}
\\renewcommand{\\contentsname}{}
\\titlecontents{section}[0em]{\\addvspace{3.5pt}\\bfseries\\small\\color{navy}}{}{}{\\titlerule*[0.55pc]{\\color{linegray}.}\\contentspage}
\\titlecontents{subsection}[1.2em]{\\addvspace{1.2pt}\\footnotesize\\color{black!85}}{}{}{\\titlerule*[0.55pc]{\\color{linegray}.}\\contentspage}`
    : '';

  const progressBarMacro = cfg.includeCharts
    ? `\\newcommand{\\BarreProgres}[1]{%
  \\LR{\\begin{tikzpicture}[baseline=-0.5ex]
    \\pgfmathsetmacro{\\pv}{min(100,max(0,#1))}%
    \\fill[linegray!35, rounded corners=1.2pt] (0,0) rectangle (1.35cm,0.20cm);
    \\fill[navy!85, rounded corners=1.2pt] (0,0) rectangle (\\pv*0.0135cm,0.20cm);
  \\end{tikzpicture}\\,{\\tiny\\textbf{#1\\%}}}}`
    : `\\newcommand{\\BarreProgres}[1]{\\LR{\\scriptsize #1\\%}}`;

  // DS histogram snippet for \CarteDS macro
  const dsChartSnippet = cfg.includeCharts
    ? `\\Needspace{5.4cm}
  \\begin{tcolorbox}[enhanced, colback=white, colframe=navy!40, arc=1.5mm, top=1.5mm, bottom=1.5mm, left=2mm, right=2mm, title={\\faChartBar\\ \\textbf{\\scriptsize مدراج توزيع فئات النقط -- الفرض المحروس رقم #1}}, coltitle=white, colbacktitle=navy!90, after skip=2mm]
  \\begin{LTR}\\centering
  \\begin{tikzpicture}
  \\begin{axis}[
    ybar,
    width=0.95\\textwidth,
    height=3.9cm,
    bar width=7.5pt,
    ymin=0,
    ylabel={\\scriptsize Effectif},
    xtick={1,2,3,4,5,6,7},
    xticklabels={{$[0;5[$},{$[5;8[$},{$[8;10[$},{$[10;12[$},{$[12;14[$},{$[14;16[$},{$[16;20]$}},
    xticklabel style={font=\\tiny},
    yticklabel style={font=\\tiny},
    ymajorgrids=true,
    grid style={dashed, linegray!60},
    legend style={at={(0.5,1.03)}, anchor=south, legend columns=2, draw=none, font=\\scriptsize},
    enlarge x limits=0.11,
    nodes near coords,
    every node near coord/.append style={font=\\tiny}
  ]
  \\addplot[fill=navy!82, draw=navy] coordinates {(1,\\CCnum{DS#1:A:b1n}) (2,\\CCnum{DS#1:A:b2n}) (3,\\CCnum{DS#1:A:b3n}) (4,\\CCnum{DS#1:A:b4n}) (5,\\CCnum{DS#1:A:b5n}) (6,\\CCnum{DS#1:A:b6n}) (7,\\CCnum{DS#1:A:b7n})};
  \\addplot[fill=gold!82, draw=gold!90!black] coordinates {(1,\\CCnum{DS#1:B:b1n}) (2,\\CCnum{DS#1:B:b2n}) (3,\\CCnum{DS#1:B:b3n}) (4,\\CCnum{DS#1:B:b4n}) (5,\\CCnum{DS#1:B:b5n}) (6,\\CCnum{DS#1:B:b6n}) (7,\\CCnum{DS#1:B:b7n})};
  \\legend{\\ClasseA, \\ClasseB}
  \\end{axis}
  \\end{tikzpicture}
  \\end{LTR}
  \\end{tcolorbox}`
    : '';

  const dsTaxonomyStrip = cfg.includeEditorialPolish
    ? `\\begin{tcbraster}[raster columns=4, raster equal height=rows, raster column skip=2mm, raster row skip=1.5mm, raster every box/.style={enhanced, colback=softbg!75, colframe=navy!45, boxrule=0.5pt, arc=1.5mm, top=1.4mm, bottom=1.4mm, left=2mm, right=2mm, borderline north={1.6pt}{0pt}{gold}, halign=center}]
    \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\textbf{المستوى المهاري 1}}}\\\\[0.5mm]{\\normalsize\\textbf{\\CCor{DS#1:l1}{\\dots}}}\\end{tcolorbox}
    \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\textbf{المستوى المهاري 2}}}\\\\[0.5mm]{\\normalsize\\textbf{\\CCor{DS#1:l2}{\\dots}}}\\end{tcolorbox}
    \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\textbf{المستوى 3 (10\\%--20\\%)}}}\\\\[0.5mm]{\\normalsize\\textbf{\\CCor{DS#1:l3}{\\dots}}}\\end{tcolorbox}
    \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\textbf{تغطية البرنامج ($\\geq 75\\%$)}}}\\\\[0.5mm]{\\normalsize\\textbf{\\CCor{DS#1:cov}{\\dots}}}\\end{tcolorbox}
  \\end{tcbraster}\\vspace{1.5mm}`
    : `\\begin{longtable}{${vSep}*{4}{>{\\centering\\arraybackslash}p{\\quartcolw}${vSep}}}${topRule}
  \\rowcolor{softbg}\\textbf{\\scriptsize المستوى 1} & \\textbf{\\scriptsize المستوى 2} & \\textbf{\\scriptsize المستوى 3 (10\\%--20\\%)} & \\textbf{\\scriptsize التغطية ($\\geq 75\\%$)} \\\\* ${midRule}
  \\rowcolor{white}\\CCor{DS#1:l1}{\\dots} & \\CCor{DS#1:l2}{\\dots} & \\CCor{DS#1:l3}{\\dots} & \\CCor{DS#1:cov}{\\dots} \\\\ ${botRule}\\end{longtable}\\vspace{2mm}`;

  const headerLines = options.asStyPackage
    ? `\\NeedsTeXFormat{LaTeX2e}
\\ProvidesPackage{preamble_maroc_maths}[2026/09/01 Cahier de Textes Officiel - Mathematiques Maroc (Note 142-08)]`
    : `% !TEX program = xelatex
% !TEX TS-program = xelatex
% !TEX encoding = UTF-8 Unicode
% ==============================================================================
% دفتر النصوص الرسمي -- مادة الرياضيات -- ${lv.name}
% ملف كامل وجاهز للترجمة الفورية عبر XeLaTeX (Overleaf / TeX Live / MiKTeX)
% متوافق مع التوجيهات التربوية والمذكرة الوزارية 142-08 والهوية البصرية للوزارة
% حزمة العربية: ${cfg.arabicEngine} (${cfg.arabicNumerals}) | الهوية اللونية: ${cfg.headerPalette}
% نمط الجداول: ${cfg.tableStyle} | الإطار: ${cfg.pageFrame} | الخط: ${cfg.fontPreset} (${cfg.fontSizePt}pt)
${cfg.isTabularray ? '% ملاحظة: نمط tabularray يتطلب TeX Live 2022+ أو Overleaf.\n' : ''}% أمر الترجمة السريعة: xelatex -interaction=nonstopmode <filename>.tex
% ==============================================================================
\\documentclass[${docClassOpts}]{article}`;

  const pdfTitle = options.pdfTitle || `Cahier de textes -- Mathématiques -- ${lv.nameFR}`;
  const pdfSubject = options.pdfSubject || semFR;

  const arabicEngineBlock = (() => {
    const numeralOpt = cfg.arabicNumerals === 'mashriq' ? 'mashriq' : 'maghrib';
    if (cfg.arabicEngine === 'babel_rtl') {
      const babelDigits = cfg.arabicNumerals === 'mashriq' ? ', mapdigits' : '';
      return `% محرك التنسيق العربي الحديث: Babel RTL لـ XeLaTeX (متوافق مع الجداول واللوائح والرياضيات)
${pkg}{fontspec}
${pkg}[bidi=basic-r, layout=tabular.lists]{babel}
\\babelprovide[import, main${babelDigits}]{arabic}
\\babelprovide[import]{french}
\\providecommand{\\LR}[1]{\\foreignlanguage{french}{#1}}
\\providecommand{\\textfrench}[1]{\\foreignlanguage{french}{#1}}
\\providecommand{\\setRL}{\\selectlanguage{arabic}}
\\newenvironment{LTR}{\\begin{otherlanguage}{french}}{\\end{otherlanguage}}
\\providecommand{\\ArabVocalise}[1]{#1}
\\providecommand{\\ArabHighlight}[1]{\\textbf{#1}}

${texFontsBlock}`;
    }
    if (cfg.arabicEngine === 'arabxetex_polyglossia') {
      return `% محرك التنسيق العربي المتقدم: Polyglossia + Bidi + ArabXeTeX (امتداد ArabTeX الرسمي لـ XeLaTeX)
\\PassOptionsToPackage{RTLdocument}{bidi}
${pkg}{polyglossia}
\\setdefaultlanguage[numerals=${numeralOpt}]{arabic}
\\setotherlanguage{french}

${texFontsBlock}
% تحميل حزمة ArabXeTeX (النسخة المتوافقة مع XeLaTeX من ArabTeX) بأمان كامل مع بديل تلقائي:
% تتيح أوامر التشكيل المتقدم \\textarab[fullvoc]{...} و \\ArabVocalise{...} و \\aemph{...} بترميز UTF-8
\\IfFileExists{arabxetex.sty}{%
  ${pkg}[utf,novoc]{arabxetex}%
  \\let\\textarabfont\\arabicfont
  \\providecommand{\\ArabVocalise}[1]{\\textarab[fullvoc]{#1}}%
  \\providecommand{\\ArabHighlight}[1]{\\aemph{#1}}%
}{%
  \\providecommand{\\textarab}[2][]{#2}%
  \\providecommand{\\ArabVocalise}[1]{#1}%
  \\providecommand{\\ArabHighlight}[1]{\\textbf{#1}}%
}`;
    }
    return `% محرك التنسيق العربي القياسي لـ XeLaTeX: Polyglossia + Bidi
${pkg}{polyglossia}
\\setdefaultlanguage[numerals=${numeralOpt}]{arabic}
\\setotherlanguage{french}
\\providecommand{\\ArabVocalise}[1]{#1}
\\providecommand{\\ArabHighlight}[1]{\\textbf{#1}}

${texFontsBlock}`;
  })();

  const texPaletteColors = (() => {
    if (cfg.isInkSaver) {
      return `% خريطة ألوان اقتصادية للحبر (أبيض وأسود للطباعة بالليزر)
\\definecolor{navy}{RGB}{30, 41, 59}
\\definecolor{tealaccent}{RGB}{51, 65, 85}
\\definecolor{gold}{RGB}{71, 85, 105}
\\definecolor{softbg}{RGB}{241, 245, 249}
\\definecolor{rowalt}{RGB}{248, 250, 252}
\\definecolor{linegray}{RGB}{148, 163, 184}
\\definecolor{tagbg}{RGB}{241, 245, 249}
\\definecolor{taggoldbg}{RGB}{241, 245, 249}
\\definecolor{taggreenbg}{RGB}{241, 245, 249}
\\definecolor{taggreen}{RGB}{51, 65, 85}
\\definecolor{dsbg}{RGB}{248, 250, 252}`;
    }
    if (cfg.headerPalette === 'men_official') {
      return `% خريطة الألوان الرسمية للهوية البصرية لوزارة التربية الوطنية (الأخضر الملكي + الأحمر المغربي + الذهبي)
\\definecolor{navy}{RGB}{0, 98, 51}
\\definecolor{tealaccent}{RGB}{193, 39, 45}
\\definecolor{gold}{RGB}{200, 157, 60}
\\definecolor{softbg}{RGB}{236, 253, 245}
\\definecolor{rowalt}{RGB}{246, 252, 249}
\\definecolor{linegray}{RGB}{172, 198, 185}
\\definecolor{tagbg}{RGB}{224, 242, 254}
\\definecolor{taggoldbg}{RGB}{254, 243, 199}
\\definecolor{taggreenbg}{RGB}{220, 252, 231}
\\definecolor{taggreen}{RGB}{0, 98, 51}
\\definecolor{dsbg}{RGB}{254, 242, 242}`;
    }
    if (cfg.headerPalette === 'men_aref_blue') {
      return `% خريطة ألوان الأزرق المؤسساتي والذهبي (الأكاديميات الجهوية للتربية والتكوين AREF)
\\definecolor{navy}{RGB}{15, 61, 94}
\\definecolor{tealaccent}{RGB}{29, 98, 148}
\\definecolor{gold}{RGB}{200, 157, 60}
\\definecolor{softbg}{RGB}{240, 249, 255}
\\definecolor{rowalt}{RGB}{247, 251, 254}
\\definecolor{linegray}{RGB}{174, 196, 214}
\\definecolor{tagbg}{RGB}{224, 242, 254}
\\definecolor{taggoldbg}{RGB}{254, 243, 199}
\\definecolor{taggreenbg}{RGB}{220, 252, 231}
\\definecolor{taggreen}{RGB}{21, 128, 61}
\\definecolor{dsbg}{RGB}{240, 249, 255}`;
    }
    if (cfg.headerPalette === 'men_royal_burgundy') {
      return `% خريطة ألوان العنابي الملكي والذهبي (المذكرات والتقارير التفتيشية الرسمية)
\\definecolor{navy}{RGB}{127, 29, 29}
\\definecolor{tealaccent}{RGB}{153, 27, 27}
\\definecolor{gold}{RGB}{200, 157, 60}
\\definecolor{softbg}{RGB}{254, 242, 242}
\\definecolor{rowalt}{RGB}{253, 248, 248}
\\definecolor{linegray}{RGB}{212, 180, 180}
\\definecolor{tagbg}{RGB}{254, 226, 226}
\\definecolor{taggoldbg}{RGB}{254, 243, 199}
\\definecolor{taggreenbg}{RGB}{220, 252, 231}
\\definecolor{taggreen}{RGB}{21, 128, 61}
\\definecolor{dsbg}{RGB}{254, 243, 226}`;
    }
    if (cfg.headerPalette === 'men_diplomatic_slate') {
      return `% خريطة ألوان الأردوازي الدبلوماسي والأخضر الملكي
\\definecolor{navy}{RGB}{30, 41, 59}
\\definecolor{tealaccent}{RGB}{0, 98, 51}
\\definecolor{gold}{RGB}{0, 118, 62}
\\definecolor{softbg}{RGB}{241, 245, 249}
\\definecolor{rowalt}{RGB}{248, 250, 252}
\\definecolor{linegray}{RGB}{176, 188, 200}
\\definecolor{tagbg}{RGB}{224, 242, 254}
\\definecolor{taggoldbg}{RGB}{254, 243, 199}
\\definecolor{taggreenbg}{RGB}{220, 252, 231}
\\definecolor{taggreen}{RGB}{0, 98, 51}
\\definecolor{dsbg}{RGB}{241, 245, 249}`;
    }
    return `% خريطة ألوان الأخضر الزمردي والذهبي (الدفتر التربوي الكلاسيكي)
\\definecolor{navy}{RGB}{13, 92, 87}
\\definecolor{tealaccent}{RGB}{2, 119, 189}
\\definecolor{gold}{RGB}{194, 106, 6}
\\definecolor{softbg}{RGB}{236, 248, 246}
\\definecolor{rowalt}{RGB}{246, 250, 250}
\\definecolor{linegray}{RGB}{176, 194, 204}
\\definecolor{tagbg}{RGB}{224, 242, 254}
\\definecolor{taggoldbg}{RGB}{254, 243, 199}
\\definecolor{taggreenbg}{RGB}{220, 252, 231}
\\definecolor{taggreen}{RGB}{21, 128, 61}
\\definecolor{dsbg}{RGB}{254, 243, 226}`;
  })();

  const parseHexRgbTex = (hex: string | undefined, fallback: [number, number, number]): [number, number, number] => {
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex.trim())) return fallback;
    const c = hex.trim().slice(1);
    return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  };

  const tableColorOverrideTex = (() => {
    const extra: string[] = [];
    if (cfg.tableHeaderTone === 'memo_tinted' && !cfg.isInkSaver) {
      extra.push('\\colorlet{tblheadbg}{softbg}');
      extra.push('\\colorlet{tblheadfg}{navy}');
    } else if (cfg.tableHeaderTone === 'memo_gray') {
      extra.push('\\definecolor{tblheadbg}{RGB}{226, 232, 240}');
      extra.push('\\definecolor{tblheadfg}{RGB}{15, 23, 42}');
    } else if (cfg.tableHeaderTone === 'memo_white') {
      extra.push('\\definecolor{tblheadbg}{RGB}{255, 255, 255}');
      extra.push('\\definecolor{tblheadfg}{RGB}{15, 23, 42}');
    } else if (cfg.tableHeaderTone === 'custom' && !cfg.isInkSaver) {
      const [r, g, b] = parseHexRgbTex(cfg.tableHeaderCustomColor, [0, 98, 51]);
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      extra.push(`\\definecolor{tblheadbg}{RGB}{${r}, ${g}, ${b}}`);
      extra.push(
        lum > 0.56
          ? '\\definecolor{tblheadfg}{RGB}{15, 23, 42}'
          : '\\definecolor{tblheadfg}{RGB}{255, 255, 255}'
      );
    } else {
      extra.push('\\colorlet{tblheadbg}{navy}');
      extra.push('\\definecolor{tblheadfg}{RGB}{255, 255, 255}');
    }

    if (cfg.tableZebraTone === 'none') {
      extra.push('\\definecolor{rowalt}{RGB}{255, 255, 255}');
    } else if (cfg.tableZebraTone === 'warm_ivory' && !cfg.isInkSaver) {
      extra.push('\\definecolor{rowalt}{RGB}{250, 248, 243}');
    }

    if (cfg.tableBorderTone === 'memo_black') {
      extra.push('\\definecolor{linegray}{RGB}{15, 23, 42}');
    } else if (cfg.tableBorderTone === 'soft_gray') {
      extra.push('\\definecolor{linegray}{RGB}{195, 205, 216}');
    } else if (cfg.tableBorderTone === 'palette_matched' && !cfg.isInkSaver) {
      extra.push('\\colorlet{linegray}{navy!55}');
    } else if (cfg.tableBorderTone === 'custom' && !cfg.isInkSaver) {
      const [r, g, b] = parseHexRgbTex(cfg.tableBorderCustomColor, [15, 23, 42]);
      extra.push(`\\definecolor{linegray}{RGB}{${r}, ${g}, ${b}}`);
    }

    if (cfg.tableAccentStyle === 'monochrome_clean') {
      extra.push('\\definecolor{softbg}{RGB}{241, 245, 249}');
    }

    return `% تخصيص ألوان جداول الطباعة (المذكرة الرسمية: ${cfg.tableHeaderTone} / ${cfg.tableZebraTone} / ${cfg.tableBorderTone})\n${extra.join('\n')}`;
  })();

  const runningHeaderTex = cfg.showInstitutionHeader
    ? `\\renewcommand{\\headrulewidth}{0.75pt}
\\renewcommand{\\headrule}{\\hbox to\\headwidth{\\color{navy}\\leaders\\hrule height \\headrulewidth\\hfill}${
        !cfg.isInkSaver && cfg.headerPalette === 'men_official'
          ? `\\vskip 0.9pt\\hbox to\\headwidth{\\color{tealaccent}\\leaders\\hrule height 0.45pt\\hfill}`
          : ''
      }}
\\fancyhead[${cfg.isDuplex ? 'RO,LE' : 'R'}]{\\footnotesize\\bfseries\\textcolor{navy}{\\LyceeAR}}
\\fancyhead[C]{\\footnotesize\\textcolor{tealaccent}{\\textbf{\\CurrentSectionAR}}}
\\fancyhead[${cfg.isDuplex ? 'LO,RE' : 'L'}]{\\footnotesize\\LR{\\textbf{\\AnneeScolaire}}}`
    : `\\renewcommand{\\headrulewidth}{0pt}`;

  return `${headerLines}
${pkg}[${geometryOpts}]{geometry}
${pkg}{amsmath,amssymb,amsthm,mathtools}
${pkg}[dvipsnames,x11names,table]{xcolor}
${pkg}{graphicx}
${pkg}{array,longtable,booktabs,makecell,multirow}
${cfg.isTabularray ? `${pkg}{tabularray}\n\\UseTblrLibrary{booktabs}\n` : ''}${pkg}{siunitx}
\\sisetup{detect-all, group-digits=false, output-decimal-marker={.}}
${pkg}{enumitem,multicol,ragged2e,needspace}
${pkg}{fancyhdr}
${pkg}{lastpage}
${pkg}[most]{tcolorbox}
${pkg}{tikz}
\\usetikzlibrary{calc,positioning,shapes.geometric}
${cfg.includeCharts ? `${pkg}{pgfplots}\n\\pgfplotsset{compat=1.17}\n` : ''}${cfg.enablePdfAttachments ? `${pkg}{pdfpages}\n` : ''}${
    cfg.includeEditorialPolish
      ? `% أيقونات متجهية احترافية (مع بديل آمن عند عدم توفر الحزمة)
\\IfFileExists{fontawesome5.sty}{%
  ${pkg}{fontawesome5}%
}{%
  \\newcommand{\\faCalendarCheck}{}\\newcommand{\\faBookOpen}{}\\newcommand{\\faChartBar}{}%
  \\newcommand{\\faUsers}{}\\newcommand{\\faClipboardCheck}{}\\newcommand{\\faGraduationCap}{}%
  \\newcommand{\\faAward}{}\\newcommand{\\faClock}{}\\newcommand{\\faFileAlt}{}%
  \\newcommand{\\faTasks}{}\\newcommand{\\faHome}{}\\newcommand{\\faCheckCircle}{}%
}
`
      : `\\newcommand{\\faCalendarCheck}{}\\newcommand{\\faBookOpen}{}\\newcommand{\\faChartBar}{}
\\newcommand{\\faUsers}{}\\newcommand{\\faClipboardCheck}{}\\newcommand{\\faGraduationCap}{}
\\newcommand{\\faAward}{}\\newcommand{\\faClock}{}\\newcommand{\\faFileAlt}{}
\\newcommand{\\faTasks}{}\\newcommand{\\faHome}{}\\newcommand{\\faCheckCircle}{}
`
  }${pkg}[protrusion=true,expansion=false]{microtype}
${printedTocPreamble}
% فهرس PDF تفاعلي (علامات جانبية) وبيانات الوثيقة؛ يُحمَّل قبل حزم اللغة العربية/bidi
${pkg}[unicode,hidelinks,pdfdisplaydoctitle]{hyperref}
${pkg}{bookmark}
\\hypersetup{pdftitle={${tx(pdfTitle)}}, pdfsubject={${tx(pdfSubject)}}, pdfkeywords={cahier de textes, mathématiques, Maroc, Note 142-08}, pdfstartview=FitH${cfg.isDuplex ? ', pdfpagelayout=TwoPageRight' : ''}}
${arabicEngineBlock}
\\tcbset{before upper=\\setRL, before lower=\\setRL}

% اختصارات رياضية معيارية وفق الترميز المغربي المعتمد (المجموعات، المتجهات، المجالات)
\\providecommand{\\R}{\\mathbb{R}}
\\providecommand{\\N}{\\mathbb{N}}
\\providecommand{\\Z}{\\mathbb{Z}}
\\providecommand{\\D}{\\mathbb{D}}
\\providecommand{\\Q}{\\mathbb{Q}}
\\providecommand{\\C}{\\mathbb{C}}
\\providecommand{\\vect}[1]{\\overrightarrow{#1}}
\\providecommand{\\abs}[1]{\\left|#1\\right|}
\\providecommand{\\norm}[1]{\\left\\|#1\\right\\|}
\\providecommand{\\dx}{\\,\\mathrm{d}x}
\\providecommand{\\dt}{\\,\\mathrm{d}t}
\\providecommand{\\ds}{\\displaystyle}
\\providecommand{\\ssi}{\\Longleftrightarrow}
\\providecommand{\\implique}{\\Longrightarrow}
\\providecommand{\\intervalcc}[2]{\\left[#1\\,;\\,#2\\right]}
\\providecommand{\\intervaloo}[2]{\\left]#1\\,;\\,#2\\right[}
\\providecommand{\\intervalco}[2]{\\left[#1\\,;\\,#2\\right[}
\\providecommand{\\intervaloc}[2]{\\left]#1\\,;\\,#2\\right]}

% ضبط فواصل الصفحات ومنع الأسطر اليتيمة والأرامل
\\clubpenalty=10000
\\widowpenalty=10000
\\displaywidowpenalty=10000
\\raggedbottom
${
  cfg.isTabularray
    ? `% قوالب استمرار الجداول بالعربية لحزمة tabularray
\\DefTblrTemplate{firsthead,middlehead,lasthead}{default}{}
\\DefTblrTemplate{contfoot-text}{default}{\\footnotesize\\itshape\\color{navy!75} يتبع في الصفحة الموالية $\\leftarrow$}
\\DefTblrTemplate{conthead-text}{default}{\\footnotesize\\itshape (تابع)}
`
    : ''
}${
  cfg.isBooktabs
    ? `% إزالة الفواصل البيضاء بين booktabs وتلوين الصفوف (colortbl)
\\setlength{\\aboverulesep}{0pt}
\\setlength{\\belowrulesep}{0pt}
\\setlength{\\extrarowheight}{2.2pt}
`
    : ''
}
${texPaletteColors}
${tableColorOverrideTex}

\\newcommand{\\AnneeScolaire}{${tx(primaryState.config.annee)}}
\\newcommand{\\AcademieAR}{${tx(primaryState.config.academie)}}
\\newcommand{\\DirectionAR}{${tx(primaryState.config.direction)}}
\\newcommand{\\DirectionFR}{${tx(primaryState.config.directionFR)}}
\\newcommand{\\LyceeAR}{${tx(primaryState.config.lycee)}}
\\newcommand{\\LyceeFR}{${tx(primaryState.config.lyceeFR)}}
\\newcommand{\\ProfAR}{${tx(primaryState.config.prof)}}
\\newcommand{\\ProfFR}{${tx(primaryState.config.profFR)}}
\\newcommand{\\LevelNameFR}{${tx(lv.nameFR)}}
\\newcommand{\\ClasseA}{${tx(options.defaultClassA || lv.defaultClasses[0])}}
\\newcommand{\\ClasseB}{${tx(options.defaultClassB || lv.defaultClasses[1] || ' ')}}

% ترويسة وتذييل ديناميكيان يعكسان عنوان القسم أو الدرس الحالي ويتناوبان تلقائياً على الوجهين
\\gdef\\CurrentSectionAR{دفتر النصوص -- ${semAR}}
\\gdef\\CurrentSectionFR{Cahier de Textes (${semShort})}
\\pagestyle{fancy}
\\fancyhf{}
${runningHeaderTex}
\\renewcommand{\\footrulewidth}{0.55pt}
\\renewcommand{\\footrule}{\\hbox to\\headwidth{\\color{gold}\\leaders\\hrule height \\footrulewidth\\hfill}}
\\fancyfoot[${cfg.isDuplex ? 'RO,LE' : 'R'}]{\\footnotesize\\ProfAR\\ \\LR{(\\ProfFR)}}
\\fancyfoot[C]{\\footnotesize\\textcolor{navy}{\\textbf{الرياضيات} \\LR{-- \\LevelNameFR}}}
\\fancyfoot[${cfg.isDuplex ? 'LO,RE' : 'L'}]{\\footnotesize\\LR{\\textbf{\\thepage\\,/\\,\\pageref{LastPage}}}}
\\fancypagestyle{plain}{\\fancyhf{}\\renewcommand{\\headrulewidth}{0pt}\\renewcommand{\\footrulewidth}{0pt}}

\\newif\\ifSansCadre
${rectoCommand}
${moroccanCornerMacro}
${coverFrameTikzMacro}
${thumbTabsPreamble}

% إطار الصفحات الداخلية + ألسنة الفهرسة الجانبية (مع تعطيل تلقائي على الغلاف والفواصل والصفحات البيضاء)
\\newcommand{\\CadreRect}[4]{\\begin{tikzpicture}[remember picture, overlay]
  \\draw[#4] ($(current page.south west)+(#1,0.55cm)+(#3,#3)$) rectangle ($(current page.north east)-(#2,0.55cm)-(#3,#3)$);
\\end{tikzpicture}}
\\newcommand{\\CadrePage}{%
  \\ifSansCadre\\global\\SansCadrefalse\\else\\ifnum\\value{page}>1
    \\ifodd\\value{page}\\def\\cadreL{${frameOddL}}\\def\\cadreR{${frameOddR}}\\else\\def\\cadreL{${frameEvenL}}\\def\\cadreR{${frameEvenR}}\\fi
    ${interiorFrameDrawBody}
    \\OngletPage
  \\fi\\fi}
\\AddToHook{shipout/background}{\\put(0,0){\\CadrePage}}

\\setlength{\\parindent}{0pt}
\\setlength{\\tabcolsep}{4pt}
\\setlength{\\arrayrulewidth}{0.55pt}
\\setlength{\\LTpre}{2pt}
\\setlength{\\LTpost}{2pt}

\\newlength{\\sigcolw}\\setlength{\\sigcolw}{\\dimexpr 0.33333\\textwidth - 2\\tabcolsep - 0.8pt\\relax}
\\newlength{\\halfcolw}\\setlength{\\halfcolw}{\\dimexpr 0.5\\textwidth - 2\\tabcolsep - 0.8pt\\relax}
\\newlength{\\hourcolw}\\setlength{\\hourcolw}{\\dimexpr 0.125\\textwidth - 0.2625cm - 2\\tabcolsep - 0.6pt\\relax}
\\newlength{\\statcolw}\\setlength{\\statcolw}{\\dimexpr 0.16666\\textwidth - 2\\tabcolsep - 0.6pt\\relax}
\\newlength{\\diagcolw}\\setlength{\\diagcolw}{\\dimexpr 0.5\\textwidth - 1.1cm - 3\\tabcolsep - 1.0pt\\relax}
\\newlength{\\quartcolw}\\setlength{\\quartcolw}{\\dimexpr (\\textwidth - 8\\tabcolsep - 3.5pt)/4\\relax}
\\newlength{\\brackw}\\setlength{\\brackw}{\\dimexpr (\\textwidth - 5.2cm - 18\\tabcolsep - 6.0pt)/7\\relax}
\\newlength{\\semdatew}\\setlength{\\semdatew}{\\dimexpr (\\textwidth - 12.6cm - 14\\tabcolsep - 5.0pt)/2\\relax}
\\newlength{\\lessonmainw}\\setlength{\\lessonmainw}{\\dimexpr \\textwidth - 7.3cm - 8\\tabcolsep - 3.5pt\\relax}
\\newlength{\\lessonmainonew}\\setlength{\\lessonmainonew}{\\dimexpr \\textwidth - 5.35cm - 6\\tabcolsep - 2.8pt\\relax}

% محرك مفاتيح البيانات مع بادئة عزل \CCPrefix لدعم تعدد المستويات والأقسام دون تداخل
\\gdef\\CCPrefix{}
\\newcommand{\\SetCC}[2]{\\expandafter\\gdef\\csname cc@\\CCPrefix#1\\endcsname{#2}}
\\newcommand{\\CC}[1]{\\ifcsname cc@\\CCPrefix#1\\endcsname\\csname cc@\\CCPrefix#1\\endcsname\\fi}
\\newcommand{\\CCor}[2]{\\ifcsname cc@\\CCPrefix#1\\endcsname\\csname cc@\\CCPrefix#1\\endcsname\\else #2\\fi}
\\newcommand{\\CCnum}[1]{\\ifcsname cc@\\CCPrefix#1\\endcsname\\csname cc@\\CCPrefix#1\\endcsname\\else 0\\fi}
\\newcommand{\\CCd}[1]{\\ifcsname cc@\\CCPrefix#1\\endcsname\\LR{\\csname cc@\\CCPrefix#1\\endcsname}\\else\\dots\\dots\\dots\\fi}
\\newcounter{itemno}
\\gdef\\curlesson{D}
\\newcommand{\\chk}{\\raisebox{-0.2ex}{\\tikz\\draw[navy,line width=0.75pt,rounded corners=0.8pt] (0,0) rectangle (0.28,0.28);}}
\\newcommand{\\chkok}{\\raisebox{-0.2ex}{\\tikz{\\draw[navy,line width=0.75pt,rounded corners=0.8pt] (0,0) rectangle (0.28,0.28);\\draw[gold,line width=1.2pt] (0.05,0.15)--(0.12,0.05)--(0.26,0.25);}}}
\\newcommand{\\pointilles}{{\\color{linegray}\\dotfill}}
\\newcommand{\\badge}[1]{\\tikz[baseline=(X.base)]{\\node[fill=tagbg,draw=tealaccent!70,rounded corners=1.5pt,inner xsep=3.2pt,inner ysep=1.2pt,font=\\scriptsize\\bfseries\\color{tealaccent}] (X) {#1};}}
\\newcommand{\\badgeType}[1]{%
  \\begingroup
  \\def\\barg{#1}%
  \\def\\bAct{نشاط بنائي}\\def\\bRap{تذكير}\\def\\bApp{تطبيق}\\def\\bTice{TICE}%
  \\ifx\\barg\\bAct\\tikz[baseline=(X.base)]{\\node[fill=taggoldbg,draw=gold!80,rounded corners=1.5pt,inner xsep=3.2pt,inner ysep=1.2pt,font=\\scriptsize\\bfseries\\color{gold!90!black}] (X) {#1};}%
  \\else\\ifx\\barg\\bRap\\tikz[baseline=(X.base)]{\\node[fill=taggoldbg,draw=gold!70,rounded corners=1.5pt,inner xsep=3.2pt,inner ysep=1.2pt,font=\\scriptsize\\bfseries\\color{gold!90!black}] (X) {#1};}%
  \\else\\ifx\\barg\\bApp\\tikz[baseline=(X.base)]{\\node[fill=taggreenbg,draw=taggreen!70,rounded corners=1.5pt,inner xsep=3.2pt,inner ysep=1.2pt,font=\\scriptsize\\bfseries\\color{taggreen}] (X) {#1};}%
  \\else\\ifx\\barg\\bTice\\tikz[baseline=(X.base)]{\\node[fill=softbg,draw=navy!75,rounded corners=1.5pt,inner xsep=3.2pt,inner ysep=1.2pt,font=\\scriptsize\\bfseries\\color{navy}] (X) {#1};}%
  \\else\\badge{#1}%
  \\fi\\fi\\fi\\fi
  \\endgroup
}
${progressBarMacro}
${
  cfg.enablePdfAttachments
    ? `% أوامر جاهزة لإدراج ملفات PDF أو صور صفحات مواضيع الفروض عند توفرها داخل الحزمة
\\newcommand{\\InsererSujetPDF}[2]{%
  \\IfFileExists{#1}{%
    \\includepdf[pages=-, scale=0.86, frame, pagecommand={\\thispagestyle{fancy}\\gdef\\CurrentSectionAR{#2}}]{#1}%
  }{}%
}
\\newcommand{\\InsererImageSujet}[2]{%
  \\IfFileExists{#1}{%
    \\clearpage\\gdef\\CurrentSectionAR{#2}%
    \\begin{center}
      \\includegraphics[width=0.96\\textwidth, height=0.88\\textheight, keepaspectratio]{#1}%
    \\end{center}
    \\clearpage
  }{}%
}
`
    : `\\newcommand{\\InsererSujetPDF}[2]{}
\\newcommand{\\InsererImageSujet}[2]{}`
}
% فهرس PDF الجانبي + تسجيل في الفهرس المطبوع + تحديث الترويسة الجارية
\\newcounter{signet}
\\newcommand{\\Signet}[1]{\\stepcounter{signet}\\pdfbookmark[1]{#1}{signet.\\arabic{signet}}}
\\newcommand{\\SignetSub}[1]{\\stepcounter{signet}\\pdfbookmark[2]{#1}{signet.\\arabic{signet}}}
\\newcommand{\\BandeauSection}[2]{\\Signet{#2}${cfg.includePrintedToc ? '\\addcontentsline{toc}{section}{#1}' : ''}\\gdef\\CurrentSectionAR{#1}\\gdef\\CurrentSectionFR{#2}\\begin{tcolorbox}[enhanced, colback=navy, colframe=navy, arc=1.8mm, left=3.2mm, right=3.2mm, top=1.8mm, bottom=1.8mm, boxrule=0pt, borderline south={1.8pt}{0pt}{gold}, after skip=2.5mm]\\arheadfont\\color{white}\\textbf{\\large #1} \\hfill \\LR{\\textbf{\\normalsize #2}}\\end{tcolorbox}}
\\newcommand{\\BandeauLecon}[6]{\\SignetSub{Chapitre #1 : #3}${cfg.includePrintedToc ? '\\addcontentsline{toc}{subsection}{الدرس #1 : #2}' : ''}\\gdef\\CurrentSectionAR{الدرس #1 : #2}\\gdef\\CurrentSectionFR{Chapitre #1 : #3}\\begin{tcolorbox}[enhanced, colback=navy, colframe=navy, arc=2mm, left=3.2mm, right=3.2mm, top=2mm, bottom=2mm, boxrule=0pt, borderline south={2pt}{0pt}{gold}, after skip=1.8mm]\\arheadfont\\color{white}\\textbf{\\large \\faBookOpen\\ الدرس #1 : #2} \\hfill \\LR{\\textbf{\\normalsize Chapitre #1 : #3}}\\\\[1mm]{\\footnotesize\\color{gold!25!white} #6 \\quad|\\quad الأسابيع : #4 \\quad|\\quad الغلاف الزمني الرسمي : #5}\\end{tcolorbox}}
\\newcommand{\\BandeauCapacites}[1]{\\begin{tcolorbox}[enhanced, breakable, colback=softbg!60, colframe=navy!45, boxrule=0.45pt, arc=1.5mm, left=2.8mm, right=2.8mm, top=1.4mm, bottom=1.4mm, borderline east={2.2pt}{0pt}{gold}, after skip=1.8mm]{\\scriptsize\\textbf{\\textcolor{navy}{\\faCheckCircle\\ القدرات المنتظرة (التوجيهات التربوية الرسمية) :}}}\\vspace{0.5mm}{\\scriptsize #1}\\end{tcolorbox}}
\\newcommand{\\PageSeparateur}[4]{%
  \\NouvelleSectionRecto
  \\thispagestyle{empty}\\global\\SansCadretrue
  \\Signet{#2}${cfg.includePrintedToc ? '\\addcontentsline{toc}{section}{#1 -- #3}' : ''}
  \\gdef\\CurrentSectionAR{#1}
  \\begin{tikzpicture}[remember picture, overlay]
    \\fill[softbg!70] (current page.north west) rectangle ($(current page.north east)+(0,-3.5cm)$);
  \\end{tikzpicture}
  \\CadreCouverture
  \\vspace*{6.3cm}
  \\begin{center}
    \\begin{tcolorbox}[enhanced, width=0.82\\textwidth, colback=white, colframe=navy, boxrule=1.2pt, arc=3mm, borderline south={2.5pt}{0pt}{gold}, halign=center, top=7mm, bottom=7mm]
      {\\arheadfont\\fontsize{24}{30}\\selectfont\\bfseries\\textcolor{navy}{#1}}\\\\[4mm]
      \\LR{\\Large\\bfseries\\textcolor{gold}{#2}}\\\\[5mm]
      {\\normalsize\\textcolor{black!80}{#3}}\\\\[4mm]
      \\LR{\\small\\bfseries\\textcolor{tealaccent}{\\AnneeScolaire\\quad|\\quad #4}}
    \\end{tcolorbox}
  \\end{center}
  \\clearpage
}
\\newcommand{\\SousTitreCours}[2]{\\rowcolor{softbg}\\multicolumn{4}{${vSep}>{\\columncolor{softbg}}p{\\dimexpr \\textwidth - 2\\tabcolsep - 1.4pt\\relax}${vSep}}{\\textbf{\\textcolor{navy}{\\small $\\blacktriangleleft$ #1}} \\hfill \\LR{\\textbf{\\textcolor{tealaccent}{\\footnotesize #2}}}}\\\\ ${midRule}}
\\newcommand{\\SousTitreCoursUn}[2]{\\rowcolor{softbg}\\multicolumn{3}{${vSep}>{\\columncolor{softbg}}p{\\dimexpr \\textwidth - 2\\tabcolsep - 1.4pt\\relax}${vSep}}{\\textbf{\\textcolor{navy}{\\small $\\blacktriangleleft$ #1}} \\hfill \\LR{\\textbf{\\textcolor{tealaccent}{\\footnotesize #2}}}}\\\\ ${midRule}}

\\newcommand{\\LigneCours}[4]{\\rowcolor{white}\\xdef\\curkey{#1}\\ifcsname cc@\\CCPrefix\\curkey:A\\endcsname\\chkok\\else\\ifcsname cc@\\CCPrefix\\curkey:B\\endcsname\\chkok\\else\\chk\\fi\\fi\\ \\badgeType{#2}\\ {\\small\\color{black} #3}\\newline\\hspace*{5mm}\\LR{\\footnotesize\\color{black!75}#4} & \\ifcsname cc@\\CCPrefix\\curkey:N\\endcsname{\\scriptsize\\csname cc@\\CCPrefix\\curkey:N\\endcsname}\\else\\pointilles\\newline\\pointilles\\fi & \\LR{\\scriptsize\\CC{\\curkey:A}}\\ifcsname cc@\\CCPrefix\\curkey:A:s\\endcsname\\\\{\\scriptsize\\textcolor{navy}{\\textbf{\\CC{\\curkey:A:s}}}}\\fi & \\LR{\\scriptsize\\CC{\\curkey:B}}\\ifcsname cc@\\CCPrefix\\curkey:B:s\\endcsname\\\\{\\scriptsize\\textcolor{navy}{\\textbf{\\CC{\\curkey:B:s}}}}\\fi \\\\ ${rowSep}}
\\newcommand{\\LigneCoursUn}[4]{\\rowcolor{white}\\xdef\\curkey{#1}\\ifcsname cc@\\CCPrefix\\curkey:A\\endcsname\\chkok\\else\\chk\\fi\\ \\badgeType{#2}\\ {\\small\\color{black} #3}\\newline\\hspace*{5mm}\\LR{\\footnotesize\\color{black!75}#4} & \\ifcsname cc@\\CCPrefix\\curkey:N\\endcsname{\\scriptsize\\csname cc@\\CCPrefix\\curkey:N\\endcsname}\\else\\pointilles\\newline\\pointilles\\fi & \\LR{\\scriptsize\\CC{\\curkey:A}}\\ifcsname cc@\\CCPrefix\\curkey:A:s\\endcsname\\\\{\\scriptsize\\textcolor{navy}{\\textbf{\\CC{\\curkey:A:s}}}}\\fi \\\\ ${rowSep}}
\\newcommand{\\LigneLibre}[1]{\\rowcolor{rowalt}\\chk\\ \\textbf{\\footnotesize\\textcolor{gold}{#1 :}} \\pointilles\\newline\\pointilles & \\pointilles\\newline\\pointilles & & \\\\ ${botRule}}
\\newcommand{\\LigneLibreUn}[1]{\\rowcolor{rowalt}\\chk\\ \\textbf{\\footnotesize\\textcolor{gold}{#1 :}} \\pointilles\\newline\\pointilles & \\pointilles\\newline\\pointilles & \\\\ ${botRule}}
\\newcommand{\\LigneTotalLecon}[1]{\\rowcolor{softbg}\\textbf{\\footnotesize\\textcolor{navy}{المجموع المنجز بالدرس}} & {\\centering\\arraybackslash\\scriptsize —} & {\\scriptsize\\textbf{\\textcolor{navy}{\\CCor{CH:#1:A:sum}{—}}}} & {\\scriptsize\\textbf{\\textcolor{navy}{\\CCor{CH:#1:B:sum}{—}}}} \\\\ ${rowSep}}
\\newcommand{\\LigneTotalLeconUn}[1]{\\rowcolor{softbg}\\textbf{\\footnotesize\\textcolor{navy}{المجموع المنجز بالدرس}} & {\\centering\\arraybackslash\\scriptsize —} & {\\scriptsize\\textbf{\\textcolor{navy}{\\CCor{CH:#1:A:sum}{—}}}} \\\\ ${rowSep}}
\\newcommand{\\BlocSignatures}{\\Needspace{3.4cm}\\vspace{2mm}\\renewcommand{\\arraystretch}{1.35}\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{\\sigcolw}${vSep}>{\\centering\\arraybackslash}p{\\sigcolw}${vSep}>{\\centering\\arraybackslash}p{\\sigcolw}${vSep}}${topRule}\\rowcolor{softbg}\\textbf{\\footnotesize\\color{navy} ملاحظات وتوقيع الأستاذ} & \\textbf{\\footnotesize\\color{navy} ملاحظات السيد المدير / الناظر} & \\textbf{\\footnotesize\\color{navy} ملاحظات السيد المفتش التربوي} \\\\* ${midRule}\\rowcolor{white}\\rule{0pt}{1.1cm} & & \\\\ ${botRule}\\end{longtable}}
\\newcommand{\\DebutTableauLecon}[1]{\\setcounter{itemno}{0}\\gdef\\curlesson{L#1}\\renewcommand{\\arraystretch}{1.12}\\begin{longtable}{${vSep}p{\\lessonmainw}${vSep}p{3.4cm}${vSep}>{\\centering\\arraybackslash}p{1.95cm}${vSep}>{\\centering\\arraybackslash}p{1.95cm}${vSep}}${topRule}\\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\footnotesize فقرات وعناصر الدرس المنجزة}} & \\textcolor{tblheadfg}{\\textbf{\\footnotesize التمارين والواجبات}} & \\textcolor{tblheadfg}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} & \\textcolor{tblheadfg}{\\LR{\\scriptsize\\textbf{\\ClasseB}}} \\\\ ${midRule}\\endfirsthead${topRule}\\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\footnotesize تابع الدرس #1}} & \\textcolor{tblheadfg}{\\textbf{\\footnotesize التمارين والواجبات}} & \\textcolor{tblheadfg}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} & \\textcolor{tblheadfg}{\\LR{\\scriptsize\\textbf{\\ClasseB}}} \\\\ ${midRule}\\endhead\\multicolumn{4}{l}{\\footnotesize\\itshape\\textcolor{navy!75}{تابع الدرس #1 في الصفحة الموالية $\\leftarrow$}} \\\\ \\endfoot\\endlastfoot}
\\newcommand{\\DebutTableauLeconUn}[1]{\\setcounter{itemno}{0}\\gdef\\curlesson{L#1}\\renewcommand{\\arraystretch}{1.12}\\begin{longtable}{${vSep}p{\\lessonmainonew}${vSep}p{3.4cm}${vSep}>{\\centering\\arraybackslash}p{1.95cm}${vSep}}${topRule}\\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\footnotesize فقرات وعناصر الدرس المنجزة}} & \\textcolor{tblheadfg}{\\textbf{\\footnotesize التمارين والواجبات}} & \\textcolor{tblheadfg}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} \\\\ ${midRule}\\endfirsthead${topRule}\\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\footnotesize تابع الدرس #1}} & \\textcolor{tblheadfg}{\\textbf{\\footnotesize التمارين والواجبات}} & \\textcolor{tblheadfg}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} \\\\ ${midRule}\\endhead\\multicolumn{3}{l}{\\footnotesize\\itshape\\textcolor{navy!75}{تابع الدرس #1 في الصفحة الموالية $\\leftarrow$}} \\\\ \\endfoot\\endlastfoot}
\\newcommand{\\FinTableauLecon}{\\LigneLibre{دعم / تصحيح سلسلة تمارين}\\end{longtable}\\vfill\\BlocSignatures\\newpage}
\\newcommand{\\FinTableauLeconUn}{\\LigneLibreUn{دعم / تصحيح سلسلة تمارين}\\end{longtable}\\vfill\\BlocSignatures\\newpage}

% ==============================================================================
% قالب بطاقة الفرض المحروس وفق المذكرة الوزارية 142-08
% ==============================================================================
\\newcommand{\\CarteDS}[5]{%
  \\BandeauSection{\\faClipboardCheck\\ بطاقة تتبع واستثمار نتائج الفرض المحروس رقم #1 \\LR{(DS#1)}}{Rapport \\& Analyse du DS N° #1}
  \\renewcommand{\\arraystretch}{1.3}
  \\begin{longtable}{${vSep}>{\\raggedleft\\arraybackslash}p{\\halfcolw}${vSep}>{\\raggedleft\\arraybackslash}p{\\halfcolw}${vSep}}${topRule}
  \\rowcolor{white}\\textbf{\\textcolor{navy}{\\faCalendarCheck\\ الإنجاز :}} الأسبوع #2 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DS#1:A} \\quad \\LR{\\ClasseB}: \\CCd{DS#1:B}} & \\textbf{\\textcolor{navy}{التصحيح :}} الأسبوع #3 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DS#1c:A} \\quad \\LR{\\ClasseB}: \\CCd{DS#1c:B}} \\\\ ${rowSep}
  \\rowcolor{rowalt}\\textbf{\\textcolor{navy}{إخبار التلاميذ :}} \\CCd{DS#1:notify} & \\textbf{\\textcolor{navy}{تسليم النقط للإدارة :}} \\CCd{DS#1:admin} \\\\ ${rowSep}
  \\rowcolor{white}\\multicolumn{2}{${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-2\\tabcolsep-0.8pt\\relax}${vSep}}{\\textbf{\\textcolor{navy}{الدروس والمضامين المستهدفة :}} #4} \\\\ ${botRule}
  \\end{longtable}\\vspace{1.8mm}
  \\noindent\\textbf{\\scriptsize\\textcolor{navy}{أولاً : جدول المواصفات المرجعي للفرض (المذكرة 142-08) :}}\\\\[0.8mm]
  \\begin{longtable}{${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-9cm-8\\tabcolsep-2.5pt\\relax}${vSep}>{\\centering\\arraybackslash}p{3cm}${vSep}>{\\centering\\arraybackslash}p{3cm}${vSep}>{\\centering\\arraybackslash}p{3cm}${vSep}}${topRule}
  \\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\scriptsize المكون / المحور}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize نسبة الأهمية}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize سلم التنقيط (/20)}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize التمارين الموافقة}} \\\\* ${midRule} #5 ${botRule}\\end{longtable}\\vspace{1.6mm}
  ${dsTaxonomyStrip}
  \\noindent\\textbf{\\scriptsize\\textcolor{navy}{ثانياً : التحليل الإحصائي وتوزيع فئات النقط :}}\\\\[0.8mm]
  \\begin{longtable}{${vSep}*{6}{>{\\centering\\arraybackslash}p{\\statcolw}${vSep}}}${topRule}
  \\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\scriptsize القسم}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize الحاضرون}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize أعلى نقطة}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize أدنى نقطة}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize معدل القسم}} & \\textcolor{tblheadfg}{\\textbf{\\scriptsize نسبة النجاح}} \\\\* ${midRule}
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\CC{DS#1:A:n} & \\CC{DS#1:A:max} & \\CC{DS#1:A:min} & \\textbf{\\CC{DS#1:A:moy}} & \\ifcsname cc@\\CCPrefix DS#1:A:succn\\endcsname\\BarreProgres{\\CCnum{DS#1:A:succn}}\\else\\CC{DS#1:A:succ}\\fi \\\\* ${rowSep}
  \\rowcolor{rowalt}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\CC{DS#1:B:n} & \\CC{DS#1:B:max} & \\CC{DS#1:B:min} & \\textbf{\\CC{DS#1:B:moy}} & \\ifcsname cc@\\CCPrefix DS#1:B:succn\\endcsname\\BarreProgres{\\CCnum{DS#1:B:succn}}\\else\\CC{DS#1:B:succ}\\fi \\\\ ${botRule}\\end{longtable}\\vspace{1.2mm}
  \\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{3cm}${vSep}*{7}{>{\\centering\\arraybackslash}p{\\brackw}${vSep}}>{\\centering\\arraybackslash}p{2.2cm}${vSep}}${topRule}
  \\rowcolor{softbg}\\textbf{\\scriptsize\\color{navy} الفئات} & \\LR{\\scriptsize $[0;5[$} & \\LR{\\scriptsize $[5;8[$} & \\LR{\\scriptsize $[8;10[$} & \\LR{\\scriptsize $[10;12[$} & \\LR{\\scriptsize $[12;14[$} & \\LR{\\scriptsize $[14;16[$} & \\LR{\\scriptsize $[16;20]$} & \\textbf{\\scriptsize\\color{navy} المتغيبون} \\\\* ${midRule}
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\LR{\\scriptsize\\CC{DS#1:A:b1}} & \\LR{\\scriptsize\\CC{DS#1:A:b2}} & \\LR{\\scriptsize\\CC{DS#1:A:b3}} & \\LR{\\scriptsize\\CC{DS#1:A:b4}} & \\LR{\\scriptsize\\CC{DS#1:A:b5}} & \\LR{\\scriptsize\\CC{DS#1:A:b6}} & \\LR{\\scriptsize\\CC{DS#1:A:b7}} & \\CC{DS#1:A:abs} \\\\* ${rowSep}
  \\rowcolor{rowalt}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\LR{\\scriptsize\\CC{DS#1:B:b1}} & \\LR{\\scriptsize\\CC{DS#1:B:b2}} & \\LR{\\scriptsize\\CC{DS#1:B:b3}} & \\LR{\\scriptsize\\CC{DS#1:B:b4}} & \\LR{\\scriptsize\\CC{DS#1:B:b5}} & \\LR{\\scriptsize\\CC{DS#1:B:b6}} & \\LR{\\scriptsize\\CC{DS#1:B:b7}} & \\CC{DS#1:B:abs} \\\\ ${botRule}\\end{longtable}\\vspace{1.6mm}
  ${dsChartSnippet}
  \\Needspace{5\\baselineskip}\\noindent\\textbf{\\scriptsize\\textcolor{navy}{ثالثاً : تشخيص الأخطاء الشائعة وخطة الدعم والمعالجة (حسب التمارين) :}}\\\\[0.8mm]
  \\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{2.2cm}${vSep}>{\\raggedleft\\arraybackslash}p{\\diagcolw}${vSep}>{\\raggedleft\\arraybackslash}p{\\diagcolw}${vSep}}${topRule}
  \\rowcolor{tblheadbg}\\textcolor{tblheadfg}{\\textbf{\\footnotesize التمرين}} & \\textcolor{tblheadfg}{\\textbf{\\footnotesize الصعوبات والأخطاء المرصودة}} & \\textcolor{tblheadfg}{\\textbf{\\footnotesize أنشطة الدعم والمعالجة المبرمجة}} \\\\* ${midRule}
  \\rowcolor{white}\\textbf{\\footnotesize التمرين 1} & \\CC{DS#1:ex1:d} & \\CC{DS#1:ex1:r} \\\\* ${rowSep}
  \\rowcolor{rowalt}\\textbf{\\footnotesize التمرين 2} & \\CC{DS#1:ex2:d} & \\CC{DS#1:ex2:r} \\\\* ${rowSep}
  \\rowcolor{white}\\textbf{\\footnotesize التمرين 3} & \\CC{DS#1:ex3:d} & \\CC{DS#1:ex3:r} \\\\* ${rowSep}
  \\rowcolor{rowalt}\\textbf{\\footnotesize التمرين 4} & \\CC{DS#1:ex4:d} & \\CC{DS#1:ex4:r} \\\\ ${botRule}\\end{longtable}\\vspace{1.8mm}
  \\begin{tcolorbox}[enhanced, breakable, colback=softbg, colframe=navy!50, arc=1.5mm, borderline east={2.2pt}{0pt}{gold}]\\textbf{\\footnotesize\\textcolor{navy}{قرارات التعديل البيداغوجي (حصة الدعم : \\CCd{DS#1:remdate}) :}} \\CCor{DS#1:rem}{\\pointilles}\\end{tcolorbox}
  \\vfill\\BlocSignatures\\newpage}

% قالب بطاقة الفرض المنزلي (تضمين الموضوع مباشرة في مكانه دون جدول التوقيعات لربح المساحة)
\\newcommand{\\CarteDM}[5]{%
  \\BandeauSection{\\faHome\\ بطاقة الفرض المنزلي رقم #1 \\LR{(DM#1)}}{Devoir à la Maison N° #1}
  \\begin{longtable}{${vSep}>{\\raggedleft\\arraybackslash}p{\\halfcolw}${vSep}>{\\raggedleft\\arraybackslash}p{\\halfcolw}${vSep}}${topRule}
  \\rowcolor{white}\\textbf{\\textcolor{navy}{إعطاء الموضوع :}} الأسبوع #2 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DM#1g:A} \\quad \\LR{\\ClasseB}: \\CCd{DM#1g:B}} & \\textbf{\\textcolor{navy}{التصحيح (1س) :}} الأسبوع #3 -- {\\footnotesize\\LR{\\ClasseA}: \\CCd{DM#1c:A} \\quad \\LR{\\ClasseB}: \\CCd{DM#1c:B}} \\\\ ${rowSep}
  \\rowcolor{rowalt}\\multicolumn{2}{${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-2\\tabcolsep-0.8pt\\relax}${vSep}}{\\textbf{\\textcolor{navy}{الدروس المستهدفة :}} #4} \\\\ ${botRule}\\end{longtable}\\vspace{1.8mm}
  \\begin{longtable}{${vSep}*{4}{>{\\centering\\arraybackslash}p{\\quartcolw}${vSep}}}${topRule}
  \\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize القسم}} & \\textcolor{white}{\\textbf{\\scriptsize المسلِّمون}} & \\textcolor{white}{\\textbf{\\scriptsize غير المسلِّمين}} & \\textcolor{white}{\\textbf{\\scriptsize معدل القسم}} \\\\* ${midRule}
  \\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\CC{DM#1:A:n} & \\CC{DM#1:A:nosub} & \\textbf{\\CC{DM#1:A:moy}} \\\\* ${rowSep}
  \\rowcolor{rowalt}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\CC{DM#1:B:n} & \\CC{DM#1:B:nosub} & \\textbf{\\CC{DM#1:B:moy}} \\\\ ${botRule}\\end{longtable}\\vspace{1.8mm}
  \\begin{tcolorbox}[enhanced, breakable, colback=softbg, colframe=navy!50, arc=1.5mm, borderline east={2.2pt}{0pt}{gold}]\\textbf{\\footnotesize\\textcolor{navy}{أبرز الصعوبات وإجراءات المعالجة :}} \\CCor{DM#1:rem}{\\pointilles}\\end{tcolorbox}\\vspace{2mm}
  #5
  \\newpage}`;
}

/**
 * Generates the official Moroccan Ministry Cover Page + optional Duplex blank verso + optional TOC.
 */
export function buildTexCoverAndToc(
  params: {
    semFR: string;
    coverAR: string;
    coverFR: string;
    classesSummaryLatex: string;
    normsSummaryLatex: string;
    logoRelativePath?: string;
  },
  layoutOptions: TexExportLayoutOptions = {}
): string {
  const cfg = resolveNormalizedLayout(layoutOptions);
  const logoBlock = params.logoRelativePath
    ? `\\IfFileExists{${params.logoRelativePath}}{\\includegraphics[height=1.85cm,keepaspectratio]{${params.logoRelativePath}}\\\\[2.5mm]}{}`
    : `\\IfFileExists{assets/logo_etablissement.png}{\\includegraphics[height=1.85cm,keepaspectratio]{assets/logo_etablissement.png}\\\\[2.5mm]}{\\IfFileExists{assets/logo_etablissement.jpg}{\\includegraphics[height=1.85cm,keepaspectratio]{assets/logo_etablissement.jpg}\\\\[2.5mm]}{}}`;

  const printedTocPage = cfg.includePrintedToc
    ? `\\SetOnglet{0}{الفهرس}
\\BandeauSection{فهرس محتويات دفتر النصوص الرسمي}{Table des Matières}
\\begin{tcolorbox}[enhanced, colback=softbg!55, colframe=navy!45, arc=1.5mm, top=1.5mm, bottom=1.5mm, left=3mm, right=3mm, after skip=2mm]
\\footnotesize\\textbf{\\textcolor{navy}{توجيه تقني :}} يُولَّد هذا الفهرس تلقائياً بأرقام الصفحات الفعلية (يُنصح بتصريف الملف مرتين بـ \\LR{XeLaTeX} لتحديث جميع الأرقام).
\\end{tcolorbox}
{\\small\\tableofcontents}
\\newpage
`
    : '';

  return `\\thispagestyle{empty}\\global\\SansCadretrue
\\CadreCouverture
\\vspace*{0.6cm}
\\begin{center}
  ${logoBlock}
  {\\arheadfont\\large\\bfseries المملكة المغربية — وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل}\\\\[1.5mm]
  {\\normalsize \\AcademieAR\\ — \\DirectionAR}\\\\[3.5mm]
  \\begin{tcolorbox}[enhanced, width=0.88\\textwidth, colback=softbg, colframe=navy, boxrule=1.2pt, arc=3mm, halign=center, borderline south={2pt}{0pt}{gold}]
    {\\arheadfont\\large\\bfseries\\textcolor{navy}{\\LyceeAR}}\\\\[1.5mm]
    \\LR{\\normalsize\\bfseries\\textcolor{tealaccent}{\\LyceeFR}}
  \\end{tcolorbox}
  \\vspace{1.15cm}
  {\\arheadfont\\fontsize{34}{40}\\selectfont\\bfseries\\textcolor{navy}{دفتر النصوص}}\\\\[3.5mm]
  \\LR{\\fontsize{18}{22}\\selectfont\\bfseries\\textcolor{gold}{CAHIER DE TEXTES -- ${tx(params.semFR.toUpperCase())}}}\\\\[5mm]
  {\\LARGE\\bfseries مادة الرياضيات \\quad\\LR{| Mathématiques}}\\\\[2.5mm]
  {\\large ${tx(params.coverAR)} \\quad\\textfrench{(${tx(params.coverFR)})}}\\\\[1.0cm]
  \\begin{tcolorbox}[enhanced, width=0.86\\textwidth, colback=white, colframe=gold, borderline={0.65pt}{2.2pt}{navy}, arc=2.5mm${
    cfg.includeEditorialPolish
      ? ', title={\\arheadfont\\bfseries\\small البيانات الإدارية والتربوية}, coltitle=white, colbacktitle=navy, attach boxed title to top right={xshift=-4mm, yshift*=-\\tcboxedtitleheight/2}, boxed title style={arc=1.5mm, boxrule=0pt}'
      : ''
  }, top=5mm, bottom=4mm]
    \\textbf{\\textcolor{navy}{الأستاذ :}} \\textbf{\\large \\ProfAR} \\quad\\LR{(\\ProfFR)}\\\\[3mm]
    \\textbf{\\textcolor{navy}{الموسم الدراسي :}} \\textbf{\\large \\LR{\\AnneeScolaire}}\\\\[3mm]
    \\textbf{\\textcolor{navy}{الأقسام المسندة :}} ${params.classesSummaryLatex}\\\\[3mm]
    \\textbf{\\textcolor{navy}{الضوابط التربوية :}} ${params.normsSummaryLatex}
  \\end{tcolorbox}
  \\vfill
  \\begin{tcolorbox}[enhanced, width=0.88\\textwidth, colback=softbg!75, colframe=navy!45, boxrule=0.5pt, arc=1.8mm, top=2.2mm, bottom=2.2mm, left=3mm, right=3mm]
    {\\footnotesize\\textcolor{black!85}{\\textbf{\\textcolor{navy}{مرجعية تنظيمية (المذكرة الوزارية 142-08 والتوجيهات التربوية لمادة الرياضيات) :}} يُعد دفتر النصوص وثيقة رسمية للقيادة البيداغوجية والتتبع الإداري، يوثق الإنجاز الفعلي لفقرات البرنامج والتمارين والفروض وتحليل نتائجها، ويُعرض عند كل مراقبة على الإدارة التربوية وهيئة التأطير والمراقبة التربوية.}}
  \\end{tcolorbox}
\\end{center}
\\newpage${
  cfg.isDuplex
    ? `
% ظهر الغلاف أبيض: تبدأ الوثائق على وجه (صفحة فردية) في الطباعة على الوجهين
\\null\\thispagestyle{empty}\\global\\SansCadretrue\\newpage`
    : ''
}

${printedTocPage}`;
}

/**
 * Renders the full body sections for a single level and class pair (up to 2 classes).
 * Used by both standalone `.tex` exports and multi-level/multi-class full LaTeX packages.
 */
export function buildTexBundleSections(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  selectedClassIds?: string[],
  layoutOptions: TexExportLayoutOptions = {},
  secOpts: TexSectionRenderOptions = {}
): string {
  const cfg = resolveNormalizedLayout(layoutOptions);
  const lv = curriculum.level;
  const evalIds = lv.evals.map((e) => e.id);
  const semAR = levelPeriodLabel(lv);
  const semFR = levelPeriodLabel(lv, 'fr');
  const semShort = lv.annual ? 'Annuel' : lv.semester === 1 ? 'S1' : 'S2';
  const cols = getScheduleColumns(state);

  const picked =
    selectedClassIds && selectedClassIds.length > 0
      ? state.config.classes.filter((k) => selectedClassIds.includes(k.id)).slice(0, 2)
      : state.config.classes.slice(0, 2);
  const isSingleClass = picked.length <= 1;

  const vSep = cfg.isClassic ? '|' : '';
  const rowSep = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{linegray}\\hline\\arrayrulecolor{black}';
  const topRule = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{navy}\\toprule[1.1pt]\\arrayrulecolor{black}';
  const midRule = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{navy}\\midrule[0.65pt]\\arrayrulecolor{black}';
  const botRule = cfg.isClassic ? '\\hline' : '\\arrayrulecolor{navy}\\bottomrule[1.1pt]\\arrayrulecolor{black}';
  const zebraRow = (idx: number) =>
    cfg.isClassic ? '\\rowcolor{white}' : idx % 2 === 1 ? '\\rowcolor{rowalt}' : '\\rowcolor{white}';

  const wkOf = (k: string) => lv.weeks.findIndex((w) => w.some(([x]) => x === k)) + 1;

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

  const renderPacingTable = (
    weeksSlice: typeof lv.weeks,
    startWeekIndex: number,
    subtitleAR?: string
  ): string => {
    const heading = subtitleAR
      ? `\\Needspace{5\\baselineskip}\\noindent\\textbf{\\small\\textcolor{navy}{${subtitleAR}}}\\\\[1.5mm]\n`
      : '';
    const rows = weeksSlice
      .map((wk, localIdx) => {
        const i = startWeekIndex + localIdx;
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
        const datesCols = isSingleClass
          ? `\\LR{\\scriptsize\\CC{W${i + 1}:A}}`
          : `\\LR{\\scriptsize\\CC{W${i + 1}:A}} & \\LR{\\scriptsize\\CC{W${i + 1}:B}}`;
        if (cfg.isTabularray) {
          return `\t\\textbf{${i + 1}} & ${content} & ${hh} & ${evalCell(wk, 'DM')} & ${evalCell(wk, 'DS')} & ${datesCols} \\\\`;
        }
        return `\t${zebraRow(localIdx)}\\textbf{${i + 1}} & ${content} & ${hh} & ${evalCell(wk, 'DM')} & ${evalCell(wk, 'DS')} & ${datesCols} \\\\${localIdx < weeksSlice.length - 1 ? '*' : ''} ${localIdx < weeksSlice.length - 1 ? rowSep : botRule}`;
      })
      .join('\n');

    const clsHeaders = isSingleClass ? '\\LR{\\ClasseA}' : '\\LR{\\ClasseA} & \\LR{\\ClasseB}';
    const clsHeadersBold = isSingleClass
      ? '\\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseA}}}'
      : '\\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseA}}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseB}}}';

    if (cfg.isTabularray) {
      const colSpec = isSingleClass
        ? 'Q[c,0.95cm] X[2.8,r] Q[c,0.95cm] Q[c,2.2cm] Q[c,2.2cm] X[1.4,c]'
        : 'Q[c,0.95cm] X[2.6,r] Q[c,0.95cm] Q[c,2.2cm] Q[c,2.2cm] X[1.1,c] X[1.1,c]';
      return `${heading}\\begin{longtblr}[
  label=none, entry=none
]{
  width=\\textwidth,
  colspec={${colSpec}},
  rowhead=1,
  row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize},
  row{even}={bg=rowalt},
  hlines={0.35pt, linegray},
  hline{1,2,Z}={1.0pt, navy},
  rowsep=2.2pt, colsep=3.5pt
}
الأسبوع & المضمون الدراسي & س & الفرض المنزلي & الفرض المحروس & ${clsHeaders} \\\\
${rows}
\\end{longtblr}\\vspace{3mm}`;
    }

    const clsColSpecs = isSingleClass
      ? `>{\\centering\\arraybackslash}p{\\dimexpr\\textwidth-11.2cm-12\\tabcolsep-4.2pt\\relax}${vSep}`
      : `>{\\centering\\arraybackslash}p{\\semdatew}${vSep}>{\\centering\\arraybackslash}p{\\semdatew}${vSep}`;
    const mainContentW = isSingleClass ? '4.85cm' : '4.75cm';
    const colCount = isSingleClass ? 6 : 7;

    return `${heading}\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{1.05cm}${vSep}>{\\raggedleft\\arraybackslash}p{${mainContentW}}${vSep}>{\\centering\\arraybackslash}p{1.15cm}${vSep}>{\\centering\\arraybackslash}p{2.35cm}${vSep}>{\\centering\\arraybackslash}p{2.35cm}${vSep}${clsColSpecs}}
${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize الأسبوع}} & \\textcolor{white}{\\textbf{\\scriptsize المضمون الدراسي}} & \\textcolor{white}{\\textbf{\\scriptsize س}} & \\textcolor{white}{\\textbf{\\scriptsize المنزلي}} & \\textcolor{white}{\\textbf{\\scriptsize المحروس}} & ${clsHeadersBold} \\\\* ${midRule}
\\endfirsthead
${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize ش}} & \\textcolor{white}{\\textbf{\\scriptsize تابع التوزيع الدوري}} & \\textcolor{white}{\\textbf{\\scriptsize س}} & \\textcolor{white}{\\textbf{\\scriptsize المنزلي}} & \\textcolor{white}{\\textbf{\\scriptsize المحروس}} & ${clsHeadersBold} \\\\* ${midRule}
\\endhead
\\multicolumn{${colCount}}{l}{\\footnotesize\\itshape\\textcolor{navy!75}{يتبع في الصفحة الموالية $\\leftarrow$}} \\\\
\\endfoot
\\endlastfoot
${rows}
\\end{longtable}\\vspace{3mm}`;
  };

  const splitAnnualPacing =
    Boolean(lv.annual) &&
    typeof lv.s2StartWeek === 'number' &&
    lv.s2StartWeek > 1 &&
    lv.s2StartWeek <= lv.weeks.length;

  const pacingTablesTex = splitAnnualPacing
    ? [
        renderPacingTable(
          lv.weeks.slice(0, lv.s2StartWeek! - 1),
          0,
          'التوزيع الدوري — الأسدس الأول :'
        ),
        '\\newpage',
        renderPacingTable(
          lv.weeks.slice(lv.s2StartWeek! - 1),
          lv.s2StartWeek! - 1,
          'التوزيع الدوري — الأسدس الثاني :'
        ),
      ].join('\n')
    : renderPacingTable(lv.weeks, 0);

  const sortedHolidays = sortHolidaysByDate(state.config.holidays);
  const holidaysTableTex =
    sortedHolidays.length > 0
      ? (() => {
          const hRows = sortedHolidays
            .map((h, idx) => {
              const range =
                h.to && h.to !== h.from
                  ? `\\LR{${formatDateFR(h.from)} -- ${formatDateFR(h.to)}}`
                  : `\\LR{${formatDateFR(h.from)}}`;
              if (cfg.isTabularray) {
                return `\t${idx + 1} & ${tx(h.label)} & ${range} \\\\`;
              }
              return `\t${zebraRow(idx)}${idx + 1} & ${tx(h.label)} & ${range} \\\\ ${idx < sortedHolidays.length - 1 ? rowSep : botRule}`;
            })
            .join('\n');
          if (cfg.isTabularray) {
            return `\\Needspace{5\\baselineskip}\\noindent\\textbf{\\small\\textcolor{navy}{لائحة العطل الرسمية وأيام التوقف المعتمدة (${state.config.holidays.length}) :}}\\\\[1.5mm]
\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,0.9cm] X[2.8,r] Q[c,4.3cm]}, rowhead=1, row{1}={bg=softbg, fg=navy, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, hlines={0.35pt, linegray}, hline{1,2,Z}={0.9pt, navy}, rowsep=2pt, colsep=4pt}
ر.ت & العطلة أو التوقف المعتمد & الفترة الزمنية \\\\
${hRows}
\\end{longtblr}`;
          }
          return `\\Needspace{5\\baselineskip}\\noindent\\textbf{\\small\\textcolor{navy}{لائحة العطل الرسمية وأيام التوقف المعتمدة (${state.config.holidays.length}) :}}\\\\[1.5mm]
\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{0.9cm}${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-5.4cm-6\\tabcolsep-2pt\\relax}${vSep}>{\\centering\\arraybackslash}p{4.5cm}${vSep}}
${topRule}
\\rowcolor{softbg}\\textbf{\\scriptsize\\color{navy} ر.ت} & \\textbf{\\scriptsize\\color{navy} العطلة أو التوقف المعتمد} & \\textbf{\\scriptsize\\color{navy} الفترة الزمنية} \\\\* ${midRule}
\\endfirsthead
${topRule}
\\rowcolor{softbg}\\textbf{\\scriptsize\\color{navy} ر.ت} & \\textbf{\\scriptsize\\color{navy} تابع العطل المعتمدة} & \\textbf{\\scriptsize\\color{navy} الفترة الزمنية} \\\\* ${midRule}
\\endhead
${hRows}
\\end{longtable}`;
        })()
      : '';

  const diagRows = lv.diagnosticItems
    .map((d, idx) =>
      isSingleClass
        ? `\t\\LigneCoursUn{D.${idx + 1}}{${tx(d.badge)}}{${texifyMath(d.ar)}}{${texifyMath(d.fr)}}`
        : `\t\\LigneCours{D.${idx + 1}}{${tx(d.badge)}}{${texifyMath(d.ar)}}{${texifyMath(d.fr)}}`
    )
    .join('\n');

  const nominalStudentTable = (clsId: string, clsLabel: string) => {
    const list = state.students.filter((s) => s.classId === clsId);
    const hasBirthDates = list.some((s) => Boolean(s.birthDate?.trim()));
    const count = list.length > 0 ? list.length : 28;
    const rows: string[] = [];

    for (let i = 0; i < count; i++) {
      const st = list[i];
      if (st) {
        const massarCell = `\\LR{\\scriptsize ${tx(st.massarCode)}}`;
        const birthCell = hasBirthDates
          ? ` & \\LR{\\scriptsize ${st.birthDate ? tx(st.birthDate) : ''}}`
          : '';
        const noteCell = tx(st.note || '');
        if (cfg.isTabularray) {
          rows.push(`\t\\textbf{${i + 1}} & ${massarCell} & ${tx(st.fullName)}${birthCell} & {\\scriptsize ${noteCell}} \\\\`);
        } else {
          rows.push(
            `\t\t${zebraRow(i)}\\textbf{${i + 1}} & ${massarCell} & ${tx(st.fullName)}${birthCell} & {\\scriptsize ${noteCell}} \\\\ ${rowSep}`
          );
        }
      } else {
        const emptyBirth = hasBirthDates ? ' & ' : '';
        if (cfg.isTabularray) {
          rows.push(`\t\\textbf{${i + 1}} & & ${emptyBirth} & \\\\`);
        } else {
          rows.push(`\t\t${zebraRow(i)}\\textbf{${i + 1}} & & ${emptyBirth} & \\\\ ${rowSep}`);
        }
      }
    }

    const summaryBar = `\\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!45, arc=1.5mm, top=1.2mm, bottom=1.2mm, left=3mm, right=3mm, after skip=2mm]
\\footnotesize\\textbf{\\textcolor{navy}{اللائحة الاسمية الرسمية لتلاميذ القسم \\LR{${tx(clsLabel)}} :}} \\quad المستوى : ${tx(lv.short)} \\quad|\\quad العدد المسجل : \\LR{\\textbf{${list.length > 0 ? list.length : count}}} تلميذ
\\end{tcolorbox}`;

    if (cfg.isTabularray) {
      const colSpec = hasBirthDates
        ? 'Q[c,1.15cm] Q[c,2.75cm] X[2.1,r] Q[c,2.4cm] X[1.0,r]'
        : 'Q[c,1.15cm] Q[c,2.75cm] X[2.2,r] X[1.1,r]';
      const headerRow = hasBirthDates
        ? 'الرقم الترتيبي & رقم مسار & الاسم الكامل & تاريخ الازدياد & ملاحظات'
        : 'الرقم الترتيبي & رقم مسار & الاسم الكامل & ملاحظات';
      return `\\SetOnglet{4}{التلاميذ}
\\BandeauSection{\\faUsers\\ اللائحة الاسمية للتلاميذ (ر.ت ورقم مسار) -- \\LR{${tx(clsLabel)}}}{Liste nominative des élèves -- ${tx(clsLabel)}}
${summaryBar}
{\\footnotesize
\\begin{longtblr}[
  label=none, entry=none
]{
  width=\\textwidth,
  colspec={${colSpec}},
  rowhead=1,
  row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize},
  row{even}={bg=rowalt},
  hlines={0.35pt, linegray},
  hline{1,2,Z}={1.0pt, navy},
  rowsep=1.9pt, colsep=3.5pt
}
${headerRow} \\\\
${rows.join('\n')}
\\end{longtblr}}
\\vfill\\BlocSignatures\\newpage`;
    }

    const nameColW = hasBirthDates
      ? '\\dimexpr\\textwidth-9.25cm-10\\tabcolsep-3pt\\relax'
      : '\\dimexpr\\textwidth-7.4cm-8\\tabcolsep-2.5pt\\relax';
    const colSpecs = hasBirthDates
      ? `${vSep}>{\\centering\\arraybackslash}p{1.15cm}${vSep}>{\\centering\\arraybackslash}p{2.75cm}${vSep}>{\\raggedleft\\arraybackslash}p{${nameColW}}${vSep}>{\\centering\\arraybackslash}p{2.45cm}${vSep}>{\\raggedleft\\arraybackslash}p{2.9cm}${vSep}`
      : `${vSep}>{\\centering\\arraybackslash}p{1.15cm}${vSep}>{\\centering\\arraybackslash}p{2.85cm}${vSep}>{\\raggedleft\\arraybackslash}p{${nameColW}}${vSep}>{\\raggedleft\\arraybackslash}p{3.4cm}${vSep}`;
    const headerRow = hasBirthDates
      ? '\\textcolor{white}{\\textbf{الرقم الترتيبي}} & \\textcolor{white}{\\textbf{رقم مسار}} & \\textcolor{white}{\\textbf{الاسم الكامل}} & \\textcolor{white}{\\textbf{تاريخ الازدياد}} & \\textcolor{white}{\\textbf{ملاحظات}}'
      : '\\textcolor{white}{\\textbf{الرقم الترتيبي}} & \\textcolor{white}{\\textbf{رقم مسار}} & \\textcolor{white}{\\textbf{الاسم الكامل}} & \\textcolor{white}{\\textbf{ملاحظات}}';
    const contHeaderRow = hasBirthDates
      ? `\\textcolor{white}{\\textbf{ر.ت}} & \\textcolor{white}{\\textbf{رقم مسار}} & \\textcolor{white}{\\textbf{تابع لائحة \\LR{${tx(clsLabel)}}}} & \\textcolor{white}{\\textbf{تاريخ الازدياد}} & \\textcolor{white}{\\textbf{ملاحظات}}`
      : `\\textcolor{white}{\\textbf{ر.ت}} & \\textcolor{white}{\\textbf{رقم مسار}} & \\textcolor{white}{\\textbf{تابع لائحة \\LR{${tx(clsLabel)}}}} & \\textcolor{white}{\\textbf{ملاحظات}}`;
    const totalCols = hasBirthDates ? 5 : 4;

    return `\\SetOnglet{4}{التلاميذ}
\\BandeauSection{\\faUsers\\ اللائحة الاسمية للتلاميذ (ر.ت ورقم مسار) -- \\LR{${tx(clsLabel)}}}{Liste nominative des élèves -- ${tx(clsLabel)}}
${summaryBar}
{\\footnotesize
\\renewcommand{\\arraystretch}{1.18}%
\\begin{longtable}{${colSpecs}}
\t${topRule}
\t\\rowcolor{navy}
\t${headerRow} \\\\ ${midRule}
\t\\endfirsthead
\t${topRule}
\t\\rowcolor{navy}
\t${contHeaderRow} \\\\ ${midRule}
\t\\endhead
\t\\multicolumn{${totalCols}}{l}{\\footnotesize\\itshape\\textcolor{navy!75}{يتبع في الصفحة الموالية $\\leftarrow$}} \\\\
\t\\endfoot
\t${botRule}
\t\\endlastfoot
${rows.join('\n')}
\\end{longtable}}
\\vfill\\BlocSignatures\\newpage`;
  };

  const studentTable = (clsId: string, clsLabel: string, period: 1 | 2 | null = null) => {
    const list = state.students.filter((s) => s.classId === clsId);
    const includeAct = list.some((st) => st.grades.ACT !== undefined && st.grades.ACT !== '');
    const periodEvalIds = period
      ? lv.evals.filter((e) => (e.semester ?? 1) === period).map((e) => e.id)
      : evalIds;
    const periodAR = period ? ` -- ${semesterLabel(period, 'ar')}` : '';
    const periodFR = period ? ` -- ${semesterLabel(period, 'fr')}` : '';
    const tableCols = includeAct ? [...periodEvalIds, 'ACT'] : periodEvalIds;
    const rows: string[] = [];
    const count = Math.max(list.length, 32);
    const colW = tableCols.length <= 4 ? '1.15cm' : tableCols.length <= 6 ? '0.92cm' : '0.8cm';
    const fixedColsSum = (0.7 + 2.1 + 1.35 + tableCols.length * parseFloat(colW)).toFixed(2);
    const nameW = `\\dimexpr\\textwidth-${fixedColsSum}cm-${(tableCols.length + 4) * 2}\\tabcolsep-${((tableCols.length + 4) * 0.5).toFixed(1)}pt\\relax`;
    const emptyCells = tableCols.map(() => ' ').join('&');

    let sumAvg = 0;
    let avgCount = 0;
    let passCount = 0;

    for (let i = 0; i < count; i++) {
      const st = list[i];
      if (st) {
        const avg = computeStudentCCAverage(st, state.config.activitiesWeight, periodEvalIds);
        if (avg !== null) {
          sumAvg += avg;
          avgCount++;
          if (avg >= 10) passCount++;
        }
        const cells = tableCols
          .map((id) => {
            const g = st.grades[id];
            return typeof g === 'number' ? `\\LR{\\num{${g}}}` : '';
          })
          .join(' & ');
        const avgCell = avg !== null ? `\\LR{\\textbf{\\num{${avg.toFixed(2)}}}}` : '';
        if (cfg.isTabularray) {
          rows.push(
            `\t${i + 1} & \\LR{\\scriptsize ${tx(st.massarCode)}} & ${tx(st.fullName)} & ${cells} & ${avgCell} \\\\`
          );
        } else {
          rows.push(
            `\t\t${zebraRow(i)}${i + 1} & \\LR{\\scriptsize ${tx(st.massarCode)}} & ${tx(st.fullName)} & ${cells} & ${avgCell} \\\\ ${rowSep}`
          );
        }
      } else if (cfg.isTabularray) {
        rows.push(`\t${i + 1} & & & ${emptyCells} & \\\\`);
      } else {
        rows.push(`\t\t${zebraRow(i)}${i + 1} & & &${emptyCells}& \\\\ ${rowSep}`);
      }
    }

    const headerCells = tableCols
      .map((id) => (id === 'ACT' ? '\\textbf{\\scriptsize أنشطة}' : `\\textbf{\\LR{${id}}}`))
      .join(' & ');
    const summaryBar =
      avgCount > 0
        ? `\\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!45, arc=1.5mm, top=1.2mm, bottom=1.2mm, left=3mm, right=3mm, after skip=2mm]
\\footnotesize\\textbf{\\textcolor{navy}{خلاصة القسم \\LR{${tx(clsLabel)}}${periodAR} :}} \\quad عدد التلاميذ : \\LR{\\textbf{${list.length}}} \\quad|\\quad معدل المراقبة : \\LR{\\textbf{\\num{${(sumAvg / avgCount).toFixed(2)}}}} \\quad|\\quad نسبة النجاح ($\\geq 10$) : \\LR{\\textbf{${Math.round((100 * passCount) / avgCount)}\\%}}
\\end{tcolorbox}`
        : '';

    if (cfg.isTabularray) {
      const evalSpecs = tableCols.map(() => `Q[c,${colW}]`).join(' ');
      return `\\SetOnglet{4}{التلاميذ}
\\BandeauSection{لائحة التلاميذ وتتبع نقط المراقبة المستمرة -- \\LR{${tx(clsLabel)}}${periodAR}}{Liste des élèves \\& notes -- ${tx(clsLabel)}${periodFR}}
${summaryBar}
{\\footnotesize
\\begin{longtblr}[
  label=none, entry=none
]{
  width=\\textwidth,
  colspec={Q[c,0.7cm] Q[c,2.1cm] X[r] ${evalSpecs} Q[c,1.35cm]},
  rowhead=1,
  row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize},
  row{even}={bg=rowalt},
  column{Z}={bg=softbg!55, font=\\bfseries},
  hlines={0.35pt, linegray},
  hline{1,2,Z}={1.0pt, navy},
  rowsep=1.8pt, colsep=3pt
}
ر.ت & رقم مسار & الاسم الكامل & ${headerCells} & المعدل \\\\
${rows.join('\n')}
\\end{longtblr}}
\\vfill\\BlocSignatures\\newpage`;
    }

    return `\\SetOnglet{4}{التلاميذ}
\\BandeauSection{لائحة التلاميذ وتتبع نقط المراقبة المستمرة -- \\LR{${tx(clsLabel)}}${periodAR}}{Liste des élèves \\& notes -- ${tx(clsLabel)}${periodFR}}
${summaryBar}
{\\footnotesize
\\renewcommand{\\arraystretch}{1.15}%
\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{0.7cm}${vSep}>{\\centering\\arraybackslash}p{2.1cm}${vSep}p{${nameW}}${vSep}*{${tableCols.length}}{>{\\centering\\arraybackslash}p{${colW}}${vSep}}>{\\centering\\arraybackslash\\columncolor{softbg!45}}p{1.35cm}${vSep}}
\t${topRule}
\t\\rowcolor{navy}
\t\\textcolor{white}{\\textbf{ر.ت}} & \\textcolor{white}{\\textbf{رقم مسار}} & \\textcolor{white}{\\textbf{الاسم الكامل}} & ${tableCols
      .map((id) =>
        id === 'ACT'
          ? '\\textcolor{white}{\\textbf{\\scriptsize أنشطة}}'
          : `\\textcolor{white}{\\textbf{\\LR{${id}}}}`
      )
      .join(' & ')} & \\textcolor{white}{\\textbf{المعدل}} \\\\ ${midRule}
\t\\endfirsthead
\t${topRule}
\t\\rowcolor{navy}
\t\\textcolor{white}{\\textbf{ر.ت}} & \\textcolor{white}{\\textbf{رقم مسار}} & \\textcolor{white}{\\textbf{تابع لائحة \\LR{${tx(clsLabel)}}}} & ${tableCols
      .map((id) =>
        id === 'ACT'
          ? '\\textcolor{white}{\\textbf{\\scriptsize أنشطة}}'
          : `\\textcolor{white}{\\textbf{\\LR{${id}}}}`
      )
      .join(' & ')} & \\textcolor{white}{\\textbf{المعدل}} \\\\ ${midRule}
\t\\endhead
\t\\multicolumn{${tableCols.length + 4}}{l}{\\footnotesize\\itshape\\textcolor{navy!75}{يتبع في الصفحة الموالية $\\leftarrow$}} \\\\
\t\\endfoot
\t${botRule}
\t\\endlastfoot
${rows.join('\n')}
\\end{longtable}}
\\vfill\\BlocSignatures\\newpage`;
  };

  let insertedS1Divider = false;
  let insertedS2Divider = false;

  const lessonsAndEvals = curriculum.order
    .map(([kind, ref]) => {
      let dividerTex = '';
      if (lv.annual) {
        let itemSem: 1 | 2 = 1;
        if (kind === 'L') {
          const chMeta = curriculum.chapters.find((c) => c.n === ref);
          itemSem = chMeta?.semester === 2 ? 2 : 1;
        } else {
          const evMeta = lv.evals.find((e) => e.id === ref);
          itemSem = evMeta?.semester === 2 ? 2 : 1;
        }
        if (itemSem === 1 && !insertedS1Divider) {
          insertedS1Divider = true;
          dividerTex = `\\PageSeparateur{الأسدس الأول}{Semestre 1}{الدروس والفروض المحروسة والمنزلية للأسدس الأول -- ${tx(lv.name)}}{S1}\n`;
        } else if (itemSem === 2 && !insertedS2Divider) {
          insertedS2Divider = true;
          dividerTex = `\\PageSeparateur{الأسدس الثاني}{Semestre 2}{الدروس والفروض المحروسة والمنزلية للأسدس الثاني -- ${tx(lv.name)}}{S2}\n`;
        }
      }

      if (kind === 'L') {
        const ch = curriculum.chapters.find((c) => c.n === ref);
        if (!ch) return '';
        const chFree = getChapterFreeSessions(state, curriculum, ch.id);
        const freeTex = chFree
          .map((fs) => {
            const clsPos = picked.findIndex((k) => k.id === fs.classId);
            const durTag = ` (${formatHoursLabel(fs.duration)} س)`;
            const dateStr = `\\LR{\\scriptsize ${formatDateFR(fs.date)}}`;
            if (isSingleClass) {
              const colA = clsPos === 0 ? dateStr : '';
              return `\t\\rowcolor{softbg!35}\\chkok\\ \\badgeType{${tx(fs.kind)}}\\ {\\small ${tx(fs.title)}}${durTag} & {\\scriptsize ${tx(fs.homework || '')}} & ${colA} \\\\ ${rowSep}`;
            }
            const colA = clsPos === 0 ? dateStr : '';
            const colB = clsPos === 1 ? dateStr : '';
            return `\t\\rowcolor{softbg!35}\\chkok\\ \\badgeType{${tx(fs.kind)}}\\ {\\small ${tx(fs.title)}}${durTag} & {\\scriptsize ${tx(fs.homework || '')}} & ${colA} & ${colB} \\\\ ${rowSep}`;
          })
          .join('\n');

        const secs = ch.sections
          .map((s, sIdx) => {
            const secItems = ch.items.filter((it) => it.secIdx === sIdx);
            const getClassTexKey = (
              it: (typeof secItems)[number],
              cls?: (typeof picked)[number]
            ): string | null => {
              if (!cls) return null;
              const log = getLogEntry(state, cls.id, it.id);
              if (!log.date) return null;
              const dur = getSessionDisplayHours(
                it,
                log,
                state,
                cls.id,
                curriculum.items
              );
              return `${log.date}|${dur}`;
            };

            const clsA = picked[0];
            const clsB = !isSingleClass ? picked[1] : undefined;

            const itemsTex = secItems
              .map((it, itemIdx) => {
                const keyA = getClassTexKey(it, clsA);
                const keyB = getClassTexKey(it, clsB);
                const nextKeyA =
                  itemIdx < secItems.length - 1
                    ? getClassTexKey(secItems[itemIdx + 1], clsA)
                    : null;
                const nextKeyB =
                  itemIdx < secItems.length - 1
                    ? getClassTexKey(secItems[itemIdx + 1], clsB)
                    : null;

                const mergeDownA = keyA !== null && nextKeyA === keyA;
                const mergeDownB = keyB !== null && nextKeyB === keyB;

                const formatDateCol = (
                  colKey: string | null,
                  colPos: 'A' | 'B',
                  mergeDown: boolean
                ): string => {
                  if (!colKey) {
                    return `\\LR{\\scriptsize\\CC{${it.id}:${colPos}}}\\ifcsname cc@\\CCPrefix ${it.id}:${colPos}:s\\endcsname\\\\{\\scriptsize\\textcolor{navy}{\\textbf{\\CC{${it.id}:${colPos}:s}}}}\\fi`;
                  }
                  if (mergeDown) {
                    return ' ';
                  }
                  const targetCls = colPos === 'A' ? clsA : clsB;
                  let runLen = 1;
                  for (let p = itemIdx - 1; p >= 0; p--) {
                    if (getClassTexKey(secItems[p], targetCls) !== colKey) break;
                    runLen++;
                  }
                  const singleContent = `\\LR{\\scriptsize\\CC{${it.id}:${colPos}}}\\ifcsname cc@\\CCPrefix ${it.id}:${colPos}:s\\endcsname\\\\{\\scriptsize\\textcolor{navy}{\\textbf{\\CC{${it.id}:${colPos}:s}}}}\\fi`;
                  if (runLen <= 1) return singleContent;
                  return `\\multirow{-${runLen}}{*}{\\makecell[c]{\\LR{\\scriptsize\\CC{${it.id}:${colPos}}}\\\\{\\scriptsize\\textcolor{navy}{\\textbf{\\CC{${it.id}:${colPos}:s}}}}}}`;
                };

                const hasMergeOnSep = mergeDownA || mergeDownB;
                if (!hasMergeOnSep && secItems.every((_, j) => {
                  const ka = getClassTexKey(secItems[j], clsA);
                  const nka = j < secItems.length - 1 ? getClassTexKey(secItems[j + 1], clsA) : null;
                  const kb = getClassTexKey(secItems[j], clsB);
                  const nkb = j < secItems.length - 1 ? getClassTexKey(secItems[j + 1], clsB) : null;
                  return !(ka && nka === ka) && !(kb && nkb === kb);
                })) {
                  return isSingleClass
                    ? `\t\\LigneCoursUn{${it.id}}{${tx(it.badge)}}{${texifyMath(it.ar)}}{${texifyMath(it.fr)}}`
                    : `\t\\LigneCours{${it.id}}{${tx(it.badge)}}{${texifyMath(it.ar)}}{${texifyMath(it.fr)}}`;
                }

                const chkBox = isSingleClass
                  ? `\\ifcsname cc@\\CCPrefix ${it.id}:A\\endcsname\\chkok\\else\\chk\\fi`
                  : `\\ifcsname cc@\\CCPrefix ${it.id}:A\\endcsname\\chkok\\else\\ifcsname cc@\\CCPrefix ${it.id}:B\\endcsname\\chkok\\else\\chk\\fi\\fi`;
                const notesCell = `\\ifcsname cc@\\CCPrefix ${it.id}:N\\endcsname{\\scriptsize\\csname cc@\\CCPrefix ${it.id}:N\\endcsname}\\else\\pointilles\\newline\\pointilles\\fi`;
                const colACell = formatDateCol(keyA, 'A', mergeDownA);
                const colBCell = !isSingleClass ? formatDateCol(keyB, 'B', mergeDownB) : '';

                const sepCmd = hasMergeOnSep
                  ? `${!cfg.isClassic ? '\\arrayrulecolor{linegray}' : ''}\\cline{1-2}${!mergeDownA ? '\\cline{3-3}' : ''}${!isSingleClass && !mergeDownB ? '\\cline{4-4}' : ''}${!cfg.isClassic ? '\\arrayrulecolor{black}' : ''}`
                  : rowSep;
                const rowBreak = hasMergeOnSep ? '\\\\*' : '\\\\';

                return isSingleClass
                  ? `\t\\rowcolor{white}${chkBox}\\ \\badgeType{${tx(it.badge)}}\\ {\\small\\color{black} ${texifyMath(it.ar)}}\\newline\\hspace*{5mm}\\LR{\\footnotesize\\color{black!75}${texifyMath(it.fr)}} & ${notesCell} & ${colACell} ${rowBreak} ${sepCmd}`
                  : `\t\\rowcolor{white}${chkBox}\\ \\badgeType{${tx(it.badge)}}\\ {\\small\\color{black} ${texifyMath(it.ar)}}\\newline\\hspace*{5mm}\\LR{\\footnotesize\\color{black!75}${texifyMath(it.fr)}} & ${notesCell} & ${colACell} & ${colBCell} ${rowBreak} ${sepCmd}`;
              })
              .join('\n');
            return isSingleClass
              ? `\t\\SousTitreCoursUn{${texifyMath(s.ar)}}{${texifyMath(s.fr)}}\n${itemsTex}`
              : `\t\\SousTitreCours{${texifyMath(s.ar)}}{${texifyMath(s.fr)}}\n${itemsTex}`;
          })
          .join('\n');

        const capsBlock =
          cfg.includeEditorialPolish && ch.capacities.length > 0
            ? (() => {
                const capItems = ch.capacities
                  .map((cap) => `\t\\item ${texifyMath(cap)}`)
                  .join('\n');
                const inner =
                  ch.capacities.length >= 3
                    ? `\\begin{multicols}{2}\n\\begin{itemize}[leftmargin=*, nosep, topsep=1pt, label={\\color{gold}\\tiny$\\blacksquare$}]\n${capItems}\n\\end{itemize}\n\\end{multicols}`
                    : `\\begin{itemize}[leftmargin=*, nosep, topsep=1pt, label={\\color{gold}\\tiny$\\blacksquare$}]\n${capItems}\n\\end{itemize}`;
                return `\\BandeauCapacites{\n${inner}\n}\n`;
              })()
            : '';

        const totalRow = isSingleClass
          ? `\t\\LigneTotalLeconUn{${ch.id}}`
          : `\t\\LigneTotalLecon{${ch.id}}`;

        return `${dividerTex}\\SetOnglet{2}{الدروس}
\\BandeauLecon{${ch.n}}{${texifyMath(ch.ar)}}{${texifyMath(ch.fr)}}{${ch.w.replace(/[–—]/g, '--')}}{${hoursAR(ch.h)}}{${semAR}}
${capsBlock}${isSingleClass ? `\\DebutTableauLeconUn{${ch.n}}` : `\\DebutTableauLecon{${ch.n}}`}
${secs}
${freeTex}
${totalRow}
${isSingleClass ? '\\FinTableauLeconUn' : '\\FinTableauLecon'}`;
      }

      const ev = lv.evals.find((e) => e.id === ref);
      if (!ev) return '';
      const firstMeta = getSharedEvalMeta(state, ev.id);
      const paper = firstMeta.subjectPaper;
      const evLabelAR = `موضوع ${ev.type === 'DS' ? 'الفرض المحروس' : 'الفرض المنزلي'} ${ev.n} (${ev.id})`;

      const attachedTexNote =
        paper && paper.includeInPrint !== false && paper.textContent?.trim()
          ? `\n\\BandeauSection{نص ${evLabelAR}}{Énoncé -- ${ev.id}}\n\\begin{tcolorbox}[enhanced, breakable, colback=white, colframe=navy!60, arc=1.5mm, borderline east={2.5pt}{0pt}{gold}]\n${texifyMath(paper.textContent)}\n\\end{tcolorbox}\n${ev.type === 'DM' ? '\\newpage' : '\\vfill\\BlocSignatures\\newpage'}`
          : '';

      const imagePaths = secOpts.examPageImagePaths?.[ev.id] || [];
      const attachedImagesTex =
        cfg.enablePdfAttachments && paper && paper.includeInPrint !== false && imagePaths.length > 0
          ? '\n' +
            imagePaths
              .map(
                (relPath, idx) =>
                  `\\InsererImageSujet{${relPath}}{${evLabelAR} -- ص ${idx + 1}}`
              )
              .join('\n')
          : '';

      const pdfRelPath =
        paper && paper.fileName
          ? secOpts.examAssetsPrefix
            ? `${secOpts.examAssetsPrefix}/${safeTexFilename(paper.fileName)}`
            : safeTexFilename(paper.fileName)
          : '';
      const attachedPdfHint =
        cfg.enablePdfAttachments &&
        paper &&
        paper.includeInPrint !== false &&
        paper.kind === 'pdf' &&
        pdfRelPath &&
        imagePaths.length === 0
          ? `\n% إدراج تلقائي لملف PDF عند وضعه داخل مجلد المرفقات:\n\\InsererSujetPDF{${pdfRelPath}}{${evLabelAR}}`
          : '';

      if (ev.type === 'DM') {
        const hasDmInlineImg =
          cfg.enablePdfAttachments &&
          paper &&
          paper.includeInPrint !== false &&
          imagePaths.length > 0;
        const hasDmInlineTxt =
          !hasDmInlineImg &&
          Boolean(paper && paper.includeInPrint !== false && paper.textContent?.trim());

        const dmInlineBody = hasDmInlineImg
          ? `\\IfFileExists{${imagePaths[0]}}{\\begin{center}\\includegraphics[width=0.96\\textwidth, height=0.58\\textheight, keepaspectratio]{${imagePaths[0]}}\\end{center}}{}`
          : hasDmInlineTxt && paper?.textContent
            ? `\\begin{tcolorbox}[enhanced, breakable, colback=white, colframe=navy!60, arc=1.5mm, borderline east={2.5pt}{0pt}{gold}, title={\\bfseries\\scriptsize نص ${evLabelAR}}, coltitle=navy, colbacktitle=softbg]\n${texifyMath(paper.textContent)}\n\\end{tcolorbox}`
            : attachedPdfHint
              ? `\\begin{tcolorbox}[enhanced, colback=softbg, colframe=navy!50, arc=1.5mm, halign=center]{\\footnotesize\\textbf{\\textcolor{navy}{موضوع الفرض المنزلي (PDF) مضمَّن مباشرة في الصفحة الموالية :}} \\LR{\\texttt{${tx(paper?.fileName || '')}}}}\\end{tcolorbox}`
              : `\\begin{tcolorbox}[enhanced, colback=white, colframe=linegray, boxrule=0.6pt, borderline={0.6pt}{0pt}{linegray, dashed}, arc=1.5mm, height=13.5cm, valign=center, halign=center]{\\small\\color{black!55} يُلصق هنا نص موضوع الفرض المنزلي رقم ${ev.n}}\\end{tcolorbox}`;

        const extraDmImagesTex = hasDmInlineImg && imagePaths.length > 1
          ? '\n' +
            imagePaths
              .slice(1)
              .map(
                (relPath, extraIdx) =>
                  `\\InsererImageSujet{${relPath}}{${evLabelAR} -- ص ${extraIdx + 2}}`
              )
              .join('\n')
          : '';
        const extraDmTextTex = hasDmInlineImg ? attachedTexNote : '';

        return `${dividerTex}\\SetOnglet{3}{الفروض}
\\CarteDM{${ev.n}}{${wkOf(ev.g)}}{${wkOf(ev.c)}}{${texifyMath(ev.ch)}}{${dmInlineBody}}${extraDmTextTex}${extraDmImagesTex}${attachedPdfHint}`;
      }
      const compList = ev.comp || [];
      const comps = compList
        .map(([name, pct], cIdx) => {
          const pts = firstMeta.compPoints?.[name] ?? '';
          const exs = firstMeta.compExercises?.[name] ?? '';
          const isLast = cIdx === compList.length - 1;
          return `\t${zebraRow(cIdx)}${texifyMath(name)} & \\LR{\\textbf{${pct}\\%}} & ${pts ? `\\LR{\\num{${pts}}}` : ''} & ${tx(exs)} \\\\ ${isLast ? '' : rowSep}`;
        })
        .join('\n');
      return `${dividerTex}\\SetOnglet{3}{الفروض}
\\CarteDS{${ev.n}}{${wkOf(ev.g)}}{${wkOf(ev.c)}}{${texifyMath(ev.ch)}}{\n${comps}}${attachedTexNote}${attachedImagesTex}${attachedPdfHint}`;
    })
    .join('\n\n');

  const meetingsList = state.meetings.length
    ? state.meetings
    : [{ id: '1', date: '', type: 'المجلس التعليمي لمادة الرياضيات', agenda: '', decisions: '' }];
  const meetingsRows = meetingsList
    .map((m, i) => {
      const body = tx([m.agenda, m.decisions].filter(Boolean).join(' -- '));
      if (cfg.isTabularray) {
        return `\t${i + 1} & \\LR{\\scriptsize ${formatDateFR(m.date)}} & {\\scriptsize ${tx(m.type)}} & {\\scriptsize ${body}} & \\\\`;
      }
      return `\t${zebraRow(i)}${i + 1} & \\LR{\\scriptsize ${formatDateFR(m.date)}} & {\\scriptsize ${tx(m.type)}} & {\\scriptsize ${body}} & \\\\ ${i < meetingsList.length - 1 ? rowSep : botRule}`;
    })
    .join('\n');

  const absencesList = state.absences.length
    ? state.absences
    : [{ id: '1', type: '', from: '', to: '', days: '', reference: '' }];
  const absencesRows = absencesList
    .map((a, i) => {
      if (cfg.isTabularray) {
        return `\t${i + 1} & ${tx(a.type)} & \\LR{${formatDateFR(a.from)}} & \\LR{${formatDateFR(a.to)}} & ${a.days ? `\\LR{${tx(a.days)}}` : ''} & ${tx(a.reference)} \\\\`;
      }
      return `\t${zebraRow(i)}${i + 1} & ${tx(a.type)} & \\LR{${formatDateFR(a.from)}} & \\LR{${formatDateFR(a.to)}} & ${a.days ? `\\LR{${tx(a.days)}}` : ''} & ${tx(a.reference)} \\\\ ${i < absencesList.length - 1 ? rowSep : botRule}`;
    })
    .join('\n');

  // Official Norms Strip (Pedagogical Orientations + Note 142-08)
  const normsStripTex = cfg.includeEditorialPolish
    ? `\\begin{tcbraster}[raster columns=4, raster equal height=rows, raster column skip=2mm, raster row skip=2mm, raster every box/.style={enhanced, colback=softbg!65, colframe=navy!45, boxrule=0.5pt, arc=1.6mm, top=1.6mm, bottom=1.6mm, left=2mm, right=2mm, borderline east={2pt}{0pt}{navy}, halign=center}]
  \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\faAward\\ \\textbf{المعامل الرسمي}}}\\\\[0.6mm]{\\large\\bfseries\\textcolor{navy}{\\LR{${lv.coefficient ?? '—'}}}}\\end{tcolorbox}
  \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\faClock\\ \\textbf{الغلاف الأسبوعي}}}\\\\[0.6mm]{\\large\\bfseries\\textcolor{navy}{${lv.weeklyHours} س / أسبوع}}\\end{tcolorbox}
  \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\faClipboardCheck\\ \\textbf{الفروض المحروسة}}}\\\\[0.6mm]{\\small\\bfseries\\textcolor{navy}{${lv.dsCount ?? 3} فروض (${lv.dsDurationHours ?? 2}س)}}\\end{tcolorbox}
  \\begin{tcolorbox}{\\scriptsize\\textcolor{navy}{\\faGraduationCap\\ \\textbf{المذكرة 142-08}}}\\\\[0.6mm]{\\scriptsize\\bfseries\\textcolor{tealaccent}{100\\% فروض محروسة (معدل حسابي)}}\\end{tcolorbox}
\\end{tcbraster}\\vspace{2.5mm}`
    : '';

  // Bilan comparison chart (pgfplots)
  const bilanChartTex = cfg.includeCharts
    ? (() => {
        const chIds = curriculum.chapters.map((ch) => ch.id);
        const coordsOfficial = curriculum.chapters
          .map((ch, idx) => `(${idx + 1},${ch.h})`)
          .join(' ');
        const coordsA = curriculum.chapters
          .map((ch, idx) => `(${idx + 1},\\CCnum{B:${ch.id}:A:h})`)
          .join(' ');
        const coordsB = curriculum.chapters
          .map((ch, idx) => `(${idx + 1},\\CCnum{B:${ch.id}:B:h})`)
          .join(' ');
        const xticks = curriculum.chapters.map((_, idx) => idx + 1).join(',');
        const xticklabels = chIds.join(',');
        const plotB = !isSingleClass
          ? `\n\\addplot[fill=gold!85, draw=gold!90!black] coordinates {${coordsB}};`
          : '';
        const legendSpec = !isSingleClass
          ? '\\legend{Officiel, \\ClasseA, \\ClasseB}'
          : '\\legend{Officiel, \\ClasseA}';
        return `\\Needspace{7cm}
\\begin{tcolorbox}[enhanced, colback=white, colframe=navy!45, arc=1.8mm, top=2mm, bottom=2mm, left=2mm, right=2mm, title={\\faChartBar\\ \\textbf{\\footnotesize مقارنة الغلاف الزمني الرسمي بالمنجز الفعلي لكل درس (ساعات)}}, coltitle=white, colbacktitle=navy, after skip=3mm]
\\begin{LTR}\\centering
\\begin{tikzpicture}
\\begin{axis}[
  ybar,
  width=0.96\\textwidth,
  height=4.7cm,
  bar width=${curriculum.chapters.length > 10 ? '3.5pt' : '6pt'},
  ymin=0,
  ylabel={\\scriptsize Heures (h)},
  xtick={${xticks}},
  xticklabels={${xticklabels}},
  xticklabel style={font=\\tiny${curriculum.chapters.length > 10 ? ', rotate=35, anchor=east' : ''}},
  yticklabel style={font=\\tiny},
  ymajorgrids=true,
  grid style={dashed, linegray!60},
  legend style={at={(0.5,1.04)}, anchor=south, legend columns=${isSingleClass ? 2 : 3}, draw=none, font=\\scriptsize},
  enlarge x limits=0.06
]
\\addplot[fill=linegray!70, draw=navy!60] coordinates {${coordsOfficial}};
\\addplot[fill=navy!85, draw=navy] coordinates {${coordsA}};${plotB}
${legendSpec}
\\end{axis}
\\end{tikzpicture}
\\end{LTR}
\\end{tcolorbox}`;
      })()
    : '';

  const bilanChaptersTex = (() => {
    const chRows = curriculum.chapters
      .map((ch, idx) => {
        const cellA = cfg.includeCharts
          ? `\\ifcsname cc@\\CCPrefix B:${ch.id}:A:pct\\endcsname\\CC{B:${ch.id}:A}\\,\\BarreProgres{\\CCnum{B:${ch.id}:A:pct}}\\else\\CC{B:${ch.id}:A}\\fi`
          : `\\CC{B:${ch.id}:A}`;
        const cellB = cfg.includeCharts
          ? `\\ifcsname cc@\\CCPrefix B:${ch.id}:B:pct\\endcsname\\CC{B:${ch.id}:B}\\,\\BarreProgres{\\CCnum{B:${ch.id}:B:pct}}\\else\\CC{B:${ch.id}:B}\\fi`
          : `\\CC{B:${ch.id}:B}`;
        const clsCells = isSingleClass ? cellA : `${cellA} & ${cellB}`;
        if (cfg.isTabularray) {
          return `\t${texifyMath(ch.ar)} & \\LR{${ch.h}} & ${clsCells} \\\\`;
        }
        return `\t${zebraRow(idx)}${texifyMath(ch.ar)} & \\LR{${ch.h}} & ${clsCells} \\\\* ${rowSep}`;
      })
      .join('\n');

    if (cfg.isTabularray) {
      const colSpec = isSingleClass
        ? 'X[2.5,r] Q[c,2.4cm] Q[c,5.0cm]'
        : 'X[2.2,r] Q[c,2.0cm] Q[c,3.8cm] Q[c,3.8cm]';
      const headerCls = isSingleClass ? '\\LR{\\ClasseA}' : '\\LR{\\ClasseA} & \\LR{\\ClasseB}';
      const totCls = isSingleClass
        ? '\\CCor{B:tot:A}{\\dots}'
        : '\\CCor{B:tot:A}{\\dots} & \\CCor{B:tot:B}{\\dots}';
      return `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={${colSpec}}, rowhead=1, row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, row{Z}={bg=softbg, font=\\bfseries}, hlines={0.35pt, linegray}, hline{1,2,Y,Z}={1.0pt, navy}, rowsep=2.2pt, colsep=3.5pt}
الدرس & الغلاف الرسمي (س) & ${headerCls} \\\\
${chRows}
المجموع / نسبة الإنجاز & \\LR{${curriculum.totalResourceHours}} & ${totCls} \\\\
\\end{longtblr}\\vspace{3mm}`;
    }

    if (isSingleClass) {
      return `\\begin{longtable}{${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-7.5cm-6\\tabcolsep-2.2pt\\relax}${vSep}>{\\centering\\arraybackslash}p{2.5cm}${vSep}>{\\centering\\arraybackslash}p{5.0cm}${vSep}}${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize الدرس}} & \\textcolor{white}{\\textbf{\\scriptsize الغلاف الرسمي}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseA}}} \\\\* ${midRule}
\\endfirsthead
${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize تابع حصيلة الدروس}} & \\textcolor{white}{\\textbf{\\scriptsize الغلاف الرسمي}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseA}}} \\\\* ${midRule}
\\endhead
${chRows}
\\rowcolor{softbg}\\textbf{المجموع / نسبة الإنجاز} & \\textbf{\\LR{${curriculum.totalResourceHours}}} & \\textbf{\\CCor{B:tot:A}{\\dots}} \\\\ ${botRule}
\\end{longtable}\\vspace{3mm}`;
    }

    return `\\begin{longtable}{${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-10.2cm-8\\tabcolsep-2.5pt\\relax}${vSep}>{\\centering\\arraybackslash}p{2.2cm}${vSep}>{\\centering\\arraybackslash}p{4.0cm}${vSep}>{\\centering\\arraybackslash}p{4.0cm}${vSep}}${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize الدرس}} & \\textcolor{white}{\\textbf{\\scriptsize الغلاف الرسمي}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseA}}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseB}}} \\\\* ${midRule}
\\endfirsthead
${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize تابع حصيلة الدروس}} & \\textcolor{white}{\\textbf{\\scriptsize الغلاف الرسمي}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseA}}} & \\textcolor{white}{\\LR{\\textbf{\\scriptsize\\ClasseB}}} \\\\* ${midRule}
\\endhead
${chRows}
\\rowcolor{softbg}\\textbf{المجموع / نسبة الإنجاز} & \\textbf{\\LR{${curriculum.totalResourceHours}}} & \\textbf{\\CCor{B:tot:A}{\\dots}} & \\textbf{\\CCor{B:tot:B}{\\dots}} \\\\ ${botRule}
\\end{longtable}\\vspace{3mm}`;
  })();

  const renderBilanEvalTables = () => {
    const renderOne = (ids: string[], ccPrefix: string, title?: string) => {
      if (!ids.length) return '';
      const count = ids.length;
      const heading = title
        ? `\\Needspace{4\\baselineskip}\\noindent\\textbf{\\footnotesize\\textcolor{navy}{${title}}}\\\\[1mm]\n`
        : '';
      if (cfg.isTabularray) {
        const evalCols = ids.map(() => 'X[c]').join(' ');
        const rowB = !isSingleClass
          ? `\n\\LR{\\textbf{\\ClasseB}} & ${ids.map((id) => `\\CC{${id}:B:moy}`).join(' & ')} & \\CC{${ccPrefix}:B:moy} \\\\`
          : '';
        return `${heading}\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,2.6cm] ${evalCols} Q[c,3.1cm]}, row{1}={bg=softbg, fg=navy, font=\\bfseries\\scriptsize}, column{Z}={bg=softbg!50, font=\\bfseries}, hlines={0.35pt, linegray}, hline{1,2,Z}={0.9pt, navy}, rowsep=2.2pt, colsep=3pt}
القسم & ${ids.map((id) => `\\LR{${id}}`).join(' & ')} & معدل المراقبة \\\\
\\LR{\\textbf{\\ClasseA}} & ${ids.map((id) => `\\CC{${id}:A:moy}`).join(' & ')} & \\CC{${ccPrefix}:A:moy} \\\\${rowB}
\\end{longtblr}\\vspace{3mm}`;
      }
      const rowB = !isSingleClass
        ? `${rowSep}\n\\rowcolor{rowalt}\\LR{\\textbf{\\scriptsize\\ClasseB}} & ${ids.map((id) => `\\CC{${id}:B:moy}`).join(' & ')} & \\textbf{\\CC{${ccPrefix}:B:moy}} \\\\ `
        : '';
      return `${heading}\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{2.6cm}${vSep}*{${count}}{>{\\centering\\arraybackslash}p{\\dimexpr(\\textwidth-6.3cm-${(count + 2) * 2}\\tabcolsep-${((count + 2) * 0.45).toFixed(1)}pt)/${count}\\relax}${vSep}}>{\\centering\\arraybackslash\\columncolor{softbg!45}}p{3.4cm}${vSep}}${topRule}
\\rowcolor{softbg}\\textbf{\\scriptsize\\color{navy} القسم} & ${ids.map((id) => `\\LR{\\textbf{\\scriptsize\\color{navy} ${id}}}`).join(' & ')} & \\textbf{\\scriptsize\\color{navy} معدل المراقبة} \\\\* ${midRule}
\\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & ${ids.map((id) => `\\CC{${id}:A:moy}`).join(' & ')} & \\textbf{\\CC{${ccPrefix}:A:moy}} \\\\${!isSingleClass ? '*' : ''} ${rowB}${botRule}
\\end{longtable}\\vspace{3mm}`;
    };

    if (lv.annual) {
      const s1Ids = lv.evals.filter((e) => (e.semester ?? 1) === 1).map((e) => e.id);
      const s2Ids = lv.evals.filter((e) => e.semester === 2).map((e) => e.id);
      return [
        renderOne(s1Ids, 'CC:S1', 'نتائج المراقبة المستمرة — الأسدس الأول (المذكرة 142-08) :'),
        renderOne(s2Ids, 'CC:S2', 'نتائج المراقبة المستمرة — الأسدس الثاني (المذكرة 142-08) :'),
      ]
        .filter(Boolean)
        .join('\n');
    }
    return renderOne(evalIds, 'CC', 'نتائج المراقبة المستمرة (المذكرة 142-08) :');
  };

  const includeProfile = secOpts.includeProfileSection ?? true;
  const includeAdmin = secOpts.includeAdminSection ?? true;
  const includeDivider = secOpts.includeLevelDivider ?? false;

  const levelDividerTex = includeDivider
    ? `\\PageSeparateur{${tx(lv.name)}}{${tx(lv.nameFR)}}{${secOpts.pairTag ? `الأقسام : \\LR{${tx(secOpts.pairTag)}} -- ` : ''}${semAR} (${lv.weeklyHours} س/أسبوع)}{${tx(lv.short)}}\n`
    : '';

  const classStructureRows = state.config.classes.map((cls, idx) => {
    const g = cls.g !== '' && cls.g !== undefined ? Number(cls.g) : null;
    const f = cls.f !== '' && cls.f !== undefined ? Number(cls.f) : null;
    const tot = g !== null || f !== null ? (g || 0) + (f || 0) : null;
    const slotDesc = [...cls.slots]
      .sort((a, b) => Number(a.d) - Number(b.d) || (a.h || '').localeCompare(b.h || ''))
      .map(
        (s) =>
          `${DAYS_AR[s.d]} \\LR{${s.h}} (${formatSessionDurationAR(Math.max(1, Number(s.dur) || 1))})`
      )
      .join(' ، ');
    if (cfg.isTabularray) {
      return `\t\\LR{\\textbf{${tx(cls.nom)}}} & ${g !== null ? `\\LR{${g}}` : ''} & ${f !== null ? `\\LR{${f}}` : ''} & ${tot !== null ? `\\LR{\\textbf{${tot}}}` : ''} & {\\scriptsize ${slotDesc || '—'}} \\\\`;
    }
    return `\t${zebraRow(idx)}\\LR{\\textbf{${tx(cls.nom)}}} & ${g !== null ? `\\LR{${g}}` : ''} & ${f !== null ? `\\LR{${f}}` : ''} & ${tot !== null ? `\\LR{\\textbf{${tot}}}` : ''} & {\\scriptsize ${slotDesc || '—'}} \\\\ ${idx < state.config.classes.length - 1 ? rowSep : botRule}`;
  });

  const classStructureTableTex = cfg.isTabularray
    ? `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,2.6cm] Q[c,1.6cm] Q[c,1.6cm] Q[c,1.9cm] X[r]}, rowhead=1, row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, hlines={0.35pt, linegray}, hline{1,2,Z}={1.0pt, navy}, rowsep=2pt, colsep=3.5pt}
القسم & ذكور & إناث & المجموع & الحصص الأسبوعية المقررة \\\\
${classStructureRows.join('\n')}
\\end{longtblr}\\vspace{2.5mm}`
    : `\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{2.6cm}${vSep}>{\\centering\\arraybackslash}p{1.6cm}${vSep}>{\\centering\\arraybackslash}p{1.6cm}${vSep}>{\\centering\\arraybackslash}p{1.9cm}${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-7.7cm-10\\tabcolsep-2.5pt\\relax}${vSep}}${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize القسم}} & \\textcolor{white}{\\textbf{\\scriptsize ذكور}} & \\textcolor{white}{\\textbf{\\scriptsize إناث}} & \\textcolor{white}{\\textbf{\\scriptsize المجموع}} & \\textcolor{white}{\\textbf{\\scriptsize الحصص الأسبوعية المقررة}} \\\\* ${midRule}
${classStructureRows.join('\n')}
\\end{longtable}\\vspace{2.5mm}`;

  const profileSectionTex = includeProfile
    ? `\\SetOnglet{0}{الافتتاحية}
\\BandeauSection{\\faFileAlt\\ البطاقة المهنية وبنية الأقسام وجدول الحصص}{Fiche Professionnelle \\& Emploi du Temps}
${normsStripTex}${
        cfg.isTabularray
          ? `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={X[r] X[r]}, row{even}={bg=rowalt}, hlines={0.35pt, linegray}, hline{1,Z}={1.0pt, navy}, rowsep=2.6pt, colsep=4pt}
\\textbf{\\textcolor{navy}{الإطار والدرجة :}} \\CCor{PROF:grade}{\\pointilles} & \\textbf{\\textcolor{navy}{الاسم الكامل :}} \\ProfAR \\\\
\\textbf{\\textcolor{navy}{رقم التأجير (PPR) :}} \\CCor{PROF:ppr}{\\pointilles} & \\textbf{\\textcolor{navy}{رقم ب.و.ت (CIN) :}} \\CCor{PROF:cin}{\\pointilles} \\\\
\\textbf{\\textcolor{navy}{مركز التكوين :}} \\CCor{PROF:centre}{\\pointilles} & \\textbf{\\textcolor{navy}{الهاتف :}} \\CCor{PROF:tel}{\\pointilles} \\\\
\\textbf{\\textcolor{navy}{تاريخ التعيين :}} \\CCor{PROF:nom}{\\pointilles} & \\textbf{\\textcolor{navy}{البريد الإلكتروني :}} \\CCor{PROF:mail}{\\pointilles} \\\\
\\end{longtblr}\\vspace{2.5mm}`
          : `\\renewcommand{\\arraystretch}{1.35}
\\begin{longtable}{${vSep}>{\\raggedleft\\arraybackslash}p{\\halfcolw}${vSep}>{\\raggedleft\\arraybackslash}p{\\halfcolw}${vSep}}${topRule}
\\rowcolor{white}\\textbf{\\textcolor{navy}{الإطار والدرجة :}} \\CCor{PROF:grade}{\\pointilles} & \\textbf{\\textcolor{navy}{الاسم الكامل :}} \\ProfAR\\\\* ${rowSep}
\\rowcolor{rowalt}\\textbf{\\textcolor{navy}{رقم التأجير (PPR) :}} \\CCor{PROF:ppr}{\\pointilles} & \\textbf{\\textcolor{navy}{رقم ب.و.ت (CIN) :}} \\CCor{PROF:cin}{\\pointilles}\\\\* ${rowSep}
\\rowcolor{white}\\textbf{\\textcolor{navy}{مركز التكوين :}} \\CCor{PROF:centre}{\\pointilles} & \\textbf{\\textcolor{navy}{الهاتف :}} \\CCor{PROF:tel}{\\pointilles}\\\\* ${rowSep}
\\rowcolor{rowalt}\\textbf{\\textcolor{navy}{تاريخ التعيين :}} \\CCor{PROF:nom}{\\pointilles} & \\textbf{\\textcolor{navy}{البريد الإلكتروني :}} \\CCor{PROF:mail}{\\pointilles}\\\\ ${botRule}
\\end{longtable}\\vspace{2.5mm}`
      }
\\noindent\\textbf{\\small\\textcolor{navy}{أولاً : البنية التربوية للأقسام المسندة (${state.config.classes.length} أقسام) :}}\\\\[1.2mm]
${classStructureTableTex}
\\noindent\\textbf{\\small\\textcolor{navy}{ثانياً : جدول الحصص الأسبوعي المعتمد :}}\\\\[1.2mm]
${
        cfg.isTabularray
          ? `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,1.65cm] *{8}{X[c]}}, rowhead=1, row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, column{1}={bg=softbg, fg=navy, font=\\bfseries\\footnotesize}, hlines={0.35pt, linegray}, hline{1,2,Z}={1.0pt, navy}, rowsep=2.2pt, colsep=2.5pt}
اليوم & ${cols.map((col) => `\\LR{\\scriptsize ${slotHeaderLabel(col)}}`).join(' & ')} \\\\
${['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  .map(
    (day, dIdx) =>
      `${day} & ${[1, 2, 3, 4, 5, 6, 7, 8].map((hIdx) => `\\LR{\\scriptsize\\CC{ET:${dIdx + 1}:${hIdx}}}`).join(' & ')} \\\\`
  )
  .join('\n')}
\\end{longtblr}`
          : `\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{1.8cm}${vSep}*{8}{>{\\centering\\arraybackslash}p{\\hourcolw}${vSep}}}${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\footnotesize اليوم}} & ${cols.map((col) => `\\textcolor{white}{\\LR{\\scriptsize\\textbf{${slotHeaderLabel(col)}}}}`).join(' & ')} \\\\* ${midRule}
${['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  .map(
    (day, dIdx) =>
      `${zebraRow(dIdx)}\\cellcolor{softbg}\\textbf{\\footnotesize\\color{navy} ${day}} & ${[1, 2, 3, 4, 5, 6, 7, 8].map((hIdx) => `\\LR{\\scriptsize\\CC{ET:${dIdx + 1}:${hIdx}}}`).join(' & ')} \\\\ ${dIdx < 5 ? rowSep : botRule}`
  )
  .join('\n')}
\\end{longtable}`
      }
\\vfill\\BlocSignatures\\newpage
`
    : '';

  const adminSectionTex = includeAdmin
    ? `\\NouvelleSectionRecto
\\SetOnglet{5}{السجلات}
\\BandeauSection{\\faUsers\\ سجل الاجتماعات واللقاءات التربوية والرخص}{Registre des réunions \\& absences}
\\noindent\\textbf{\\small\\textcolor{navy}{أولاً : سجل الاجتماعات والمجالس التربوية :}}\\\\[1.2mm]
${
  cfg.isTabularray
    ? `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,0.8cm] Q[c,2.3cm] Q[r,3.8cm] X[r] Q[c,2.6cm]}, rowhead=1, row{1}={bg=navy, fg=white, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, hlines={0.35pt, linegray}, hline{1,2,Z}={1.0pt, navy}, rowsep=2.5pt, colsep=3.5pt}
ر.ت & التاريخ & نوع اللقاء & جدول الأعمال والقرارات & الإمضاء \\\\
${meetingsRows}
\\end{longtblr}\\vspace{4mm}`
    : `\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{0.8cm}${vSep}>{\\centering\\arraybackslash}p{2.4cm}${vSep}>{\\raggedleft\\arraybackslash}p{4cm}${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-10cm-10\\tabcolsep-2.4pt\\relax}${vSep}>{\\centering\\arraybackslash}p{2.8cm}${vSep}}${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\scriptsize ر.ت}} & \\textcolor{white}{\\textbf{\\scriptsize التاريخ}} & \\textcolor{white}{\\textbf{\\scriptsize نوع اللقاء}} & \\textcolor{white}{\\textbf{\\scriptsize جدول الأعمال والقرارات}} & \\textcolor{white}{\\textbf{\\scriptsize الإمضاء}} \\\\* ${midRule}
${meetingsRows}
\\end{longtable}\\vspace{4mm}`
}
\\Needspace{5\\baselineskip}\\noindent\\textbf{\\small\\textcolor{navy}{ثانياً : سجل الرخص والتغيبات الإدارية المبررة :}}\\\\[1.2mm]
${
  cfg.isTabularray
    ? `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,0.8cm] Q[c,3.3cm] Q[c,2.4cm] Q[c,2.4cm] Q[c,1.5cm] X[r]}, rowhead=1, row{1}={bg=softbg, fg=navy, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, hlines={0.35pt, linegray}, hline{1,2,Z}={1.0pt, navy}, rowsep=2.5pt, colsep=3.5pt}
ر.ت & نوع الرخصة & من & إلى & الأيام & المرجع الإداري \\\\
${absencesRows}
\\end{longtblr}`
    : `\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{0.8cm}${vSep}>{\\centering\\arraybackslash}p{3.4cm}${vSep}>{\\centering\\arraybackslash}p{2.6cm}${vSep}>{\\centering\\arraybackslash}p{2.6cm}${vSep}>{\\centering\\arraybackslash}p{1.6cm}${vSep}>{\\raggedleft\\arraybackslash}p{\\dimexpr\\textwidth-11cm-12\\tabcolsep-2.8pt\\relax}${vSep}}${topRule}
\\rowcolor{softbg}\\textbf{\\scriptsize\\color{navy} ر.ت} & \\textbf{\\scriptsize\\color{navy} نوع الرخصة} & \\textbf{\\scriptsize\\color{navy} من} & \\textbf{\\scriptsize\\color{navy} إلى} & \\textbf{\\scriptsize\\color{navy} الأيام} & \\textbf{\\scriptsize\\color{navy} مرجع} \\\\* ${midRule}
${absencesRows}
\\end{longtable}`
}
\\vfill\\BlocSignatures\\newpage
`
    : '';

  const diagHeaderCols = isSingleClass
    ? '\\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseA}}}'
    : '\\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseA}}} & \\textcolor{white}{\\LR{\\scriptsize\\textbf{\\ClasseB}}}';
  const diagTableColSpec = isSingleClass
    ? `${vSep}p{\\lessonmainonew}${vSep}p{3.4cm}${vSep}>{\\centering\\arraybackslash}p{1.95cm}${vSep}`
    : `${vSep}p{\\lessonmainw}${vSep}p{3.4cm}${vSep}>{\\centering\\arraybackslash}p{1.95cm}${vSep}>{\\centering\\arraybackslash}p{1.95cm}${vSep}`;
  const diagTiersTableTex = cfg.isTabularray
    ? `\\begin{longtblr}[label=none,entry=none]{width=\\textwidth, colspec={Q[c,2.6cm] Q[c,2.5cm] Q[c,2.7cm] Q[c,2.5cm] X[c]}, rowhead=1, row{1}={bg=softbg, fg=navy, font=\\bfseries\\scriptsize}, row{even}={bg=rowalt}, hlines={0.35pt, linegray}, hline{1,2,Z}={0.9pt, navy}, rowsep=2pt, colsep=3.5pt}
القسم & فئة التحكم & في طور التحكم & فئة التعثر & مؤشر التحكم الأولي \\\\
\\LR{\\textbf{\\ClasseA}} & \\CCor{DIAG:A:m}{\\dots} & \\CCor{DIAG:A:d}{\\dots} & \\CCor{DIAG:A:s}{\\dots} & \\ifcsname cc@\\CCPrefix DIAG:A:mpct\\endcsname\\BarreProgres{\\CCnum{DIAG:A:mpct}}\\else\\dots\\fi \\\\${
        !isSingleClass
          ? `\n\\LR{\\textbf{\\ClasseB}} & \\CCor{DIAG:B:m}{\\dots} & \\CCor{DIAG:B:d}{\\dots} & \\CCor{DIAG:B:s}{\\dots} & \\ifcsname cc@\\CCPrefix DIAG:B:mpct\\endcsname\\BarreProgres{\\CCnum{DIAG:B:mpct}}\\else\\dots\\fi \\\\`
          : ''
      }
\\end{longtblr}`
    : `\\begin{longtable}{${vSep}>{\\centering\\arraybackslash}p{2.6cm}${vSep}*{3}{>{\\centering\\arraybackslash}p{2.6cm}${vSep}}>{\\centering\\arraybackslash}p{\\dimexpr\\textwidth-10.4cm-10\\tabcolsep-3pt\\relax}${vSep}}${topRule}
\\rowcolor{softbg}\\textbf{\\scriptsize\\color{navy} القسم} & \\textbf{\\scriptsize\\color{navy} فئة التحكم} & \\textbf{\\scriptsize\\color{navy} في طور التحكم} & \\textbf{\\scriptsize\\color{navy} فئة التعثر} & \\textbf{\\scriptsize\\color{navy} مؤشر التحكم الأولي} \\\\* ${midRule}
\\rowcolor{white}\\LR{\\textbf{\\scriptsize\\ClasseA}} & \\CCor{DIAG:A:m}{\\dots} & \\CCor{DIAG:A:d}{\\dots} & \\CCor{DIAG:A:s}{\\dots} & \\ifcsname cc@\\CCPrefix DIAG:A:mpct\\endcsname\\BarreProgres{\\CCnum{DIAG:A:mpct}}\\else\\dots\\fi \\\\${
        !isSingleClass
          ? `* ${rowSep}\n\\rowcolor{rowalt}\\LR{\\textbf{\\scriptsize\\ClasseB}} & \\CCor{DIAG:B:m}{\\dots} & \\CCor{DIAG:B:d}{\\dots} & \\CCor{DIAG:B:s}{\\dots} & \\ifcsname cc@\\CCPrefix DIAG:B:mpct\\endcsname\\BarreProgres{\\CCnum{DIAG:B:mpct}}\\else\\dots\\fi \\\\ `
          : ' '
      }${botRule}
\\end{longtable}`;

  return `${levelDividerTex}${profileSectionTex}${picked.map((cls) => nominalStudentTable(cls.id, cls.nom)).join('\n')}\\SetOnglet{0}{التوزيع}
\\BandeauSection{\\faCalendarCheck\\ التوزيع الدوري الأسبوعي الرسمي والعطل (${semAR})}{Répartition hebdomadaire (${semShort})}
${!includeProfile ? normsStripTex : ''}${pacingTablesTex}
${holidaysTableTex}
\\vfill\\BlocSignatures\\newpage

\\SetOnglet{1}{التشخيص}
\\BandeauSection{\\faTasks\\ بطاقة التقويم التشخيصي والدعم الوقائي}{Évaluation Diagnostique \\& Remédiation}
\\setcounter{itemno}{0}\\gdef\\curlesson{D}
\\begin{longtable}{${diagTableColSpec}}${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\footnotesize المحاور والمكتسبات القبلية}} & \\textcolor{white}{\\textbf{\\footnotesize أنشطة الدعم والملاحظات}} & ${diagHeaderCols} \\\\* ${midRule}
\\endfirsthead
${topRule}
\\rowcolor{navy}\\textcolor{white}{\\textbf{\\footnotesize تابع التقويم التشخيصي}} & \\textcolor{white}{\\textbf{\\footnotesize أنشطة الدعم والملاحظات}} & ${diagHeaderCols} \\\\* ${midRule}
\\endhead
${diagRows}
${isSingleClass ? '\\LigneLibreUn' : '\\LigneLibre'}{ملاحظات وتعديلات عامة حول التقويم التشخيصي}
\\end{longtable}\\vspace{2.5mm}
\\Needspace{4\\baselineskip}\\noindent\\textbf{\\scriptsize\\textcolor{navy}{تفييء المتعلمين حسب نتائج الرائز التشخيصي :}}\\\\[1mm]
${diagTiersTableTex}\\vspace{2mm}
\\begin{tcolorbox}[enhanced, breakable, colback=softbg, colframe=navy!50, arc=1.5mm, borderline east={2.2pt}{0pt}{gold}]\\textbf{\\footnotesize\\textcolor{navy}{تفييء المتعلمين وخطة التدخل والدعم الوقائي :}} \\CCor{DIAG:plan}{\\pointilles}\\end{tcolorbox}
\\vfill\\BlocSignatures\\newpage

${lessonsAndEvals}

${
  lv.annual
    ? `\\PageSeparateur{لوائح التلاميذ والمراقبة المستمرة}{Listes des Élèves \\& Contrôle Continu}{تتبع نقط الفروض المحروسة والمنزلية والأنشطة المندمجة -- ${tx(lv.name)}}{CC}\n`
    : '\\NouvelleSectionRecto\n'
}${(lv.annual ? ([1, 2] as const) : ([null] as const))
  .flatMap((period) => picked.map((cls) => studentTable(cls.id, cls.nom, period)))
  .join('\n')}

${adminSectionTex}\\SetOnglet{6}{الحصيلة}
\\BandeauSection{\\faChartBar\\ حصيلة ${lv.annual ? 'السنة الدراسية' : semAR} -- ${tx(lv.short)}}{Bilan ${lv.annual ? "de l'année" : `du ${semFR}`} -- ${tx(lv.short)}}
${bilanChaptersTex}
${bilanChartTex}
${renderBilanEvalTables()}
\\begin{tcolorbox}[enhanced, breakable, colback=softbg, colframe=navy!50, arc=1.5mm, borderline east={2.2pt}{0pt}{gold}]\\textbf{\\footnotesize\\textcolor{navy}{خلاصة الحصيلة والتعديلات البيداغوجية المقترحة :}} \\CCor{BILAN:summary}{\\pointilles}\\end{tcolorbox}
\\vfill\\BlocSignatures\\newpage`;
}

/**
 * Generates a complete, standalone XeLaTeX template (.tex) tailored dynamically
 * to ANY level and semester/annual track, with advanced LaTeX packages
 * aligned with the Moroccan Pedagogical Orientations and Ministerial Note 142-08.
 */
export function buildTexTemplate(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  selectedClassIds?: string[],
  inlineData?: boolean,
  layoutOptions: TexExportLayoutOptions = {}
): string {
  const lv = curriculum.level;
  const semFR = levelPeriodLabel(lv, 'fr');
  const picked =
    selectedClassIds && selectedClassIds.length > 0
      ? state.config.classes.filter((k) => selectedClassIds.includes(k.id)).slice(0, 2)
      : state.config.classes.slice(0, 2);

  const preamble = buildTexPreamble(state, curriculum, layoutOptions, {
    asStyPackage: false,
    defaultClassA: picked[0]?.nom || lv.defaultClasses[0],
    defaultClassB: picked[1]?.nom || lv.defaultClasses[1] || ' ',
  });

  const dataBlock = inlineData
    ? buildTexData(state, curriculum, selectedClassIds)
    : '\\InputIfFileExists{donnees_cahier.tex}{}{}';

  const coverAndToc = buildTexCoverAndToc(
    {
      semFR,
      coverAR: lv.cover,
      coverFR: lv.coverFR,
      classesSummaryLatex:
        picked.length <= 1
          ? '\\LR{\\textbf{\\large \\textcolor{tealaccent}{\\ClasseA}}}'
          : '\\LR{\\textbf{\\large \\textcolor{tealaccent}{\\ClasseA} -- \\textcolor{tealaccent}{\\ClasseB}}}',
      normsSummaryLatex: `المعامل \\LR{\\textbf{${lv.coefficient ?? '—'}}} \\quad|\\quad ${lv.weeklyHours} س/أسبوع \\quad|\\quad ${lv.dsCount ?? 3} فروض محروسة (${lv.dsDurationHours ?? 2}س)`,
    },
    layoutOptions
  );

  const sections = buildTexBundleSections(state, curriculum, selectedClassIds, layoutOptions, {
    includeProfileSection: true,
    includeAdminSection: true,
    includeLevelDivider: false,
  });

  return `${preamble}

${dataBlock}

\\begin{document}
${coverAndToc}
${sections}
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
