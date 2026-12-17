import type { Journal, QuestOccurrence } from '../../domain/quest';
import {
  planProposal,
  request,
  type PlanRequest,
  type PlanProposal,
  type Span,
} from '../../domain/planning';
import {
  availableSlots,
  compatibleSlots,
  timeSummary,
  fixedSlot,
  getDailyContext,
  validInstant,
  type DailyContext,
} from './context';
import { intersect, lengthOf } from './intervals';
import { energyAdvice, roomForExtra } from './energy';
import { compare, rank } from './priority';

export function getPendingOccurrences(ctx: DailyContext, input: PlanRequest) {
  return [
    ...ctx.pending.filter(
      (o) => !o.snapshot.start || input.move.includes(o.id),
    ),
    ...ctx.late.filter((o) => input.overdue.includes(o.id)),
  ];
}
export function isNew(row: QuestOccurrence, day: string) {
  return !row.snapshot.start || row.localDate !== day;
}
export function windows(row: QuestOccurrence, slots: Span[]) {
  const range =
    row.snapshot.timing === 'range' ? fixedSlot(row) : row.snapshot.window;
  return range ? intersect(slots, [range]) : slots;
}
function findSlot(
  ctx: DailyContext,
  row: QuestOccurrence,
  slots: Span[],
  now: Date,
) {
  const q = row.snapshot;
  const options = windows(row, slots);
  const focus = q.difficulty === 'hard' || q.difficulty === 'extraordinary';
  if (focus)
    options.sort((a, b) => b.to - b.from - (a.to - a.from) || a.from - b.from);
  for (const gap of options) {
    // Leave review time where it fits without dropping an otherwise viable task.
    const start =
      ctx.day === ctx.today &&
      gap.from === ctx.at &&
      gap.from + 5 + q.duration <= gap.to
        ? gap.from + 5
        : gap.from;
    for (let from = start; from + q.duration <= gap.to; from++) {
      const slot = { from, to: from + q.duration };
      if (validInstant(ctx, slot, now))
        return {
          slot,
          placement: focus ? ('focusFit' as const) : ('firstFit' as const),
        };
    }
  }
}

export function generateDailyPlan(
  book: Journal,
  input: PlanRequest,
  now: Date,
): PlanProposal {
  const params = request.parse(input);
  const ctx = getDailyContext(book, params.day, now, params.voluntary);
  if (!ctx.configured) throw Error('needsHours');
  if (ctx.day < ctx.today) throw Error('pastDay');
  const energy =
    params.energy ?? book.planning.dailyEnergy[ctx.day] ?? 'normal';
  const { free, budget, over } = timeSummary(
    ctx,
    book.planning.settings.limits[energy],
  );
  if (over) ctx.conflicts.push({ id: ctx.day, kind: 'overBudget' });
  const candidates = getPendingOccurrences(ctx, params)
    .map((o) => rank(o, ctx.today, now, undefined, ctx.rest))
    .sort((a, b) => compare(a, b, energy));
  const id = [book.revision, ctx.day, now.toISOString()].join('/');
  const actions: PlanProposal['actions'] = [];
  const unscheduled: PlanProposal['unscheduled'] = [];
  let spent = 0;
  for (const { row, score, factors } of candidates) {
    const q = row.snapshot;
    const occurrenceId = row.id;
    const original = { day: row.localDate ?? ctx.day, slot: fixedSlot(row) };
    const fresh = isNew(row, ctx.day);
    const slots = availableSlots(
      ctx,
      [...actions.map((a) => a.occurrenceId), row.id],
      actions.map((a) => a.suggested),
    );
    const compatible = compatibleSlots(
      ctx.contextual,
      slots,
      q.context,
      params.allow,
    );
    const fit = findSlot(ctx, row, compatible, now);
    if (!fit && ctx.contextual.length && findSlot(ctx, row, slots, now)) {
      unscheduled.push({ occurrenceId, why: 'contextUnavailable' });
      continue;
    }
    if (!fit) {
      const why = ctx.rest
        ? 'restDay'
        : q.timing === 'range' || q.window
          ? 'outsideRange'
          : 'noSpace';
      unscheduled.push({ occurrenceId, why });
      continue;
    }
    if (fresh && spent + q.duration > budget) {
      unscheduled.push({ occurrenceId, why: 'energyLimit' });
      continue;
    }
    if (
      !fresh &&
      original.slot?.from === fit.slot.from &&
      original.slot.to === fit.slot.to
    ) {
      unscheduled.push({ occurrenceId, why: 'noChange' });
      continue;
    }
    if (fresh) spent += q.duration;
    actions.push({
      id: id + '/' + row.id,
      occurrenceId,
      expected: book.revision,
      original,
      suggested: fit.slot,
      duration: q.duration,
      estimated: !!q.estimated,
      score,
      factors,
      placement: fit.placement,
    });
  }
  const slots = availableSlots(
    ctx,
    actions.map((a) => a.occurrenceId),
  );
  const total = actions.reduce((sum, a) => sum + a.duration, 0);
  const extra =
    energy === 'high' &&
    !over &&
    roomForExtra(
      ctx,
      slots,
      actions.map((a) => a.suggested),
      budget - spent,
      now,
    );
  const recommendations = energyAdvice(
    energy,
    candidates.map((c) => c.row),
    extra,
  );
  return planProposal.parse({
    recommendations,
    id,
    algorithm: 'greedy-1',
    createdAt: now.toISOString(),
    revision: book.revision,
    zone: book.zone,
    energy,
    request: params,
    status: 'proposed',
    slots,
    free,
    budget,
    total,
    margin: lengthOf(slots) - total,
    actions,
    unscheduled,
    conflicts: ctx.conflicts,
  });
}
