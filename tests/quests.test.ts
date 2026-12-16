import { expect, test } from '@jest/globals';
import {
  blank,
  draft,
  journal,
  type Draft,
  type Journal,
} from '../src/domain/quest';
import { apply, emptyJournal, type Action } from '../src/engines/quests';
import {
  active,
  assistantQueries,
  availability,
  history,
  inPeriod,
  overdue,
  progress,
} from '../src/engines/planner';
import { generate } from '../src/engines/recurrence';
import { shift, localDay } from '../src/engines/recurrence/dates';
import { journalRepository } from '../src/storage/journal';
const day = '2024-01-31',
  tomorrow = shift(day, 1),
  now = day + 'T12:00:00.000Z';
const data: Draft = { ...blank(day), title: 'Test' };
function make(patch: Partial<Draft> = {}) {
  return apply(
    emptyJournal('America/Guayaquil'),
    { kind: 'add', data: { ...data, ...patch } },
    day,
    now,
  );
}
const daily = () => make({ repeat: 'daily' });
function act(book: Journal, kind: Action, date = day) {
  const target = inPeriod(book, date)[0];
  return apply(
    book,
    kind === 'skip'
      ? { kind, target, justification: { reason: 'rest' } }
      : { kind, target },
    day,
    now,
  );
}
test('valid definition and potential only', () =>
  expect(make().quests[0]).toMatchObject({
    title: 'Test',
    xp: 25,
    priority: 'medium',
  }));
test('empty title', () => expect(() => make({ title: '   ' })).toThrow());
test('rejects invalid hours, ranges, dates and recurrence parameters', () => {
  for (const patch of [
    { timing: 'exact', start: '24:00' },
    { timing: 'range', start: '12:00', end: '11:59' },
    { date: '2023-02-29' },
    { repeat: 'daily', date: undefined },
    { repeat: 'selected' },
    { every: 0 },
  ])
    expect(draft.safeParse({ ...data, ...patch }).success).toBe(false);
});
test('edit reschedules without changing identity', () => {
  const book = make();
  const updated = apply(
    book,
    {
      kind: 'single',
      target: inPeriod(book, day)[0],
      data: { ...data, title: 'B', date: tomorrow },
    },
    day,
    now,
  );
  expect(inPeriod(updated, day)).toHaveLength(0);
  expect(inPeriod(updated, tomorrow)[0]).toMatchObject({
    id: 'q1',
    snapshot: { title: 'B' },
  });
  expect(book.quests[0].title).toBe('Test');
});
test('completion affects only one day and rejects replay', () => {
  const book = act(daily(), 'complete');
  expect(inPeriod(book, day)[0].completedAt).toBe(now);
  expect(inPeriod(book, tomorrow)[0].status).toBe('pending');
  expect(() => act(book, 'complete')).toThrow();
});
test('undo restores previous status, event ids unique across cycles', () => {
  const book = act(act(act(make(), 'begin'), 'complete'), 'undo');
  expect(inPeriod(book, day)[0].status).toBe('inProgress');
  expect(inPeriod(book, day)[0].completedAt).toBeUndefined();
  expect(
    new Set(act(book, 'complete').events.map((e) => e.operationId)).size,
  ).toBe(3);
});
test('daily inclusive until', () =>
  expect(
    inPeriod(make({ repeat: 'daily', until: tomorrow }), day, shift(day, 8)),
  ).toHaveLength(2));
test('weekly', () =>
  expect(inPeriod(make({ repeat: 'weekly' }), day, shift(day, 7))).toHaveLength(
    2,
  ));
test('month end clamps then recovers', () =>
  expect(
    inPeriod(make({ repeat: 'monthly' }), day, '2024-04-01').map(
      (o) => o.localDate,
    ),
  ).toEqual([day, '2024-02-29', '2024-03-31']));
test('every N days', () =>
  expect(
    inPeriod(make({ repeat: 'interval', every: 3 }), day, shift(day, 6)),
  ).toHaveLength(3));
test('selected days and workdays', () => {
  expect(
    inPeriod(
      make({ repeat: 'selected', weekdays: [3, 3, 4] }),
      day,
      shift(day, 6),
    ),
  ).toHaveLength(2);
  expect(
    inPeriod(make({ repeat: 'workdays' }), day, shift(day, 6)),
  ).toHaveLength(5);
});
test('idempotent generation, overlapping reads and bounded intervals', () => {
  const book = daily();
  const once = apply(book, undefined, tomorrow, now);
  expect(apply(once, undefined, tomorrow, now)).toEqual(once);
  expect(inPeriod(once, day, tomorrow)).toHaveLength(2);
  expect(() => generate(book.quests[0], day, '2026-01-01')).toThrow();
});
test('new year and local DST dates', () => {
  expect(shift('2024-12-31', 1)).toBe('2025-01-01');
  expect(localDay('America/New_York', new Date('2024-03-10T04:59Z'))).toBe(
    '2024-03-09',
  );
  expect(localDay('America/New_York', new Date('2024-03-11T04:01Z'))).toBe(
    '2024-03-11',
  );
});
test('rollover retains missed history without carryover', () => {
  const book = apply(act(daily(), 'begin'), undefined, shift(day, 3), now);
  expect(history(book).map((o) => o.status)).toEqual([
    'missed',
    'missed',
    'missed',
  ]);
  expect(active(book, shift(day, 3))).toHaveLength(1);
  expect(inPeriod(book, shift(day, 3))[0].status).toBe('pending');
});
test('early single counts on scheduled date', () => {
  const book = act(make({ date: tomorrow }), 'complete', tomorrow);
  expect(progress(inPeriod(book, tomorrow)).percent).toBe(100);
  expect(progress(inPeriod(book, day)).completed).toBe(0);
});
test('early habit rejected', () =>
  expect(() => act(daily(), 'complete', tomorrow)).toThrow());
