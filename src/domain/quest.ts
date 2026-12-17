import {
  upgradePlanning,
  contexts,
  span,
  planning,
  initialPlanning,
} from './planning';
import { decision } from './decisions';
import { z } from 'zod';
export const categories = [
  'spiritual',
  'vitality',
  'wisdom',
  'survival',
  'resources',
  'fellowship',
  'mastery',
] as const;
export const levels = [
  'trivial',
  'easy',
  'normal',
  'hard',
  'extraordinary',
] as const;
export const rewards = {
  trivial: 5,
  easy: 10,
  normal: 25,
  hard: 50,
  extraordinary: 100,
} as const;
export const priorities = ['low', 'medium', 'high', 'urgent'] as const;
export const patterns = [
  'once',
  'daily',
  'workdays',
  'weekly',
  'monthly',
  'interval',
  'selected',
] as const;
export const timings = ['flexible', 'exact', 'range'] as const;
export const statuses = [
  'pending',
  'inProgress',
  'completed',
  'missed',
  'skipped',
  'cancelled',
] as const;
export const dateSchema = z.iso
  .date()
  .refine((d) => d >= '1900-01-01' && d <= '9998-12-31');
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const fields = z.object({
  title: z.string().trim().min(1).max(150),
  description: z.string().max(3000),
  context: z.enum(contexts).default('general'),
  category: z.enum(categories),
  difficulty: z.enum(levels),
  priority: z.enum(priorities),
  duration: z.number().int().min(1).max(1440),
  required: z.boolean(),
  epicId: z.string().min(1).optional(),
  date: dateSchema.optional(),
  deadline: dateSchema.optional(),
  window: span.optional(),
  estimated: z.boolean().optional(),
  timing: z.enum(timings),
  start: clock.optional(),
  end: clock.optional(),
  repeat: z.enum(patterns),
  until: dateSchema.optional(),
  every: z.number().int().min(1).max(365),
  weekdays: z.array(z.number().int().min(0).max(6)),
});
export type Draft = z.infer<typeof fields>;
function validate(d: Draft, ctx: z.RefinementCtx) {
  const fail = (field: keyof Draft) =>
    ctx.addIssue({ code: 'custom', path: [field] });
  if (d.repeat !== 'once' && !d.date) fail('date');
  if (d.until && (!d.date || d.until < d.date || d.repeat === 'once'))
    fail('until');
  if (d.repeat === 'selected' && !d.weekdays.length) fail('weekdays');
  if (
    d.date &&
    d.until &&
    (d.repeat === 'selected' || d.repeat === 'workdays')
  ) {
    const first = new Date(d.date + 'T12:00Z').getUTCDay();
    const days = d.repeat === 'workdays' ? [1, 2, 3, 4, 5] : d.weekdays;
    const span = (Date.parse(d.until) - Date.parse(d.date)) / 86400000;
    if (days.length && !days.some((n) => (n - first + 7) % 7 <= span))
      fail('until');
  }
  if (d.timing === 'flexible' && d.start) fail('start');
  if (d.timing !== 'range' && d.end) fail('end');
  if (d.timing !== 'flexible' && !d.start) fail('start');
  if (d.timing === 'range' && (!d.end || !d.start || d.end <= d.start))
    fail('end');
}
export function requiredField(key: keyof Draft, d: Draft) {
  switch (key) {
    case 'date':
      return d.repeat !== 'once';
    case 'start':
      return d.timing !== 'flexible';
    case 'end':
      return d.timing === 'range';
    case 'weekdays':
      return d.repeat === 'selected';
    case 'every':
      return d.repeat === 'interval';
    case 'description':
      return false;
    default:
      return !fields.shape[key].safeParse(undefined).success;
  }
}
export const draft = fields.superRefine(validate);
export const definition = fields
  .extend({
    id: z.string().min(1),
    seriesId: z.string().optional(),
    timeZone: z.string().min(1),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    archived: z.boolean(),
    xp: z.number(),
    before: dateSchema.optional(),
    excluded: z.array(dateSchema).optional(),
  })
  .superRefine(validate);
export type Quest = z.infer<typeof definition>;
const occurrence = z.object({
  id: z.string(),
  questId: z.string(),
  localDate: dateSchema.optional(),
  timeZone: z.string(),
  pauseExcused: z.boolean().optional(),
  restExcuse: z
    .object({ date: dateSchema, type: z.enum(['pause', 'sick', 'vacation']) })
    .optional(),
  status: z.enum(statuses),
  snapshot: definition,
  completedAt: z.iso.datetime().optional(),
  previous: z.enum(['pending', 'inProgress']).optional(),
  cycle: z.number().int().nonnegative(),
});
export type QuestOccurrence = z.infer<typeof occurrence>;
export const ledgerEvent = z.object({
  operationId: z.string(),
  occurrenceId: z.string(),
  kind: z.enum(['completed', 'reopened']),
  occurredAt: z.iso.datetime(),
  potential: z.number(),
});
export interface ExperienceLedgerConsumer {
  acceptOnce(event: Readonly<z.infer<typeof ledgerEvent>>): Promise<void>;
}
export const journal = z
  .object({
    version: z.literal(2),
    planning: z.preprocess(upgradePlanning, planning).default(initialPlanning),
    changes: z.array(decision),
    revision: z.number().int().nonnegative(),
    zone: z.string().min(1),
    nextId: z.number().int().positive(),
    quests: z.array(definition),
    records: z.record(z.string(), occurrence),
    events: z.array(ledgerEvent),
    closedThrough: dateSchema.optional(),
  })
  .refine((book) => {
    const ids = new Set(book.quests.map((q) => q.id));
    if (ids.size !== book.quests.length || ids.has('q' + book.nextId))
      return false;
    if (
      !book.quests.every(
        (q) =>
          q.xp === rewards[q.difficulty] &&
          (q.repeat !== 'once' || q.archived || !!book.records[q.id]),
      )
    )
      return false;
    return Object.entries(book.records).every(
      ([id, item]) =>
        item.id === id &&
        ids.has(item.questId) &&
        item.snapshot.id === item.questId &&
        (item.status === 'completed') ===
          Boolean(item.completedAt && item.previous),
    );
  });
export type Journal = z.infer<typeof journal>;
export function migrate(raw: unknown) {
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'version' in raw &&
    raw.version === 1
  ) {
    return journal.parse({ ...raw, version: 2, changes: [] });
  }
  return journal.parse(raw);
}
export function blank(date?: string): Draft {
  return {
    title: '',
    description: '',
    context: 'general',
    category: 'mastery',
    difficulty: 'normal',
    priority: 'medium',
    duration: 30,
    estimated: true,
    required: true,
    date,
    timing: 'flexible',
    repeat: 'once',
    every: 2,
    weekdays: [],
  };
}
