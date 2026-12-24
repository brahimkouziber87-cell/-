import { Archive, Download, History, RotateCcw, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { CURRICULA, type BuiltCurriculum } from '../data/curricula';
import type { SemesterState } from '../types';
import { triggerDownload } from '../utils/download';
import { isoDate } from '../utils/schedule';
import {
  ensureSafetySnapshot,
  exportAllLevelsArchive,
  getSafetySnapshotInfo,
  loadSemesterState as loadLevelState,
  mapLegacyLevelCode,
  markBackupExported,
  normalizeState,
  restoreHiddenLevelKeys,
  restoreSafetySnapshot,
  storeImportedLevels,
} from '../utils/storage';
import { blockIfReadOnly } from '../utils/tabLock';

interface BackupRestoreSectionProps {
  state: SemesterState;
  curriculum: BuiltCurriculum;
  hiddenLevelKeys: string[];
  onReplaceState: (next: SemesterState, switchToKey?: string) => void;
  onDeleteLevels?: (keysToDelete: string[], hideLevels: boolean) => void | Promise<void>;
  onFactoryReset?: () => void | Promise<void>;
  onToast: (msg: string) => void;
}

export const BackupRestoreSection: React.FC<BackupRestoreSectionProps> = ({
  state,
  curriculum,
  hiddenLevelKeys,
  onReplaceState,
  onDeleteLevels,
  onFactoryReset,
  onToast,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteLevel, setConfirmDeleteLevel] = useState(false);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);
  const [snapshotInfo, setSnapshotInfo] = useState(() => getSafetySnapshotInfo());

  /** ملخص محتوى ملف النسخة قبل الاستعادة: المستويات والأقسام والتلاميذ والفقرات المسجلة */
  const describeBackup = (parsed: Record<string, unknown>): string => {
    const describeLevel = (key: string, v: unknown) => {
      const st = (v && typeof v === 'object' ? v : {}) as {
        config?: { classes?: unknown[]; annee?: string };
        students?: unknown[];
        real?: Record<string, unknown>;
        freeSessions?: unknown[];
      };
      const name = CURRICULA[key]?.short || mapLegacyLevelCode(key) || key;
      return `• ${name}: ${st.config?.classes?.length ?? 0} أقسام، ${st.students?.length ?? 0} تلميذ، ${
        Object.keys(st.real || {}).length
      } فقرة مسجلة، ${st.freeSessions?.length ?? 0} حصة مستقلة${st.config?.annee ? ` (${st.config.annee})` : ''}`;
    };
    const lines: string[] = [];
    if (parsed.archiveVersion && parsed.levels && typeof parsed.levels === 'object') {
      const levels = Object.entries(parsed.levels as Record<string, unknown>);
      lines.push(`أرشيف شامل: ${levels.length === 1 ? 'مستوى واحد' : levels.length === 2 ? 'مستويان' : `${levels.length} مستويات`}`);
      if (typeof parsed.exportedAt === 'string') {
        lines.push(`تاريخ التصدير: ${new Date(parsed.exportedAt).toLocaleString('fr-FR')}`);
      }
      levels.slice(0, 8).forEach(([k, v]) => lines.push(describeLevel(k, v)));
      if (levels.length > 8) lines.push(`… و${levels.length - 8} مستويات أخرى`);
      lines.push('', 'ستُستبدل معطيات هذه المستويات في المتصفح بمحتوى الملف.');
    } else {
      const key = String(parsed.levelKey || parsed.level || state.levelKey);
      lines.push('نسخة مستوى واحد:', describeLevel(key, parsed));
      lines.push('', 'ستُستبدل معطيات هذا المستوى في المتصفح بمحتوى الملف.');
    }
    lines.push('تُؤخذ نقطة أمان قبل الاستعادة. هل تتابع؟');
    return lines.join('\n');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (blockIfReadOnly(onToast)) return;
    if (file.size > 80 * 1024 * 1024) {
      onToast('حجم الملف كبير جدا لنسخة احتياطية (الأقصى 80 ميغابايت)');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || (!parsed.levels && !parsed.config)) {
          throw new Error('Invalid JSON');
        }
        if (!window.confirm(describeBackup(parsed))) {
          onToast('أُلغي الاستيراد');
          return;
        }
        if (!(await ensureSafetySnapshot('قبل استيراد ملف JSON', state.levelKey))) {
          onToast('أُلغي الاستيراد: لم تُنشأ نقطة أمان');
          return;
        }
        setSnapshotInfo(getSafetySnapshotInfo());

        if (parsed.archiveVersion && parsed.levels && typeof parsed.levels === 'object') {
          const { saved, failed } = storeImportedLevels(parsed.levels);
          const count = saved.length;
          if (count > 0) {
            restoreHiddenLevelKeys(saved);
            if (saved.includes(state.levelKey)) {
              onReplaceState(loadLevelState(state.levelKey));
            } else {
              onReplaceState(loadLevelState(saved[0]), saved[0]);
            }
          }
          onToast(
            failed
              ? `تعذر حفظ ${failed} من ${count + failed} مستويات: مساحة التخزين في المتصفح غير كافية`
              : `تم استيراد الأرشيف الكامل (${count} مستويات/أسدس) مع حفظ نقطة أمان`
          );
          return;
        }

        if (!parsed.config) throw new Error('Invalid JSON');
        const rawCode = parsed.levelKey || parsed.level;
        const mappedKey = mapLegacyLevelCode(rawCode);
        if (rawCode && !mappedKey) {
          onToast('هذا الملف يخص مستوى غير مدعوم في السلك التأهيلي ولا يمكن خلطه مع المستوى الحالي');
          return;
        }
        if (mappedKey && !CURRICULA[mappedKey]) {
          const { saved } = storeImportedLevels({ [mappedKey]: parsed });
          const annualKey = saved[0];
          if (!annualKey) throw new Error('import failed');
          restoreHiddenLevelKeys([annualKey]);
          onReplaceState(loadLevelState(annualKey), annualKey !== state.levelKey ? annualKey : undefined);
          onToast('تم استيراد معطيات الأسدس ودمجها في الدفتر السنوي، مع حفظ نقطة أمان للرجوع');
          return;
        }
        const targetKey = mappedKey || state.levelKey;
        restoreHiddenLevelKeys([targetKey]);
        const norm = normalizeState(parsed, targetKey);
        onReplaceState(norm, targetKey !== state.levelKey ? targetKey : undefined);
        onToast('تم استيراد البيانات مع حفظ نقطة أمان تلقائية للرجوع عند الحاجة');
      } catch {
        onToast('ملف JSON غير صالح أو تالف');
      }
    };
    reader.readAsText(file);
  };

  const handleResetProgress = async () => {
    if (blockIfReadOnly(onToast)) {
      setConfirmReset(false);
      return;
    }
    if (!(await ensureSafetySnapshot('قبل مسح معطيات المستوى', state.levelKey))) {
      setConfirmReset(false);
      return;
    }
    setSnapshotInfo(getSafetySnapshotInfo());
    onReplaceState({
      ...state,
      real: {},
      freeSessions: [],
      ev: {},
      diagnostic: { dates: {}, notes: {}, tiers: {} },
      bilanSummary: '',
    });
    setConfirmReset(false);
    onToast('تم مسح تواريخ الإنجاز والنقط مع حفظ نقطة أمان احتياطية');
  };

  const handleRestoreSnapshot = async () => {
    if (blockIfReadOnly(onToast)) return;
    const restored = await restoreSafetySnapshot(state.levelKey);
    if (!restored) {
      onToast('تعذر استرجاع نقطة الأمان');
      return;
    }
    onReplaceState(restored);
    onToast('تم استرجاع آخر نقطة أمان بنجاح');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Archive className="w-5 h-5 text-amber-700" />
        <h2 className="text-base font-bold text-slate-900">
          الحفظ المحلي والنسخ الاحتياطي (JSON)
        </h2>
      </div>
      <p className="text-sm text-slate-600">
        جميع معطياتك محفوظة محليا على جهازك فقط ولا تُرسل إلى أي خادم خارجي. يحتفظ التطبيق تلقائيا بنقطة أمان فورية قبل أي استيراد أو مسح للبيانات لإتاحة التراجع بضغطة واحدة.
      </p>

      {snapshotInfo && (
        <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-950">
            <History className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>نقطة أمان تلقائية متاحة:</strong> {snapshotInfo.reason} (
              <span className="ltr-inline font-mono-num">
                {new Date(snapshotInfo.timestamp).toLocaleString('fr-FR')}
              </span>
              )
            </span>
          </div>
          <button
            type="button"
            onClick={handleRestoreSnapshot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-700 text-white rounded-md font-semibold hover:bg-amber-800 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            التراجع واسترجاع الحالة السابقة
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            triggerDownload(
              `${curriculum.level.file}_${isoDate(new Date())}.json`,
              JSON.stringify(state, null, 2),
              'application/json'
            );
            markBackupExported();
            onToast('تم تصدير نسخة هذا المستوى');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-800 text-white rounded-lg hover:bg-teal-900"
        >
          <Download className="w-4 h-4" />
          تصدير هذا المستوى (JSON)
        </button>

        <button
          type="button"
          onClick={() => {
            triggerDownload(
              `archive_cahier_textes_${isoDate(new Date())}.json`,
              exportAllLevelsArchive(),
              'application/json'
            );
            markBackupExported();
            onToast('تم تصدير الأرشيف الشامل لكل المستويات');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50"
        >
          <Archive className="w-4 h-4" />
          تصدير كل المستويات
        </button>

        <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-800 bg-white rounded-lg hover:bg-slate-50 cursor-pointer">
          <Upload className="w-4 h-4" />
          استيراد ملف JSON (أو نسخة سابقة)
          <input type="file" accept=".json" onChange={handleImportJson} hidden />
        </label>
      </div>

      <div className="pt-4 border-t border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center gap-4">
          {!confirmReset && (
            <button
              type="button"
              onClick={() => {
                setConfirmReset(true);
                setConfirmDeleteLevel(false);
                setConfirmFactoryReset(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:text-red-900"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              مسح تواريخ الإنجاز والنقط لهذا المستوى...
            </button>
          )}

          {onDeleteLevels && !confirmDeleteLevel && (
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteLevel(true);
                setConfirmReset(false);
                setConfirmFactoryReset(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:text-red-900"
            >
              <Trash2 className="w-3.5 h-3.5" />
              حذف هذا المستوى وإزالته من التطبيق...
            </button>
          )}

          {onFactoryReset && !confirmFactoryReset && (
            <button
              type="button"
              onClick={() => {
                setConfirmFactoryReset(true);
                setConfirmReset(false);
                setConfirmDeleteLevel(false);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-red-300 bg-red-50/70 text-xs font-bold text-red-800 hover:bg-red-100 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              تصفير التطبيق بالكامل وحذف جميع المعطيات التجريبية...
            </button>
          )}
        </div>

        {confirmReset && (
          <div className="flex flex-wrap items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-xs">
            <span className="text-red-900 font-semibold">
              هل تؤكد مسح كل تواريخ الدروس والفروض لهذا المستوى؟ (تبقى الإعدادات ولوائح التلاميذ محفوظة وتُؤخذ نقطة أمان قبل المسح)
            </span>
            <button
              type="button"
              onClick={handleResetProgress}
              className="px-3 py-1 bg-red-700 text-white rounded font-semibold"
            >
              نعم، امسح
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1 border border-slate-300 bg-white rounded text-slate-700"
            >
              تراجع
            </button>
          </div>
        )}

        {confirmDeleteLevel && onDeleteLevels && (() => {
          const visibleCount = Object.keys(CURRICULA).filter(
            (k) => !hiddenLevelKeys.includes(k) || k === state.levelKey
          ).length;
          const canHideCurrent = visibleCount > 1;
          return (
            <div className="flex flex-wrap items-center gap-2.5 p-3 bg-red-50 border border-red-200 rounded-lg text-xs">
              <span className="text-red-900 font-semibold">
                حذف «{curriculum.level.name}» من الذاكرة المحلية{canHideCurrent ? ' وإزالته من قائمة المستويات' : ''}؟ (تُؤخذ نقطة أمان احتياطية قبل الحذف)
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteLevel(false);
                  void Promise.resolve(onDeleteLevels([state.levelKey], canHideCurrent)).then(() =>
                    setSnapshotInfo(getSafetySnapshotInfo())
                  );
                }}
                className="px-3 py-1 bg-red-700 text-white rounded font-semibold hover:bg-red-800"
              >
                {canHideCurrent ? 'حذف هذا المستوى' : 'مسح بيانات المستوى الحالي'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteLevel(false)}
                className="px-3 py-1 border border-slate-300 bg-white rounded text-slate-700"
              >
                تراجع
              </button>
            </div>
          );
        })()}

        {confirmFactoryReset && onFactoryReset && (
          <div className="p-3.5 bg-red-50 border-2 border-red-300 rounded-lg space-y-2.5 text-xs">
            <div className="text-red-950 leading-relaxed">
              <strong className="block mb-1">
                تأكيد التصفير الشامل للتطبيق وحذف جميع المعطيات التجريبية:
              </strong>
              سيتم حذف جميع المستويات والأقسام المسندة، جداول الحصص، تواريخ الدروس، لوائح التلاميذ والنقط، أوراق الفروض المرفقة (PDF/صور)، نقاط الأمان، وجميع الإعدادات المحلية وإعادة التطبيق إلى حالته الفارغة الأصلية (لا يمكن التراجع بعد التنفيذ).
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={resettingAll}
                onClick={() => {
                  triggerDownload(
                    `archive_avant_reset_${isoDate(new Date())}.json`,
                    exportAllLevelsArchive(),
                    'application/json'
                  );
                  markBackupExported();
                  onToast('تم تنزيل نسخة احتياطية كاملة قبل التصفير');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white text-slate-800 rounded-md font-semibold hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                تصدير نسخة احتياطية أولاً
              </button>
              <button
                type="button"
                disabled={resettingAll}
                onClick={() => {
                  setResettingAll(true);
                  void Promise.resolve(onFactoryReset()).finally(() => {
                    setResettingAll(false);
                    setConfirmFactoryReset(false);
                    setSnapshotInfo(getSafetySnapshotInfo());
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-700 text-white rounded-md font-bold hover:bg-red-800 disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {resettingAll ? 'جارٍ التصفير...' : 'نعم، صفّر التطبيق بالكامل'}
              </button>
              <button
                type="button"
                disabled={resettingAll}
                onClick={() => setConfirmFactoryReset(false)}
                className="px-3 py-1.5 border border-slate-300 bg-white rounded-md text-slate-700 hover:bg-slate-50"
              >
                تراجع
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
