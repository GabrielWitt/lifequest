import type { QuestOccurrence } from '../../domain/quest';
import { difficultyAffinity } from './energy';
import type { Energy, Factor } from '../../domain/planning';
import { effectiveRequired } from './pauses';
import { overdue } from './index';
import { resolveClock } from '../recurrence/time';
export const weights = {
  priority: { low: 10, medium: 20, high: 30, urgent: 40 },
  required: 15,
  overdue: 15,
  due24: 20,
  due72: 10,
};
export function rank(
  row: QuestOccurrence,
  today: string,
  now: Date,
  points = weights,
  rest = !!row.pauseExcused,
) {
  const q = row.snapshot;
  const factors: Factor[] = [
    { key: 'priority', points: points.priority[q.priority] },
  ];
  if (effectiveRequired(row, rest))
    factors.push({ key: 'required', points: points.required });
  if (overdue(row, today))
    factors.push({ key: 'overdue', points: points.overdue });
  if (q.deadline) {
    const remaining =
      Date.parse(resolveClock(q.deadline, '23:59', row.timeZone).instant) -
      now.getTime();
    if (remaining >= 0 && remaining <= 72 * 3600000) {
      const key = remaining <= 24 * 3600000 ? 'due24' : 'due72';
      factors.push({ key, points: points[key] });
    }
  }
  return { row, factors, score: factors.reduce((n, f) => n + f.points, 0) };
}
export function compare(
  a: ReturnType<typeof rank>,
  b: ReturnType<typeof rank>,
  energy?: Energy,
) {
  const byScore = b.score - a.score;
  if (byScore) return byScore;
  if (energy) {
    const urgent =
      Number(b.row.snapshot.priority === 'urgent') -
      Number(a.row.snapshot.priority === 'urgent');
    if (urgent) return urgent;
    const mandatory =
      Number(b.factors.some((f) => f.key === 'required')) -
      Number(a.factors.some((f) => f.key === 'required'));
    if (mandatory) return mandatory;
    const affinity =
      difficultyAffinity(energy, b.row.snapshot.difficulty) -
      difficultyAffinity(energy, a.row.snapshot.difficulty);
    if (affinity) return affinity;
  }
  const order = a.row.snapshot.createdAt.localeCompare(
    b.row.snapshot.createdAt,
  );
  return order || (a.row.id < b.row.id ? -1 : a.row.id > b.row.id ? 1 : 0);
}
