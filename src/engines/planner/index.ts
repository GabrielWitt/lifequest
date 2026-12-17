import { effectiveRequired, pauseAt } from './pauses';
import { timeSlot } from '../recurrence/time';
import type { Journal, QuestOccurrence } from '../../domain/quest';
import { priorities } from '../../domain/quest';
import { open } from '../quests';
import { generate, matches, scheduled, reservedSlots } from '../recurrence';
import { shift } from '../recurrence/dates';

export function inPeriod(book: Journal, from: string, to = from) {
  const rows = new Map<string, QuestOccurrence>();
  const reserved = reservedSlots(book.records);
  for (const q of book.quests)
    for (const item of generate(q, from, to))
      if (!reserved.has(item.id)) rows.set(item.id, item);
  for (const item of Object.values(book.records)) {
    if (item.localDate && item.localDate >= from && item.localDate <= to)
      rows.set(item.id, item);
  }
  return [...rows.values()]
    .map((o) =>
      o.localDate && pauseAt(book.planning.settings.rules, o.localDate)
        ? { ...o, pauseExcused: true }
        : o,
    )
    .sort(
      (a, b) =>
        (a.localDate ?? '').localeCompare(b.localDate ?? '') ||
        (a.snapshot.start ?? '99').localeCompare(b.snapshot.start ?? '99') ||
        priorities.indexOf(b.snapshot.priority) -
          priorities.indexOf(a.snapshot.priority),
    );
}
export function active(book: Journal, today: string) {
  const rows: QuestOccurrence[] = [];
  const reserved = reservedSlots(book.records);
  const earliest = new Map<string, QuestOccurrence>();
  for (const item of Object.values(book.records)) {
    const known = earliest.get(item.questId);
    if (
      item.localDate &&
      item.localDate >= today &&
      (!known?.localDate || known.localDate > item.localDate)
    )
      earliest.set(item.questId, item);
  }
  for (const q of book.quests) {
    if (q.archived) continue;
    if (q.repeat === 'once') {
      rows.push(book.records[q.id]);
      continue;
    }
    let candidate = earliest.get(q.id);
    let date = q.date && q.date > today ? q.date : today;
    for (let i = 0; i <= 365; i++, date = shift(date, 1)) {
      if ((q.until && date > q.until) || (q.before && date >= q.before)) break;
      if (!matches(q, date)) continue;
      const item = scheduled(q, date);
      if (reserved.has(item.id)) continue;
      if (!candidate || date < (candidate.localDate ?? '')) candidate = item;
      break;
    }
    if (candidate) rows.push(candidate);
  }
  return rows;
}
export const overdue = (o: QuestOccurrence, today: string) =>
  open(o) &&
  o.snapshot.repeat === 'once' &&
  !!o.localDate &&
  o.localDate < today;
export function progress(rows: QuestOccurrence[]) {
  const eligible = rows.filter(
    (o) =>
      o.localDate &&
      !o.pauseExcused &&
      o.status !== 'cancelled' &&
      o.status !== 'skipped',
  ).length;
  const voluntary = rows.filter(
    (o) => o.pauseExcused && o.status === 'completed',
  ).length;
  const completed = rows.filter(
    (o) => o.localDate && !o.pauseExcused && o.status === 'completed',
  ).length;
  return {
    eligible,
    voluntary,
    completed,
    percent: eligible ? Math.round((completed * 100) / eligible) : null,
  };
}
export function history(book: Journal) {
  return Object.values(book.records)
    .filter((o) => !open(o))
    .sort((a, b) => (b.localDate ?? '').localeCompare(a.localDate ?? ''));
}
const minutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export function availability(rows: QuestOccurrence[], start = 0, end = 1440) {
  const occupied = rows
    .filter(
      (o) =>
        o.status !== 'skipped' && o.status !== 'cancelled' && o.snapshot.start,
    )
    .map((row) => {
      const slot = timeSlot(row);
      const from = minutes(
        slot?.from.effective ?? row.snapshot.start ?? '00:00',
      );
      return {
        from,
        to: slot?.to
          ? minutes(slot.to.effective)
          : from + row.snapshot.duration,
      };
    })
    .sort((a, b) => a.from - b.from);
  let cursor = start;
  const free: { from: number; to: number }[] = [];
  for (const slot of occupied) {
    if (slot.from > cursor && cursor < end)
      free.push({ from: cursor, to: Math.min(end, slot.from) });
    cursor = Math.max(cursor, slot.to);
  }
  if (cursor < end) free.push({ from: cursor, to: end });
  return { occupied, free };
}
// No storage handle or commands cross this read boundary.
export function assistantQueries(book: Journal, today: string) {
  return {
    pending: () =>
      active(book, today)
        .filter(open)
        .map((o) => ({
          ...o.snapshot,
          effectiveRequired: effectiveRequired(
            o,
            !!o.localDate &&
              !!pauseAt(book.planning.settings.rules, o.localDate),
          ),
          weekdays: [...o.snapshot.weekdays],
          localDate: o.localDate,
        })),
    recurring: () =>
      book.quests
        .filter(
          (q) =>
            !q.archived &&
            q.repeat !== 'once' &&
            (!q.before || q.before > today) &&
            (!q.until || q.until >= today),
        )
        .map((q) => ({ ...q, weekdays: [...q.weekdays] })),
    history: () =>
      history(book).map(({ id, status, completedAt, localDate }) => ({
        id,
        status,
        completedAt,
        localDate,
      })),
    daily: (day: string) => {
      const rows = inPeriod(book, day);
      return {
        ...progress(rows),
        ...availability(rows),
        pending: rows.filter(open).map(({ id, snapshot }) => ({
          id,
          duration: snapshot.duration,
          priority: snapshot.priority,
        })),
      };
    },
  };
}
