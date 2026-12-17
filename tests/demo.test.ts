import type { JournalStorage } from '../src/storage/contracts';
import { journalRepository } from '../src/storage/journal';
import { expect, test } from '@jest/globals';
import {
  seedAdventure,
  referenceWeek,
  mondayOf,
  replaceAdventure,
} from '../src/features/demo/adventure';
import { migrate } from '../src/domain/quest';
import { inPeriod } from '../src/engines/planner';
import { generateDailyPlan } from '../src/engines/planner/scheduler';
const options = {
  monday: referenceWeek,
  language: 'es',
  zone: 'America/Guayaquil',
} as const;
const now = new Date('2026-12-17T13:00Z');
test('Alex can plan Thursday', () => {
  const book = migrate(seedAdventure(options, now));
  expect(book.quests).toHaveLength(12);
  expect(
    generateDailyPlan(
      book,
      { day: '2026-12-17', reason: 'organize', move: [], overdue: [] },
      now,
    ).actions.length,
  ).toBeGreaterThan(0);
});
test('future week across year', () => {
  const monday = mondayOf('2027-01-03');
  expect(monday).toBe('2026-12-28');
  const book = seedAdventure({ ...options, monday }, now);
  expect(
    inPeriod(book, monday, '2027-01-03').every(
      (row) => row.status === 'pending',
    ),
  ).toBe(true);
});
test('stale reset fails', async () => {
  await expect(
    replaceAdventure(
      { readJournal: async () => null, compareAndSet: async () => false },
      options,
      now,
    ),
  ).rejects.toThrow('conflict');
});

test.each(['applyPlan', 'rejectPlan'] as const)(
  'demo %s and reset isolate feedback and stale commands',
  async (kind) => {
    let value: string | null = null;
    const storage: JournalStorage = {
      readJournal: async () => value,
      compareAndSet: async (revision, next) => {
        if ((value ? migrate(JSON.parse(value)).revision : 0) !== revision)
          return false;
        value = next;
        return true;
      },
    };
    const repository = journalRepository(storage);
    await replaceAdventure(storage, options, now);
    async function read() {
      const raw = await storage.readJournal();
      if (!raw) throw Error('missing');
      return migrate(JSON.parse(raw));
    }
    const initial = await read();
    const { book } = await repository.commit(
      initial,
      {
        kind: 'generatePlan',
        input: { day: '2026-12-17', reason: 'organize', move: [], overdue: [] },
      },
      now,
    );
    const plan = book.planning.latest;
    if (!plan) throw Error('missing proposal');
    const result = await repository.commit(
      book,
      kind === 'rejectPlan'
        ? { kind, id: plan.id }
        : {
            kind,
            id: plan.id,
            choices: plan.actions.map((a) => ({
              id: a.id,
              from: a.suggested.from,
            })),
          },
      now,
    );
    expect(result.book.planning.feedback.length).toBeGreaterThan(1);
    if (kind === 'rejectPlan')
      expect(result.book.records).toEqual(initial.records);
    else expect(result.book.records).not.toEqual(initial.records);
    await replaceAdventure(storage, options, now);
    await expect(
      repository.commit(
        result.book,
        { kind: 'checkIn', day: '2026-12-17', level: 'low' },
        now,
      ),
    ).rejects.toThrow('conflict');
    expect(await read()).toEqual({
      ...initial,
      revision: result.book.revision + 1,
    });
  },
);