test('completion percentage is count based', () =>
  expect(
    progress([
      ...inPeriod(act(make(), 'complete'), day),
      ...inPeriod(daily(), day),
    ]).percent,
  ).toBe(50));
test('empty agenda', () => expect(progress([]).percent).toBeNull());
test('cancelled and skipped excluded', () => {
  for (const kind of ['skip', 'cancelOccurrence'] as const)
    expect(progress(inPeriod(act(make(), kind), day)).eligible).toBe(0);
});
test('future changes preserve completion snapshot and avoid duplicate templates', () => {
  const book = act(daily(), 'complete');
  const updated = apply(
    book,
    {
      kind: 'future',
      target: inPeriod(book, tomorrow)[0],
      data: { ...data, title: 'B', repeat: 'daily', date: tomorrow },
    },
    day,
    now,
  );
  expect(inPeriod(updated, day)[0]).toMatchObject({
    status: 'completed',
    snapshot: { title: 'Test' },
  });
  expect(inPeriod(updated, tomorrow)).toHaveLength(1);
  expect(inPeriod(updated, tomorrow)[0].snapshot.title).toBe('B');
});
test('one exception leaves following dates alone', () => {
  const book = daily();
  const updated = apply(
    book,
    {
      kind: 'single',
      target: inPeriod(book, day)[0],
      data: { ...data, title: 'B', repeat: 'daily' },
    },
    day,
    now,
  );
  expect(inPeriod(updated, tomorrow)[0].snapshot.title).toBe('Test');
});
test('late singles remain active, backlog unaffected', () => {
  expect(overdue(active(make(), tomorrow)[0], tomorrow)).toBe(true);
  expect(
    overdue(active(make({ date: undefined }), tomorrow)[0], tomorrow),
  ).toBe(false);
});
test('archiving never removes completed history', () => {
  const book = act(act(daily(), 'complete'), 'archive');
  expect(history(book)).toHaveLength(1);
  expect(active(book, tomorrow)).toHaveLength(0);
});
test('storage failure and conflicts do not publish edits', async () => {
  const repo = journalRepository({
    readJournal: async () => '{',
    compareAndSet: async () => false,
  });
  await expect(repo.load()).rejects.toThrow();
  const book = make();
  await expect(repo.commit(book, { kind: 'add', data })).rejects.toThrow(
    'conflict',
  );
  expect(book.quests).toHaveLength(1);
});
test('journal round trip and availability merge overlapping intervals', () => {
  const book = journal.parse(
    JSON.parse(JSON.stringify(make({ timing: 'exact', start: '08:00' }))),
  );
  const queries = assistantQueries(book, day);
  expect(queries.pending()[0].duration).toBe(30);
  const rows = inPeriod(book, day);
  expect(availability([...rows, ...rows], 420, 540).free).toEqual([
    { from: 420, to: 480 },
    { from: 510, to: 540 },
  ]);
});

test('repeated series splits preserve closed dates without duplicates', () => {
  const original = act(daily(), 'cancelOccurrence', shift(day, 3));
  const changed = apply(
    original,
    {
      kind: 'future',
      target: inPeriod(original, tomorrow)[0],
      data: { ...data, repeat: 'daily', date: tomorrow },
    },
    day,
    now,
  );
  const again = apply(
    changed,
    {
      kind: 'future',
      target: inPeriod(changed, day)[0],
      data: { ...data, repeat: 'daily' },
    },
    day,
    now,
  );
  const result = inPeriod(again, day, shift(day, 4));
  expect(result).toHaveLength(5);
  expect(result[3].status).toBe('cancelled');
});
test('optimistic conflict reloads durable state without overwriting it', async () => {
  let value: string | null = null;
  const repo = journalRepository({
    readJournal: async () => value,
    compareAndSet: async (expected, next) => {
      if (
        value !== null &&
        journal.parse(JSON.parse(value)).revision !== expected
      )
        return false;
      value = next;
      return true;
    },
  });
  const first = await repo.load();
  const second = await repo.load();
  await repo.commit(first.book, { kind: 'add', data });
  await expect(
    repo.commit(second.book, { kind: 'add', data: { ...data, title: 'New' } }),
  ).rejects.toThrow('conflict');
  expect((await repo.load()).book.quests.map((q) => q.title)).toEqual(['Test']);
});
test('incomplete persisted data is rejected rather than reset', () => {
  const book = make();
  expect(journal.safeParse({ ...book, records: {} }).success).toBe(false);
});
test('undo after rollover retains missed habit history', () => {
  const completed = act(daily(), 'complete');
  const result = apply(
    completed,
    { kind: 'undo', target: inPeriod(completed, day)[0] },
    tomorrow,
    tomorrow + 'T10:00:00.000Z',
  );
  expect(history(result)[0].status).toBe('missed');
});

test('rejects a repeat window with no matching weekday', () => {
  expect(() =>
    make({ repeat: 'selected', weekdays: [0], until: tomorrow }),
  ).toThrow();
});
