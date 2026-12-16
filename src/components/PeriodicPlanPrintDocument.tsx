import React from 'react';
import { getEventName, levelPeriodLabel, type BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import {
  formatDateFR,
  formatHoursLabel,
  sortHolidaysByDate,
  suggestedEvalDate,
  weekRangeLabel,
} from '../utils/schedule';
import {
  DEFAULT_PRINT_OPTIONS,
  getPrintRootClasses,
  resolveInstitutionLogo,
  type PrintOptions,
  type PrintOrientation,
  type PrintPageFrame,
  type PrintTableStyle,
} from './PrintDocument';

export type PeriodicPlanSemesterScope = 'all' | 's1' | 's2';

export interface PeriodicPlanPrintPayload {
  semesterScope: PeriodicPlanSemesterScope;
  langMode: LangMode;
  orientation: PrintOrientation;
  tableStyle: PrintTableStyle;
  pageFrame: PrintPageFrame;
  showOfficialHeader: boolean;
  showClassDates: boolean;
  selectedClassIds: string[];
  showChapterSummary: boolean;
  showEvalCalendar: boolean;
  showHolidays: boolean;
  splitSemestersOnPrint: boolean;
  teacherNote: string;
}

interface PeriodicPlanPrintDocumentProps {
  payload: PeriodicPlanPrintPayload;
  state: SemesterState;
  curriculum: BuiltCurriculum;
  printOptions?: PrintOptions;
  previewZoom?: 75 | 90 | 100;
  isPreview?: boolean;
}

interface PacingSlice {
  key: string;
  startIdx: number;
  weeks: Array<Array<[string, number]>>;
  labelAR: string;
  labelFR: string;
}

export function buildPeriodicPlanSlices(
  curriculum: BuiltCurriculum,
  semesterScope: PeriodicPlanSemesterScope
): { hasSplitSemesters: boolean; slices: PacingSlice[] } {
  const lv = curriculum.level;
  const hasSplitSemesters =
    Boolean(lv.annual) &&
    typeof lv.s2StartWeek === 'number' &&
    lv.s2StartWeek > 1 &&
    lv.s2StartWeek <= lv.weeks.length;

  if (!hasSplitSemesters) {
    const periodAR = levelPeriodLabel(lv);
    const periodFR = lv.annual ? 'Année scolaire' : `Semestre ${lv.semester}`;
    return {
      hasSplitSemesters: false,
      slices: [
        {
          key: 'full',
          startIdx: 0,
          weeks: lv.weeks,
          labelAR: periodAR,
          labelFR: periodFR,
        },
      ],
    };
  }

  const splitAt = lv.s2StartWeek! - 1;
  const s1Slice: PacingSlice = {
    key: 's1',
    startIdx: 0,
    weeks: lv.weeks.slice(0, splitAt),
    labelAR: 'الأسدس الأول',
    labelFR: 'Semestre 1',
  };
  const s2Slice: PacingSlice = {
    key: 's2',
    startIdx: splitAt,
    weeks: lv.weeks.slice(splitAt),
    labelAR: 'الأسدس الثاني',
    labelFR: 'Semestre 2',
  };

  if (semesterScope === 's1') return { hasSplitSemesters: true, slices: [s1Slice] };
  if (semesterScope === 's2') return { hasSplitSemesters: true, slices: [s2Slice] };
  return { hasSplitSemesters: true, slices: [s1Slice, s2Slice] };
}

export const PeriodicPlanPrintDocument: React.FC<PeriodicPlanPrintDocumentProps> = ({
  payload,
  state,
  curriculum,
  printOptions = DEFAULT_PRINT_OPTIONS,
  previewZoom = 90,
  isPreview = false,
}) => {
  const c = state.config;
  const lv = curriculum.level;
  const isBiof = payload.langMode === 'biof';
  const isBilingual = payload.langMode === 'bilingual';
  const isLandscape = payload.orientation === 'landscape';
  const logoSrc = resolveInstitutionLogo(c.customLogo);

  const effectiveFrame: PrintPageFrame = payload.pageFrame ?? printOptions.pageFrame ?? 'double';
  const hasFrame = effectiveFrame !== 'none';

  const effectiveOptions: PrintOptions = {
    ...printOptions,
    orientation: payload.orientation,
    tableStyle: payload.tableStyle ?? printOptions.tableStyle,
    pageFrame: effectiveFrame,
    bindingMode: 'standard',
  };
  const previewRootClasses = getPrintRootClasses(effectiveOptions);
  const zoomClass =
    previewZoom === 75 ? 'a4-zoom-75' : previewZoom === 90 ? 'a4-zoom-90' : 'a4-zoom-100';

  const { hasSplitSemesters, slices } = buildPeriodicPlanSlices(
    curriculum,
    payload.semesterScope
  );

  const displayedClasses = payload.showClassDates
    ? c.classes.filter((cls) => payload.selectedClassIds.includes(cls.id))
    : [];

  // Aggregate metrics across selected slices
  const selectedWeeksFlat = slices.flatMap((s) => s.weeks);
  const totalWeeksCount = selectedWeeksFlat.length;
  const selectedChapterIds = new Set<string>();
  const selectedEventKeys = new Set<string>();
  let totalLessonHours = 0;
  let totalReviewHours = 0;
  let totalEvalHours = 0;

  selectedWeeksFlat.forEach((wk) => {
    wk.forEach(([k, rawH]) => {
      const h = Number(rawH) || 0;
      if (k === 'RV') {
        totalReviewHours += h;
      } else if (k.startsWith('L')) {
        selectedChapterIds.add(k);
        totalLessonHours += h;
      } else {
        selectedEventKeys.add(k);
        totalEvalHours += h;
      }
    });
  });
  const totalScopeHours = totalLessonHours + totalReviewHours + totalEvalHours;

  const filteredChapters =
    payload.semesterScope === 'all' || !hasSplitSemesters
      ? curriculum.chapters
      : curriculum.chapters.filter((ch) => selectedChapterIds.has(ch.id));

  const chaptersTotalHours = filteredChapters.reduce((acc, ch) => acc + (Number(ch.h) || 0), 0);

  const filteredEvals =
    payload.semesterScope === 'all' || !hasSplitSemesters
      ? lv.evals
      : lv.evals.filter(
          (ev) =>
            selectedEventKeys.has(ev.g) ||
            selectedEventKeys.has(ev.c) ||
            (payload.semesterScope === 's1' ? ev.semester === 1 : ev.semester === 2)
        );

  const findWeekNumberForKey = (evKey: string): number | null => {
    const idx = lv.weeks.findIndex((wk) => wk.some(([k]) => k === evKey));
    return idx >= 0 ? idx + 1 : null;
  };

  const sortedHolidays = sortHolidaysByDate(c.holidays);

  const periodTitleAR =
    payload.semesterScope === 's1' && hasSplitSemesters
      ? 'الأسدس الأول'
      : payload.semesterScope === 's2' && hasSplitSemesters
        ? 'الأسدس الثاني'
        : levelPeriodLabel(lv);

  const periodTitleFR =
    payload.semesterScope === 's1' && hasSplitSemesters
      ? 'Semestre 1'
      : payload.semesterScope === 's2' && hasSplitSemesters
        ? 'Semestre 2'
        : lv.annual
          ? 'Année scolaire complète'
          : `Semestre ${lv.semester}`;

  const dsCountInScope = filteredEvals.filter((e) => e.type === 'DS').length;
  const dmCountInScope = filteredEvals.filter((e) => e.type === 'DM').length;

  const pageSize = isLandscape ? 'A4 landscape' : 'A4 portrait';
  const printMarginY =
    effectiveFrame === 'moroccan' ? '11mm' : hasFrame ? '10mm' : '7.5mm';
  const printSideInset =
    effectiveFrame === 'moroccan' ? '5.2mm' : hasFrame ? '4.5mm' : '3.5mm';

  const pageCss = `@page {
  size: ${pageSize};
  margin: 0mm 6.5mm 0mm 6.5mm;
}
@page book-standard {
  size: ${pageSize};
  margin: 0mm 6.5mm 0mm 6.5mm;
}
@page book-landscape-standard {
  size: ${pageSize};
  margin: 0mm 6.5mm 0mm 6.5mm;
}
@page book-rtl-single {
  size: ${pageSize};
  margin: 0mm 6.5mm 0mm 6.5mm;
}
@page book-landscape-rtl {
  size: ${pageSize};
  margin: 0mm 6.5mm 0mm 6.5mm;
}
#print-area {
  --print-margin-y: ${printMarginY};
  --print-side-inset: ${printSideInset};
}`;

  const renderLessonCellContent = (lessons: Array<[string, number]>) => {
    if (!lessons.length) {
      return <span className="text-slate-400">—</span>;
    }
    return (
      <div className="space-y-0.5">
        {lessons.map(([k, h], i) => {
          if (k === 'RV') {
            return (
              <div key={`${k}-${i}`} className="font-medium text-teal-900">
                {isBiof ? (
                  'Révision, soutien et consolidation'
                ) : (
                  <>
                    <span>مراجعة ودعم وتثبيت</span>
                    {isBilingual && (
                      <span className="ltr-inline text-[9px] text-slate-500 mr-1.5">
                        (Révision & soutien)
                      </span>
                    )}
                  </>
                )}
                {lessons.length > 1 && (
                  <span className="font-mono-num text-[9px] text-slate-500 mx-1">
                    ({formatHoursLabel(h)} {isBiof ? 'h' : 'س'})
                  </span>
                )}
              </div>
            );
          }
          const ch = curriculum.chapterMap[k];
          if (!ch) return null;
          return (
            <div key={`${k}-${i}`} className="leading-snug">
              {isBiof ? (
                <span>
                  <strong className="text-teal-950">Ch.{ch.n} :</strong> {ch.fr}
                </span>
              ) : (
                <>
                  <span>
                    <strong className="text-teal-950">د{ch.n}:</strong> {ch.ar}
                  </span>
                  {isBilingual && (
                    <span className="ltr-inline text-[9px] text-slate-600 mr-1.5">
                      — {ch.fr}
                    </span>
                  )}
                </>
              )}
              {lessons.length > 1 && (
                <span className="font-mono-num text-[9px] text-slate-500 mx-1">
                  ({formatHoursLabel(h)} {isBiof ? 'h' : 'س'})
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const docContent = (
    <div
      dir={isBiof ? 'ltr' : 'rtl'}
      className={`lesson-prep-doc ${
        isLandscape ? 'lesson-prep-landscape space-y-2.5' : 'lesson-prep-portrait space-y-3'
      } text-slate-900`}
    >
      {/* 1. Official Ministry & Institution Header */}
      {payload.showOfficialHeader && (
        <div
          dir="rtl"
          className="flex items-center justify-between border-b-2 border-teal-900 pb-2 gap-3 avoid-break"
        >
          <div className="text-right text-[9.5px] leading-snug">
            <div className="font-bold text-slate-900">المملكة المغربية</div>
            <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
            <div>
              {c.academie} · {c.direction}
            </div>
            <div className="font-bold text-teal-950">{c.lycee}</div>
          </div>

          <div className="text-center shrink-0">
            {logoSrc && (
              <img
                src={logoSrc}
                alt="شعار المؤسسة أو الأستاذ"
                referrerPolicy="no-referrer"
                className="w-11 h-11 object-contain mx-auto mb-0.5"
              />
            )}
            <div className="text-[9.5px] font-mono-num ltr-inline font-bold text-teal-900">
              {c.annee}
            </div>
          </div>

          <div className="text-left ltr-inline text-[9.5px] leading-snug">
            <div className="font-bold text-slate-900">Royaume du Maroc</div>
            <div>Ministère de l&apos;Éducation Nationale, du Préscolaire,</div>
            <div>de la Formation Professionnelle et de la Qualification</div>
            <div>{c.directionFR}</div>
            <div className="font-bold text-teal-950">{c.lyceeFR}</div>
          </div>
        </div>
      )}

      {/* 2. Official Periodic Distribution Banner */}
      <div className="bg-teal-900 text-white px-4 py-2 rounded-lg border-b-2 border-amber-500 flex flex-wrap items-center justify-between gap-2 print-exact avoid-break">
        <div>
          <div className="font-bold text-[13px] tracking-tight">
            {isBiof
              ? `Répartition Périodique Officielle — Mathématiques (${periodTitleFR})`
              : `التوزيع الدوري الرسمي لمادة الرياضيات — ${periodTitleAR}`}
          </div>
          <div className="text-[10px] text-teal-100 mt-0.5">
            {isBiof ? lv.nameFR : lv.name}
            {!isBiof && isBilingual && (
              <span className="ltr-inline text-teal-200 mr-2">· {lv.nameFR}</span>
            )}
          </div>
        </div>
        <div className={`text-[10px] tabular-nums ${isBiof ? 'text-right' : 'text-left'}`}>
          <div className="font-semibold text-amber-200">
            {isBiof
              ? `${totalWeeksCount} semaines · ${lv.weeklyHours} h/sem.`
              : `${totalWeeksCount} أسبوعاً · ${lv.weeklyHours} س أسبوعياً`}
          </div>
          <div className="text-teal-100">
            {lv.coefficient
              ? isBiof
                ? `Coeff. ${lv.coefficient} · Enveloppe : ${formatHoursLabel(totalScopeHours)} h`
                : `المعامل: ${lv.coefficient} · الغلاف الزمني: ${formatHoursLabel(totalScopeHours)} س`
              : isBiof
                ? `Enveloppe globale : ${formatHoursLabel(totalScopeHours)} h`
                : `الغلاف الزمني الإجمالي: ${formatHoursLabel(totalScopeHours)} س`}
          </div>
        </div>
      </div>

      {/* 3. Administrative & Pedagogical Identity Matrix */}
      <table className="print-grid-table lesson-prep-meta-table table-fixed w-full border-collapse text-[9.6px] avoid-break">
        <tbody>
          <tr>
            <th className="lesson-prep-label-cell bg-teal-50/75 w-[14%] print-exact">
              {isBiof ? 'Professeur' : 'الأستاذ(ة)'}
            </th>
            <td className="w-[36%] font-semibold">
              {isBiof ? c.profFR : c.prof}
              {!isBiof && isBilingual && c.profFR && (
                <span className="ltr-inline font-normal text-slate-600 mr-1.5">
                  ({c.profFR})
                </span>
              )}
            </td>
            <th className="lesson-prep-label-cell bg-teal-50/75 w-[15%] print-exact">
              {isBiof ? 'Classes' : 'الأقسام المسندة'}
            </th>
            <td className="w-[35%] ltr-inline font-mono-num">
              {(displayedClasses.length > 0 ? displayedClasses : c.classes)
                .map((k) => k.nom)
                .join(' · ') || '—'}
            </td>
          </tr>
          <tr>
            <th className="lesson-prep-label-cell bg-teal-50/75 print-exact">
              {isBiof ? 'Enveloppe' : 'تفصيل الغلاف'}
            </th>
            <td className="tabular-nums">
              {isBiof ? (
                <>
                  <strong>{formatHoursLabel(totalLessonHours)} h</strong> ressources
                  {totalReviewHours > 0 && <> + <strong>{formatHoursLabel(totalReviewHours)} h</strong> révision</>}
                  {' '}+ <strong>{formatHoursLabel(totalEvalHours)} h</strong> évaluation ={' '}
                  <strong>{formatHoursLabel(totalScopeHours)} h</strong>
                </>
              ) : (
                <>
                  <strong>{formatHoursLabel(totalLessonHours)} س</strong> إرساء الموارد
                  {totalReviewHours > 0 && <> + <strong>{formatHoursLabel(totalReviewHours)} س</strong> مراجعة ودعم</>}
                  {' '}+ <strong>{formatHoursLabel(totalEvalHours)} س</strong> تقويم ={' '}
                  <strong>{formatHoursLabel(totalScopeHours)} س</strong>
                </>
              )}
            </td>
            <th className="lesson-prep-label-cell bg-teal-50/75 print-exact">
              {isBiof ? 'Contrôle continu' : 'المراقبة المستمرة'}
            </th>
            <td className="tabular-nums">
              {isBiof
                ? `${dsCountInScope} DS (${lv.dsDurationHours ?? 2} h) · ${dmCountInScope} DM · Rentrée : ${formatDateFR(c.week1)}`
                : `${dsCountInScope} فروض محروسة (${lv.dsDurationHours ?? 2} س) · ${dmCountInScope} فروض منزلية · البداية: ${formatDateFR(c.week1)}`}
            </td>
          </tr>
        </tbody>
      </table>

      {/* 4. Main Weekly Periodic Distribution Table(s) */}
      {slices.map((slice, sliceIdx) => {
        const sliceLessonHours = slice.weeks.reduce(
          (acc, wk) =>
            acc +
            wk
              .filter(([k]) => k.startsWith('L') || k === 'RV')
              .reduce((a, [, h]) => a + (Number(h) || 0), 0),
          0
        );
        const sliceEvalHours = slice.weeks.reduce(
          (acc, wk) =>
            acc +
            wk
              .filter(([k]) => !k.startsWith('L') && k !== 'RV')
              .reduce((a, [, h]) => a + (Number(h) || 0), 0),
          0
        );
        const sliceTotalHours = sliceLessonHours + sliceEvalHours;
        const shouldBreakBefore =
          !isPreview && sliceIdx > 0 && payload.splitSemestersOnPrint;

        return (
          <div
            key={slice.key}
            className={`space-y-1.5 ${shouldBreakBefore ? 'print-page-break' : ''}`}
          >
            <div className="print-table-heading avoid-break bg-slate-100 border border-slate-300 px-3 py-1 flex items-center justify-between text-[10.5px] font-bold text-teal-950 print-exact">
              <span>
                {isBiof
                  ? `${slices.length > 1 ? `${sliceIdx + 1}. ` : ''}Répartition hebdomadaire — ${slice.labelFR}`
                  : `${slices.length > 1 ? `(${sliceIdx + 1}) ` : 'أولاً: '}الجدول الأسبوعي للتوزيع الدوري — ${slice.labelAR}`}
              </span>
              <span className="font-normal text-slate-700 tabular-nums text-[9.5px]">
                {isBiof
                  ? `${slice.weeks.length} sem. · ${formatHoursLabel(sliceLessonHours)} h cours + ${formatHoursLabel(sliceEvalHours)} h éval. = ${formatHoursLabel(sliceTotalHours)} h`
                  : `${slice.weeks.length} أسبوعاً · ${formatHoursLabel(sliceLessonHours)} س دروس + ${formatHoursLabel(sliceEvalHours)} س تقويم = ${formatHoursLabel(sliceTotalHours)} س`}
              </span>
            </div>

            <table className="print-grid-table w-full border-collapse text-[9.6px]">
              <thead>
                <tr className="bg-teal-900 text-white print-exact">
                  <th className="w-[6%] text-center whitespace-nowrap">
                    {isBiof ? 'Sem.' : 'الأسبوع'}
                  </th>
                  <th className={isBiof ? 'text-left' : 'text-right'}>
                    {isBiof ? 'Contenu et chapitres programmés' : 'المضمون الدراسي والمحاور المبرمجة'}
                  </th>
                  <th className="w-[9%] text-center whitespace-nowrap">
                    {isBiof ? 'Vol. H' : 'الغلاف'}
                  </th>
                  <th
                    className={`${
                      displayedClasses.length >= 3 ? 'w-[21%]' : 'w-[24%]'
                    } ${isBiof ? 'text-left' : 'text-right'}`}
                  >
                    {isBiof ? 'Évaluations & Remédiation' : 'محطات التقويم والدعم'}
                  </th>
                  {displayedClasses.map((cls) => (
                    <th
                      key={cls.id}
                      className="text-center ltr-inline font-mono-num whitespace-nowrap"
                    >
                      {cls.nom}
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
                  const wkLessonH = lessons.reduce((a, [, h]) => a + (Number(h) || 0), 0);
                  const wkEvalH = evals.reduce((a, [, h]) => a + (Number(h) || 0), 0);
                  const wkTotalH = wkLessonH + wkEvalH;

                  return (
                    <tr
                      key={wi}
                      className={`align-middle ${
                        hasDS ? 'bg-amber-50/45 print-exact' : ''
                      }`}
                    >
                      <td className="text-center font-mono-num font-bold text-teal-950 whitespace-nowrap">
                        {isBiof ? `S${wi + 1}` : `أ${wi + 1}`}
                      </td>
                      <td>{renderLessonCellContent(lessons)}</td>
                      <td className="text-center font-mono-num whitespace-nowrap tabular-nums">
                        {wkLessonH > 0 ? (
                          <span className="font-semibold text-slate-800">
                            {formatHoursLabel(wkLessonH)}
                            {isBiof ? ' h' : ' س'}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {wkEvalH > 0 && (
                          <div className="text-[8.5px] text-amber-800">
                            +{formatHoursLabel(wkEvalH)}
                            {isBiof ? ' h' : ' س'}
                          </div>
                        )}
                        {wkTotalH > 0 && wkLessonH > 0 && wkEvalH > 0 && (
                          <div className="text-[8px] text-slate-400">
                            ({formatHoursLabel(wkTotalH)}
                            {isBiof ? ' h' : ' س'})
                          </div>
                        )}
                      </td>
                      <td className={hasDS ? 'font-semibold text-amber-950' : 'text-slate-700'}>
                        {evals.length > 0 ? (
                          <div className="space-y-0.5">
                            {evals.map(([k, h], eIdx) => (
                              <div key={`${k}-${eIdx}`} className="leading-snug">
                                {getEventName(lv, k, isBiof ? 'fr' : 'ar')}
                                {h ? (
                                  <span className="font-mono-num text-[8.8px] text-slate-600 mx-1">
                                    ({formatHoursLabel(h)} {isBiof ? 'h' : 'س'})
                                  </span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      {displayedClasses.map((cls) => (
                        <td
                          key={cls.id}
                          className="text-center font-mono-num ltr-inline text-[8.8px] text-slate-700 whitespace-nowrap"
                        >
                          {weekRangeLabel(state, cls.id, wi + 1)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr className="print-total-row bg-teal-50/80 font-bold text-teal-950 print-exact">
                  <td className="text-center whitespace-nowrap">
                    {isBiof ? 'Total' : 'المجموع'}
                  </td>
                  <td>
                    {isBiof
                      ? `${slice.weeks.length} semaines effectives (${slice.labelFR})`
                      : `${slice.weeks.length} أسبوعاً فعلياً (${slice.labelAR})`}
                  </td>
                  <td className="text-center font-mono-num whitespace-nowrap tabular-nums">
                    {formatHoursLabel(sliceTotalHours)} {isBiof ? 'h' : 'س'}
                  </td>
                  <td className="tabular-nums">
                    {isBiof
                      ? `Cours : ${formatHoursLabel(sliceLessonHours)} h · Éval. : ${formatHoursLabel(sliceEvalHours)} h`
                      : `دروس ودعم: ${formatHoursLabel(sliceLessonHours)} س · تقويم: ${formatHoursLabel(sliceEvalHours)} س`}
                  </td>
                  {displayedClasses.map((cls) => (
                    <td key={cls.id} className="text-center text-slate-500">
                      —
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        );
      })}

      {/* 5. Official Chapters Time-Envelope Summary Table */}
      {payload.showChapterSummary && filteredChapters.length > 0 && (
        <div className="space-y-1.5">
          <div className="print-table-heading avoid-break bg-slate-100 border border-slate-300 px-3 py-1 flex items-center justify-between text-[10.5px] font-bold text-teal-950 print-exact">
            <span>
              {isBiof
                ? 'Enveloppe horaire officielle par chapitre'
                : 'ثانياً: الغلاف الزمني الرسمي للدروس والمحاور'}
            </span>
            <span className="font-normal text-slate-700 tabular-nums text-[9.5px]">
              {isBiof
                ? `${filteredChapters.length} chapitres · ${formatHoursLabel(chaptersTotalHours)} h`
                : `${filteredChapters.length} دروس · ${formatHoursLabel(chaptersTotalHours)} ساعة`}
            </span>
          </div>

          <table className="print-grid-table w-full border-collapse text-[9.4px]">
            <thead>
              <tr className="bg-teal-900 text-white print-exact">
                <th className="w-[7%] text-center whitespace-nowrap">
                  {isBiof ? 'N°' : 'ر.د'}
                </th>
                {!isBiof && (
                  <th className="text-right">عنوان الدرس</th>
                )}
                {(isBiof || isBilingual) && (
                  <th className="text-left ltr-inline">Intitulé du chapitre</th>
                )}
                <th className="w-[12%] text-center whitespace-nowrap">
                  {isBiof ? 'Heures' : 'الغلاف'}
                </th>
                <th className="w-[10%] text-center whitespace-nowrap">
                  {isBiof ? 'Part %' : 'النسبة'}
                </th>
                <th className="w-[14%] text-center whitespace-nowrap">
                  {isBiof ? 'Semaines' : 'الأسابيع'}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredChapters.map((ch) => {
                const share =
                  chaptersTotalHours > 0
                    ? Math.round((100 * (Number(ch.h) || 0)) / chaptersTotalHours)
                    : 0;
                return (
                  <tr key={ch.id}>
                    <td className="text-center font-mono-num font-bold text-teal-950">
                      {ch.n}
                    </td>
                    {!isBiof && <td className="font-medium text-slate-900">{ch.ar}</td>}
                    {(isBiof || isBilingual) && (
                      <td className="ltr-inline text-left text-slate-700">{ch.fr}</td>
                    )}
                    <td className="text-center font-mono-num font-semibold text-teal-900 whitespace-nowrap">
                      {formatHoursLabel(ch.h)} {isBiof ? 'h' : 'س'}
                    </td>
                    <td className="text-center font-mono-num text-slate-600 whitespace-nowrap">
                      {share}%
                    </td>
                    <td className="text-center font-mono-num text-slate-700 whitespace-nowrap">
                      {ch.w}
                    </td>
                  </tr>
                );
              })}
              <tr className="print-total-row bg-teal-50/80 font-bold text-teal-950 print-exact">
                <td className="text-center">—</td>
                {!isBiof && <td>مجموع الغلاف الزمني لإرساء الموارد</td>}
                {(isBiof || isBilingual) && (
                  <td className="ltr-inline text-left">
                    Total enveloppe des chapitres
                  </td>
                )}
                <td className="text-center font-mono-num whitespace-nowrap">
                  {formatHoursLabel(chaptersTotalHours)} {isBiof ? 'h' : 'س'}
                </td>
                <td className="text-center font-mono-num">100%</td>
                <td className="text-center font-mono-num">
                  {totalWeeksCount} {isBiof ? 'sem.' : 'أسبوعاً'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* 6. Continuous Assessment Calendar (DS & DM) */}
      {payload.showEvalCalendar && filteredEvals.length > 0 && (
        <div className="space-y-1.5">
          <div className="print-table-heading avoid-break bg-slate-100 border border-slate-300 px-3 py-1 flex items-center justify-between text-[10.5px] font-bold text-teal-950 print-exact">
            <span>
              {isBiof
                ? 'Calendrier prévisionnel du Contrôle Continu (DS & DM)'
                : 'ثالثاً: البرمجة الزمنية لمحطات المراقبة المستمرة (الفروض المحروسة والمنزلية)'}
            </span>
            <span className="font-normal text-slate-700 tabular-nums text-[9.5px]">
              {isBiof
                ? `${dsCountInScope} DS · ${dmCountInScope} DM`
                : `${dsCountInScope} فروض محروسة · ${dmCountInScope} فروض منزلية`}
            </span>
          </div>

          <table className="print-grid-table w-full border-collapse text-[9.3px]">
            <thead>
              <tr className="bg-teal-900 text-white print-exact">
                <th className="w-[10%] text-center whitespace-nowrap">
                  {isBiof ? 'Éval.' : 'الفرض'}
                </th>
                <th className={isBiof ? 'text-left' : 'text-right'}>
                  {isBiof ? 'Chapitres évalués' : 'الدروس والمحاور المستهدفة'}
                </th>
                <th className="w-[10%] text-center whitespace-nowrap">
                  {isBiof ? 'Durée' : 'المدة'}
                </th>
                <th className="w-[13%] text-center whitespace-nowrap">
                  {isBiof ? 'Sem. prévue' : 'الأسبوع المبرمج'}
                </th>
                {displayedClasses.slice(0, 4).map((cls) => (
                  <th
                    key={cls.id}
                    className="text-center ltr-inline font-mono-num whitespace-nowrap"
                  >
                    {cls.nom}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEvals.map((ev) => {
                const wkGive = findWeekNumberForKey(ev.g);
                const wkCorr = findWeekNumberForKey(ev.c);
                const dur = ev.durationHours ?? (ev.type === 'DS' ? lv.dsDurationHours ?? 2 : 1);
                return (
                  <tr
                    key={ev.id}
                    className={ev.type === 'DS' ? 'bg-amber-50/35 print-exact' : ''}
                  >
                    <td className="text-center font-mono-num font-bold text-teal-950 whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td>
                      {isBiof ? (
                        ev.chFR
                      ) : (
                        <>
                          <span>{ev.ch}</span>
                          {isBilingual && ev.chFR && (
                            <span className="ltr-inline text-[8.8px] text-slate-600 mr-1.5">
                              — {ev.chFR}
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="text-center font-mono-num whitespace-nowrap">
                      {ev.type === 'DS'
                        ? `${formatHoursLabel(dur)} ${isBiof ? 'h' : 'س'}`
                        : isBiof
                          ? `Corr. ${formatHoursLabel(dur)} h`
                          : `تصحيح ${formatHoursLabel(dur)} س`}
                    </td>
                    <td className="text-center font-mono-num whitespace-nowrap text-slate-700">
                      {wkGive ? (isBiof ? `S${wkGive}` : `أ${wkGive}`) : '—'}
                      {wkCorr && wkCorr !== wkGive
                        ? ` / ${isBiof ? `S${wkCorr}` : `أ${wkCorr}`}`
                        : ''}
                    </td>
                    {displayedClasses.slice(0, 4).map((cls) => {
                      const logged = state.ev[`${cls.id}|${ev.g}`]?.date;
                      const sug = suggestedEvalDate(state, curriculum, cls.id, ev.g);
                      const dt = logged || sug;
                      return (
                        <td
                          key={cls.id}
                          className="text-center font-mono-num ltr-inline text-[8.8px] whitespace-nowrap"
                        >
                          {dt ? formatDateFR(dt) : '—'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. Official School Holidays */}
      {payload.showHolidays && sortedHolidays.length > 0 && (
        <div className="space-y-1.5">
          <div className="print-table-heading avoid-break bg-slate-100 border border-slate-300 px-3 py-1 flex items-center justify-between text-[10.5px] font-bold text-teal-950 print-exact">
            <span>
              {isBiof
                ? 'Calendrier des vacances scolaires et jours fériés retenus'
                : 'رابعاً: لائحة العطل البينية والأعياد الرسمية المعتمدة في البرمجة'}
            </span>
            <span className="font-normal text-slate-700 tabular-nums text-[9.5px]">
              {sortedHolidays.length} {isBiof ? 'périodes' : 'محطة'}
            </span>
          </div>

          <table className="print-grid-table w-full border-collapse text-[9.2px]">
            <thead>
              <tr className="bg-teal-50 text-teal-950 print-exact">
                <th className="w-[7%] text-center whitespace-nowrap">
                  {isBiof ? 'N°' : 'ر.ت'}
                </th>
                <th className={isBiof ? 'text-left' : 'text-right'}>
                  {isBiof ? 'Vacances / Jour férié' : 'العطلة أو التوقف المعتمد'}
                </th>
                <th className="w-[30%] text-center whitespace-nowrap">
                  {isBiof ? 'Période' : 'الفترة الزمنية'}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedHolidays.map((h, hIdx) => (
                <tr key={`${h.from}-${hIdx}`}>
                  <td className="text-center font-mono-num">{hIdx + 1}</td>
                  <td>{h.label}</td>
                  <td className="text-center ltr-inline font-mono-num whitespace-nowrap">
                    {formatDateFR(h.from)}
                    {h.to && h.to !== h.from ? ` → ${formatDateFR(h.to)}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 8. Optional Teacher / Pedagogical Note */}
      {payload.teacherNote.trim() && (
        <div className="border border-slate-400 rounded p-2.5 bg-slate-50/70 text-[9.6px] print-exact avoid-break">
          <div className="font-bold text-teal-950 mb-0.5">
            {isBiof
              ? 'Observations et précisions pédagogiques :'
              : 'ملاحظات وتوجيهات بيداغوجية:'}
          </div>
          <div className="whitespace-pre-line leading-relaxed text-slate-800">
            {payload.teacherNote}
          </div>
        </div>
      )}

      {/* 9. Official Signatures & Inspection Visa Block */}
      <table className="print-sig-table table-fixed w-full border-collapse text-[9.8px] avoid-break">
        <thead>
          <tr className="bg-teal-50 text-teal-950 print-exact">
            <th className="py-1 px-2 w-1/3 text-center">
              {isBiof ? 'Signature du Professeur' : 'توقيع الأستاذ(ة)'}
            </th>
            <th className="py-1 px-2 w-1/3 text-center">
              {isBiof ? 'Visa de la Direction / Censeur' : 'تأشيرة السيد المدير / الناظر'}
            </th>
            <th className="py-1 px-2 w-1/3 text-center">
              {isBiof
                ? "Observations et visa de l'Inspecteur"
                : 'ملاحظات وتأشيرة السيد المفتش التربوي'}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td
              className={`${
                isLandscape ? 'h-24' : 'h-28'
              } align-bottom text-[8.8px] text-slate-500`}
            >
              {isBiof
                ? 'Date et signature : .......................'
                : 'التاريخ والتوقيع: ........................'}
            </td>
            <td
              className={`${
                isLandscape ? 'h-24' : 'h-28'
              } align-bottom text-[8.8px] text-slate-500`}
            >
              {isBiof
                ? 'Le : ............. Cachet et signature :'
                : 'بتاريخ: ............. الخاتم والتوقيع:'}
            </td>
            <td
              className={`${
                isLandscape ? 'h-24' : 'h-28'
              } align-bottom text-[8.8px] text-slate-500`}
            >
              {isBiof
                ? 'Date et visa : ............................'
                : 'التاريخ والتأشيرة: .......................'}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  if (isPreview) {
    return (
      <div className="a4-spread-scroll bg-slate-200/75 border border-slate-300 rounded-xl p-4 sm:p-6">
        <div className={`a4-preview-sheet ${previewRootClasses} ${zoomClass}`}>
          <div
            className="print-page"
            data-sheet-label={
              isLandscape
                ? `معاينة A4 أفقي (297 × 210 مم) — التوزيع الدوري (${periodTitleAR})`
                : `معاينة A4 عمودي (210 × 297 مم) — التوزيع الدوري (${periodTitleAR})`
            }
          >
            <div className="print-sheet-body">
              <div className="print-sheet-content">{docContent}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <style media="print">{pageCss}</style>
      {hasFrame && <div className="lesson-prep-print-frame print-exact" aria-hidden="true" />}
      <div className="lesson-prep-print-flow">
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
              <td>{docContent}</td>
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
      </div>
    </>
  );
};
