import type { Energy, EnergyAdvice, Span } from '../../domain/planning';
import type { QuestOccurrence } from '../../domain/quest';
import { validInstant, type DailyContext } from './context';
import { subtract } from './intervals';

type Difficulty = QuestOccurrence['snapshot']['difficulty'];
const affinity: Record<Energy, Record<Difficulty, number>> = {
  low: { trivial: 1, easy: 1, normal: 0, hard: -1, extraordinary: -1 },
  normal: { trivial: 0, easy: 0, normal: 1, hard: 0, extraordinary: 0 },
  high: { trivial: 0, easy: 0, normal: 0, hard: 1, extraordinary: 1 },
};
export function difficultyAffinity(energy: Energy, difficulty: Difficulty) {
  return affinity[energy][difficulty];
}

export function roomForExtra(
  ctx: DailyContext,
  slots: Span[],
  assigned: Span[],
  remaining: number,
  now: Date,
) {
  if (remaining <= 0) return false;
  return subtract(slots, assigned).some((gap) => {
    // A civil minute can be missing or already past at a timezone transition.
    for (let from = gap.from; from < gap.to; from++) {
      if (validInstant(ctx, { from, to: from + 1 }, now)) return true;
    }
    return false;
  });
}

export function energyAdvice(
  energy: Energy,
  candidates: QuestOccurrence[],
  extra: boolean,
): EnergyAdvice[] {
  if (energy === 'normal')
    return [{ kind: 'balanceLoad' }, { kind: 'keepBreaks' }];
  if (energy === 'high') {
    const advice: EnergyAdvice[] = [
      { kind: 'importantStep' },
      { kind: 'keepBreaks' },
    ];
    if (extra) advice.push({ kind: 'optionalExtra' });
    return advice;
  }
  const advice: EnergyAdvice[] = [
    { kind: 'essentialsFirst' },
    { kind: 'reduceOptional' },
    { kind: 'earlyRest' },
  ];
  for (const row of candidates) {
    if (difficultyAffinity(energy, row.snapshot.difficulty) < 0)
      advice.push({ kind: 'reviewEffort', occurrenceId: row.id });
  }
  return advice;
}
