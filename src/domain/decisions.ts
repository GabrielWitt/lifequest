import { z } from 'zod';

export const reasons = [
  'noTime',
  'noEnergy',
  'rest',
  'unexpected',
  'prioritiesChanged',
  'other',
] as const;
export const justification = z
  .object({
    reason: z.enum(reasons),
    comment: z.string().trim().optional(),
  })
  .refine((v) => v.reason !== 'other' || !!v.comment, { path: ['comment'] });
export type Justification = z.infer<typeof justification>;
const schedule = z.object({
  date: z.iso.date().optional(),
  timing: z.enum(['flexible', 'exact', 'range']),
  start: z.string().optional(),
  end: z.string().optional(),
  timeZone: z.string(),
});
export const decision = z.object({
  occurrenceId: z.string(),
  occurredAt: z.iso.datetime(),
  kind: z.enum([
    'rescheduled',
    'postponed',
    'skipped',
    'justified',
    'cancelled',
  ]),
  previous: z.enum([
    'pending',
    'inProgress',
    'completed',
    'missed',
    'skipped',
    'cancelled',
  ]),
  before: schedule,
  after: schedule,
  justification: justification.optional(),
});
