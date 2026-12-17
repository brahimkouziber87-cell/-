import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  HardDriveDownload,
  Layers,
} from 'lucide-react';
import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getBuiltCurriculum, type BuiltCurriculum } from '../data/curricula';
import type { SemesterState } from '../types';
import { computeProgress, formatHoursLabel } from '../utils/schedule';
import {
  getLastBackupTimestamp,
  getSavedLevelKeys,
  loadSemesterState,
} from '../utils/storage';

interface DashboardViewProps {
  activeState: SemesterState;
  activeCurriculum: BuiltCurriculum;
  onSwitchToLevelClass: (levelKey: string, classId: string) => void;
  onOpenBackupTab: () => void;
}

interface ClassRowMetric {
  levelKey: string;
  levelShort: string;
  classId: string;
  className: string;
  label: string;
  pct: number;
  hours: number;
  totalHours: number;
  delayHours: number;
  lostHours: number;
  remediationHours: number;
  studentsCount: number;
  nextItemTitle: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeState,
  activeCurriculum,
  onSwitchToLevelClass,
  onOpenBackupTab,
}) => {
  const rows = useMemo<ClassRowMetric[]>(() => {
    const keys = getSavedLevelKeys(activeState.levelKey);
    const list: ClassRowMetric[] = [];
    for (const key of keys) {
      const st = key === activeState.levelKey ? activeState : loadSemesterState(key);
      const cur =
        key === activeState.levelKey
          ? activeCurriculum
          : getBuiltCurriculum(key, st.customChapters);
      for (const cls of st.config.classes) {
        const prog = computeProgress(st, cur, cls.id);
        const clsFree = st.freeSessions.filter((fs) => fs.classId === cls.id);
        const lostHours = clsFree
          .filter((fs) => fs.kind === 'تغيب / تعليق')
          .reduce((a, f) => a + (Number(f.duration) || 0), 0);
        const remediationHours = clsFree
          .filter((fs) => fs.kind === 'تمارين ودعم' || fs.kind === 'تعويض حصة')
          .reduce((a, f) => a + (Number(f.duration) || 0), 0);
        const studentsCount = st.students.filter((s) => s.classId === cls.id).length;
        list.push({
          levelKey: key,
          levelShort: cur.level.short,
          classId: cls.id,
          className: cls.nom,
          label: `${cur.level.short} · ${cls.nom}`,
          pct: prog.pct,
          hours: prog.hours,
          totalHours: prog.totalHours,
          delayHours: prog.delayHours,
          lostHours,
          remediationHours,
          studentsCount,
          nextItemTitle: prog.nextItem ? prog.nextItem.ar : 'منجز بالكامل',
        });
      }
    }
    return list;
  }, [activeState, activeCurriculum]);

  const summary = useMemo(() => {
    const avgPct = rows.length
      ? Math.round(rows.reduce((a, r) => a + r.pct, 0) / rows.length)
      : 0;
    const totalLost = rows.reduce((a, r) => a + r.lostHours, 0);
    const totalRemediation = rows.reduce((a, r) => a + r.remediationHours, 0);
    const delayedCount = rows.filter((r) => r.delayHours >= 2).length;
    return { avgPct, totalLost, totalRemediation, delayedCount };
  }, [rows]);

  const backupStatus = useMemo(() => {
    const ts = getLastBackupTimestamp();
    if (!ts) {
      return { stale: true, label: 'لم يتم تصدير نسخة احتياطية JSON بعد' };
    }
    const ageDays = Math.floor((Date.now() - new Date(ts).getTime()) / (1000 * 60 * 60 * 24));
    const dateLabel = new Date(ts).toLocaleDateString('fr-FR');
    return {
      stale: ageDays >= 7,
      label:
        ageDays === 0
          ? `آخر نسخة احتياطية: اليوم (${dateLabel})`
          : `آخر نسخة احتياطية: منذ ${ageDays} يوم (${dateLabel})`,
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Backup Reminder Banner */}
      <div
        className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm ${
          backupStatus.stale
            ? 'border-amber-300 bg-amber-50 text-amber-950'
            : 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {backupStatus.stale ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          )}
          <div>
            <div className="font-bold">حالة النسخ الاحتياطي المحلي (JSON)</div>
            <div className="text-xs opacity-85">{backupStatus.label}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenBackupTab}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-800 text-white text-xs font-semibold hover:bg-teal-900 transition-colors"
        >
          <HardDriveDownload className="w-4 h-4" />
          {backupStatus.stale ? 'تصدير نسخة احتياطية الآن' : 'إدارة النسخ الاحتياطي'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>متوسط إنجاز المقرر</span>
            <BarChart3 className="w-4 h-4 text-teal-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.avgPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">عبر {rows.length} قسماً مسجلاً</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>أقسام بتأخر ≥ ساعتين</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.delayedCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">مقارنة بالتوزيع الدوري الرسمي</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ساعات التغيب / التعليق</span>
            <Clock className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatHoursLabel(summary.totalLost)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">مجموع الحصص غير المنجزة</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>ساعات الدعم والاستدراك</span>
            <Layers className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {formatHoursLabel(summary.totalRemediation)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">تعويض وتثبيت التعلمات</div>
        </div>
      </div>

      {/* Progress Chart */}
      {rows.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            نسبة إنجاز المقرر حسب كل قسم (%)
          </h3>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'نسبة الإنجاز']} />
                <Bar dataKey="pct" fill="#115e59" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed Class Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200 text-sm font-bold text-slate-800">
          تفاصيل التتبع البيداغوجي لجميع الأقسام
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">المستوى والقسم</th>
                <th className="py-2.5 px-3 font-semibold">التلاميذ</th>
                <th className="py-2.5 px-3 font-semibold">الإنجاز</th>
                <th className="py-2.5 px-3 font-semibold">الفارق الدوري</th>
                <th className="py-2.5 px-3 font-semibold">الضياع / الاستدراك</th>
                <th className="py-2.5 px-3 font-semibold">الفقرة الموالية</th>
                <th className="py-2.5 px-3 font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={`${r.levelKey}|${r.classId}`} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-bold text-slate-900">
                    {r.levelShort} — <span className="ltr-inline">{r.className}</span>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-slate-600">{r.studentsCount}</td>
                  <td className="py-2.5 px-3 tabular-nums">
                    <span className="font-bold text-teal-900">{r.pct}%</span>{' '}
                    <span className="text-slate-500">
                      ({formatHoursLabel(r.hours)} / {formatHoursLabel(r.totalHours)})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">
                    {r.delayHours >= 2 ? (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold">
                        متأخر {formatHoursLabel(r.delayHours)}
                      </span>
                    ) : r.delayHours <= -2 ? (
                      <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-semibold">
                        متقدم {formatHoursLabel(Math.abs(r.delayHours))}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold">
                        في الموعد
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 tabular-nums text-slate-600">
                    <div>
                      {formatHoursLabel(r.lostHours)} / {formatHoursLabel(r.remediationHours)}
                    </div>
                    {r.lostHours > r.remediationHours && (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-semibold">
                        متبقي {formatHoursLabel(r.lostHours - r.remediationHours)} للاستدراك
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 max-w-xs truncate" title={r.nextItemTitle}>
                    {r.nextItemTitle}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => onSwitchToLevelClass(r.levelKey, r.classId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-teal-800/30 text-teal-900 font-semibold hover:bg-teal-50"
                    >
                      تدوين
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
