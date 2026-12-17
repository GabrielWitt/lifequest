import { DeterministicProvider } from '../../ai/providers';
import { planningTools } from '../../ai/planner';
import type { Journal } from '../../domain/quest';
import {
  settings,
  planning,
  type Energy,
  type Planning,
  type PlanRequest,
  type Selection,
  type Settings,
  type Feedback,
  type PlanProposal,
} from '../../domain/planning';
import { collision } from './pauses';
import { apply } from '../quests';
import { localDay } from '../recurrence/dates';
import { compatibleZone } from './context';
import { clock } from './intervals';
import { validatePlan } from './review';

export function needsCheck(state: Planning, day: string) {
  return !state.checks[day] && !state.dailyEnergy[day];
}
function recordEnergy(
  state: Planning,
  day: string,
  level: Energy | undefined,
  at: string,
  feedback: Feedback[],
) {
  const dailyEnergy = { ...state.dailyEnergy };
  if (level) dailyEnergy[day] = level;
  else delete dailyEnergy[day];
  const checks = { ...state.checks };
  checks[day] = {
    status: level ? 'answered' : 'skipped',
    createdAt: checks[day]?.createdAt ?? at,
    updatedAt: at,
  };
  feedback.push({
    kind: level ? 'energy' : 'energySkipped',
    at,
    day,
    energy: level,
  });
  return { checks, dailyEnergy };
}
export type PlanningCommand =
  | { kind: 'checkIn'; day: string; level?: Energy }
  | { kind: 'saveHours'; zone?: string; settings: Settings; revision: number }
  | { kind: 'generatePlan'; input: PlanRequest }
  | { kind: 'applyPlan'; id: string; choices: Selection; comment?: string }
  | { kind: 'rejectPlan'; id: string; comment?: string };

function currentPlan(book: Journal, id: string) {
  const plan = book.planning.latest;
  if (
    !plan ||
    plan.id !== id ||
    plan.revision !== book.revision ||
    plan.status !== 'proposed'
  )
    throw Error('stale');
  return plan;
}
function closeReview(
  book: Journal,
  plan: PlanProposal,
  events: Feedback[],
  status: 'applied' | 'rejected',
) {
  return {
    ...book,
    planning: {
      ...book.planning,
      latest: { ...plan, status },
      feedback: book.planning.feedback.concat(events),
    },
  };
}
export function applyApprovedPlan(
  book: Journal,
  id: string,
  choices: Selection,
  now: Date,
  comment?: string,
): Journal {
  const plan = currentPlan(book, id);
  const { changes } = validatePlan(book, plan, choices, now);
  const day = plan.request.day,
    at = now.toISOString();
  const base = { day, at, planId: id };
  const events: Feedback[] = [
    {
      ...base,
      kind:
        changes.length === plan.actions.length
          ? 'accepted'
          : 'partiallyAccepted',
      comment,
    },
  ];
  let next = book;
  for (const action of plan.actions) {
    const entry = changes.find((c) => c.action.id === action.id);
    const detail = { ...base, actionId: action.id };
    if (!entry) {
      events.push({ ...detail, kind: 'discarded' });
      continue;
    }
    const { row, slot } = entry;
    const duration = slot.to - slot.from;
    const edited = duration !== action.duration;
    if (slot.from !== action.suggested.from || edited)
      events.push({ ...detail, kind: 'modified', from: slot.from, duration });
    events.push({ ...detail, kind: 'selected', from: slot.from });
    const window =
      row.snapshot.timing === 'range'
        ? (action.original.slot ?? undefined)
        : row.snapshot.window;
    next = apply(
      next,
      {
        kind: 'single',
        target: row,
        data: {
          ...row.snapshot,
          duration,
          estimated: edited ? false : row.snapshot.estimated,
          window,
          date: day,
          start: clock(slot.from),
          end: undefined,
          timing: 'exact',
        },
      },
      localDay(book.zone, now),
      at,
    );
  }
  return closeReview(next, plan, events, 'applied');
}
export function rejectPlan(
  book: Journal,
  id: string,
  now: Date,
  comment?: string,
): Journal {
  const plan = currentPlan(book, id);
  const base = { day: plan.request.day, at: now.toISOString(), planId: id };
  return closeReview(
    book,
    plan,
    [
      { ...base, kind: 'rejected', comment },
      ...plan.actions.map((a) => ({
        ...base,
        kind: 'discarded' as const,
        actionId: a.id,
      })),
    ],
    'rejected',
  );
}

export function handlePlanning(
  book: Journal,
  command: PlanningCommand,
  now: Date,
): Journal {
  const at = now.toISOString();
  const state = book.planning;
  const feedback = state.feedback.slice();
  if (command.kind === 'applyPlan')
    return applyApprovedPlan(
      book,
      command.id,
      command.choices,
      now,
      command.comment,
    );
  if (command.kind === 'rejectPlan')
    return rejectPlan(book, command.id, now, command.comment);
  if (state.latest?.status === 'proposed')
    feedback.push({ kind: 'stale', at, planId: state.latest.id });
  if (command.kind === 'checkIn') {
    if (command.day !== localDay(book.zone, now)) throw Error('stale');
    const energy = recordEnergy(
      state,
      command.day,
      command.level,
      at,
      feedback,
    );
    return {
      ...book,
      planning: {
        ...state,
        ...energy,
        feedback,
        latest:
          state.latest?.status === 'proposed'
            ? { ...state.latest, status: 'stale' }
            : state.latest,
      },
    };
  }
  if (command.kind === 'saveHours') {
    const rules = command.settings.rules;
    if (rules.some((r, i) => collision(rules, r, i)))
      throw Error('pauseOverlap');
    if (command.revision !== book.revision) throw Error('stale');
    if (command.zone !== undefined && command.zone !== book.zone) {
      const zone = command.zone;
      if (!compatibleZone(book.zone, zone, now)) throw Error('invalidZone');
      book = {
        ...book,
        zone,
        quests: book.quests.map((q) =>
          q.archived ? q : { ...q, timeZone: zone },
        ),
        records: Object.fromEntries(
          Object.entries(book.records).map(([id, o]) => [
            id,
            o.status === 'pending' || o.status === 'inProgress'
              ? {
                  ...o,
                  timeZone: zone,
                  snapshot: { ...o.snapshot, timeZone: zone },
                }
              : o,
          ]),
        ),
      };
    }
    feedback.push({ kind: 'availability', at });
    return {
      ...book,
      planning: {
        ...state,
        settings: settings.parse(command.settings),
        feedback,
        latest:
          state.latest?.status === 'proposed'
            ? { ...state.latest, status: 'stale' }
            : state.latest,
      },
    };
  }
  // Reserve the revision that will hold this proposal, without changing quest times.
  const tools = planningTools({ ...book, revision: book.revision + 1 }, now);
  const latest = new DeterministicProvider().generateDailyPlan(
    tools,
    command.input,
  );
  const { energy, day } = latest.request;
  const declaration =
    energy && state.dailyEnergy[day] !== energy
      ? recordEnergy(state, day, energy, at, feedback)
      : {};
  feedback.push({
    kind: 'generated',
    energy: latest.energy,
    recommendations: latest.recommendations,
    reason: latest.request.reason,
    day,
    at,
    planId: latest.id,
  });
  return {
    ...book,
    planning: planning.parse({ ...state, ...declaration, feedback, latest }),
  };
}
