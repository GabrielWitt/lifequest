import { pastSchedule, todaySections } from '../src/engines/planner/today';
import { planningTools } from '../src/ai/planner';
import { questTranslator } from '../src/locales';
import { expect, test } from '@jest/globals';
import {
  blank,
  migrate,
  type Journal,
  type QuestOccurrence,
  type Draft,
} from '../src/domain/quest';
import {
  rule,
  type Rule,
  type PlanRequest,
  type PlanProposal,
} from '../src/domain/planning';
import { apply, emptyJournal } from '../src/engines/quests';
import { inPeriod } from '../src/engines/planner';
import { getDailyContext, localMinute } from '../src/engines/planner/context';
import { contains, merge, overlaps } from '../src/engines/planner/intervals';
import { generateDailyPlan } from '../src/engines/planner/scheduler';
import { validatePlan } from '../src/engines/planner/review';
import { journalRepository } from '../src/storage/journal';
const day = '2026-12-16',
  tomorrow = '2026-12-17';
const now = new Date(day + 'T07:00:00Z');
const input: PlanRequest = { day, reason: 'organize', move: [], overdue: [] };
const block = (
  from: number,
  to: number,
  kind: Rule['kind'] = 'activeTime',
): Rule => ({ from, to, kind, days: [3, 4], purpose: 'personal' });
function add(book: Journal, data: Partial<Draft> = {}) {
  return apply(
    book,
    {
      kind: 'add',
      data: {
        ...blank(day),
        title: 'Synthetic ' + book.quests.length,
        ...data,
      },
    },
    day,
    now.toISOString(),
  );
}
function setup(...tasks: Partial<Draft>[]) {
  const book = emptyJournal('UTC');
  book.planning.settings.rules = [block(480, 1200)];
  return tasks.reduce<Journal>(add, book);
}
const plan = (book: Journal, params: Partial<PlanRequest> = {}) =>
  generateDailyPlan(book, { ...input, ...params }, now);
const choices = (p: PlanProposal) =>
  p.actions.map((a) => ({ id: a.id, from: a.suggested.from }));
const fixed: Partial<Draft> = { start: '09:00', timing: 'exact' };
test('weekly hours and invalid overnight', () => {
  expect(rule.safeParse(block(600, 200)).success).toBe(false);
  expect(plan(setup()).free).toBe(720);
});
test('no invented availability', () =>
  expect(() => plan(emptyJournal('UTC'))).toThrow('needsHours'));
test('merge nested and adjacent spans', () =>
  expect(
    merge([
      { from: 2, to: 6 },
      { from: 1, to: 3 },
      { from: 6, to: 9 },
    ]),
  ).toEqual([{ from: 1, to: 9 }]));
test('breaks, fixed and protection yield exact gaps', () => {
  const b = setup(fixed);
  b.planning.settings.rules.push(
    block(560, 600, 'protectedTime'),
    block(700, 800, 'breakTime'),
  );
  expect(plan(b).slots).toEqual([
    { from: 480, to: 540 },
    { from: 600, to: 700 },
    { from: 800, to: 1200 },
  ]);
});
test('past truncated to first whole future minute', () => {
  const instant = new Date(day + 'T14:01:20Z');
  expect(localMinute(day, 'UTC', instant)).toBe(842);
  expect(
    generateDailyPlan(setup({}), input, instant).actions[0].suggested.from,
  ).toBe(847);
});
test('elapsed excludes only breaks', () => {
  const b = setup(fixed);
  b.planning.settings.rules.push(
    block(720, 780, 'breakTime'),
    block(500, 600, 'protectedTime'),
  );
  expect(getDailyContext(b, day, new Date(day + 'T14:00Z')).progress).toEqual({
    total: 660,
    passed: 300,
    percent: 45.45,
  });
});
test('urgency wins and XP does not rank', () =>
  expect(
    plan(setup({ difficulty: 'hard' }, { priority: 'urgent' })).actions[0]
      .score,
  ).toBe(55));
test('mandatory bonus', () =>
  expect(
    plan(setup({ required: false }, {})).actions.map((a) => a.score),
  ).toEqual([35, 20]));
test('no split for long tasks', () =>
  expect(plan(setup({ duration: 800 })).unscheduled[0].why).toBe('noSpace'));
