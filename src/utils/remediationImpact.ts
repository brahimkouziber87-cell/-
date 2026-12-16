import type { BuiltCurriculum } from '../data/curricula';
import type { SemesterState } from '../types';

export interface RemediationStudentDelta {
  studentId: string;
  fullName: string;
  fromGrade: number;
  toGrade: number;
  delta: number;
}

export interface RemediationTransition {
  fromEvalId: string;
  toEvalId: string;
  semester: 1 | 2;
  pairedCount: number;
  avgDelta: number;
  strugglingBefore: number;
  criticalBefore: number;
  recoveredCount: number;
  recoveryPct: number | null;
  improvedStrugglingCount: number;
  strugglingAvgDelta: number | null;
  improvedStudents: RemediationStudentDelta[];
  persistentStruggling: RemediationStudentDelta[];
}

export function computeClassRemediationImpact(
  state: SemesterState,
  curriculum: BuiltCurriculum,
  classId: string
): RemediationTransition[] {
  const classStudents = state.students.filter((st) => st.classId === classId);
  if (!classStudents.length) return [];

  const dsBySem = new Map<1 | 2, string[]>([
    [1, []],
    [2, []],
  ]);
  curriculum.level.evals
    .filter((e) => e.type === 'DS')
    .forEach((e) => {
      const sem: 1 | 2 = (e.semester ?? 1) === 2 ? 2 : 1;
      dsBySem.get(sem)!.push(e.id);
    });

  const transitions: RemediationTransition[] = [];

  ([1, 2] as const).forEach((sem) => {
    const ids = dsBySem.get(sem) || [];
    for (let i = 0; i < ids.length - 1; i++) {
      const fromEvalId = ids[i];
      const toEvalId = ids[i + 1];

      const paired: RemediationStudentDelta[] = [];
      for (const st of classStudents) {
        const g1 = st.grades[fromEvalId];
        const g2 = st.grades[toEvalId];
        if (
          typeof g1 === 'number' &&
          Number.isFinite(g1) &&
          g1 >= 0 &&
          g1 <= 20 &&
          typeof g2 === 'number' &&
          Number.isFinite(g2) &&
          g2 >= 0 &&
          g2 <= 20
        ) {
          paired.push({
            studentId: st.id,
            fullName: st.fullName,
            fromGrade: g1,
            toGrade: g2,
            delta: Number((g2 - g1).toFixed(2)),
          });
        }
      }

      if (paired.length === 0) continue;

      const avgDelta =
        paired.reduce((acc, p) => acc + p.delta, 0) / paired.length;
      const strugglingList = paired.filter((p) => p.fromGrade < 10);
      const criticalBefore = paired.filter((p) => p.fromGrade < 8).length;
      const recoveredCount = strugglingList.filter((p) => p.toGrade >= 10).length;
      const improvedStrugglingCount = strugglingList.filter(
        (p) => p.toGrade > p.fromGrade
      ).length;
      const strugglingAvgDelta =
        strugglingList.length > 0
          ? strugglingList.reduce((acc, p) => acc + p.delta, 0) /
            strugglingList.length
          : null;
      const recoveryPct =
        strugglingList.length > 0
          ? Math.round((100 * recoveredCount) / strugglingList.length)
          : null;

      const improvedStudents = paired
        .filter((p) => p.delta > 0)
        .sort((a, b) => b.delta - a.delta)
        .slice(0, 8);

      const persistentStruggling = paired
        .filter((p) => p.fromGrade < 10 && p.toGrade < 10)
        .sort((a, b) => a.toGrade - b.toGrade);

      transitions.push({
        fromEvalId,
        toEvalId,
        semester: sem,
        pairedCount: paired.length,
        avgDelta,
        strugglingBefore: strugglingList.length,
        criticalBefore,
        recoveredCount,
        recoveryPct,
        improvedStrugglingCount,
        strugglingAvgDelta,
        improvedStudents,
        persistentStruggling,
      });
    }
  });

  return transitions;
}
