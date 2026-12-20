import { Download, Layers, Printer, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { CURRICULA, getBuiltCurriculum, type BuiltCurriculum } from '../data/curricula';
import type { LangMode, SemesterState } from '../types';
import { triggerDownload } from '../utils/download';
import {
  buildDsScheduleRows,
  buildDsScheduleTex,
  type DsSchedulePrintPayload,
} from '../utils/dsSchedule';
import { formatDateFR, formatSessionDurationAR } from '../utils/schedule';
import { getSavedLevelKeys, loadSemesterState } from '../utils/storage';
import { MathText } from './MathText';
import { resolveInstitutionLogo } from './PrintDocument';

export type { DsSchedulePrintPayload };

interface DsSchedulePrintDocumentProps {
  payload: DsSchedulePrintPayload;
  state: SemesterState;
  isPreview?: boolean;
  /** أصناف قالب ألوان الطباعة، لتتبع المعاينة قالب ألوان الدفتر */
  paletteScopeClassName?: string;
}

export const DsSchedulePrintDocument: React.FC<DsSchedulePrintDocumentProps> = ({
  payload,
  state,
  isPreview = false,
  paletteScopeClassName = '',
}) => {
  const c = state.config;
  const { rows, langMode, censeurNote, semesterFilter, scope } = payload;

  const semLabel =
    semesterFilter === 1
      ? 'الأسدس الأول'
      : semesterFilter === 2
        ? 'الأسدس الثاني'
        : 'السنة الدراسية كاملة (الأسدسان 1 و 2)';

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
            {c.academie} · {c.direction}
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

      {/* Banner */}
      <div className="bg-teal-900 text-white px-4 py-2.5 rounded-lg border-b-2 border-amber-500 flex flex-wrap items-center justify-between gap-2 print-exact">
        <div>
          <div className="font-bold text-sm">
            البرمجة التوقعية لفروض المراقبة المستمرة المحروسة — مادة الرياضيات
          </div>
          <div className="text-p-base text-teal-100">
            وثيقة تنسيقية موجهة لمكتب السيد الناظر · {semLabel} ·{' '}
            {scope === 'all_levels' ? 'جميع المستويات المسندة' : 'المستوى الحالي'}
          </div>
        </div>
        <div className="ltr-inline text-left text-p-base">
          <div className="font-semibold text-amber-200">Planning Prévisionnel des DS</div>
          <div>Note Ministérielle 142-08</div>
        </div>
      </div>

      {/* Identity Strip */}
      <table className="print-grid-table w-full border-collapse text-p-sm">
        <tbody>
          <tr>
            <td className="border border-slate-400 p-1.5 w-1/2">
              <strong>الأستاذ(ة):</strong> {c.prof}{' '}
              {c.profFR ? <span className="ltr-inline">({c.profFR})</span> : null}
              {c.ppr ? (
                <span className="text-slate-600 mr-2 font-mono-num ltr-inline">
                  · PPR: {c.ppr}
                </span>
              ) : null}
            </td>
            <td className="border border-slate-400 p-1.5 w-1/2 tabular-nums">
              <strong>مجموع المحطات:</strong> {rows.length} فرضاً محروساً ·{' '}
              <strong>الموسم الدراسي:</strong>{' '}
              <span className="ltr-inline font-mono-num">{c.annee}</span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Forecast Table */}
      {rows.length === 0 ? (
        <div className="border border-slate-300 rounded p-4 text-center text-slate-500">
          لا توجد فروض محروسة مطابقة لمعايير التصفية المختارة.
        </div>
      ) : (
        <table className="print-grid-table w-full border-collapse text-p-sm">
          <thead>
            <tr className="bg-teal-900 text-white print-exact">
              <th className="border border-slate-400 p-1.5 text-center w-24 whitespace-nowrap">
                المستوى / القسم
              </th>
              <th className="border border-slate-400 p-1.5 text-center w-14 whitespace-nowrap">
                الفرض
              </th>
              <th className="border border-slate-400 p-1.5 text-right">
                الدروس والمجالات المستهدفة
              </th>
              <th className="border border-slate-400 p-1.5 text-center w-16 whitespace-nowrap">
                المدة
              </th>
              <th className="border border-slate-400 p-1.5 text-center w-14 whitespace-nowrap">
                الأسبوع
              </th>
              <th className="border border-slate-400 p-1.5 text-center w-24 whitespace-nowrap">
                تاريخ الإنجاز
              </th>
              <th className="border border-slate-400 p-1.5 text-center w-24 whitespace-nowrap">
                تاريخ التصحيح
              </th>
              <th className="border border-slate-400 p-1.5 text-center w-24 whitespace-nowrap">
                ملاحظات النظارة
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={`${row.levelKey}-${row.classId}-${row.evalId}-${idx}`}
                className={idx % 2 === 1 ? 'bg-slate-50/60 print-exact' : ''}
              >
                <td className="border border-slate-400 p-1.5 text-center">
                  <div className="font-bold ltr-inline text-slate-900">{row.className}</div>
                  <div className="text-p-xs text-slate-600 ltr-inline">{row.levelShort}</div>
                </td>
                <td className="border border-slate-400 p-1.5 text-center">
                  <div className="font-bold font-mono-num ltr-inline text-teal-950">
                    {row.evalId}
                  </div>
                  <div className="text-p-xs text-slate-500">س {row.semester}</div>
                </td>
                <td className="border border-slate-400 p-1.5 text-right leading-snug">
                  {langMode !== 'biof' && (
                    <div>
                      <MathText text={row.chaptersAR} />
                    </div>
                  )}
                  {langMode === 'bilingual' && (
                    <div className="ltr-inline text-p-xs text-slate-600 mt-0.5">
                      <MathText text={row.chaptersFR} />
                    </div>
                  )}
                  {langMode === 'biof' && (
                    <div className="ltr-inline text-left">
                      <MathText text={row.chaptersFR} />
                    </div>
                  )}
                </td>
                <td className="border border-slate-400 p-1.5 text-center whitespace-nowrap">
                  {formatSessionDurationAR(row.durationHours)}
                </td>
                <td className="border border-slate-400 p-1.5 text-center font-mono-num whitespace-nowrap">
                  {row.weekNumber ? `أ ${row.weekNumber}` : '—'}
                </td>
                <td className="border border-slate-400 p-1.5 text-center whitespace-nowrap">
                  <div className="ltr-inline font-mono-num font-semibold text-slate-900">
                    {row.plannedDate ? formatDateFR(row.plannedDate) : '—'}
                  </div>
                  {row.plannedDate && (
                    <div
                      className={`text-p-xs ${
                        row.isActualDate ? 'text-emerald-800 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {row.isActualDate ? 'منجز ✓' : 'توقعي'}
                    </div>
                  )}
                </td>
                <td className="border border-slate-400 p-1.5 text-center whitespace-nowrap">
                  <div className="ltr-inline font-mono-num font-semibold text-slate-900">
                    {row.correctionDate ? formatDateFR(row.correctionDate) : '—'}
                  </div>
                  {row.correctionDate && (
                    <div
                      className={`text-p-xs ${
                        row.isActualCorrection
                          ? 'text-emerald-800 font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      {row.isActualCorrection ? 'منجز ✓' : 'توقعي'}
                    </div>
                  )}
                </td>
                <td className="border border-slate-400 p-1.5" />
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Optional Censeur / Teacher Coordination Note */}
      {censeurNote.trim() && (
        <div className="border border-slate-400 rounded p-2.5 bg-slate-50/60 print-exact">
          <div className="font-bold text-teal-950 mb-1">
            ملاحظات الأستاذ(ة) وتنسيق مواعيد الفروض:
          </div>
          <div className="whitespace-pre-line leading-relaxed">{censeurNote}</div>
        </div>
      )}

      {/* 3-Column Signature Block */}
      <table className="print-sig-table w-full border-collapse text-p-sm avoid-break">
        <thead>
          <tr className="bg-teal-50 text-teal-950 print-exact">
            <th className="border border-slate-400 py-1 px-2 w-1/3">توقيع الأستاذ(ة)</th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">
              ملاحظات وتأشيرة السيد الناظر
            </th>
            <th className="border border-slate-400 py-1 px-2 w-1/3">تأشيرة السيد المدير</th>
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

interface DsScheduleModalProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  langMode: LangMode;
  onClose: () => void;
  onPrintDsSchedule: (payload: DsSchedulePrintPayload) => void;
  onToast?: (msg: string) => void;
  /** أصناف قالب ألوان الطباعة، لتتبع المعاينة قالب ألوان الدفتر */
  paletteScopeClassName?: string;
}

export const DsScheduleModal: React.FC<DsScheduleModalProps> = ({
  state,
  curriculum,
  langMode,
  onClose,
  onPrintDsSchedule,
  onToast,
  paletteScopeClassName,
}) => {
  const [scope, setScope] = useState<'current_level' | 'all_levels'>('current_level');
  const [semesterFilter, setSemesterFilter] = useState<'all' | 1 | 2>(() =>
    curriculum.level.annual ? 1 : 'all'
  );
  const [censeurNote, setCenseurNote] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const bundles = useMemo<Array<{ state: SemesterState; curriculum: BuiltCurriculum }>>(() => {
    if (scope === 'current_level') {
      return [{ state, curriculum }];
    }
    const keys = getSavedLevelKeys(state.levelKey).filter((k) => Boolean(CURRICULA[k]));
    return keys.map((k) => {
      if (k === state.levelKey) return { state, curriculum };
      const st = loadSemesterState(k);
      const cur = getBuiltCurriculum(k, st.customChapters);
      return { state: st, curriculum: cur };
    });
  }, [scope, state, curriculum]);

  const hasAnnualBundle = useMemo(
    () => bundles.some((b) => Boolean(b.curriculum.level.annual)),
    [bundles]
  );

  const effectiveSemesterFilter: 'all' | 1 | 2 = hasAnnualBundle ? semesterFilter : 'all';

  const rows = useMemo(
    () => buildDsScheduleRows(bundles, effectiveSemesterFilter),
    [bundles, effectiveSemesterFilter]
  );

  const payload: DsSchedulePrintPayload = {
    scope,
    semesterFilter: effectiveSemesterFilter,
    rows,
    langMode,
    censeurNote,
  };

  const handleDownloadTex = () => {
    const tex = buildDsScheduleTex(payload, state);
    const suffix =
      scope === 'all_levels' ? 'tous_niveaux' : curriculum.level.trackCode;
    triggerDownload(`planning_ds_censeur_${suffix}.tex`, tex);
    onToast?.('تم تنزيل ملف XeLaTeX للبرمجة التوقعية للفروض المحروسة');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="البرمجة التوقعية للفروض المحروسة (للنظارة)"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
        className="bg-slate-50 border border-slate-200 rounded-xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="bg-white px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              مطبوع البرمجة التوقعية للفروض المحروسة (مكتب السيد الناظر)
            </h3>
            <p className="text-p-base text-slate-500">
              يستخرج التواريخ الفعلية المسجلة أو التوقعية المحسوبة من التوزيع الدوري وجدول الحصص والعطل لتنسيق الفروض بين المواد.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onPrintDsSchedule(payload);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-teal-900 text-white text-xs font-semibold rounded-lg hover:bg-teal-950"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة / حفظ PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadTex}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              تصدير LaTeX (.tex)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="bg-white px-4 py-3 border-b border-slate-200 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setScope('current_level')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                scope === 'current_level'
                  ? 'bg-white text-teal-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              المستوى الحالي ({curriculum.level.short})
            </button>
            <button
              type="button"
              onClick={() => setScope('all_levels')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                scope === 'all_levels'
                  ? 'bg-teal-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              جميع المستويات المحفوظة
            </button>
          </div>

          {hasAnnualBundle && (
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  [1, 'الأسدس الأول'],
                  [2, 'الأسدس الثاني'],
                  ['all', 'السنة كاملة'],
                ] as Array<['all' | 1 | 2, string]>
              ).map(([val, lbl]) => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => setSemesterFilter(val)}
                  className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                    semesterFilter === val
                      ? 'bg-white text-teal-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 min-w-[220px]">
            <input
              type="text"
              value={censeurNote}
              onChange={(e) => setCenseurNote(e.target.value)}
              placeholder="ملاحظة اختيارية للناظر (مثال: طلب قاعة متعددة الوسائط أو تنسيق مع مادة الفيزياء)..."
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:border-teal-700"
            />
          </div>
        </div>

        {/* Live Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <DsSchedulePrintDocument
            payload={payload}
            state={state}
            isPreview
            paletteScopeClassName={paletteScopeClassName}
          />
        </div>
      </div>
    </div>
  );
};
