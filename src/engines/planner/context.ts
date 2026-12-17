import type { Journal, QuestOccurrence } from '../../domain/quest';
import {
  type PlanProposal,
  type Rule,
  type Span,
  restricted,
  type ContextKind,
  type PlanRequest,
} from '../../domain/planning';
import { pauseAt } from './pauses';
import { localDay, weekday } from '../recurrence/dates';
import { resolveClock, timeSlot } from '../recurrence/time';
import { active, inPeriod, overdue } from './index';
import {
  contains,
  elapsed,
  intersect,
  lengthOf,
  merge,
  minutes,
  overlaps,
  subtract,
  clock,
} from './intervals';

export function compatibleZone(current: string, next: string, now: Date) {
  try {
    return !!next && localDay(current, now) === localDay(next, now);
  } catch {
    return false;
  }
}
export function localMinute(day: string, zone: string, now: Date) {
  const today = localDay(zone, now);
  if (day !== today) return day < today ? 1440 : 0;
  const hm = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: zone,
  }).format(now);
  return minutes(hm) + (now.getSeconds() || now.getMilliseconds() ? 1 : 0);
}
export function scheduleFor(rules: Rule[], day: string, voluntary = false) {
  const rest = !!pauseAt(rules, day);
  const weekly = rules.filter((r) => !r.date && r.days.includes(weekday(day)));
  const specific = rules.filter(
    (r) => r.date && r.date <= day && day <= (r.until ?? r.date),
  );
  const hours = specific.some((r) => r.kind === 'activeTime')
    ? specific
    : weekly.concat(specific);
  const dayRules = weekly.concat(specific);
  const activeBlocks = hours.filter((r) => r.kind === 'activeTime');
  const contextual = hours.filter((r) => restricted.some((k) => k === r.kind));
  const windows = hours.filter(
    (r) => r.kind === 'availableTime' || contextual.includes(r),
  );
  const protectedBlocks = merge(
    dayRules.filter((r) => r.kind === 'protectedTime'),
  );
  const breaks = dayRules.filter((r) => r.kind === 'breakTime');
  const hoursSet = !!(activeBlocks.length || windows.length);
  const working =
    rest && !voluntary
      ? []
      : subtract(activeBlocks.length ? activeBlocks : windows, breaks);
  const allowed = windows.length ? intersect(working, windows) : working;
  return {
    working,
    allowed,
    rest,
    protectedBlocks,
    contextual: rest ? [] : contextual,
    hasHours: hoursSet,
    configured: hoursSet || rest,
  };
}
export function compatibleSlots(
  rules: Rule[],
  slots: Span[],
  context: ContextKind,
  allow: PlanRequest['allow'] = [],
) {
  const blocked = rules.filter(
    (r) => r.kind !== context && !allow.some((k) => k === r.kind),
  );
  return subtract(slots, blocked);
}
export function budgetFor(free: number, percent: number) {
  return Math.floor((free * percent) / 100);
}
export function timeSummary(ctx: DailyContext, percent: number) {
  const free = lengthOf(ctx.free);
  const remaining = lengthOf(subtract(ctx.allowed, [{ from: 0, to: ctx.at }]));
  const occupied = remaining - free;
  return {
    free,
    occupied,
    budget: budgetFor(free, percent),
    over: occupied > budgetFor(remaining, percent),
  };
}
export function fixedSlot(o: QuestOccurrence): Span | null {
  const time = timeSlot(o);
  if (!time) return null;
  const from = minutes(time.from.effective);
  const to = time.to ? minutes(time.to.effective) : from + o.snapshot.duration;
  return { from, to: Math.min(1440, Math.max(from + 1, to)) };
}
export function getDailyContext(
  book: Journal,
  day: string,
  now: Date,
  voluntary = false,
) {
  const today = localDay(book.zone, now);
  const at = localMinute(day, book.zone, now);
  const schedule = scheduleFor(book.planning.settings.rules, day, voluntary);
  const rows = inPeriod(book, day);
  const pending = rows.filter((o) => o.status === 'pending');
  const late = active(book, today).filter(
    (o) => o.status === 'pending' && overdue(o, today),
  );
  const fixed = rows.flatMap((row) => {
    const slot = fixedSlot(row);
    return slot && !['cancelled', 'skipped'].includes(row.status)
      ? [{ id: row.id, slot }]
      : [];
  });
  const conflicts: PlanProposal['conflicts'] = [];
  for (const [index, { id, slot }] of fixed.entries()) {
    if (!schedule.allowed.some((h) => contains(h, slot)))
      conflicts.push({ id, kind: 'outsideHours' });
    const row = rows.find((o) => o.id === id);
    if (
      row &&
      !compatibleSlots(schedule.contextual, [slot], row.snapshot.context).some(
        (s) => contains(s, slot),
      )
    )
      conflicts.push({ id, kind: 'contextMismatch' });
    if (schedule.protectedBlocks.some((p) => overlaps(p, slot)))
      conflicts.push({ id, kind: 'protectedOverlap' });
    for (const other of fixed.slice(0, index))
      if (overlaps(slot, other.slot))
        conflicts.push({ id, other: other.id, kind: 'fixedOverlap' });
  }
  const usable = subtract(schedule.allowed, [
    ...schedule.protectedBlocks,
    { from: 0, to: at },
  ]);
  const free = subtract(
    usable,
    fixed.map((f) => f.slot),
  );
  if (
    conflicts.length ||
    (!schedule.rest &&
      pending
        .filter((o) => !o.snapshot.start)
        .reduce((n, o) => n + o.snapshot.duration, 0) > lengthOf(free))
  )
    conflicts.push({ id: day, kind: 'overloaded' });
  return {
    day,
    today,
    at,
    zone: book.zone,
    ...schedule,
    rows,
    pending,
    late,
    fixed,
    conflicts,
    usable,
    free,
    progress: elapsed(
      schedule.working,
      day === today && (now.getSeconds() || now.getMilliseconds())
        ? at - 1
        : at,
    ),
  };
}
export type DailyContext = ReturnType<typeof getDailyContext>;
export function availableSlots(
  ctx: DailyContext,
  moving: string[],
  assigned: Span[] = [],
) {
  const ids = new Set(moving);
  return subtract(ctx.usable, [
    ...assigned,
    ...ctx.fixed.filter((f) => !ids.has(f.id)).map((f) => f.slot),
  ]);
}
export function validInstant(ctx: DailyContext, slot: Span, now: Date) {
  const resolved = resolveClock(ctx.day, clock(slot.from), ctx.zone);
  if (resolved.adjusted || Date.parse(resolved.instant) < now.getTime())
    return false;
  const last = resolveClock(ctx.day, clock(slot.to - 1), ctx.zone);
  return (
    !last.adjusted &&
    Date.parse(last.instant) - Date.parse(resolved.instant) ===
      (slot.to - slot.from - 1) * 60000
  );
}