test('permitted range cannot be exceeded', () => {
  const b = setup({ ...fixed, timing: 'range', end: '09:20' });
  expect(plan(b, { move: [b.quests[0].id] }).unscheduled[0].why).toBe(
    'outsideRange',
  );
});
test.each([
  ['low', 432],
  ['normal', 576],
  ['high', 648],
] as const)('energy %s', (energy, budget) => {
  const p = plan(setup({ duration: 500 }), { energy });
  expect(p.budget).toBe(budget);
  expect(p.actions.length).toBe(energy === 'low' ? 0 : 1);
});
test('fixed overlap warns and preserves commitments', () => {
  const b = setup(fixed, fixed);
  expect(plan(b).conflicts.map((c) => c.kind)).toEqual([
    'fixedOverlap',
    'overloaded',
  ]);
  expect(plan(b).actions).toHaveLength(0);
});
test('completed is never eligible', () => {
  const b = setup(fixed),
    target = inPeriod(b, day)[0];
  const done = apply(b, { kind: 'complete', target }, day, now.toISOString());
  expect(plan(done, { move: [target.id] }).free).toBe(690);
  expect(plan(done, { move: [target.id] }).actions).toHaveLength(0);
});
test('tomorrow recurrence only', () => {
  const b = setup({ repeat: 'daily' }, {});
  expect(plan(b, { day: tomorrow }).actions.map((a) => a.occurrenceId)).toEqual(
    [inPeriod(b, tomorrow)[0].id],
  );
});
test('vacation overrides work', () => {
  const b = setup({});
  b.planning.settings.rules.push({
    ...block(0, 1440, 'restDay'),
    date: day,
    purpose: 'vacation',
  });
  expect(plan(b).unscheduled[0].why).toBe('restDay');
});
test('postponed retains id', () => {
  const b = setup(fixed),
    target = inPeriod(b, day)[0];
  const later = apply(
    b,
    { kind: 'postpone', target, schedule: { timing: 'flexible' } },
    day,
    now.toISOString(),
  );
  expect(plan(later, { reason: 'delayed' }).actions[0].occurrenceId).toBe(
    target.id,
  );
});
test('overdue requires opt-in', () => {
  const b = setup({ date: '2026-12-15' });
  expect(plan(b).actions).toHaveLength(0);
  expect(plan(b, { overdue: [b.quests[0].id] }).actions[0].score).toBe(50);
});
test('timezone day and mutually exclusive deadlines', () => {
  expect(localMinute(day, 'America/Los_Angeles', now)).toBe(0);
  expect(localMinute(day, 'Asia/Tokyo', now)).toBe(960);
  expect(
    plan(setup({ deadline: day }, { deadline: tomorrow }, {})).actions.map(
      (a) => a.score,
    ),
  ).toEqual([55, 45, 35]);
});
test('stable focus placement, protected time and energy example', () => {
  const b = setup(
    { priority: 'urgent', duration: 60 },
    { duration: 120, difficulty: 'hard' },
  );
  b.planning.settings.rules.push(
    block(600, 660, 'protectedTime'),
    block(720, 780, 'breakTime'),
  );
  const p = plan(b);
  expect(p).toMatchObject({ free: 600, budget: 480, total: 180, margin: 420 });
  expect(p.actions.map((a) => a.suggested)).toEqual([
    { from: 480, to: 540 },
    { from: 780, to: 900 },
  ]);
  expect(plan(b)).toEqual(p);
});
test('40 datasets keep every slot inside availability without overlaps', () => {
  for (let n = 1; n <= 40; n++) {
    const b = setup(
      fixed,
      ...Array.from({ length: 9 }, (_, i) => ({
        duration: 1 + ((i * 13 + n * 7) % 175),
      })),
    );
    b.planning.settings.rules.push(
      block(600 + n, 700 + n, 'protectedTime'),
      block(800, 820 + n, 'breakTime'),
    );
    const p = plan(b);
    expect(p.total).toBeLessThanOrEqual(p.budget);
    p.actions.forEach(({ suggested }, i) => {
      expect(p.slots.some((s) => contains(s, suggested))).toBe(true);
      expect(
        p.actions.slice(0, i).some((a) => overlaps(a.suggested, suggested)),
      ).toBe(false);
    });
  }
});
function memory(initial: Journal) {
  let raw = JSON.stringify(initial),
    fail = false;
  const repository = journalRepository({
    readJournal: async () => raw,
    compareAndSet: async (rev, value) => {
      if (fail || migrate(JSON.parse(raw)).revision !== rev) return false;
      raw = value;
      return true;
    },
  });
  return {
    repository,
    read: () => migrate(JSON.parse(raw)),
    fail: () => {
      fail = true;
    },
  };
}
async function preview() {
  const initial = setup({ repeat: 'daily' }, {}),
    db = memory(initial);
  const { book } = await db.repository.commit(
    initial,
    { kind: 'generatePlan', input: { ...input, energy: 'low' } },
    now,
  );
  const p = book.planning.latest;
  if (!p) throw Error();
  const command = { kind: 'applyPlan' as const, id: p.id, choices: choices(p) };
  return { ...db, initial, book, p, command };
}
test('rejected proposal has no quest changes', async () => {
  const { repository, book, p, initial, read } = await preview();
  await repository.commit(
    book,
    { kind: 'rejectPlan', id: p.id, comment: 'test' },
    now,
  );
  expect(read().records).toEqual(initial.records);
  expect(
    read().planning.feedback.some(
      (f) => f.kind === 'rejected' && f.comment === 'test',
    ),
  ).toBe(true);
});
test('partial approval, edits and feedback persist', async () => {
  const { repository, book, command, read } = await preview();
  command.choices = [{ ...command.choices[0], from: 660 }];
  await repository.commit(book, command, now);
  const persisted = read();
  expect(persisted.changes).toHaveLength(1);
  expect(inPeriod(persisted, day).map((o) => o.snapshot.start)).toEqual([
    '11:00',
    undefined,
  ]);
  expect(inPeriod(persisted, tomorrow)[0].snapshot.start).toBeUndefined();
  expect(persisted.planning.feedback.map((f) => f.kind)).toEqual(
    expect.arrayContaining([
      'energy',
      'generated',
      'partiallyAccepted',
      'selected',
      'discarded',
      'modified',
    ]),
  );
});
test('edited slots validated together', async () => {
  const { book, p, command } = await preview();
  command.choices[1].from = 480;
  expect(() => validatePlan(book, p, command.choices, now)).toThrow(
    'planOverlap',
  );
  command.choices[1].from = 400;
  expect(() => validatePlan(book, p, command.choices, now)).toThrow(
    'invalidSlot',
  );
});
test('excluded fixed slot is reserved again', () => {
  const b = setup({ ...fixed, priority: 'urgent' }, { duration: 70 });
  const p = plan(b, { move: [b.quests[0].id] });
  expect(() => validatePlan(b, p, choices(p).slice(1), now)).toThrow(
    'invalidSlot',
  );
});
test('concurrent edit makes plan stale', async () => {
  const { book, repository, command, read } = await preview();
  await repository.commit(
    book,
    { kind: 'add', data: { ...blank(day), title: 'Other' } },
    now,
  );
  await expect(repository.commit(book, command, now)).rejects.toThrow('stale');
  expect(read().planning.latest?.status).toBe('stale');
});
test('failed CAS leaves both actions untouched', async () => {
  const { book, command, repository, fail, read } = await preview();
  fail();
  await expect(repository.commit(book, command, now)).rejects.toThrow(
    'conflict',
  );
  expect(read()).toEqual(book);
  expect(book.changes).toHaveLength(0);
});
test('one revision for two actions and replay prevented', async () => {
  const { book, command, repository, read } = await preview();
  await repository.commit(book, command, now);
  await expect(repository.commit(book, command, now)).rejects.toThrow('stale');
  expect(read().revision).toBe(book.revision + 1);
  expect(read().changes).toHaveLength(2);
});
test('preferences roundtrip', async () => {
  const b = setup({}),
    db = memory(b);
  await db.repository.commit(
    b,
    {
      kind: 'saveHours',
      settings: {
        rules: [block(550, 700)],
        limits: { low: 40, normal: 60, high: 75 },
      },
      revision: b.revision,
    },
    now,
  );
  expect(db.read().planning.settings.limits.low).toBe(40);
});
test('S01.1 migration initializes empty schedule without dropping records', () => {
  const b = setup(fixed);
  const old = migrate({ ...b, planning: undefined });
  expect(old.records).toEqual(b.records);
  expect(old.planning.settings.rules).toEqual([]);
});
test('expired original slot requires review', async () => {
  const { book, p, command } = await preview();
  expect(() =>
    validatePlan(book, p, command.choices, new Date(day + 'T08:01Z')),
  ).toThrow('stale');
});
test('explicit estimate edit stays on this occurrence', async () => {
  const { book, command, repository, read } = await preview();
  const choices = [{ ...command.choices[0], duration: 15 }];
  await repository.commit(book, { ...command, choices }, now);
  expect(inPeriod(read(), day)[0].snapshot).toMatchObject({
    duration: 15,
    estimated: false,
  });
  expect(
    read().planning.feedback.find((f) => f.kind === 'modified')?.duration,
  ).toBe(15);
});
test('zone switch preserves wall time, invalidates proposal and protects past days', async () => {
  const { book, repository, read } = await preview();
  const save = {
    kind: 'saveHours' as const,
    revision: book.revision,
    settings: book.planning.settings,
  };
  await expect(
    repository.commit(book, { ...save, zone: 'America/Los_Angeles' }, now),
  ).rejects.toThrow('invalidZone');
  await repository.commit(book, { ...save, zone: 'America/Guayaquil' }, now);
  expect(read().planning.latest?.status).toBe('stale');
  expect(inPeriod(read(), day)[0].timeZone).toBe('America/Guayaquil');
});
test('DST gap cannot receive a suggestion', () => {
  const b = emptyJournal('America/New_York');
  const date = '2027-03-14';
  b.planning.settings.rules = [{ ...block(120, 240), date }];
  const p = plan(add(b, { date }), { day: date });
  expect(p.actions[0].suggested.from).toBe(180);
});
test('specific working day supersedes weekly rest, keeps protection', () => {
  const b = setup({});
  b.planning.settings.rules = [
    block(0, 1440, 'restDay'),
    { ...block(600, 780), date: day },
    block(600, 640, 'protectedTime'),
  ];
  expect(plan(b).slots).toEqual([{ from: 640, to: 780 }]);
});

