import { pauseAt, restType } from '../planner/pauses';
import { initialPlanning } from '../../domain/planning';
import {
  changed,
  conflicts,
  record,
  skip,
  postpone,
  type SchedulePatch,
} from './decisions';
import type { Justification } from '../../domain/decisions';
import {
  draft,
  rewards,
  type Draft,
  type Journal,
  type Quest,
  type QuestOccurrence,
} from '../../domain/quest';
import { generate, matches, scheduled, reservedSlots } from '../recurrence';
import { shift } from '../recurrence/dates';

export type Action =
  'complete' | 'undo' | 'begin' | 'skip' | 'cancelOccurrence' | 'archive';
export type Command =
  | { kind: 'add'; data: Draft }
  | { kind: 'single' | 'future'; target: QuestOccurrence; data: Draft }
  | { kind: 'skip'; target: QuestOccurrence; justification: Justification }
  | { kind: 'postpone'; target: QuestOccurrence; schedule: SchedulePatch }
  | { kind: Exclude<Action, 'skip'>; target: QuestOccurrence };
export function emptyJournal(zone: string): Journal {
  return {
    version: 2,
    planning: initialPlanning(),
    changes: [],
    revision: 0,
    nextId: 1,
    zone,
    quests: [],
    records: {},
    events: [],
  };
}
export function open(o: QuestOccurrence) {
  return o.status === 'pending' || o.status === 'inProgress';
}
export function canComplete(o: QuestOccurrence, today: string) {
  return open(o) && (o.snapshot.repeat === 'once' || o.localDate === today);
}
function closeOccurrence(book: Journal, row: QuestOccurrence) {
  const date = row.localDate;
  if (!date) return;
  const rest = pauseAt(book.planning.settings.rules, date);
  if (rest) row.restExcuse = { date, type: restType(rest) };
  if (row.snapshot.repeat === 'once') return;
  if (rest) {
    row.status = 'skipped';
    row.pauseExcused = true;
  } else row.status = 'missed';
  book.records[row.id] = row;
}
export function closeDays(book: Journal, today: string) {
  const last = shift(today, -1);
  if (book.closedThrough && book.closedThrough >= last) return;
  const reserved = reservedSlots(book.records);
  for (const item of Object.values(book.records)) {
    if (
      item.localDate &&
      (!book.closedThrough ||
        item.localDate > book.closedThrough ||
        item.snapshot.repeat !== 'once') &&
      item.localDate <= last &&
      open(item)
    )
      closeOccurrence(book, item);
  }
  for (const q of book.quests) {
    if (q.repeat === 'once' || !q.date || q.archived) continue;
    let start =
      book.closedThrough && book.closedThrough >= q.date
        ? shift(book.closedThrough, 1)
        : q.date;
    const end = [last, q.until, q.before && shift(q.before, -1)].reduce<string>(
      (a, b) => (b && b < a ? b : a),
      last,
    );
    while (start <= end) {
      const stop = shift(start, 365) < end ? shift(start, 365) : end;
      for (const row of generate(q, start, stop)) {
        if (!reserved.has(row.id)) closeOccurrence(book, row);
      }
      start = shift(stop, 1);
    }
  }
  book.closedThrough = last;
}
function add(
  book: Journal,
  input: Draft,
  now: string,
  today: string,
  seriesId?: string,
) {
  const data = draft.parse(input);
  if (data.repeat !== 'once' && data.date && data.date < today)
    book.closedThrough = undefined;
  const q: Quest = {
    ...data,
    seriesId,
    id: 'q' + book.nextId++,
    createdAt: now,
    updatedAt: now,
    timeZone: book.zone,
    archived: false,
    xp: rewards[data.difficulty],
  };
  book.quests.push(q);
  if (q.repeat === 'once') book.records[q.id] = scheduled(q);
}
function transition(
  book: Journal,
  o: QuestOccurrence,
  action: Exclude<Action, 'archive' | 'skip'>,
  today: string,
  now: string,
) {
  if (action === 'undo') {
    if (o.status !== 'completed' || !o.previous) throw Error('transition');
    o.status =
      o.snapshot.repeat !== 'once' && o.localDate && o.localDate < today
        ? 'missed'
        : o.previous;
    delete o.completedAt;
    delete o.previous;
  } else {
    if (!open(o)) throw Error('transition');
    if (action === 'begin') {
      if (o.status !== 'pending' || !canComplete(o, today))
        throw Error('transition');
      o.status = 'inProgress';
      return;
    }
    if (action !== 'complete') {
      o.status = 'cancelled';
      return;
    }
    if (!canComplete(o, today)) throw Error('future');
    o.previous = o.status === 'inProgress' ? 'inProgress' : 'pending';
    o.status = 'completed';
    o.completedAt = now;
    o.cycle++;
  }
  book.events.push({
    operationId: [o.id, o.cycle, action].join(':'),
    occurrenceId: o.id,
    kind: action === 'undo' ? 'reopened' : 'completed',
    occurredAt: now,
    potential: o.snapshot.xp,
  });
}
function change(book: Journal, command: Command, today: string, now: string) {
  if (command.kind === 'add') return add(book, command.data, now, today);
  const { target, kind } = command;
  const q = book.quests.find((item) => item.id === target.questId);
  if (!q || q.archived) throw Error('missing');
  const day = target.localDate;
  const row =
    book.records[target.id] ??
    (day && matches(q, day) ? scheduled(q, day) : undefined);
  if (
    !row ||
    row.questId !== q.id ||
    row.id !== target.id ||
    row.status !== target.status ||
    row.localDate !== target.localDate ||
    row.snapshot.updatedAt !== target.snapshot.updatedAt
  )
    throw Error('stale');
  const family = q.seriesId ?? q.id;
  const related = book.quests.filter(
    (item) => (item.seriesId ?? item.id) === family,
  );
  if (kind === 'archive') {
    const ids = new Set(related.map((item) => item.id));
    for (const item of related) {
      item.archived = true;
      item.updatedAt = now;
    }
    for (const item of Object.values(book.records))
      if (ids.has(item.questId) && open(item)) item.status = 'cancelled';
    return;
  }
  if (kind === 'skip' || kind === 'postpone') {
    if (!open(row)) throw Error('locked');
    if (kind === 'skip') return skip(book, row, now, command.justification);
    return postpone(book, row, now, command.schedule);
  }
  const o = { ...row };
  book.records[o.id] = o;
  if (kind !== 'single' && kind !== 'future') {
    transition(book, o, kind, today, now);
    if (kind === 'cancelOccurrence') record(book, row, o, 'cancelled', now);
    return;
  }
  if (!open(o)) throw Error('locked');
  const data = draft.parse(
    kind === 'single' && q.repeat !== 'once'
      ? { ...command.data, until: undefined }
      : command.data,
  );
  if (kind === 'future') {
    if (
      !day ||
      day < today ||
      q.repeat === 'once' ||
      data.repeat === 'once' ||
      !data.date ||
      data.date < day
    )
      throw Error('date');
    const ids = new Set(related.map((item) => item.id));
    for (const segment of related) {
      if (segment.before && segment.before <= day) continue;
      segment.before = day;
      segment.updatedAt = now;
      if (segment.repeat === 'once') segment.archived = true;
    }
    for (const item of Object.values(book.records)) {
      if (
        ids.has(item.questId) &&
        item.localDate &&
        item.localDate >= day &&
        open(item)
      ) {
        const original = item.id.split('@')[1];
        if (original && original < day) {
          const source = related.find((segment) => segment.id === item.questId);
          if (source) source.excluded = [...(source.excluded ?? []), original];
        }
        delete book.records[item.id];
      }
    }
    if (changed(row, data))
      record(
        book,
        row,
        { ...row, localDate: data.date, snapshot: { ...q, ...data } },
        'rescheduled',
        now,
      );
    return add(book, data, now, today, family);
  }
  if (q.repeat !== 'once') {
    if (!data.date || data.date < today || data.repeat !== q.repeat)
      throw Error('date');
    if (data.date !== day && conflicts(book, row, data.date))
      throw Error('collision');
  }
  if (q.repeat === 'once' && data.repeat !== 'once') {
    if (data.date && data.date < today) throw Error('date');
    delete book.records[o.id];
    q.archived = true;
    q.updatedAt = now;
    return add(book, data, now, today);
  }
  const updated = {
    ...q,
    ...data,
    date: data.date,
    deadline: data.deadline,
    window: data.window,
    start: data.start,
    end: data.end,
    until: data.until,
    updatedAt: now,
    xp: rewards[data.difficulty],
  };
  if (q.repeat === 'once') Object.assign(q, updated);
  o.snapshot = updated;
  o.localDate = data.date;
  if (changed(row, data)) record(book, row, o, 'rescheduled', now);
}
export function apply(
  book: Journal,
  command: Command | undefined,
  today: string,
  now: string,
): Journal {
  const next = {
    ...book,
    quests: book.quests.map((q) => ({ ...q })),
    records: Object.fromEntries(
      Object.entries(book.records).map(([id, o]) => [id, { ...o }]),
    ),
    events: [...book.events],
    changes: [...book.changes],
  };
  closeDays(next, today);
  if (command) change(next, command, today, now);
  closeDays(next, today);
  return next;
}
