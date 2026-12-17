import {
  planProposal,
  selection,
  type PlanProposal,
  type Selection,
} from '../../domain/planning';
import type { Journal } from '../../domain/quest';
import {
  compatibleSlots,
  budgetFor,
  getDailyContext,
  availableSlots,
  validInstant,
} from './context';
import { roomForExtra } from './energy';
import { contains, lengthOf, overlaps } from './intervals';
import { getPendingOccurrences, isNew, windows } from './scheduler';

export function validatePlan(
  book: Journal,
  proposal: PlanProposal,
  choices: Selection,
  now: Date,
) {
  const plan = planProposal.parse(proposal);
  if (
    plan.status !== 'proposed' ||
    plan.revision !== book.revision ||
    plan.zone !== book.zone
  )
    throw Error('stale');
  const selected = selection.parse(choices);
  if (
    !selected.length ||
    new Set(selected.map((s) => s.id)).size !== selected.length
  )
    throw Error('emptySelection');
  const ctx = getDailyContext(
    book,
    plan.request.day,
    now,
    plan.request.voluntary,
  );
  const candidates = getPendingOccurrences(ctx, plan.request);
  const changes = selected.map((choice) => {
    const action = plan.actions.find((a) => a.id === choice.id);
    const row = candidates.find((o) => o.id === action?.occurrenceId);
    if (
      !row ||
      !action ||
      action.expected !== book.revision ||
      row.snapshot.duration !== action.duration
    )
      throw Error('stale');
    if (choice.duration !== undefined && !row.snapshot.estimated)
      throw Error('invalidSlot');
    const slot = {
      from: choice.from,
      to: choice.from + (choice.duration ?? action.duration),
    };
    return { action, row, slot };
  });
  const slots = availableSlots(
    ctx,
    changes.map((c) => c.row.id),
  );
  let spent = 0;
  for (const [i, { row, slot, action }] of changes.entries()) {
    if (ctx.today > ctx.day) throw Error('stale');
    if (slot.from < ctx.at)
      throw Error(
        slot.from === action.suggested.from ? 'stale' : 'invalidSlot',
      );
    if (
      slot.to > 1440 ||
      !windows(
        row,
        compatibleSlots(
          ctx.contextual,
          slots,
          row.snapshot.context,
          plan.request.allow,
        ),
      ).some((gap) => contains(gap, slot)) ||
      !validInstant(ctx, slot, now)
    )
      throw Error('invalidSlot');
    if (changes.slice(0, i).some((c) => overlaps(slot, c.slot)))
      throw Error('planOverlap');
    if (isNew(row, ctx.day)) spent += slot.to - slot.from;
    else spent += Math.max(0, slot.to - slot.from - action.duration);
  }
  const energy =
    plan.request.energy ?? book.planning.dailyEnergy[ctx.day] ?? 'normal';
  const currentBudget = budgetFor(
    lengthOf(ctx.free),
    book.planning.settings.limits[energy],
  );
  if (spent > plan.budget) throw Error('energyLimit');
  if (spent > currentBudget) throw Error('stale');
  return {
    changes,
    extra:
      plan.recommendations?.some((r) => r.kind === 'optionalExtra') &&
      roomForExtra(
        ctx,
        slots,
        changes.map((c) => c.slot),
        Math.min(plan.budget, currentBudget) - spent,
        now,
      ),
    margin:
      lengthOf(slots) -
      changes.reduce((sum, c) => sum + c.slot.to - c.slot.from, 0),
  };
}