test.each([
  ['low', [2, 4, 1, 0, 3]],
  ['normal', [1, 0, 2, 3, 4]],
  ['high', [0, 3, 1, 2, 4]],
] as const)('difficulty breaks equal scores at %s energy', (energy, order) => {
  const book = setup(
    { difficulty: 'hard' },
    {},
    { difficulty: 'easy' },
    { difficulty: 'extraordinary' },
    { difficulty: 'trivial' },
  );
  const rows = inPeriod(book, day);
  const proposal = plan(book, { energy });
  expect(proposal.actions.map((a) => a.occurrenceId)).toEqual(
    order.map((i) => rows[i].id),
  );
  expect(proposal.actions.every((a) => a.score === 35)).toBe(true);
});
test('low energy preserves urgent and required challenges over easy optional tasks', () => {
  const b = setup(
    { difficulty: 'easy', required: false },
    { difficulty: 'hard' },
    { difficulty: 'extraordinary', priority: 'urgent', required: false },
  );
  b.planning.settings.rules = [block(480, 580)];
  const original = JSON.stringify(b);
  const p = plan(b, { energy: 'low' });
  expect(p.actions.map((a) => a.score)).toEqual([40, 35]);
  expect(JSON.stringify(b)).toBe(original);
});
test('low energy suggests smaller steps even for unscheduled challenges', () => {
  const b = setup({ difficulty: 'hard', duration: 180 });
  b.planning.settings.limits.low = 20;
  const p = plan(b, { energy: 'low' });
  expect(p.budget).toBe(144);
  expect(p.unscheduled[0].why).toBe('energyLimit');
  expect(p.recommendations).toContainEqual({
    kind: 'reviewEffort',
    occurrenceId: inPeriod(b, day)[0].id,
  });
});
test('high energy advice creates no actions even with spare time', () => {
  const b = setup();
  const p = plan(b, { energy: 'high' });
  expect(p.recommendations).toContainEqual({ kind: 'optionalExtra' });
  expect(p.actions).toHaveLength(0);
  expect(b.quests).toHaveLength(0);
});
test('protected sleep and breaks cannot supply extra time', () => {
  const b = setup({ duration: 90 });
  b.planning.settings.rules.push(
    block(580, 600, 'breakTime'),
    block(600, 1200, 'protectedTime'),
  );
  const p = plan(b, { energy: 'high' });
  expect(p.actions[0].suggested).toEqual({ from: 480, to: 570 });
  expect(p.recommendations).not.toContainEqual({ kind: 'optionalExtra' });
  expect(() =>
    validatePlan(b, p, [{ id: p.actions[0].id, from: 700 }], now),
  ).toThrow('invalidSlot');
});
test('edited estimate consumes the remaining custom high energy budget', () => {
  const b = setup({});
  b.planning.settings.limits.high = 85;
  b.planning.settings.rules = [block(480, 580)];
  const p = plan(b, { energy: 'high' });
  expect(validatePlan(b, p, choices(p), now).extra).toBe(true);
  expect(
    validatePlan(b, p, [{ ...choices(p)[0], duration: 85 }], now).extra,
  ).toBe(false);
});
test('all advice localizes in both themes', () => {
  for (const energy of ['low', 'normal', 'high'] as const) {
    const tips = plan(setup({ difficulty: 'extraordinary' }), {
      energy,
    }).recommendations;
    expect(tips?.length).toBeGreaterThan(1);
    for (const { kind } of tips ?? [])
      for (const fantasy of [true, false]) {
        const es = questTranslator('es', fantasy)(kind),
          en = questTranslator('en', fantasy)(kind);
        expect(es).not.toBe(kind);
        expect(en).not.toBe(kind);
        expect(es).not.toBe(en);
      }
  }
});
test('advice persists separately from approval and cannot change difficulty or XP', async () => {
  const initial = setup({ difficulty: 'hard' }, { difficulty: 'easy' });
  const db = memory(initial);
  const { book } = await db.repository.commit(
    initial,
    { kind: 'generatePlan', input: { ...input, energy: 'low' } },
    now,
  );
  const p = book.planning.latest!;
  expect(db.read().records).toEqual(initial.records);
  expect(() =>
    validatePlan(book, p, [{ id: 'reviewEffort', from: 600 }], now),
  ).toThrow();
  await db.repository.commit(
    book,
    { kind: 'applyPlan', id: p.id, choices: [choices(p)[1]] },
    now,
  );
  const saved = db.read();
  expect(saved.changes).toHaveLength(1);
  expect(inPeriod(saved, day)[0].snapshot).toMatchObject({
    difficulty: 'hard',
    xp: 50,
  });
  expect(planningTools(saved, now).getEnergyAdviceHistory(day)).toMatchObject([
    { planId: p.id, energy: 'low', recommendations: p.recommendations },
  ]);
});
test('existing plans without advice remain reviewable', () => {
  const b = setup({});
  const p = plan(b);
  delete p.recommendations;
  expect(validatePlan(b, p, choices(p), now).changes).toHaveLength(1);
});

