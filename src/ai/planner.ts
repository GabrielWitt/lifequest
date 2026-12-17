import type { Journal } from '../domain/quest';
import type {
  ContextKind,
  PlanRequest,
  PlanProposal,
  Selection,
} from '../domain/planning';
import { compatibleSlots, getDailyContext } from '../engines/planner/context';
import {
  generateDailyPlan,
  getPendingOccurrences,
} from '../engines/planner/scheduler';
import { validatePlan } from '../engines/planner/review';

export function planningTools(source: Journal, now: Date) {
  const book: Journal = JSON.parse(JSON.stringify(source));
  return {
    getDailyContext: (date: string, voluntary = false) =>
      getDailyContext(book, date, now, voluntary),
    getAvailableSlots: (
      date: string,
      context?: ContextKind,
      voluntary = false,
    ) => {
      const ctx = getDailyContext(book, date, now, voluntary);
      return context
        ? compatibleSlots(ctx.contextual, ctx.free, context)
        : ctx.free;
    },
    getPendingOccurrences: (input: PlanRequest) =>
      getPendingOccurrences(
        getDailyContext(book, input.day, now, input.voluntary),
        input,
      ),
    getEnergyAdviceHistory: (date: string) =>
      book.planning.feedback
        .filter(
          (event) =>
            event.kind === 'generated' &&
            event.day === date &&
            event.recommendations,
        )
        .map(({ planId, at, energy, recommendations }) => ({
          planId,
          at,
          energy,
          recommendations,
        })),
    generateDailyPlan: (input: PlanRequest) =>
      generateDailyPlan(book, input, now),
    validatePlan: (proposal: PlanProposal, choices: Selection) =>
      validatePlan(book, proposal, choices, now),
  };
}
export type PlanningTools = ReturnType<typeof planningTools>;
