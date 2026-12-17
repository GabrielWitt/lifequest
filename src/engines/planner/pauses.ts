import type { Journal, QuestOccurrence } from '../../domain/quest';
import type { Rule } from '../../domain/planning';
import { distance, shift, weekday } from '../recurrence/dates';

export function restType(r: Rule) {
  return r.purpose === 'sick' || r.purpose === 'vacation' ? r.purpose : 'pause';
}
export function effectiveRequired(
  row: QuestOccurrence,
  rest = !!row.pauseExcused,
) {
  return row.snapshot.required && !rest;
}
export function recoverPaused(book: Journal, today: string) {
  const activeIds = new Set(
    book.quests.filter((q) => !q.archived).map((q) => q.id),
  );
  const manual = new Set(
    book.changes
      .filter((c) => c.kind === 'skipped' || c.kind === 'justified')
      .map((c) => c.occurrenceId),
  );
  const records = { ...book.records };
  let changed = false;
  for (const row of Object.values(records)) {
    if (
      row.status !== 'skipped' ||
      !row.pauseExcused ||
      !row.localDate ||
      row.localDate < today ||
      manual.has(row.id) ||
      !activeIds.has(row.questId)
    )
      continue;
    const restored = { ...row, status: 'pending' as const };
    delete restored.pauseExcused;
    delete restored.restExcuse;
    records[row.id] = restored;
    changed = true;
  }
  return changed ? { ...book, records } : book;
}
export function pauseEnd(date: string, count: number) {
  if (
    !date ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > distance(date, '9998-12-31') + 1
  )
    return;
  const end = shift(date, count - 1);
  return end.length === 10 && end <= '9998-12-31' ? end : undefined;
}
export function pauseAt(rules: Rule[], day: string) {
  const specific = rules.filter(
    (r) => r.date && r.date <= day && day <= (r.until ?? r.date),
  );
  const dated = specific.find((r) => r.kind === 'restDay');
  if (dated || specific.some((r) => r.kind === 'activeTime')) return dated;
  return rules.find(
    (r) => !r.date && r.kind === 'restDay' && r.days.includes(weekday(day)),
  );
}
export function collision(rules: Rule[], candidate: Rule, index = -1) {
  const start = candidate.date;
  if (candidate.kind !== 'restDay') return;
  if (!start)
    return rules.find(
      (r, i) =>
        i !== index &&
        !r.date &&
        r.kind === 'restDay' &&
        r.days.some((day) => candidate.days.includes(day)),
    );
  return rules.find(
    (r, i) =>
      i !== index &&
      r.kind === 'restDay' &&
      r.date &&
      r.date <= (candidate.until ?? start) &&
      start <= (r.until ?? r.date),
  );
}
export function finishPause(rules: Rule[], index: number, today: string) {
  return rules.flatMap((r, i) => {
    if (
      i !== index ||
      !r.date ||
      r.kind !== 'restDay' ||
      (r.until ?? r.date) < today
    )
      return [r];
    return r.date < today ? [{ ...r, until: shift(today, -1) }] : [];
  });
}
