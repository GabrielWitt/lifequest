import { afterEach, expect, jest, test } from '@jest/globals';
import {
  blank,
  journal,
  migrate,
  requiredField,
  type Draft,
  type Journal,
} from '../src/domain/quest';
import { justification } from '../src/domain/decisions';
import { inPeriod, progress, history, active } from '../src/engines/planner';
import { apply, emptyJournal, type Command } from '../src/engines/quests';
import {
  fromClock,
  toClock,
  displayDate,
  displayTime,
} from '../src/features/quests/clock';
import { validateForm } from '../src/features/quests/validation';
import { createJournalStore } from '../src/features/quests/journal-store';
import { createNotices } from '../src/components/notices';
import { journalRepository } from '../src/storage/journal';
import { localDay } from '../src/engines/recurrence/dates';
const day = '2026-12-16',
  tomorrow = '2026-12-17',
  next = '2026-12-23';
const now = day + 'T16:00:00.000Z';
const data: Draft = {
  ...blank(day),
  title: 'A',
  timing: 'range',
  start: '08:00',
  end: '09:00',
  repeat: 'weekly',
};
function change(book: Journal, command: Command) {
  return apply(book, command, day, now);
}
function setup(repeat: Draft['repeat'] = 'weekly') {
  const book = change(emptyJournal('America/Guayaquil'), {
    kind: 'add',
    data: { ...data, repeat },
  });
  return { book, target: inPeriod(book, day)[0] };
}
test('civil dates use the selected day in both languages', () => {
  expect(displayDate(day, 'es')).toMatch(/16.*dic/i);
  expect(displayDate(day, 'en')).toMatch(/Dec.*16/i);
});
test.each([
  ['00:00', '12:00 AM'],
  ['12:00', '12:00 PM'],
  ['13:30', '1:30 PM'],
  ['23:59', '11:59 PM'],
])('round trip %s', (clock, display) => {
  const { hour, minute, period } = fromClock(clock);
  expect(toClock(hour, minute, period)).toBe(clock);
  expect(displayTime(clock)).toBe(display);
});
test('required and conditional fields, all errors at once', () => {
  const missing = {
    ...data,
    title: ' ',
    duration: 0,
    date: undefined,
    start: undefined,
    end: undefined,
  };
  expect(
    Object.keys(validateForm(missing, { kind: 'add' }, day).errors).sort(),
  ).toEqual(['date', 'duration', 'end', 'start', 'title']);
  expect(requiredField('date', data)).toBe(true);
  expect(requiredField('date', blank())).toBe(false);
  expect(requiredField('description', data)).toBe(false);
  expect(
    validateForm({ ...data, end: '07:00' }, { kind: 'add' }, day).errors.end,
  ).toBe('invalidRange');
});
test('move an exception once, suppress original, close only after destination', () => {
  const { book, target } = setup();
  const result = change(book, {
    kind: 'single',
    target,
    data: { ...data, date: tomorrow, start: '07:00' },
  });
  expect(inPeriod(result, day)).toHaveLength(0);
  expect(inPeriod(result, tomorrow)[0].id).toBe(target.id);
  expect(active(result, day)[0].localDate).toBe(tomorrow);
  expect(inPeriod(result, next)[0].snapshot.start).toBe('08:00');
  const closed = apply(result, undefined, tomorrow, now);
  expect(inPeriod(closed, tomorrow)[0].status).toBe('pending');
  expect(apply(closed, undefined, next, now).records[target.id].status).toBe(
    'missed',
  );
  expect(
    journal.parse(JSON.parse(JSON.stringify(result))).changes[0].before.date,
  ).toBe(day);
});
test('conflicting generated date is rejected and remains unchanged', () => {
  const { book, target } = setup();
  expect(() =>
    change(book, { kind: 'single', target, data: { ...data, date: next } }),
  ).toThrow('collision');
  expect(inPeriod(book, day, next)).toHaveLength(2);
});
test('subsequent changes cannot overwrite a moved exception', () => {
  const { book, target } = setup();
  const result = change(book, {
    kind: 'single',
    target,
    data: { ...data, date: tomorrow },
  });
  expect(() =>
    change(result, {
      kind: 'single',
      target: inPeriod(result, next)[0],
      data: { ...data, date: tomorrow },
    }),
  ).toThrow('collision');
});
test('future edits do not change a completed occurrence', () => {
  const { book, target } = setup();
  const done = change(book, { kind: 'complete', target });
  const result = change(done, {
    kind: 'future',
    target: inPeriod(done, next)[0],
    data: { ...data, title: 'B', date: next },
  });
  expect(inPeriod(result, next)[0].snapshot.title).toBe('B');
  expect(history(result)[0]).toEqual(done.records[target.id]);
  expect(() =>
    change(done, { kind: 'single', target: history(done)[0], data }),
  ).toThrow();
});
test('cancellation removes one eligible occurrence only', () => {
  const { book, target } = setup();
  const result = change(book, { kind: 'cancelOccurrence', target });
  expect(progress(inPeriod(result, day)).percent).toBeNull();
  expect(progress(inPeriod(result, next)).eligible).toBe(1);
  expect(result.changes[0].kind).toBe('cancelled');
  expect(history(result)[0].status).toBe('cancelled');
});
test('omissions need reasons, other requires text', () => {
  expect(justification.safeParse({}).success).toBe(false);
  expect(
    justification.safeParse({ reason: 'other', comment: '  ' }).success,
  ).toBe(false);
  const { book, target } = setup();
  expect(() =>
    change(book, { kind: 'skip', target, justification: { reason: 'other' } }),
  ).toThrow();
});
test('decision and original schedule survive reload', () => {
  const { book, target } = setup();
  const started = change(book, { kind: 'begin', target });
  const result = change(started, {
    kind: 'skip',
    target: started.records[target.id],
    justification: { reason: 'other', comment: 'Test' },
  });
  const loaded = migrate(JSON.parse(JSON.stringify(result)));
  expect(loaded.changes[1]).toMatchObject({
    kind: 'justified',
    previous: 'inProgress',
    occurredAt: now,
    before: { start: '08:00', end: '09:00' },
    justification: { reason: 'other', comment: 'Test' },
  });
  expect(history(loaded)[0].status).toBe('skipped');
  expect(loaded.events).toHaveLength(0);
});
test('postpone preserves identity and permits later completion', () => {
  const { book, target } = setup('daily');
  const result = change(book, {
    kind: 'postpone',
    target,
    schedule: { timing: 'flexible' },
  });
  expect(inPeriod(result, day)).toHaveLength(1);
  expect(result.records[target.id]).toMatchObject({
    status: 'pending',
    localDate: day,
    snapshot: { timing: 'flexible' },
  });
  expect(result.changes[0].before.start).toBe('08:00');
  expect(result.events).toHaveLength(0);
  expect(inPeriod(result, tomorrow)[0].snapshot.start).toBe('08:00');
  expect(
    progress(
      inPeriod(
        change(result, { kind: 'complete', target: result.records[target.id] }),
        day,
      ),
    ).percent,
  ).toBe(100);
});
test('postponing a single range updates the definition too', () => {
  const { book, target } = setup('once');
  const result = change(book, {
    kind: 'postpone',
    target,
    schedule: { timing: 'range', start: '15:00', end: '16:00' },
  });
  expect(result.quests[0].start).toBe('15:00');
  expect(result.records[target.id].id).toBe(target.id);
});
test('v1 journal migration keeps revision checks and old history', async () => {
  const { book, target } = setup();
  const done = change(book, { kind: 'complete', target });
  let raw = JSON.stringify({
    ...done,
    version: 1,
    revision: 4,
    changes: undefined,
  });
  const repo = journalRepository({
    readJournal: async () => raw,
    compareAndSet: async (revision, value) => {
      expect(revision).toBe(4);
      raw = value;
      return true;
    },
  });
  const loaded = await repo.load();
  expect(loaded.book.records[target.id]).toEqual(done.records[target.id]);
  expect(journal.parse(JSON.parse(raw))).toMatchObject({
    version: 2,
    revision: 5,
    events: done.events,
    changes: [],
  });
});
afterEach(() => {
  jest.useRealTimers();
});
test('toast dismisses manually, deduplicates, and expires at three seconds', () => {
  jest.useFakeTimers();
  const notices = createNotices();
  const { show, dismiss } = notices.getState();
  show('createdToast');
  show('createdToast');
  expect(jest.getTimerCount()).toBe(1);
  dismiss();
  expect(jest.getTimerCount()).toBe(0);
  expect(notices.getState().message).toBeUndefined();
  show('updatedToast');
  jest.advanceTimersByTime(2999);
  expect(notices.getState().message).toBe('updatedToast');
  jest.advanceTimersByTime(1);
  expect(notices.getState().message).toBeUndefined();
});
test.each([true, false])(
  'notice after storage, success=%s',
  async (success) => {
    const book = emptyJournal('UTC');
    const today = localDay(book.zone);
    let finish: (value: boolean) => void = () => {};
    const pending = new Promise<boolean>((resolve) => {
      finish = resolve;
    });
    const notify = jest.fn();
    const store = createJournalStore(
      {
        load: async () => ({ book, today }),
        commit: async () => {
          if (!(await pending)) throw Error();
          return { book, today };
        },
      },
      notify,
    );
    await store.getState().run();
    const save = store.getState().run({ kind: 'add', data });
    expect(notify).not.toHaveBeenCalled();
    finish(success);
    expect(await save).toBe(success);
    expect(notify.mock.calls).toEqual([
      [success ? 'createdToast' : 'errorToast'],
    ]);
  },
);
test('splitting a series at a moved date does not recreate the original', () => {
  const { book, target } = setup();
  const moved = change(book, {
    kind: 'single',
    target,
    data: { ...data, date: tomorrow },
  });
  const result = change(moved, {
    kind: 'future',
    target: inPeriod(moved, tomorrow)[0],
    data: { ...data, date: tomorrow },
  });
  expect(inPeriod(result, day, tomorrow)).toHaveLength(1);
  expect(inPeriod(result, day)).toHaveLength(0);
});
test('a cancelled exception still occupies its day if a new series overlaps it', () => {
  const { book, target } = setup();
  const moved = change(book, {
    kind: 'single',
    target: inPeriod(book, next)[0],
    data: { ...data, date: tomorrow },
  });
  const closed = change(moved, {
    kind: 'cancelOccurrence',
    target: inPeriod(moved, tomorrow)[0],
  });
  const result = change(closed, {
    kind: 'future',
    target,
    data: { ...data, repeat: 'daily' },
  });
  expect(inPeriod(result, tomorrow).map((o) => o.status)).toEqual([
    'cancelled',
  ]);
});
