import React from 'react';
import { levelPeriodLabel, type BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import { formatDateFR, formatSessionDurationAR } from '../utils/schedule';
import type { WeeklyReportSummary } from '../utils/weeklyReport';
import { MathText } from './MathText';
import { resolveInstitutionLogo } from './PrintDocument';

export interface WeeklyReportPrintPayload {
  report: WeeklyReportSummary;
  langMode: LangMode;
  teacherNote: string;
}

interface WeeklyReportPrintDocumentProps {
  payload: WeeklyReportPrintPayload;
  state: SemesterState;
  curriculum: BuiltCurriculum;
  isPreview?: boolean;
  /** أصناف قالب ألوان الطباعة، لتتبع المعاينة قالب ألوان الدفتر */
  paletteScopeClassName?: string;
}

export const WeeklyReportPrintDocument: React.FC<WeeklyReportPrintDocumentProps> = ({
  payload,
  state,
  curriculum,
  isPreview = false,
  paletteScopeClassName = '',
}) => {
  const { report, langMode, teacherNote } = payload;
  const c = state.config;
  const lv = curriculum.level;
  const semAR = levelPeriodLabel(lv);

  const body = (
    <div
      dir="rtl"
      className={
        isPreview
          ? `bg-white border border-slate-300 rounded-xl p-6 sm:p-8 text-p-base text-slate-900 space-y-4 ${paletteScopeClassName}`
          : 'text-p-sm text-slate-900 space-y-3'
      }
    >
      {/* Official Ministry & School Header */}
      <div className="flex items-center justify-between border-b-2 border-teal-900 pb-2.5 gap-3">
        <div className="text-right text-p-sm leading-snug">
          <div className="font-bold text-slate-900">المملكة المغربية</div>
          <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
          <div>
            {[c.academie, c.direction].filter(Boolean).join(' · ')}
          </div>
          <div className="font-bold text-teal-950">{c.lycee}</div>
        </div>

        <div className="text-center shrink-0">
          {resolveInstitutionLogo(c.customLogo) && (
            <img
              src={resolveInstitutionLogo(c.customLogo)!}
              alt="شعار المؤسسة أو الأستاذ"
              referrerPolicy="no-referrer"
              className="w-12 h-12 object-contain mx-auto mb-1"
            />
          )}
          <div className="text-p-sm font-mono-num ltr-inline font-bold text-teal-900">
            {c.annee}
          </div>
        </div>

        <div className="text-left ltr-inline text-p-sm leading-snug">
          <div className="font-bold text-slate-900">Royaume du Maroc</div>
          <div>Ministère de l&apos;Éducation Nationale, du Préscolaire,</div>
          <div>de la Formation Professionnelle et de la Qualification</div>
          <div>{c.directionFR}</div>
          <div className="font-bold text-teal-950">{c.lyceeFR}</div>
        </div>
      </div>

      {/* Report Banner */}
      <div className="bg-teal-900 text-white px-4 py-2.5 rounded-lg border-b-2 border-amber-500 flex flex-wrap items-center justify-between gap-2 print-exact">
        <div>
          <div className="font-bold text-sm">
            التقرير الأسبوعي لأنشطة الحصص المنجزة — مادة الرياضيات
          </div>
          <div className="text-p-base text-teal-100">
            {lv.name} ({semAR}) · من{' '}
            <span className="ltr-inline font-mono-num">{formatDateFR(report.fromDate)}</span> إلى{' '}
            <span className="ltr-inline font-mono-num">{formatDateFR(report.toDate)}</span>
          </div>
        </div>
        <div className="ltr-inline text-left text-p-base">
          <div className="font-semibold text-amber-200">Rapport Hebdomadaire</div>
          <div>{lv.nameFR}</div>
        </div>
      </div>

      {/* Summary Identity & Quantitative Overview */}
      <table className="print-grid-table w-full border-collapse text-p-sm">
        <tbody>
          <tr>
            <td className="border border-slate-400 p-1.5 w-1/2">
              <strong>الأستاذ(ة):</strong> {c.prof || '—'}{' '}
              {c.profFR ? <span className="ltr-inline">({c.profFR})</span> : null}
            </td>
            <td className="border border-slate-400 p-1.5 w-1/2">
              <strong>الأقسام المشمولة:</strong>{' '}
              <span className="ltr-inline">
                {report.classSummaries.map((cs) => cs.className).join(' · ')}
              </span>
            </td>
          </tr>
          <tr className="bg-teal-50/40 print-exact">
            <td className="border border-slate-400 p-1.5 tabular-nums">
              <strong>حصيلة الفترة:</strong> {report.totalActivities} نشاطاً خلال{' '}
              {report.activeDaysCount} أيام ({report.totalLessonItems} فقرة درس،{' '}
              {report.totalFreeSessions} حصة مستقلة، {report.totalEvals} تقويم)
            </td>
            <td className="border border-slate-400 p-1.5 tabular-nums">
              <strong>الغلاف الساعي المنجز:</strong> {report.totalHours.toFixed(1)} ساعة
            </td>
          </tr>
        </tbody>
      </table>

      {/* Per-Class Summary & Activities */}
      {report.totalActivities === 0 ? (
        <div className="border border-slate-300 rounded p-4 text-center text-slate-500">
          لا توجد حصص أو أنشطة مسجلة خلال الفترة من {formatDateFR(report.fromDate)} إلى{' '}
          {formatDateFR(report.toDate)}.
        </div>
      ) : (
        <div className="space-y-3">
          {report.classSummaries.map((cs) => {
            if (report.classFilter === 'ALL' && cs.entries.length === 0) return null;
            return (
              <div key={cs.classId} className="space-y-1.5">
                <div className="print-table-heading avoid-break bg-slate-100 border border-slate-300 px-3 py-1.5 flex items-center justify-between text-p-base font-bold text-teal-950 print-exact">
                  <span>
                    القسم: <span className="ltr-inline">{cs.className}</span>
                  </span>
                  <span className="font-normal text-slate-700 tabular-nums">
                    الحصص المنجزة: {(cs.doneHours + cs.freeHours).toFixed(1)} س · واجبات مسجلة:{' '}
                    {cs.homeworkCount} · نسبة تقدم المقرر: {cs.overallProgressPct}%
                  </span>
                </div>

                <table className="w-full border-collapse text-p-sm">
                  <thead>
                    <tr className="bg-teal-900 text-white print-exact">
                      <th className="border border-slate-400 p-1.5 w-[13%] text-center whitespace-nowrap">التاريخ</th>
                      <th className="border border-slate-400 p-1.5 w-[18%] text-right">
                        الدرس / النوع
                      </th>
                      <th className="border border-slate-400 p-1.5 w-[42%] text-right">
                        الأنشطة والفقرات المنجزة
                      </th>
                      <th className="border border-slate-400 p-1.5 w-[27%] text-right">
                        التمارين والواجبات / الملاحظات
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {cs.entries.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="border border-slate-400 p-2 text-center text-slate-500"
                        >
                          لا توجد أنشطة مسجلة لهذا القسم في هذه الفترة.
                        </td>
                      </tr>
                    ) : (
                      cs.entries.map((entry, idx) => {
                        if (entry.kind === 'lesson') {
                          const prevEntry = idx > 0 ? cs.entries[idx - 1] : null;
                          const curKey = `${entry.date}|${entry.sessionHours}`;
                          const prevKey =
                            prevEntry && prevEntry.kind === 'lesson'
                              ? `${prevEntry.date}|${prevEntry.sessionHours}`
                              : null;
                          const isContinuation = prevKey === curKey;
                          let dateRowSpan = 1;
                          if (!isContinuation) {
                            for (let k = idx + 1; k < cs.entries.length; k++) {
                              const nx = cs.entries[k];
                              if (
                                nx.kind !== 'lesson' ||
                                `${nx.date}|${nx.sessionHours}` !== curKey
                              ) {
                                break;
                              }
                              dateRowSpan++;
                            }
                          }

                          return (
                            <tr key={`L-${entry.item.id}-${idx}`} className="align-top">
                              {!isContinuation && (
                                <td
                                  rowSpan={dateRowSpan > 1 ? dateRowSpan : undefined}
                                  className={`border border-slate-400 p-1.5 text-center tabular-nums align-middle ${
                                    dateRowSpan > 1 ? 'print-merged-date' : ''
                                  }`}
                                >
                                  <div className="font-semibold whitespace-nowrap">{entry.dayName}</div>
                                  <div className="ltr-inline font-mono-num text-p-sm whitespace-nowrap">
                                    {formatDateFR(entry.date)}
                                  </div>
                                  <div className="text-p-xs font-semibold text-teal-900 mt-0.5 whitespace-nowrap">
                                    {formatSessionDurationAR(entry.sessionHours)}
                                  </div>
                                </td>
                              )}
                              <td className="border border-slate-400 p-1.5">
                                <div className="font-semibold text-teal-950">
                                  الدرس {entry.chapterNumber}: {entry.chapterTitleAR}
                                </div>
                                <div className="text-p-sm text-slate-600 mt-0.5 tabular-nums">
                                  [{entry.item.badge}] · {formatSessionDurationAR(entry.sessionHours)}
                                  {entry.status === 'in_progress' ? ' · قيد الإنجاز' : ''}
                                </div>
                              </td>
                              <td className="border border-slate-400 p-1.5 leading-relaxed">
                                {langMode !== 'biof' && (
                                  <div>
                                    <MathText text={entry.item.ar} />
                                  </div>
                                )}
                                {langMode !== 'ar' && (
                                  <div
                                    className={`ltr-inline text-left ${
                                      langMode === 'biof'
                                        ? 'text-slate-900'
                                        : 'text-p-sm text-slate-600 mt-0.5'
                                    }`}
                                  >
                                    <MathText text={entry.item.fr} />
                                  </div>
                                )}
                              </td>
                              <td className="border border-slate-400 p-1.5 space-y-0.5">
                                {entry.note && (
                                  <div>
                                    <strong>تمارين:</strong> {entry.note}
                                  </div>
                                )}
                                {entry.homework && (
                                  <div className="text-amber-900">
                                    <strong>واجب:</strong> {entry.homework}
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        }

                        if (entry.kind === 'free') {
                          return (
                            <tr
                              key={`F-${entry.entry.id}-${idx}`}
                              className="align-top bg-amber-50/35 print-exact"
                            >
                              <td className="border border-slate-400 p-1.5 text-center tabular-nums">
                                <div className="font-semibold whitespace-nowrap">{entry.dayName}</div>
                                <div className="ltr-inline font-mono-num text-p-sm whitespace-nowrap">
                                  {formatDateFR(entry.date)}
                                </div>
                              </td>
                              <td className="border border-slate-400 p-1.5">
                                <div className="font-semibold text-amber-900">
                                  [{entry.entry.kind}]
                                </div>
                                <div className="text-p-sm text-slate-600">
                                  {formatSessionDurationAR(Number(entry.entry.duration) || 1)}
                                  {entry.chapterTitleAR ? ` · ${entry.chapterTitleAR}` : ''}
                                </div>
                              </td>
                              <td className="border border-slate-400 p-1.5 font-medium">
                                {entry.entry.title}
                              </td>
                              <td className="border border-slate-400 p-1.5">
                                {entry.entry.homework ? (
                                  <span className="text-amber-900">
                                    <strong>واجب:</strong> {entry.entry.homework}
                                  </span>
                                ) : (
                                  '—'
                                )}
                              </td>
                            </tr>
                          );
                        }

                        if (entry.kind === 'eval') {
                          return (
                            <tr
                              key={`E-${entry.eventKey}-${idx}`}
                              className="align-top bg-sky-50/40 print-exact"
                            >
                              <td className="border border-slate-400 p-1.5 text-center tabular-nums">
                                <div className="font-semibold whitespace-nowrap">{entry.dayName}</div>
                                <div className="ltr-inline font-mono-num text-p-sm whitespace-nowrap">
                                  {formatDateFR(entry.date)}
                                </div>
                              </td>
                              <td className="border border-slate-400 p-1.5 font-semibold text-sky-900">
                                محطة تقويم ({entry.evalId})
                              </td>
                              <td className="border border-slate-400 p-1.5 font-semibold">
                                {langMode === 'biof' ? entry.labelFR : entry.labelAR}
                              </td>
                              <td className="border border-slate-400 p-1.5 tabular-nums">
                                {entry.avg !== undefined
                                  ? `معدل القسم: ${entry.avg.toFixed(2)} / 20`
                                  : '—'}
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={`D-${idx}`} className="align-top bg-teal-50/30 print-exact">
                            <td className="border border-slate-400 p-1.5 text-center tabular-nums">
                              <div className="font-semibold whitespace-nowrap">{entry.dayName}</div>
                              <div className="ltr-inline font-mono-num text-p-sm whitespace-nowrap">
                                {formatDateFR(entry.date)}
                              </div>
                            </td>
                            <td className="border border-slate-400 p-1.5 font-semibold text-teal-900">
                              تقويم تشخيصي ({entry.badge})
                            </td>
                            <td className="border border-slate-400 p-1.5">
                              <MathText text={langMode === 'biof' ? entry.titleFR : entry.titleAR} />
                            </td>
                            <td className="border border-slate-400 p-1.5">{entry.note || '—'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}

      {/* Teacher's Weekly Observation */}
      {teacherNote.trim() && (
        <div className="border border-slate-400 rounded p-2.5 bg-slate-50/60 print-exact">
          <div className="font-bold text-teal-950 mb-1">ملاحظات الأستاذ وخلاصة الأسبوع:</div>
          <div className="whitespace-pre-line leading-relaxed">{teacherNote}</div>
        </div>
      )}

      {/* Signatures Block */}
      <table className="print-sig-table w-full border-collapse text-p-sm avoid-break">
        <thead>
          <tr className="bg-teal-50 text-teal-950 print-exact">
            <th className="border border-slate-400 py-1 px-2 w-1/3">توقيع الأستاذ(ة)</th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">
              ملاحظات وتأشيرة الإدارة التربوية
            </th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">
              ملاحظات السيد المفتش التربوي
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-400 h-14" />
            <td className="border border-slate-400 h-14" />
            <td className="border border-slate-400 h-14" />
          </tr>
        </tbody>
      </table>
    </div>
  );

  if (isPreview) return body;
  return (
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
  );
};
