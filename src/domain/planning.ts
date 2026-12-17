import { z } from 'zod';

export const energies = ['low', 'normal', 'high'] as const;
export const restricted = ['workBlock', 'study', 'personal'] as const;
export const contexts = ['general', ...restricted] as const;
export type ContextKind = (typeof contexts)[number];
export const intervalKinds = [
  ...restricted,
  'activeTime',
  'availableTime',
  'protectedTime',
  'breakTime',
] as const;
export const blockKinds = [...intervalKinds, 'restDay'] as const;
export const intervalPurposes = [
  'personal',
  'workBlock',
  'study',
  'meal',
  'pause',
] as const;
export const purposes = [...intervalPurposes, 'vacation', 'sick'] as const;
const energy = z.enum(energies);
export type Energy = z.infer<typeof energy>;
export const minute = z.number().int().min(0).max(1439);
export const span = z
  .object({ from: minute, to: z.number().int().min(1).max(1440) })
  .refine((v) => v.from < v.to);
export type Span = z.infer<typeof span>;
export const rule = span
  .safeExtend({
    legacy: z
      .object({ kind: z.enum(blockKinds), purpose: z.enum(purposes) })
      .optional(),
    kind: z.enum(blockKinds),
    comment: z.string().trim().max(500).optional(),
    purpose: z.enum(purposes),
    days: z.array(z.number().int().min(0).max(6)),
    date: z.iso.date().optional(),
    until: z.iso.date().optional(),
  })
  .refine((r) =>
    r.kind === 'restDay'
      ? r.from === 0 && r.to === 1440
      : r.purpose !== 'sick' && r.purpose !== 'vacation',
  )
  .refine((r) =>
    r.date ? !r.until || r.date <= r.until : !!r.days.length && !r.until,
  );
export type Rule = z.infer<typeof rule>;
export const intervalRule = rule.refine(
  (r) => r.kind !== 'restDay' && !r.legacy,
);

function migrateRule(value: unknown) {
  if (
    !value ||
    typeof value !== 'object' ||
    !('kind' in value) ||
    !('purpose' in value) ||
    !('from' in value) ||
    !('to' in value)
  )
    return value;
  const { kind, purpose, from, to } = value;
  if (kind !== 'restDay' && purpose !== 'vacation' && purpose !== 'sick')
    return value;
  if (from === 0 && to === 1440) return { ...value, kind: 'restDay' };
  return {
    ...value,
    kind: 'breakTime',
    purpose: 'pause',
    legacy: { kind, purpose },
  };
}
export function upgradePlanning(value: unknown) {
  if (
    !value ||
    typeof value !== 'object' ||
    !('version' in value) ||
    !('settings' in value)
  )
    return value;
  const { settings } = value;
  if (
    !settings ||
    typeof settings !== 'object' ||
    !('rules' in settings) ||
    !Array.isArray(settings.rules)
  )
    return value;
  const upgraded = value.version === 1 ? { ...value, version: 2 } : value;
  if ('restVersion' in upgraded) return upgraded;
  return {
    ...upgraded,
    restVersion: 1,
    settings: { ...settings, rules: settings.rules.map(migrateRule) },
  };
}

