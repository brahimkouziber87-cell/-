import React from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type { LessonPrepSheetData, SemesterState } from '../types';
import { formatDateFR, formatHoursLabel } from '../utils/schedule';
import { MathText } from './MathText';
import {
  DEFAULT_PRINT_OPTIONS,
  getPrintRootClasses,
  resolveInstitutionLogo,
  type PrintOptions,
  type PrintOrientation,
  type PrintPageFrame,
  type PrintTableStyle,
} from './PrintDocument';

export interface LessonPrepPrintPayload {
  sheet: LessonPrepSheetData;
  orientation: PrintOrientation;
  tableStyle: PrintTableStyle;
  pageFrame: PrintPageFrame;
  showOfficialHeader: boolean;
}

interface LessonPrepPrintDocumentProps {
  sheet: LessonPrepSheetData;
  state: SemesterState;
  curriculum: BuiltCurriculum;
  orientation?: PrintOrientation;
  tableStyle?: PrintTableStyle;
  pageFrame?: PrintPageFrame;
  showOfficialHeader?: boolean;
  printOptions?: PrintOptions;
  previewZoom?: 75 | 90 | 100;
  isPreview?: boolean;
}

function formatTotalDuration(totalMins: number, isBiof: boolean): string {
  const h = totalMins / 60;
  if (isBiof) {
    return `${totalMins} min (${formatHoursLabel(h)} h)`;
  }
  return `${totalMins} د (${formatHoursLabel(h)} س)`;
}