const urgent: Partial<Draft> = { priority: 'urgent' };
const at = (start: string): Partial<Draft> => ({ timing: 'exact', start });
const sections = (...tasks: Partial<Draft>[]) =>
  todaySections(inPeriod(setup(...tasks), day));
const ids = (rows: QuestOccurrence[]) => rows.map((o) => o.id);
test('urgent with and without a time precede other active groups', () => {
  const groups = sections(
    at('07:00'),
    urgent,
    { ...urgent, ...at('19:00') },
    {},
  );
  expect(ids(Object.values(groups).flat())).toEqual(['q3', 'q2', 'q1', 'q4']);
});
test('expired deadlines precede upcoming and missing deadlines even at later times', () => {
  const groups = sections(
    { ...urgent, ...at('07:00') },
    { ...urgent, deadline: tomorrow },
    { ...urgent, deadline: '2026-12-15' },
    { ...urgent, deadline: day },
  );
  expect(ids(groups.urgentGroup)).toEqual(['q3', 'q4', 'q2', 'q1']);
});
test('timed tasks sort by range start then priority', () => {
  const groups = sections(
    { ...at('10:00'), priority: 'low' },
    at('10:00'),
    { ...at('10:00'), priority: 'high' },
    { timing: 'range', start: '08:00', end: '11:00' },
  );
  expect(ids(groups.byTime)).toEqual(['q4', 'q3', 'q2', 'q1']);
});
test('flexible priority precedes deadline and remains flexible', () => {
  const groups = sections(
    { priority: 'low', deadline: day },
    {},
    { priority: 'high' },
    { deadline: tomorrow },
  );
  expect(ids(groups.untimed)).toEqual(['q3', 'q4', 'q2', 'q1']);
  expect(groups.untimed.every((row) => !row.snapshot.start)).toBe(true);
});
test('creation precedes stable id in reverse input', () => {
  const rows = inPeriod(setup({}, {}, {}), day).reverse();
  rows[0].snapshot.createdAt = '2026-12-15T10:00:00.000Z';
  expect(ids(todaySections(rows).untimed)).toEqual(['q3', 'q1', 'q2']);
  expect(ids(rows)).toEqual(['q3', 'q2', 'q1']);
});
test('filtered rows remain unique and closed states isolated', () => {
  const rows = inPeriod(setup(urgent, urgent, urgent, urgent, urgent, {}), day);
  const states = [
    'inProgress',
    'completed',
    'skipped',
    'missed',
    'cancelled',
  ] as const;
  states.forEach((status, i) => {
    rows[i].status = status;
  });
  const groups = todaySections(
    rows.filter((o) => o.snapshot.priority === 'urgent'),
  );
  expect(ids(groups.history)).toEqual(['q3', 'q4', 'q5']);
  expect(ids(Object.values(groups).flat()).sort()).toEqual([
    'q1',
    'q2',
    'q3',
    'q4',
    'q5',
  ]);
});
test('undo restores a completed urgent to its own section', () => {
  const b = setup(urgent);
  const done = apply(
    b,
    { kind: 'complete', target: inPeriod(b, day)[0] },
    day,
    now.toISOString(),
  );
  const groups = todaySections(inPeriod(done, day));
  expect(groups.urgentGroup).toHaveLength(0);
  const undone = apply(
    done,
    { kind: 'undo', target: groups.done[0] },
    day,
    now.toISOString(),
  );
  expect(ids(todaySections(inPeriod(undone, day)).urgentGroup)).toEqual(['q1']);
});
test('rest day retains order and recurring identities after reload', () => {
  const b = setup(at('10:00'), { ...urgent, repeat: 'daily' }, {});
  b.planning.settings.rules.push({
    ...block(0, 1440, 'restDay'),
    date: day,
    purpose: 'vacation',
  });
  const rows = Object.values(
    todaySections(inPeriod(migrate(JSON.parse(JSON.stringify(b))), day)),
  ).flat();
  expect(rows.map((o) => o.questId)).toEqual(['q2', 'q1', 'q3']);
  expect(rows.every((o) => o.pauseExcused)).toBe(true);
});
test('warning respects range end and ignores flexible tasks', () => {
  const rows = inPeriod(
    setup(at('06:00'), { timing: 'range', start: '05:00', end: '08:00' }, {}),
    day,
  );
  expect(ids(rows.filter((o) => pastSchedule(o, now)))).toEqual(['q1']);
});
test.each(['es', 'en'] as const)(
  'Today labels resolve in both universes in %s',
  (lng) => {
    for (const fantasy of [true, false]) {
      const label = questTranslator(lng, fantasy);
      expect(label('urgentGroup')).toBe(lng === 'es' ? 'Urgentes' : 'Urgent');
      expect(label('byTime')).toBe(lng === 'es' ? 'Por horario' : 'Scheduled');
      expect(label('untimed')).toBe(
        lng === 'es' ? 'Sin horario' : 'Unscheduled',
      );
    }
  },
);
test('reject preserves the complete persisted agenda including prior completion events', async () => {
  const b = setup({ ...at('08:00'), difficulty: 'hard' }, urgent, {
    difficulty: 'extraordinary',
  });
  const initial = apply(
    b,
    { kind: 'complete', target: inPeriod(b, day)[0] },
    day,
    now.toISOString(),
  );
  const db = memory(initial);
  await db.repository.commit(initial, { kind: 'generatePlan', input }, now);
  const before = db.read();
  expect(before.events.length).toBeGreaterThan(0);
  expect(before.planning.latest?.actions.length).toBeGreaterThan(0);
  await db.repository.commit(
    before,
    { kind: 'rejectPlan', id: before.planning.latest!.id },
    now,
  );
  const after = db.read();
  expect(after).toEqual({
    ...before,
    revision: before.revision + 1,
    planning: {
      ...before.planning,
      latest: { ...before.planning.latest, status: 'rejected' },
      feedback: after.planning.feedback,
    },
  });
  expect(
    after.planning.feedback
      .slice(before.planning.feedback.length)
      .map((f) => f.kind),
  ).toEqual(['rejected', 'discarded', 'discarded']);
});
