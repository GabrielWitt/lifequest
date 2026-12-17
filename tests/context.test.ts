import { test, expect } from '@jest/globals';
import { blank, migrate, type Draft, type Journal } from '../src/domain/quest';
import type { PlanRequest, Rule } from '../src/domain/planning';
import { apply, emptyJournal } from '../src/engines/quests';
import { inPeriod, progress } from '../src/engines/planner';
import {
  collision,
  finishPause,
  pauseAt,
  pauseEnd,
} from '../src/engines/planner/pauses';
import { generateDailyPlan } from '../src/engines/planner/scheduler';
import { needsCheck } from '../src/engines/planner/service';
import { validatePlan } from '../src/engines/planner/review';
import { journalRepository } from '../src/storage/journal';
const day = '2026-12-21',
  next = '2026-12-22',
  now = new Date(day + 'T07:00Z');
const input: PlanRequest = { day, reason: 'organize', move: [], overdue: [] };
const interval = (kind: Rule['kind'], from = 480, to = 720): Rule => ({
  kind,
  from,
  to,
  days: [1, 2],
  purpose: 'personal',
});
const work = interval('workBlock'),
  study = interval('study', 780, 900),
  available = interval('availableTime', 900, 1080);
const vacation: Rule = {
  ...interval('restDay', 0, 1440),
  purpose: 'vacation',
  date: day,
  days: [],
  until: pauseEnd(day, 5),
};
function setup(rules: Rule[], ...tasks: Partial<Draft>[]) {
  let b = emptyJournal('UTC');
  b.planning.settings.rules = rules;
  for (const data of tasks)
    b = apply(
      b,
      { kind: 'add', data: { ...blank(day), title: 'Test', ...data } },
      day,
      now.toISOString(),
    );
  return b;
}
function store(b: Journal) {
  let raw = JSON.stringify(b);
  return journalRepository({
    readJournal: async () => raw,
    compareAndSet: async (rev, text) => {
      if (JSON.parse(raw).revision !== rev) return false;
      raw = text;
      return true;
    },
  });
}
const plan = (b: Journal, params: Partial<PlanRequest> = {}) =>
  generateDailyPlan(b, { ...input, ...params }, now);
test('inclusive time off', () => expect(vacation.until).toBe('2026-12-25'));
test.each([0, -1, 1.5, Infinity])('invalid day count %s', (n) =>
  expect(pauseEnd(day, n)).toBeUndefined(),
);
test('month boundary', () =>
  expect(pauseEnd('2028-02-28', 3)).toBe('2028-03-01'));
test('year boundary', () =>
  expect(pauseEnd('2026-12-31', 2)).toBe('2027-01-01'));
test('civil dates over DST spring and fall', () => {
  expect(pauseEnd('2026-03-07', 3)).toBe('2026-03-09');
  expect(pauseEnd('2026-10-31', 3)).toBe('2026-11-02');
});
test('extension and overlap detected including last date', () => {
  const rules = [vacation];
  expect(
    collision(rules, { ...vacation, until: pauseEnd(day, 6) }, 0),
  ).toBeUndefined();
  expect(collision(rules, { ...vacation, date: vacation.until })).toEqual(
    vacation,
  );
  expect(
    pauseAt([{ ...vacation, until: pauseEnd(day, 6) }], '2026-12-26'),
  ).toBeDefined();
});
test('resume now keeps previous dates', () =>
  expect(finishPause([vacation], 0, next)[0].until).toBe(day));
test('cancel future period', () =>
  expect(finishPause([vacation], 0, '2026-12-20')).toEqual([]));
