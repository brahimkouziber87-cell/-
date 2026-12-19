import React from 'react';
import type { LangMode, SemesterState } from '../types';
import {
  DAYS_AR,
  formatDateFR,
  formatHoursLabel,
  isoDate,
} from '../utils/schedule';
import type {
  UnifiedHomeSummary,
  UnifiedWeeklySlot,
} from '../utils/storage';
import {
  DEFAULT_PRINT_OPTIONS,
  resolveInstitutionLogo,
  type PrintOptions,
} from './PrintDocument';

export interface UnifiedTimetablePrintPayload {
  summary: UnifiedHomeSummary;
  langMode: LangMode;
  generatedAt: string;
}

interface UnifiedTimetablePrintDocumentProps {
  payload: UnifiedTimetablePrintPayload;
  state: SemesterState;
  printOptions?: PrintOptions;
  isPreview?: boolean;
}

function toMinutes(h: string): number {
  const [hh, mm] = (h || '').split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return -1;
  return hh * 60 + mm;
}

function formatMinHHMM(totalMin: number): string {
  const safe = Math.max(0, totalMin);
  const hh = Math.floor(safe / 60) % 24;
  const mm = safe % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

interface PeriodColumn {
  startH: string;
  endH: string;
  startMin: number;
  endMin: number;
  isAfternoonStart: boolean;
}

function buildTimetablePeriodColumns(
  scheduleSystem: SemesterState['config']['scheduleSystem'],
  weeklySlotsByDay: Record<number, UnifiedWeeklySlot[]>
): PeriodColumn[] {
  const baseStarts =
    scheduleSystem === 'continuous'
      ? ['08:00', '09:00', '10:00', '11:00', '12:30', '13:30', '14:30', '15:30']
      : ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

  const startSet = new Set<string>(baseStarts);

  for (const daySlots of Object.values(weeklySlotsByDay)) {
    for (const s of daySlots) {
      const m = toMinutes(s.startH);
      if (m < 0) continue;
      const dur = Math.max(1, Number(s.durationHours) || 1);
      for (let off = 0; off < dur; off++) {
        startSet.add(formatMinHHMM(m + off * 60));
      }
    }
  }

  const sortedStarts = Array.from(startSet).sort((a, b) => toMinutes(a) - toMinutes(b));

  return sortedStarts.map((startH, idx) => {
    const startMin = toMinutes(startH);
    const endMin = startMin + 60;
    const prevEndMin = idx > 0 ? toMinutes(sortedStarts[idx - 1]) + 60 : startMin;
    return {
      startH,
      endH: formatMinHHMM(endMin),
      startMin,
      endMin,
      isAfternoonStart: idx > 0 && startMin > prevEndMin,
    };
  });
}

function scheduleSystemLabel(sys: SemesterState['config']['scheduleSystem']): {
  ar: string;
  fr: string;
} {
  if (sys === 'continuous') {
    return { ar: 'التوقيت المستمر', fr: 'Horaire continu' };
  }
  if (sys === 'custom') {
    return { ar: 'توقيت مخصص', fr: 'Horaire personnalisé' };
  }
  return { ar: 'التوقيت الاعتيادي', fr: 'Horaire normal' };
}

export const UnifiedTimetablePrintDocument: React.FC<
  UnifiedTimetablePrintDocumentProps
> = ({ payload, state, printOptions, isPreview = false }) => {
  const opts = printOptions ?? DEFAULT_PRINT_OPTIONS;
  const c = state.config;
  const { summary, generatedAt } = payload;
  const { classRows, weeklySlotsByDay, conflicts } = summary;

  const periods = buildTimetablePeriodColumns(c.scheduleSystem, weeklySlotsByDay);
  const totalWeeklyHours = classRows.reduce((acc, r) => acc + r.weeklyHours, 0);
  const totalStudents = classRows.reduce((acc, r) => acc + r.studentsCount, 0);
  const uniqueTracksCount = new Set(classRows.map((r) => r.levelKey)).size;
  const sysMeta = scheduleSystemLabel(c.scheduleSystem);
  const logo = resolveInstitutionLogo(c.customLogo);

  const hasFrame = (opts.pageFrame ?? 'double') !== 'none';
  const pageCss = `
    @page {
      size: A4 landscape;
      margin: ${hasFrame ? '9mm 10mm' : '8mm 10mm'};
    }
  `;

  // Group class slot summaries for the workload table
  const slotsSummaryByClass = new Map<string, string[]>();
  for (const dayNum of [1, 2, 3, 4, 5, 6]) {
    const daySlots = weeklySlotsByDay[dayNum] || [];
    for (const s of daySlots) {
      const k = `${s.levelKey}|${s.classId}`;
      const list = slotsSummaryByClass.get(k) || [];
      list.push(`${DAYS_AR[dayNum]} (${s.rangeLabel})`);
      slotsSummaryByClass.set(k, list);
    }
  }

  const docContent = (
    <div
      dir="rtl"
      className={
        isPreview
          ? 'bg-white border border-slate-300 rounded-xl p-6 text-[11px] text-slate-900 space-y-3.5'
          : 'text-[9.8px] text-slate-900 space-y-2.5'
      }
    >
      {/* Official Ministry & School Bilingual Header */}
      <div className="flex items-center justify-between border-b-2 border-teal-900 pb-2 gap-3">
        <div className="text-right text-[9.5px] leading-snug">
          <div className="font-bold text-slate-900">المملكة المغربية</div>
          <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
          <div>{[c.academie, c.direction].filter(Boolean).join(' · ')}</div>
          <div className="font-bold text-teal-950">{c.lycee}</div>
        </div>

        <div className="text-center shrink-0">
          {logo && (
            <img
              src={logo}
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

      {/* Official Banner */}
      <div className="bg-teal-900 text-white px-4 py-2 rounded-lg border-b-2 border-amber-500 flex items-center justify-between gap-3 print-exact">
        <div>
          <div className="font-bold text-[13px] leading-tight">
            جدول الحصص الأسبوعي الموحد — مادة الرياضيات
          </div>
          <div className="text-[10px] text-teal-100 mt-0.5">
            {sysMeta.ar} · {uniqueTracksCount} مسالك معتمدة · {classRows.length} أقسام مسندة ·{' '}
            الغلاف الأسبوعي: {formatHoursLabel(totalWeeklyHours)}
          </div>
        </div>
        <div className="ltr-inline text-left text-[10px] shrink-0">
          <div className="font-semibold text-amber-200">
            Emploi du Temps Hebdomadaire Unifié
          </div>
          <div>
            Mathématiques · {sysMeta.fr} · {c.annee}
          </div>
        </div>
      </div>

      {/* Teacher Identity Strip */}
      <table className="print-grid-table w-full border-collapse text-[9.8px]">
        <tbody>
          <tr>
            <td className="border border-slate-400 px-2 py-1 w-1/3">
              <strong>الأستاذ(ة):</strong> {c.prof || '—'}{' '}
              {c.profFR ? <span className="ltr-inline">({c.profFR})</span> : null}
            </td>
            <td className="border border-slate-400 px-2 py-1 w-1/3">
              <strong>رقم التأجير (PPR):</strong>{' '}
              <span className="ltr-inline font-mono-num">{c.ppr || '—'}</span>
              {c.grade ? <span className="mr-2">· <strong>الإطار:</strong> {c.grade}</span> : null}
            </td>
            <td className="border border-slate-400 px-2 py-1 w-1/3 tabular-nums">
              <strong>مجموع ساعات العمل:</strong> {formatHoursLabel(totalWeeklyHours)} / أسبوع ·{' '}
              <strong>تاريخ الإصدار:</strong>{' '}
              <span className="ltr-inline font-mono-num">
                {formatDateFR(generatedAt || isoDate(new Date()))}
              </span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Official Monday–Saturday Hourly Timetable Grid */}
      <table className="print-grid-table w-full border-collapse text-[9.5px] table-fixed">
        <thead>
          <tr className="bg-teal-900 text-white print-exact">
            <th className="border border-slate-400 py-1.5 px-1.5 text-center w-[72px] font-bold">
              الأيام / التوقيت
            </th>
            {periods.map((p) => (
              <th
                key={p.startH}
                className={`border border-slate-400 py-1.5 px-1 text-center font-mono-num ltr-inline ${
                  p.isAfternoonStart ? 'border-r-2 border-r-amber-400' : ''
                }`}
              >
                <div className="font-bold text-[9.5px]">{p.startH}</div>
                <div className="text-[8px] text-teal-100">{p.endH}</div>
              </th>
            ))}
            <th className="border border-slate-400 py-1.5 px-1 text-center w-[46px] font-bold">
              المجموع
            </th>
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 5, 6].map((dayNum, rowIdx) => {
            const daySlots = weeklySlotsByDay[dayNum] || [];
            const dayTotalHours = daySlots.reduce((acc, s) => acc + s.durationHours, 0);

            const cells: React.ReactNode[] = [];
            let colIdx = 0;

            while (colIdx < periods.length) {
              const period = periods[colIdx];
              const coveringSlots = daySlots.filter((s) => {
                const sMin = toMinutes(s.startH);
                const sEnd = sMin + Math.max(1, s.durationHours) * 60;
                return period.startMin >= sMin && period.startMin < sEnd;
              });

              const startingSingle =
                coveringSlots.length === 1 &&
                toMinutes(coveringSlots[0].startH) === period.startMin
                  ? coveringSlots[0]
                  : null;

              if (startingSingle) {
                // Compute contiguous span of period columns covered by this slot
                const slotEndMin =
                  toMinutes(startingSingle.startH) +
                  Math.max(1, startingSingle.durationHours) * 60;
                let span = 1;
                while (colIdx + span < periods.length) {
                  const nextP = periods[colIdx + span];
                  if (nextP.isAfternoonStart) break;
                  if (nextP.startMin >= slotEndMin) break;
                  const nextCovering = daySlots.filter((s) => {
                    const sMin = toMinutes(s.startH);
                    const sEnd = sMin + Math.max(1, s.durationHours) * 60;
                    return nextP.startMin >= sMin && nextP.startMin < sEnd;
                  });
                  if (nextCovering.length !== 1) break;
                  span++;
                }

                cells.push(
                  <td
                    key={`${dayNum}-${period.startH}`}
                    colSpan={span}
                    className={`border border-slate-400 p-1 text-center align-middle bg-teal-50/70 print-exact ${
                      period.isAfternoonStart ? 'border-r-2 border-r-teal-900' : ''
                    }`}
                  >
                    <div className="font-extrabold text-[10px] text-teal-950 ltr-inline leading-tight">
                      {startingSingle.className}
                    </div>
                    <div className="text-[8.5px] font-semibold text-slate-700 ltr-inline mt-0.5 leading-tight">
                      {startingSingle.levelShort}
                    </div>
                    <div className="text-[8px] font-mono-num text-slate-500 ltr-inline mt-0.5">
                      {startingSingle.rangeLabel} ({startingSingle.durationHours}h)
                    </div>
                  </td>
                );
                colIdx += span;
              } else if (coveringSlots.length > 0) {
                cells.push(
                  <td
                    key={`${dayNum}-${period.startH}`}
                    className={`border border-slate-400 p-1 text-center align-middle ${
                      coveringSlots.length > 1
                        ? 'bg-amber-50 print-exact'
                        : 'bg-teal-50/50 print-exact'
                    } ${period.isAfternoonStart ? 'border-r-2 border-r-teal-900' : ''}`}
                  >
                    <div className="space-y-0.5">
                      {coveringSlots.map((s) => (
                        <div
                          key={`${s.levelKey}|${s.classId}|${s.startH}`}
                          className="leading-tight"
                        >
                          <div className="font-bold text-[9px] text-slate-900 ltr-inline">
                            {s.className}
                          </div>
                          <div className="text-[7.5px] text-slate-600 ltr-inline">
                            {s.levelShort}
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                );
                colIdx += 1;
              } else {
                cells.push(
                  <td
                    key={`${dayNum}-${period.startH}`}
                    className={`border border-slate-300 p-1 text-center text-slate-300 ${
                      rowIdx % 2 === 1 ? 'bg-slate-50/40 print-exact' : ''
                    } ${period.isAfternoonStart ? 'border-r-2 border-r-teal-900' : ''}`}
                  >
                    —
                  </td>
                );
                colIdx += 1;
              }
            }

            return (
              <tr key={dayNum} className="h-11">
                <th className="border border-slate-400 bg-slate-100/90 px-1.5 py-1 text-center font-bold text-slate-900 print-exact">
                  {DAYS_AR[dayNum]}
                </th>
                {cells}
                <td className="border border-slate-400 bg-slate-50 px-1 py-1 text-center font-mono-num font-bold text-teal-950 tabular-nums print-exact">
                  {dayTotalHours > 0 ? `${dayTotalHours} س` : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Overlap Warning Note (if any exists) */}
      {conflicts.length > 0 && (
        <div className="border border-amber-400 bg-amber-50 rounded px-2.5 py-1.5 text-[9px] text-amber-950 print-exact">
          <strong>تنبيه تنظيمي:</strong> توجد {conflicts.length} حالة تداخل زمني مسجلة في التوقيت (أبرزها يوم{' '}
          {conflicts[0].dayName}: <span className="ltr-inline">{conflicts[0].a.className}</span> مع{' '}
          <span className="ltr-inline">{conflicts[0].b.className}</span>).
        </div>
      )}

      {/* Assigned Classes & Workload Distribution Summary */}
      <div className="avoid-break space-y-1">
        <div className="text-[10px] font-bold text-teal-950">
          توزيع الأقسام المسندة والغلاف الزمني الأسبوعي المعتمد
        </div>
        <table className="print-grid-table w-full border-collapse text-[9px]">
          <thead>
            <tr className="bg-teal-50 text-teal-950 print-exact">
              <th className="border border-slate-400 py-1 px-2 text-right w-36">المستوى / المسلك</th>
              <th className="border border-slate-400 py-1 px-2 text-center w-24">القسم</th>
              <th className="border border-slate-400 py-1 px-2 text-center w-16">التلاميذ</th>
              <th className="border border-slate-400 py-1 px-2 text-center w-20">الغلاف الأسبوعي</th>
              <th className="border border-slate-400 py-1 px-2 text-right">الحصص المبرمجة</th>
            </tr>
          </thead>
          <tbody>
            {classRows.map((row, idx) => {
              const key = `${row.levelKey}|${row.classId}`;
              const slotLabels = slotsSummaryByClass.get(key) || [];
              return (
                <tr
                  key={key}
                  className={idx % 2 === 1 ? 'bg-slate-50/50 print-exact' : ''}
                >
                  <td className="border border-slate-400 py-1 px-2 font-semibold text-slate-900">
                    {row.levelShort}
                  </td>
                  <td className="border border-slate-400 py-1 px-2 text-center font-bold ltr-inline text-teal-950">
                    {row.className}
                  </td>
                  <td className="border border-slate-400 py-1 px-2 text-center tabular-nums">
                    {row.studentsCount > 0 ? row.studentsCount : '—'}
                  </td>
                  <td className="border border-slate-400 py-1 px-2 text-center font-bold tabular-nums">
                    {formatHoursLabel(row.weeklyHours)}
                  </td>
                  <td className="border border-slate-400 py-1 px-2 text-slate-700">
                    {slotLabels.length > 0 ? slotLabels.join(' · ') : 'غير مبرمج بعد'}
                  </td>
                </tr>
              );
            })}
            <tr className="bg-teal-50/70 font-bold text-teal-950 print-exact">
              <td className="border border-slate-400 py-1 px-2" colSpan={2}>
                المجموع الإجمالي ({classRows.length} أقسام)
              </td>
              <td className="border border-slate-400 py-1 px-2 text-center tabular-nums">
                {totalStudents > 0 ? totalStudents : '—'}
              </td>
              <td className="border border-slate-400 py-1 px-2 text-center tabular-nums">
                {formatHoursLabel(totalWeeklyHours)}
              </td>
              <td className="border border-slate-400 py-1 px-2">
                {uniqueTracksCount} مسالك رسمية معتمدة
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Official 3-Column Signature Block */}
      <table className="print-sig-table w-full border-collapse text-[9.5px] avoid-break">
        <thead>
          <tr className="bg-teal-50 text-teal-950 print-exact">
            <th className="border border-slate-400 py-1 px-2 w-1/3">توقيع الأستاذ(ة)</th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">
              ملاحظات وتأشيرة السيد الناظر
            </th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">
              تأشيرة وخاتم السيد المدير
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-400 h-16 align-bottom px-2 pb-1 text-[8.5px] text-slate-500">
              التاريخ والتوقيع: .......................
            </td>
            <td className="border border-slate-400 h-16 align-bottom px-2 pb-1 text-[8.5px] text-slate-500">
              التاريخ والتأشيرة: .......................
            </td>
            <td className="border border-slate-400 h-16 align-bottom px-2 pb-1 text-[8.5px] text-slate-500">
              بتاريخ: ............. الخاتم والتوقيع:
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  if (isPreview) return docContent;

  return (
    <>
      <style media="print">{pageCss}</style>
      {hasFrame && (
        <div className="lesson-prep-print-frame print-exact" aria-hidden="true" />
      )}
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
