import React from 'react';
import type { BuiltCurriculum } from '../data/curricula';
import type { LessonPrepSheetData, SemesterState } from '../types';
import { formatDateFR } from '../utils/schedule';
import { MathText } from './MathText';
import { resolveInstitutionLogo } from './PrintDocument';

interface LessonPrepPrintDocumentProps {
  sheet: LessonPrepSheetData;
  state: SemesterState;
  curriculum: BuiltCurriculum;
  isPreview?: boolean;
}

export const LessonPrepPrintDocument: React.FC<LessonPrepPrintDocumentProps> = ({
  sheet,
  state,
  curriculum,
  isPreview = false,
}) => {
  const c = state.config;
  const lv = curriculum.level;
  const totalMins = sheet.phases.reduce((acc, r) => acc + (Number(r.durationMin) || 0), 0);

  const body = (
    <div
      dir="rtl"
      className={
        isPreview
          ? 'bg-white border border-slate-300 rounded-xl p-6 sm:p-8 shadow-xs text-[12px] text-slate-900 space-y-4'
          : 'text-[10.5px] text-slate-900 space-y-3'
      }
    >
      {/* Official Ministry & School Header */}
      <div className="flex items-center justify-between border-b-2 border-teal-900 pb-2.5 gap-3">
        <div className="text-right text-[10px] leading-snug">
          <div className="font-bold text-slate-900">المملكة المغربية</div>
          <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
          <div>{c.academie} · {c.direction}</div>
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
          <div className="text-[10px] font-mono-num ltr-inline font-bold text-teal-900">
            {c.annee}
          </div>
        </div>

        <div className="text-left ltr-inline text-[10px] leading-snug">
          <div className="font-bold text-slate-900">Royaume du Maroc</div>
          <div>Ministère de l&apos;Éducation Nationale, du Préscolaire,</div>
          <div>de la Formation Professionnelle et de la Qualification</div>
          <div>{c.directionFR}</div>
          <div className="font-bold text-teal-950">{c.lyceeFR}</div>
        </div>
      </div>

      {/* Sheet Banner */}
      <div className="bg-teal-900 text-white px-4 py-2 rounded-lg border-b-2 border-amber-500 flex flex-wrap items-center justify-between gap-2 print-exact">
        <div>
          <div className="font-bold text-sm">
            بطاقة إعداد درس نموذجية — جذاذة تربوية رقم {sheet.sheetNumber}
          </div>
          <div className="text-[11px] text-teal-100">
            {sheet.titleAR}
          </div>
        </div>
        <div className="ltr-inline text-left text-[11px]">
          <div className="font-semibold text-amber-200">Fiche Pédagogique</div>
          <div>{sheet.titleFR}</div>
        </div>
      </div>

      {/* Pedagogical Identity Table */}
      <table className="print-grid-table w-full border-collapse text-[10.5px]">
        <tbody>
          <tr>
            <td className="border border-slate-400 p-1.5 w-1/2">
              <strong>الأستاذ(ة):</strong> {c.prof} <span className="ltr-inline">({c.profFR})</span>
            </td>
            <td className="border border-slate-400 p-1.5 w-1/2">
              <strong>المستوى والمسلك:</strong> {lv.name}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-400 p-1.5">
              <strong>الأقسام المعنية:</strong>{' '}
              <span className="ltr-inline">{c.classes.map((k) => k.nom).join(' · ')}</span>
            </td>
            <td className="border border-slate-400 p-1.5">
              <strong>تاريخ الإعداد:</strong>{' '}
              <span className="ltr-inline font-mono-num">{formatDateFR(sheet.prepDate)}</span>
              {' · '}
              <strong>الغلاف الرسمي:</strong> {sheet.durationLabel}{' '}
              <span className="text-slate-600 font-mono-num">(مجموع المقاطع: {totalMins} د)</span>
            </td>
          </tr>
          <tr>
            <td className="border border-slate-400 p-1.5 align-top whitespace-pre-line">
              <strong>المكتسبات القبلية:</strong> <MathText text={sheet.prerequisites} />
            </td>
            <td className="border border-slate-400 p-1.5 align-top whitespace-pre-line">
              <strong>الامتدادات:</strong> <MathText text={sheet.extensions} />
            </td>
          </tr>
          <tr>
            <td colSpan={2} className="border border-slate-400 p-1.5">
              <strong>الوسائط والمعينات الديداكتيكية:</strong> {sheet.tools}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Expected Capacities & Pedagogical Guidelines */}
      <div
        className={`grid gap-2.5 avoid-break ${
          isPreview ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-2'
        }`}
      >
        <div className="border border-slate-400 rounded p-2 bg-teal-50/40 print-exact">
          <div className="font-bold text-teal-950 mb-1">
            الكفايات والقدرات المنتظرة (التوجيهات التربوية):
          </div>
          {sheet.capacities.length > 0 ? (
            <ul className="list-disc list-inside space-y-0.5">
              {sheet.capacities.map((cap, idx) => (
                <li key={idx}>
                  <MathText text={cap} />
                </li>
              ))}
            </ul>
          ) : (
            <div>استيعاب المفاهيم الأساسية للدرس وتوظيفها في حل مسائل.</div>
          )}
        </div>

        <div className="border border-slate-400 rounded p-2 bg-slate-50/70 print-exact">
          <div className="font-bold text-teal-950 mb-1">
            التوجيهات التربوية والمنهجية:
          </div>
          <div className="leading-relaxed whitespace-pre-line"><MathText text={sheet.orientations} /></div>
        </div>
      </div>

      {/* Didactic Scenario Table */}
      <div>
        <div className="print-table-heading font-bold text-teal-950 mb-1">
          سيناريو التدبير الديداكتيكي وسيرورة الحصة / الدرس:
        </div>
        <table className="w-full border-collapse text-[10px]">
          <thead>
            <tr className="bg-teal-900 text-white print-exact">
              <th className="border border-slate-400 p-1.5 w-[16%] text-right">المقطع / المرحلة</th>
              <th className="border border-slate-400 p-1.5 w-[31%] text-right">المضامين والأنشطة الديداكتيكية</th>
              <th className="border border-slate-400 p-1.5 w-[28%] text-right">الأدوار البيداغوجية (الأستاذ / المتعلم)</th>
              <th className="border border-slate-400 p-1.5 w-[8%] text-center whitespace-nowrap">المدة</th>
              <th className="border border-slate-400 p-1.5 w-[17%] text-right">التقويم والتتبع</th>
            </tr>
          </thead>
          <tbody>
            {sheet.phases.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="border border-slate-400 p-1.5 font-semibold text-teal-950 bg-slate-50/50 print-exact">
                  <MathText text={row.phase} />
                </td>
                <td className="border border-slate-400 p-1.5 whitespace-pre-line leading-relaxed">
                  <MathText text={row.content} />
                </td>
                <td className="border border-slate-400 p-1.5 space-y-1 leading-relaxed">
                  <div>
                    <strong className="text-teal-900">الأستاذ:</strong> {row.teacherRole}
                  </div>
                  <div>
                    <strong className="text-sky-900">المتعلم:</strong> {row.studentRole}
                  </div>
                </td>
                <td className="border border-slate-400 p-1.5 text-center font-mono-num tabular-nums whitespace-nowrap">
                  {row.durationMin} د
                </td>
                <td className="border border-slate-400 p-1.5 leading-relaxed">
                  {row.evalNotes}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Difficulties & Remediation + Exercises/Homework */}
      <div
        className={`grid gap-2.5 avoid-break ${
          isPreview ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-2'
        }`}
      >
        <div className="border border-slate-400 rounded p-2">
          <div className="font-bold text-teal-950 mb-1">
            الصعوبات والأخطاء المتوقعة وسبل المعالجة:
          </div>
          <div className="whitespace-pre-line leading-relaxed">
            <MathText text={sheet.difficultiesRemediation} />
          </div>
        </div>
        <div className="border border-slate-400 rounded p-2">
          <div className="font-bold text-teal-950 mb-1">
            التمارين التطبيقية والواجبات المنزلية:
          </div>
          <div className="whitespace-pre-line leading-relaxed">
            <MathText text={sheet.exercisesHomework} />
          </div>
        </div>
      </div>

      {/* Signatures Block */}
      <table className="print-sig-table w-full border-collapse text-[10px] avoid-break">
        <thead>
          <tr className="bg-teal-50 text-teal-950 print-exact">
            <th className="border border-slate-400 py-1 px-2 w-1/3">توقيع الأستاذ(ة)</th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">تأشيرة السيد المدير / الناظر</th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">ملاحظات وتوجيهات السيد المفتش التربوي</th>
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