test.each(['vacation', 'sick', 'pause'] as const)(
  'no assignment during %s',
  (purpose) => {
    const b = setup([work, { ...vacation, purpose }], { context: 'workBlock' });
    expect(plan(b).actions).toEqual([]);
    expect(inPeriod(b, day)[0].status).toBe('pending');
  },
);
test('habit excused then skipped, one-off stays pending', () => {
  const b = setup([vacation], { repeat: 'daily' }, {});
  expect(progress(inPeriod(b, day)).eligible).toBe(0);
  const after = apply(b, undefined, next, now.toISOString());
  expect(inPeriod(after, day)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ status: 'skipped', pauseExcused: true }),
      expect.objectContaining({ status: 'pending' }),
    ]),
  );
});
test('voluntary completion survives closure', () => {
  const b = setup([vacation], { repeat: 'daily' });
  const done = apply(
    b,
    { kind: 'complete', target: inPeriod(b, day)[0] },
    day,
    now.toISOString(),
  );
  expect(
    inPeriod(apply(done, undefined, next, now.toISOString()), day)[0].status,
  ).toBe('completed');
});
test('work study and personal in unrestricted time', () => {
  const b = setup(
    [work, interval('breakTime', 720, 780), study, available],
    { context: 'workBlock', duration: 60 },
    { context: 'workBlock', duration: 90 },
    { context: 'study', duration: 60 },
    { context: 'personal', duration: 30 },
  );
  const p = plan(b);
  expect(p.actions.map((a) => a.suggested.from)).toEqual([480, 540, 780, 900]);
  expect(p).toMatchObject({ free: 540, budget: 432, total: 240, margin: 300 });
});
test('personal window reserved and general requires authorization', () => {
  const b = setup([interval('personal')], { context: 'personal' }, {});
  expect(plan(b).unscheduled[0].why).toBe('contextUnavailable');
  expect(plan(b, { allow: ['personal'] }).actions).toHaveLength(2);
});
test('protected always wins, duplicate work not counted twice', () => {
  const p = plan(
    setup([work, work, interval('protectedTime', 480, 540)], {
      context: 'workBlock',
    }),
  );
  expect(p.free).toBe(180);
  expect(p.actions[0].suggested.from).toBe(540);
});
test('fixed incompatible warns without moving', () => {
  const p = plan(setup([study], { timing: 'exact', start: '13:00' }));
  expect(p.conflicts.some((c) => c.kind === 'contextMismatch')).toBe(true);
  expect(p.actions).toEqual([]);
});
test('manual edit cannot evade context', () => {
  const b = setup([work, study], { context: 'workBlock' }),
    p = plan(b);
  expect(() =>
    validatePlan(b, p, [{ id: p.actions[0].id, from: 780 }], now),
  ).toThrow('invalidSlot');
});
test.each([
  ['low', 144],
  ['normal', 192],
  ['high', 216],
] as const)('budget %s', (energy, budget) => {
  const b = setup(
    [work],
    { context: 'workBlock', duration: budget },
    { context: 'workBlock', duration: 1 },
  );
  expect(plan(b, { energy })).toMatchObject({
    budget,
    total: budget,
    unscheduled: [{ why: 'energyLimit' }],
  });
  expect(inPeriod(b, day)[1].status).toBe('pending');
});
test('old resources remains general, old declarations retained', () => {
  const b = setup([work], { category: 'resources' });
  const raw = JSON.parse(JSON.stringify(b));
  delete raw.quests[0].context;
  delete raw.records.q1.snapshot.context;
  raw.planning = {
    ...raw.planning,
    version: 1,
    checks: undefined,
    dailyEnergy: { [day]: 'high' },
  };
  const restored = migrate(raw);
  expect(restored.quests[0].context).toBe('general');
  expect(restored.records.q1.snapshot.context).toBe('general');
  expect(restored.planning.dailyEnergy[day]).toBe('high');
  expect(restored.planning.version).toBe(2);
});
test('skipped check only once, normal implicit', async () => {
  const b = setup([work]),
    repo = store(b);
  const { book } = await repo.commit(b, { kind: 'checkIn', day }, now);
  expect(needsCheck(book.planning, day)).toBe(false);
  expect(needsCheck(book.planning, next)).toBe(true);
  expect(book.planning.dailyEnergy[day]).toBeUndefined();
  expect(book.planning.checks[day].status).toBe('skipped');
  expect(plan(book).energy).toBe('normal');
});
test('check-in timestamps, separate tomorrow, invalidation and preservation', async () => {
  const b = setup([work], { context: 'workBlock' }),
    repo = store(b);
  const first = (
    await repo.commit(b, { kind: 'checkIn', day, level: 'low' }, now)
  ).book;
  const preview = (
    await repo.commit(
      first,
      { kind: 'generatePlan', input: { ...input, day: next, energy: 'high' } },
      now,
    )
  ).book;
  expect(preview.planning.dailyEnergy).toEqual({
    [day]: 'low',
    [next]: 'high',
  });
  const later = new Date(day + 'T07:01Z');
  const changed = (
    await repo.commit(preview, { kind: 'checkIn', day, level: 'normal' }, later)
  ).book;
  expect(changed.planning.latest?.status).toBe('stale');
  expect(changed.planning.checks[day]).toEqual({
    status: 'answered',
    createdAt: now.toISOString(),
    updatedAt: later.toISOString(),
  });
  expect(changed.records).toEqual(b.records);
  expect(changed.planning.feedback.at(-1)?.kind).toBe('energy');
});
test('pause invalidates preview atomically', async () => {
  const b = setup([work], { context: 'workBlock' }),
    repo = store(b);
  const { book } = await repo.commit(b, { kind: 'generatePlan', input }, now);
  const result = await repo.commit(
    book,
    {
      kind: 'saveHours',
      revision: book.revision,
      settings: { ...book.planning.settings, rules: [work, vacation] },
    },
    now,
  );
  expect(result.book.planning.latest?.status).toBe('stale');
  expect(result.book.records).toEqual(b.records);
});
test('custom energy and an overbooked day preserve fixed times', () => {
  const b = setup(
    [work],
    { timing: 'exact', start: '08:00', context: 'workBlock', duration: 150 },
    { context: 'workBlock', duration: 15 },
  );
  b.planning.settings.limits.low = 40;
  const p = plan(b, { energy: 'low' });
  expect(p.budget).toBe(36);
  expect(p.conflicts.some((c) => c.kind === 'overBudget')).toBe(true);
  expect(inPeriod(b, day)[0].snapshot.start).toBe('08:00');
});
test('context edit makes a pending proposal stale', async () => {
  const b = setup([work], { context: 'workBlock' }),
    repo = store(b);
  const { book } = await repo.commit(b, { kind: 'generatePlan', input }, now);
  const target = inPeriod(book, day)[0];
  const result = await repo.commit(
    book,
    { kind: 'single', target, data: { ...target.snapshot, context: 'study' } },
    now,
  );
  expect(result.book.planning.latest?.status).toBe('stale');
  expect(plan(result.book).unscheduled[0].why).toBe('contextUnavailable');
});
test('old plan and feedback survive upgrade, open proposal is invalidated', async () => {
  const b = setup([work], { context: 'workBlock' }),
    repo = store(b);
  const { book } = await repo.commit(b, { kind: 'generatePlan', input }, now);
  let raw = JSON.stringify({
    ...book,
    planning: { ...book.planning, version: 1, checks: undefined },
  });
  const db = journalRepository({
    readJournal: async () => raw,
    compareAndSet: async (_, value) => {
      raw = value;
      return true;
    },
  });
  const { book: restored } = await db.load();
  expect(restored.planning.latest).toMatchObject({
    id: book.planning.latest?.id,
    status: 'stale',
  });
  expect(restored.planning.feedback[0]).toEqual(book.planning.feedback[0]);
  expect(restored.planning.version).toBe(2);
});
