import { justification, type Justification } from '../../domain/decisions';
import {
  draft,
  type Draft,
  type Journal,
  type QuestOccurrence,
} from '../../domain/quest';
import { matches, scheduled } from '../recurrence';

function schedule(o: QuestOccurrence) {
  const { timing, start, end } = o.snapshot;
  return { date: o.localDate, timing, start, end, timeZone: o.timeZone };
}
export function changed(o: QuestOccurrence, d: Draft) {
  const q = o.snapshot;
  return (
    o.localDate !== d.date ||
    q.timing !== d.timing ||
    q.start !== d.start ||
    q.end !== d.end
  );
}
export function record(
  book: Journal,
  original: QuestOccurrence,
  after: QuestOccurrence,
  kind: Journal['changes'][number]['kind'],
  now: string,
  reason?: Justification,
) {
  book.changes.push({
    occurrenceId: original.id,
    occurredAt: now,
    previous: original.status,
    kind,
    before: schedule(original),
    after: schedule(after),
    justification: reason,
  });
}
export function conflicts(book: Journal, row: QuestOccurrence, date: string) {
  const family = row.snapshot.seriesId ?? row.questId;
  const occupied = Object.values(book.records).some(
    (other) =>
      other.id !== row.id &&
      other.localDate === date &&
      (other.snapshot.seriesId ?? other.questId) === family,
  );
  if (occupied) return true;
  return book.quests.some((q) => {
    if ((q.seriesId ?? q.id) !== family || !matches(q, date)) return false;
    const { id } = scheduled(q, date);
    return (
      id !== row.id &&
      (!book.records[id] || book.records[id].localDate === date)
    );
  });
}

export function skip(
  book: Journal,
  row: QuestOccurrence,
  now: string,
  input: unknown,
) {
  const reason = justification.parse(input);
  const after = { ...row, status: 'skipped' as const };
  book.records[row.id] = after;
  record(book, row, after, 'skipped', now);
  record(book, row, after, 'justified', now, reason);
}

export type SchedulePatch = Pick<Draft, 'timing' | 'start' | 'end'>;
export function postpone(
  book: Journal,
  row: QuestOccurrence,
  now: string,
  patch: SchedulePatch,
) {
  if (!row.snapshot.start) throw Error('noTime');
  const { timing, start, end } = patch;
  const data = draft.parse({ ...row.snapshot, timing, start, end });
  if (!changed(row, { ...data, date: row.localDate })) throw Error('unchanged');
  const after = {
    ...row,
    status: 'pending' as const,
    snapshot: {
      ...row.snapshot,
      window: undefined,
      timing,
      start,
      end,
      updatedAt: now,
    },
  };
  book.records[row.id] = after;
  if (data.repeat === 'once') {
    const q = book.quests.find((q) => q.id === row.questId);
    if (q) Object.assign(q, after.snapshot);
  }
  record(book, row, after, 'postponed', now);
}
