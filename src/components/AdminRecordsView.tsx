import { Copy, Plus, Trash2 } from 'lucide-react';
import React from 'react';
import type { AbsenceRecord, MeetingRecord, SemesterState } from '../types';
import { syncInstitutionProfileAcrossSavedLevels } from '../utils/storage';

interface AdminRecordsViewProps {
  state: SemesterState;
  onUpdateState: (updater: (prev: SemesterState) => SemesterState) => void;
  onToast?: (msg: string) => void;
}

export const AdminRecordsView: React.FC<AdminRecordsViewProps> = ({
  state,
  onUpdateState,
  onToast,
}) => {
  const c = state.config;

  const handleSyncProfessionalProfile = () => {
    const updatedCount = syncInstitutionProfileAcrossSavedLevels(
      {
        prof: c.prof,
        profFR: c.profFR,
        lycee: c.lycee,
        lyceeFR: c.lyceeFR,
        academie: c.academie,
        direction: c.direction,
        directionFR: c.directionFR,
        annee: c.annee,
        ppr: c.ppr,
        cin: c.cin,
        grade: c.grade,
        centreFormation: c.centreFormation,
        dateNomination: c.dateNomination,
        phone: c.phone,
        email: c.email,
        printPersonalData: c.printPersonalData,
      },
      state.levelKey
    );
    if (onToast) {
      onToast(
        updatedCount > 0
          ? `تم تعميم المعطيات المهنية والشخصية على ${updatedCount} مستويات/أسدسات أخرى`
          : 'المعطيات محفوظة حالياً؛ لا توجد مستويات إضافية أخرى مسجلة بعد'
      );
    }
  };

  const updateCfg = (field: keyof SemesterState['config'], value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      config: { ...prev.config, [field]: value },
    }));
  };

  const updateMeeting = (id: string, field: keyof MeetingRecord, value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    }));
  };

  const addMeeting = () => {
    onUpdateState((prev) => ({
      ...prev,
      meetings: [
        ...prev.meetings,
        {
          id: `M_${Date.now().toString(36)}`,
          date: '',
          type: 'اجتماع تربوي',
          agenda: '',
          decisions: '',
        },
      ],
    }));
  };

  const deleteMeeting = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      meetings: prev.meetings.filter((m) => m.id !== id),
    }));
  };

  const updateAbsence = (
    id: string,
    field: keyof AbsenceRecord,
    value: string
  ) => {
    onUpdateState((prev) => ({
      ...prev,
      absences: prev.absences.map((a) =>
        a.id === id
          ? {
              ...a,
              [field]:
                field === 'days'
                  ? value === ''
                    ? ''
                    : Math.max(0, Number(value))
                  : value,
            }
          : a
      ),
    }));
  };

  const addAbsence = () => {
    onUpdateState((prev) => ({
      ...prev,
      absences: [
        ...prev.absences,
        {
          id: `A_${Date.now().toString(36)}`,
          type: 'رخصة مرضية / استثنائية',
          from: '',
          to: '',
          days: '',
          reference: '',
        },
      ],
    }));
  };

  const deleteAbsence = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      absences: prev.absences.filter((a) => a.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Professional & Personal File */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              البطاقة المهنية والشخصية للأستاذ
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              تُصدّر هذه المعطيات مباشرة إلى الصفحة الأولى من دفتر النصوص الرسمي (الطباعة وLaTeX)
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncProfessionalProfile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-teal-300 text-teal-900 bg-teal-50/70 rounded-lg hover:bg-teal-100 whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            تعميم المعطيات المهنية على جميع المستويات المحفوظة
          </button>
        </div>

        <label className="mb-3 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={!!c.printPersonalData}
            onChange={(e) =>
              onUpdateState((prev) => ({
                ...prev,
                config: { ...prev.config, printPersonalData: e.target.checked },
              }))
            }
          />
          طباعة رقم البطاقة الوطنية والهاتف والبريد الإلكتروني في الدفتر (معطّل افتراضيا: تُترك نقط فارغة)
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-600 mb-1">رقم التأجير (PPR)</label>
            <input
              type="text"
              value={c.ppr}
              onChange={(e) => updateCfg('ppr', e.target.value)}
              placeholder="مثال: 1748291"
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">رقم ب.و.ت (CIN)</label>
            <input
              type="text"
              value={c.cin}
              onChange={(e) => updateCfg('cin', e.target.value)}
              placeholder="مثال: K123456"
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">الدرجة والرتبة</label>
            <input
              type="text"
              value={c.grade}
              onChange={(e) => updateCfg('grade', e.target.value)}
              placeholder="الدرجة الأولى — الرتبة..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">مركز التكوين</label>
            <input
              type="text"
              value={c.centreFormation}
              onChange={(e) => updateCfg('centreFormation', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">تاريخ التعيين بالمؤسسة</label>
            <input
              type="date"
              value={c.dateNomination}
              onChange={(e) => updateCfg('dateNomination', e.target.value)}
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 mb-1">الهاتف المهني</label>
            <input
              type="text"
              value={c.phone}
              onChange={(e) => updateCfg('phone', e.target.value)}
              placeholder="06..."
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-slate-600 mb-1">البريد الإلكتروني المهني (Taalim / الشخصي)</label>
            <input
              type="email"
              value={c.email}
              onChange={(e) => updateCfg('email', e.target.value)}
              placeholder="prenom.nom@taalim.ma"
              className="w-full ltr-inline font-mono-num border border-slate-300 rounded-lg px-3 py-2"
            />
          </div>
        </div>
      </div>

      {/* Pedagogical Meetings Register */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              سجل الاجتماعات واللقاءات التربوية
            </h2>
            <p className="text-xs text-slate-500">
              المجلس التعليمي، مجالس الأقسام، واللقاءات التربوية مع السيد المفتش
            </p>
          </div>
          <button
            type="button"
            onClick={addMeeting}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة اجتماع
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 text-right w-36">التاريخ</th>
                <th className="py-2.5 px-3 text-right w-52">نوع اللقاء</th>
                <th className="py-2.5 px-3 text-right">جدول الأعمال</th>
                <th className="py-2.5 px-3 text-right">القرارات والتوصيات</th>
                <th className="py-2.5 px-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.meetings.map((m) => (
                <tr key={m.id}>
                  <td className="p-2">
                    <input
                      type="date"
                      value={m.date}
                      onChange={(e) => updateMeeting(m.id, 'date', e.target.value)}
                      className="w-full ltr-inline font-mono-num border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      value={m.type}
                      onChange={(e) => updateMeeting(m.id, 'type', e.target.value)}
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      value={m.agenda}
                      onChange={(e) => updateMeeting(m.id, 'agenda', e.target.value)}
                      placeholder="محاور الاجتماع..."
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      value={m.decisions}
                      onChange={(e) => updateMeeting(m.id, 'decisions', e.target.value)}
                      placeholder="القرارات المتخذة..."
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => deleteMeeting(m.id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Authorizations & Justified Absences Register */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              سجل الرخص والتغيبات المبررة
            </h2>
            <p className="text-xs text-slate-500">
              توثيق الرخص الإدارية أو المرضية أو التكوين المستمر ومرجعها
            </p>
          </div>
          <button
            type="button"
            onClick={addAbsence}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة رخصة
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 text-right">نوع الرخصة</th>
                <th className="py-2.5 px-3 text-right w-36">من</th>
                <th className="py-2.5 px-3 text-right w-36">إلى</th>
                <th className="py-2.5 px-3 text-center w-20">الأيام</th>
                <th className="py-2.5 px-3 text-right">ملاحظات / مرجع</th>
                <th className="py-2.5 px-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.absences.map((a) => (
                <tr key={a.id}>
                  <td className="p-2">
                    <input
                      type="text"
                      value={a.type}
                      onChange={(e) => updateAbsence(a.id, 'type', e.target.value)}
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="date"
                      value={a.from}
                      onChange={(e) => updateAbsence(a.id, 'from', e.target.value)}
                      className="w-full ltr-inline font-mono-num border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="date"
                      value={a.to}
                      onChange={(e) => updateAbsence(a.id, 'to', e.target.value)}
                      className="w-full ltr-inline font-mono-num border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="number"
                      min={0}
                      value={a.days}
                      onChange={(e) => updateAbsence(a.id, 'days', e.target.value)}
                      className="w-full text-center font-mono-num border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      value={a.reference}
                      onChange={(e) => updateAbsence(a.id, 'reference', e.target.value)}
                      placeholder="مرجع الشهادة أو الاستدعاء..."
                      className="w-full border border-slate-200 rounded px-2 py-1"
                    />
                  </td>
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => deleteAbsence(a.id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {state.absences.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    لا توجد رخص أو تغيبات مسجلة.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