const percent = z.number().int().min(1).max(100);
export const settings = z.object({
  rules: z.array(rule),
  limits: z
    .object({ low: percent, normal: percent, high: percent })
    .refine((l) => l.low <= l.normal && l.normal <= l.high),
});
export type Settings = z.infer<typeof settings>;
export const defaults: Settings = {
  rules: [],
  limits: { low: 60, normal: 80, high: 90 },
};
export const causes = [
  'organize',
  'replan',
  'delayed',
  'newActivity',
  'newCommitment',
  'energyChanged',
  'lessTime',
] as const;
export const request = z.object({
  voluntary: z.boolean().optional(),
  day: z.iso.date(),
  reason: z.enum(causes),
  energy: energy.optional(),
  allow: z.array(z.enum(restricted)).optional(),
  move: z.array(z.string()),
  overdue: z.array(z.string()),
});
export type PlanRequest = z.infer<typeof request>;
const revision = z.number().int().nonnegative();
const factor = z.object({
  key: z.enum(['priority', 'required', 'overdue', 'due24', 'due72']),
  points: z.number(),
});
export type Factor = z.infer<typeof factor>;
export const action = z.object({
  id: z.string(),
  occurrenceId: z.string(),
  expected: revision,
  original: z.object({ day: z.iso.date(), slot: span.nullable() }),
  suggested: span,
  duration: z.number().int().positive(),
  estimated: z.boolean(),
  score: z.number(),
  factors: z.array(factor),
  placement: z.enum(['firstFit', 'focusFit']),
});
export type PlanAction = z.infer<typeof action>;
const energyAdvice = z.union([
  z.strictObject({
    kind: z.enum([
      'essentialsFirst',
      'reduceOptional',
      'earlyRest',
      'balanceLoad',
      'keepBreaks',
      'importantStep',
      'optionalExtra',
    ]),
  }),
  z.strictObject({
    kind: z.literal('reviewEffort'),
    occurrenceId: z.string().min(1),
  }),
]);
export type EnergyAdvice = z.infer<typeof energyAdvice>;
export const planProposal = z.object({
  recommendations: z.array(energyAdvice).optional(),
  id: z.string(),
  algorithm: z.literal('greedy-1'),
  createdAt: z.iso.datetime(),
  revision,
  zone: z.string(),
  energy,
  request,
  status: z.enum([
    'proposed',
    'accepted',
    'partiallyAccepted',
    'rejected',
    'applied',
    'stale',
  ]),
  slots: z.array(span),
  free: revision,
  budget: revision,
  total: revision,
  margin: revision,
  actions: z.array(action),
  unscheduled: z.array(
    z.object({
      occurrenceId: z.string(),
      why: z.enum([
        'noSpace',
        'contextUnavailable',
        'energyLimit',
        'outsideRange',
        'restDay',
        'noChange',
      ]),
    }),
  ),
  conflicts: z.array(
    z.object({
      id: z.string(),
      other: z.string().optional(),
      kind: z.enum([
        'outsideHours',
        'contextMismatch',
        'overBudget',
        'fixedOverlap',
        'protectedOverlap',
        'overloaded',
      ]),
    }),
  ),
});
export type PlanProposal = z.infer<typeof planProposal>;
export const selection = z.array(
  z.strictObject({
    id: z.string(),
    duration: z.number().int().min(1).max(1440).optional(),
    from: minute,
  }),
);
export type Selection = z.infer<typeof selection>;
const feedback = z.object({
  recommendations: z.array(energyAdvice).optional(),
  reason: z.enum(causes).optional(),
  at: z.iso.datetime(),
  day: z.iso.date().optional(),
  kind: z.enum([
    'generated',
    'accepted',
    'partiallyAccepted',
    'rejected',
    'selected',
    'discarded',
    'modified',
    'energy',
    'availability',
    'energySkipped',
    'stale',
  ]),
  planId: z.string().optional(),
  actionId: z.string().optional(),
  energy: energy.optional(),
  from: minute.optional(),
  duration: z.number().int().positive().optional(),
  comment: z.string().trim().max(500).optional(),
});
export type Feedback = z.infer<typeof feedback>;
export const planning = z.object({
  version: z.literal(2),
  restVersion: z.literal(1),
  checks: z
    .record(
      z.iso.date(),
      z.object({
        status: z.enum(['answered', 'skipped']),
        createdAt: z.iso.datetime(),
        updatedAt: z.iso.datetime(),
      }),
    )
    .default({}),
  settings,
  dailyEnergy: z.record(z.iso.date(), energy),
  latest: planProposal.optional(),
  feedback: z.array(feedback),
});
export type Planning = z.infer<typeof planning>;
export function initialPlanning(): Planning {
  return planning.parse({
    version: 2,
    restVersion: 1,
    settings: defaults,
    dailyEnergy: {},
    feedback: [],
  });
}
