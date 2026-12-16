import type { BuiltCurriculum } from '../data/curricula';
import type { DiagMastery, DiagnosticItemRaw, LevelCurriculum, SemesterState } from '../types';

export interface DiagnosticPrerequisiteStat {
  diagId: string;
  badge: string;
  ar: string;
  fr: string;
  evaluated: number;
  mastered: number;
  developing: number;
  struggling: number;
  masteryPct: number;
}

export interface DiagnosticClassGridSummary {
  evaluatedStudents: number;
  masteredCount: number;
  developingCount: number;
  strugglingCount: number;
  prereqStats: DiagnosticPrerequisiteStat[];
  weakestPrereqs: DiagnosticPrerequisiteStat[];
  suggestedPlan: string;
}

export function getDiagnosticTargetItems(level: LevelCurriculum): DiagnosticItemRaw[] {
  const filtered = level.diagnosticItems.filter((d) => !['D1', 'D2', 'D3'].includes(d.id));
  return filtered.length > 0 ? filtered : level.diagnosticItems;
}

export function computeStudentDiagTier(
  grid: Record<string, DiagMastery> | undefined,
  studentId: string,
  targetDiagIds: string[]
): 'mastered' | 'developing' | 'struggling' | null {
  if (!grid || !targetDiagIds.length) return null;
  let evaluated = 0;
  let score = 0;
  for (const diagId of targetDiagIds) {
    const val = grid[`${studentId}|${diagId}`];
    if (val === 'M') {
      evaluated++;
      score += 2;
    } else if (val === 'P') {
      evaluated++;
      score += 1;
    } else if (val === 'N') {
      evaluated++;
    }
  }
  if (evaluated === 0) return null;
  const pct = score / (2 * evaluated);
  if (pct >= 0.7) return 'mastered';
  if (pct >= 0.5) return 'developing';
  return 'struggling';
}

export function computeClassDiagnosticGrid(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string
): DiagnosticClassGridSummary {
  const targetItems = getDiagnosticTargetItems(curriculum.level);
  const targetIds = targetItems.map((d) => d.id);
  const classStudents = state.students.filter((s) => s.classId === classId);
  const grid = state.diagnostic.grid;

  let evaluatedStudents = 0;
  let masteredCount = 0;
  let developingCount = 0;
  let strugglingCount = 0;

  for (const st of classStudents) {
    const tier = computeStudentDiagTier(grid, st.id, targetIds);
    if (!tier) continue;
    evaluatedStudents++;
    if (tier === 'mastered') masteredCount++;
    else if (tier === 'developing') developingCount++;
    else strugglingCount++;
  }

  const prereqStats: DiagnosticPrerequisiteStat[] = targetItems.map((item) => {
    let evaluated = 0;
    let mastered = 0;
    let developing = 0;
    let struggling = 0;

    for (const st of classStudents) {
      const val = grid?.[`${st.id}|${item.id}`];
      if (val === 'M') {
        evaluated++;
        mastered++;
      } else if (val === 'P') {
        evaluated++;
        developing++;
      } else if (val === 'N') {
        evaluated++;
        struggling++;
      }
    }

    const masteryPct = evaluated > 0 ? Math.round((100 * mastered) / evaluated) : 0;
    return {
      diagId: item.id,
      badge: item.badge,
      ar: item.ar,
      fr: item.fr,
      evaluated,
      mastered,
      developing,
      struggling,
      masteryPct,
    };
  });

  const weakestPrereqs = prereqStats
    .filter((p) => p.evaluated > 0 && p.masteryPct < 60)
    .sort((a, b) => a.masteryPct - b.masteryPct);

  let suggestedPlan = '';
  if (evaluatedStudents === 0) {
    suggestedPlan = 'لم تُفرَّغ نتائج الرائز التشخيصي في الشبكة الفردية بعد.';
  } else {
    const weakText =
      weakestPrereqs.length > 0
        ? `التركيز على معالجة التعثرات المرصودة في: ${weakestPrereqs
            .map((p) => `${p.ar} (تحكم ${p.masteryPct}%)`)
            .join('، ')}.`
        : 'مستوى التحكم العام في المكتسبات القبلية متوازن (جميع المحاور المقومة ≥ 60%)؛ يُوصى بمراجعة مركزة قبل كل درس.';
    const tierText = `توزيع المتعلمين المقومين (${evaluatedStudents}): فئة التحكم (${masteredCount})، في طور التحكم (${developingCount})، وفئة التعثر (${strugglingCount}) تحتاج إلى أنشطة دعم وقائي موجهة وتمارين متدرجة.`;
    suggestedPlan = `${weakText} ${tierText}`;
  }

  return {
    evaluatedStudents,
    masteredCount,
    developingCount,
    strugglingCount,
    prereqStats,
    weakestPrereqs,
    suggestedPlan,
  };
}
