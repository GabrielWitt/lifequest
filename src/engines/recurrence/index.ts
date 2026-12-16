import type { Quest, QuestOccurrence } from '../../domain/quest';
import { daysBetween, distance, monthStart, shift, weekday } from './dates';

export function matches(q: Quest, day: string) {
  if (
    q.archived ||
    q.excluded?.includes(day) ||
    !q.date ||
    day < q.date ||
    (q.until && day > q.until) ||
    (q.before && day >= q.before)
  )
    return false;
  const dayIndex = weekday(day);
  switch (q.repeat) {
    case 'once':
      return q.date === day;
    case 'daily':
      return true;
    case 'workdays':
      return dayIndex !== 0 && dayIndex !== 6;
    case 'weekly':
      return weekday(q.date) === dayIndex;
    case 'interval':
      return distance(q.date, day) % q.every === 0;
    case 'selected':
      return q.weekdays.includes(dayIndex);
    case 'monthly':
      return (
        Number(day.slice(-2)) ===
        Math.min(
          Number(q.date.slice(-2)),
          Number(shift(monthStart(day, 1), -1).slice(-2)),
        )
      );
  }
}
export function scheduled(q: Quest, day = q.date): QuestOccurrence {
  return {
    id: q.repeat === 'once' ? q.id : (q.seriesId ?? q.id) + '@' + day,
    questId: q.id,
    localDate: day,
    timeZone: q.timeZone,
    status: 'pending',
    snapshot: { ...q },
    cycle: 0,
  };
}
export function generate(q: Quest, start: string, end: string) {
  return daysBetween(start, end)
    .filter((day) => matches(q, day))
    .map((day) => scheduled(q, day));
}

// A materialized exception reserves both its generated ID and its effective day.
export function reservedSlots(records: Record<string, QuestOccurrence>) {
  const reserved = new Set<string>();
  for (const item of Object.values(records)) {
    reserved.add(item.id);
    if (item.snapshot.repeat !== 'once' && item.localDate)
      reserved.add(scheduled(item.snapshot, item.localDate).id);
  }
  return reserved;
}