export const LessonPrepPrintDocument: React.FC<LessonPrepPrintDocumentProps> = ({
  sheet,
  state,
  curriculum,
  orientation = 'landscape',
  tableStyle,
  pageFrame,
  showOfficialHeader = true,
  printOptions = DEFAULT_PRINT_OPTIONS,
  previewZoom = 90,
  isPreview = false,
}) => {
  const c = state.config;
  const lv = curriculum.level;
  const isLandscape = orientation === 'landscape';
  const isBiof = sheet.langVariant === 'biof';
  const totalMins = sheet.phases.reduce((acc, r) => acc + (Number(r.durationMin) || 0), 0);
  const logoSrc = resolveInstitutionLogo(c.customLogo);
  const classNamesList = c.classes.map((k) => k.nom).join(' · ') || '—';
  const effectiveFrame: PrintPageFrame = pageFrame ?? printOptions.pageFrame ?? 'double';
  const hasFrame = effectiveFrame !== 'none';

  const effectiveOptions: PrintOptions = {
    ...printOptions,
    orientation,
    tableStyle: tableStyle ?? printOptions.tableStyle,
    pageFrame: effectiveFrame,
    bindingMode: 'standard',
  };
  const previewRootClasses = getPrintRootClasses(effectiveOptions);
  const zoomClass =
    previewZoom === 75 ? 'a4-zoom-75' : previewZoom === 90 ? 'a4-zoom-90' : 'a4-zoom-100';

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

  const docContent = (
    <div
      dir={isBiof ? 'ltr' : 'rtl'}
      className={`lesson-prep-doc ${
        isLandscape ? 'lesson-prep-landscape space-y-2.5' : 'lesson-prep-portrait space-y-3'
      } text-slate-900`}
    >
      {/* 1. Official Ministry & Institution Header */}
      {showOfficialHeader && (
        <div
          dir="rtl"
          className="flex items-center justify-between border-b-2 border-teal-900 pb-2 gap-3 avoid-break"
        >
          <div className="text-right text-[9.5px] leading-snug">
            <div className="font-bold text-slate-900">المملكة المغربية</div>
            <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
            <div>
              {[c.academie, c.direction].filter(Boolean).join(' · ')}
            </div>
            <div className="font-bold text-teal-950">{c.lycee}</div>
          </div>

          <div className="text-center shrink-0">
            {logoSrc && (
              <img
                src={logoSrc}
                alt="شعار المؤسسة أو الأستاذ"
                referrerPolicy="no-referrer"
                className={`${isLandscape ? 'w-10 h-10' : 'w-12 h-12'} object-contain mx-auto mb-0.5`}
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

      {/* 2. Official Lesson Prep Sheet Title Banner */}
      <div className="bg-teal-900 text-white px-3.5 py-2 rounded-md border-b-2 border-amber-500 flex flex-wrap items-center justify-between gap-2 print-exact avoid-break">
        <div>
          <div className="font-bold text-[13px] leading-tight">
            {isBiof
              ? `Fiche Pédagogique N° ${sheet.sheetNumber} — Mathématiques`
              : `بطاقة إعداد درس نموذجية — جذاذة تربوية رقم ${sheet.sheetNumber}`}
          </div>
          <div className="text-[11px] text-teal-100 mt-0.5">
            {isBiof ? sheet.titleFR : sheet.titleAR}
          </div>
        </div>
        <div className={`${isBiof ? 'text-right' : 'ltr-inline text-left'} text-[10.5px]`}>
          <div className="font-semibold text-amber-200">
            {isBiof ? lv.nameFR : `Fiche Pédagogique · ${lv.short}`}
          </div>
          <div className="text-teal-100">
            {isBiof ? `${c.lyceeFR} · ${c.annee}` : sheet.titleFR}
          </div>
        </div>
      </div>

      {/* 3. Structured 4-Column Pedagogical Identity Matrix */}
      <table className="print-grid-table lesson-prep-meta-table w-full border-collapse text-[10px] avoid-break">
        <tbody>
          <tr>
            <th
              className={`lesson-prep-label-cell bg-teal-50/70 text-teal-950 font-bold ${isBiof ? 'text-left' : 'text-right'} w-[13%] whitespace-nowrap print-exact`}
            >
              {isBiof ? 'Professeur' : 'الأستاذ(ة)'}
            </th>
            <td className="w-[37%]">
              <span className="font-semibold">{isBiof ? c.profFR || c.prof : c.prof}</span>
              {!isBiof && c.profFR && (
                <span className="ltr-inline text-slate-600"> ({c.profFR})</span>
              )}
            </td>
            <th
              className={`lesson-prep-label-cell bg-teal-50/70 text-teal-950 font-bold ${isBiof ? 'text-left' : 'text-right'} w-[14%] whitespace-nowrap print-exact`}
            >
              {isBiof ? 'Niveau / Filière' : 'المادة والمستوى'}
            </th>
            <td className="w-[36%] font-semibold">
              {isBiof ? `Mathématiques — ${lv.nameFR}` : `الرياضيات — ${lv.name}`}
            </td>
          </tr>
          <tr>
            <th
              className={`lesson-prep-label-cell bg-teal-50/70 text-teal-950 font-bold ${isBiof ? 'text-left' : 'text-right'} whitespace-nowrap print-exact`}
            >
              {isBiof ? 'Classes' : 'الأقسام المعنية'}
            </th>
            <td className="ltr-inline font-semibold">{classNamesList}</td>
            <th
              className={`lesson-prep-label-cell bg-teal-50/70 text-teal-950 font-bold ${isBiof ? 'text-left' : 'text-right'} whitespace-nowrap print-exact`}
            >
              {isBiof ? 'Date & Enveloppe' : 'التاريخ والغلاف الزمني'}
            </th>
            <td className="tabular-nums">
              <span className="ltr-inline font-mono-num font-semibold">
                {formatDateFR(sheet.prepDate)}
              </span>
              {' · '}
              <span>{sheet.durationLabel}</span>
              {' · '}
              <span className="font-mono-num font-semibold text-teal-900">
                {formatTotalDuration(totalMins, isBiof)}
              </span>
            </td>
          </tr>
          <tr>
            <th
              className={`lesson-prep-label-cell bg-teal-50/70 text-teal-950 font-bold ${isBiof ? 'text-left' : 'text-right'} whitespace-nowrap print-exact`}
            >
              {isBiof ? 'Outils didactiques' : 'الوسائط الديداكتيكية'}
            </th>
            <td colSpan={3}>{sheet.tools}</td>
          </tr>
        </tbody>
      </table>

      {/* 4. Upgraded Pedagogical Framing Table (3 columns in Landscape, 2 columns in Portrait) */}
      {isLandscape ? (
        <table className="print-grid-table table-fixed w-full border-collapse text-[9.8px] avoid-break">
          <thead>
            <tr className="bg-teal-50 text-teal-950 print-exact">
              <th className={`w-[26%] ${isBiof ? 'text-left' : 'text-right'}`}>
                {isBiof ? 'Prérequis (Acquis antérieurs)' : 'المكتسبات القبلية (Prérequis)'}
              </th>
              <th className={`w-[39%] ${isBiof ? 'text-left' : 'text-right'}`}>
                {isBiof
                  ? 'Capacités attendues (Orientations officielles)'
                  : 'القدرات والكفايات المنتظرة (التوجيهات التربوية)'}
              </th>
              <th className={`w-[35%] ${isBiof ? 'text-left' : 'text-right'}`}>
                {isBiof
                  ? 'Prolongements & Orientations pédagogiques'
                  : 'الامتدادات والتوجيهات المنهجية'}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="align-top">
              <td className="whitespace-pre-line leading-snug">
                <MathText text={sheet.prerequisites} />
              </td>
              <td className="leading-snug">
                {sheet.capacities.length > 0 ? (
                  <ul className="list-disc list-inside space-y-0.5 m-0 p-0">
                    {sheet.capacities.map((cap, idx) => (
                      <li key={idx}>
                        <MathText text={cap} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div>
                    {isBiof
                      ? 'Maîtriser les notions fondamentales du chapitre et les mobiliser en résolution de problèmes.'
                      : 'استيعاب المفاهيم الأساسية للدرس وتوظيفها في حل مسائل.'}
                  </div>
                )}
              </td>
              <td className="space-y-1.5 leading-snug">
                <div className="whitespace-pre-line">
                  <strong className="text-teal-950">
                    {isBiof ? 'Prolongements : ' : 'الامتدادات: '}
                  </strong>
                  <MathText text={sheet.extensions} />
                </div>
                {sheet.orientations.trim() && (
                  <div className="pt-1 border-t border-slate-200 whitespace-pre-line">
                    <strong className="text-teal-950">
                      {isBiof ? 'Orientations : ' : 'التوجيهات التربوية: '}
                    </strong>
                    <MathText text={sheet.orientations} />
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      ) : (
        <table className="print-grid-table table-fixed w-full border-collapse text-[10px] avoid-break">
          <thead>
            <tr className="bg-teal-50 text-teal-950 print-exact">
              <th className={`w-1/2 ${isBiof ? 'text-left' : 'text-right'}`}>
                {isBiof
                  ? 'Prérequis & Prolongements'
                  : 'المكتسبات القبلية والامتدادات'}
              </th>
              <th className={`w-1/2 ${isBiof ? 'text-left' : 'text-right'}`}>
                {isBiof
                  ? 'Capacités attendues & Orientations'
                  : 'القدرات المنتظرة والتوجيهات التربوية'}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="align-top">
              <td className="space-y-1.5 leading-snug">
                <div className="whitespace-pre-line">
                  <strong className="text-teal-950">
                    {isBiof ? 'Prérequis : ' : 'المكتسبات القبلية: '}
                  </strong>
                  <MathText text={sheet.prerequisites} />
                </div>
                <div className="pt-1 border-t border-slate-200 whitespace-pre-line">
                  <strong className="text-teal-950">
                    {isBiof ? 'Prolongements : ' : 'الامتدادات: '}
                  </strong>
                  <MathText text={sheet.extensions} />
                </div>
              </td>
              <td className="space-y-1.5 leading-snug">
                {sheet.capacities.length > 0 && (
                  <ul className="list-disc list-inside space-y-0.5 m-0 p-0">
                    {sheet.capacities.map((cap, idx) => (
                      <li key={idx}>
                        <MathText text={cap} />
                      </li>
                    ))}
                  </ul>
                )}
                {sheet.orientations.trim() && (
                  <div className="pt-1 border-t border-slate-200 whitespace-pre-line">
                    <strong className="text-teal-950">
                      {isBiof ? 'Orientations : ' : 'التوجيهات: '}
                    </strong>
                    <MathText text={sheet.orientations} />
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      )}

      {/* 5. Upgraded Didactic Scenario Table (6 Columns in Landscape, 5 Columns in Portrait) */}
      <div>
        <div className="print-table-heading flex items-center justify-between gap-2 font-bold text-teal-950 text-[11px] mb-1">
          <span>
            {isBiof
              ? 'Scénario de gestion didactique et déroulement de la séance / du chapitre'
              : 'سيناريو التدبير الديداكتيكي وسيرورة الحصة / الدرس'}
          </span>
          <span className="text-[9.5px] font-normal text-slate-600 font-mono-num tabular-nums">
            {isBiof
              ? `${sheet.phases.length} étapes · Total : ${formatTotalDuration(totalMins, true)}`
              : `${sheet.phases.length} مقاطع · المجموع: ${formatTotalDuration(totalMins, false)}`}
          </span>
        </div>

        {isLandscape ? (
          <table className="lesson-prep-scenario-table table-fixed w-full border-collapse text-[9.8px]">
            <thead>
              <tr className="bg-teal-900 text-white print-exact">
                <th className={`w-[14%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Étape / Phase' : 'المقطع / المرحلة'}
                </th>
                <th className={`w-[29%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof
                    ? 'Contenus & Activités didactiques'
                    : 'المضامين والأنشطة الديداكتيكية'}
                </th>
                <th className={`w-[18.5%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Rôle du Professeur' : 'دور الأستاذ(ة)'}
                </th>
                <th className={`w-[18.5%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? "Rôle de l'Élève" : 'دور المتعلم(ة)'}
                </th>
                <th className="w-[6%] text-center whitespace-nowrap">
                  {isBiof ? 'Durée' : 'المدة'}
                </th>
                <th className={`w-[14%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Évaluation & Suivi' : 'التقويم والتتبع'}
                </th>
              </tr>
            </thead>
            <tbody>
              {sheet.phases.map((row, idx) => (
                <tr key={row.id} className="align-top">
                  <td className="font-semibold text-teal-950 bg-slate-50/60 print-exact">
                    <div className="flex items-start gap-1">
                      <span className="lesson-prep-step-num font-mono-num shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-snug">
                        <MathText text={row.phase} />
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-pre-line leading-snug">
                    <MathText text={row.content} />
                  </td>
                  <td className="leading-snug">{row.teacherRole}</td>
                  <td className="leading-snug">{row.studentRole}</td>
                  <td className="text-center font-mono-num font-semibold tabular-nums whitespace-nowrap align-middle">
                    {isBiof ? `${row.durationMin} min` : `${row.durationMin} د`}
                  </td>
                  <td className="leading-snug">{row.evalNotes}</td>
                </tr>
              ))}
              <tr className="print-total-row bg-teal-50/80 text-teal-950 print-exact">
                <td colSpan={4} className={isBiof ? 'text-right' : 'text-left'}>
                  {isBiof
                    ? `Total du scénario didactique (${sheet.phases.length} étapes)`
                    : `المجموع الإجمالي للتدبير الديداكتيكي (${sheet.phases.length} مقاطع)`}
                </td>
                <td className="text-center font-mono-num whitespace-nowrap">
                  {isBiof ? `${totalMins} min` : `${totalMins} د`}
                </td>
                <td className="font-mono-num text-[9.2px] whitespace-nowrap">
                  {formatHoursLabel(totalMins / 60)} {isBiof ? 'h' : 'ساعة'}
                </td>
              </tr>
            </tbody>
          </table>
        ) : (
          <table className="lesson-prep-scenario-table table-fixed w-full border-collapse text-[9.8px]">
            <thead>
              <tr className="bg-teal-900 text-white print-exact">
                <th className={`w-[16%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Étape / Phase' : 'المقطع / المرحلة'}
                </th>
                <th className={`w-[30%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Contenus & Activités' : 'المضامين والأنشطة الديداكتيكية'}
                </th>
                <th className={`w-[29%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Rôles (Professeur / Élève)' : 'الأدوار البيداغوجية (الأستاذ / المتعلم)'}
                </th>
                <th className="w-[8%] text-center whitespace-nowrap">
                  {isBiof ? 'Durée' : 'المدة'}
                </th>
                <th className={`w-[17%] ${isBiof ? 'text-left' : 'text-right'}`}>
                  {isBiof ? 'Évaluation' : 'التقويم والتتبع'}
                </th>
              </tr>
            </thead>
            <tbody>
              {sheet.phases.map((row, idx) => (
                <tr key={row.id} className="align-top">
                  <td className="font-semibold text-teal-950 bg-slate-50/60 print-exact">
                    <div className="flex items-start gap-1">
                      <span className="lesson-prep-step-num font-mono-num shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-snug">
                        <MathText text={row.phase} />
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-pre-line leading-snug">
                    <MathText text={row.content} />
                  </td>
                  <td className="space-y-1 leading-snug">
                    <div>
                      <strong className="text-teal-900">
                        {isBiof ? 'Prof :' : 'الأستاذ:'}
                      </strong>{' '}
                      {row.teacherRole}
                    </div>
                    <div>
                      <strong className="text-sky-900">
                        {isBiof ? 'Élève :' : 'المتعلم:'}
                      </strong>{' '}
                      {row.studentRole}
                    </div>
                  </td>
                  <td className="text-center font-mono-num font-semibold tabular-nums whitespace-nowrap align-middle">
                    {isBiof ? `${row.durationMin} min` : `${row.durationMin} د`}
                  </td>
                  <td className="leading-snug">{row.evalNotes}</td>
                </tr>
              ))}
              <tr className="print-total-row bg-teal-50/80 text-teal-950 print-exact">
                <td colSpan={3} className={isBiof ? 'text-right' : 'text-left'}>
                  {isBiof
                    ? `Total du scénario didactique (${sheet.phases.length} étapes)`
                    : `المجموع الإجمالي للتدبير الديداكتيكي (${sheet.phases.length} مقاطع)`}
                </td>
                <td className="text-center font-mono-num whitespace-nowrap">
                  {isBiof ? `${totalMins} min` : `${totalMins} د`}
                </td>
                <td className="font-mono-num text-[9.2px] whitespace-nowrap">
                  {formatHoursLabel(totalMins / 60)} {isBiof ? 'h' : 'ساعة'}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* 6. Upgraded Remediation & Homework Official Table */}
      <table className="print-grid-table table-fixed w-full border-collapse text-[9.8px] avoid-break">
        <thead>
          <tr className="bg-teal-50 text-teal-950 print-exact">
            <th className={`w-1/2 ${isBiof ? 'text-left' : 'text-right'}`}>
              {isBiof
                ? 'Difficultés attendues & Pistes de remédiation'
                : 'الصعوبات والأخطاء المتوقعة وسبل المعالجة'}
            </th>
            <th className={`w-1/2 ${isBiof ? 'text-left' : 'text-right'}`}>
              {isBiof
                ? "Exercices d'application & Devoirs à la maison"
                : 'التمارين التطبيقية والواجبات المنزلية'}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="align-top">
            <td className="whitespace-pre-line leading-snug">
              <MathText text={sheet.difficultiesRemediation} />
            </td>
            <td className="whitespace-pre-line leading-snug">
              <MathText text={sheet.exercisesHomework} />
            </td>
          </tr>
        </tbody>
      </table>

      {/* 7. Official Signatures & Inspection Table */}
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
                : 'ملاحظات وتوجيهات السيد المفتش التربوي'}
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
      <div className="a4-spread-scroll bg-slate-200/75 border border-slate-300 rounded-xl p-4 sm:p-6 overflow-x-auto">
        <div className="w-fit mx-auto">
          <div className={`a4-preview-sheet ${previewRootClasses} ${zoomClass}`}>
            <div
              className="print-page"
              data-sheet-label={
                isLandscape
                  ? 'معاينة A4 أفقي (297 × 210 مم) — جذاذة تربوية'
                  : 'معاينة A4 عمودي (210 × 297 مم) — جذاذة تربوية'
              }
            >
              <div className="print-sheet-body">
                <div className="print-sheet-content">{docContent}</div>
              </div>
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
