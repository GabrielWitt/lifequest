import type { QuestOccurrence } from '../../domain/quest';

// Compare civil minutes in the target zone without assuming the device zone.
function wallMinute(format: Intl.DateTimeFormat, instant: number) {
  const parts = format.formatToParts(new Date(instant));
  const number = (name: string) =>
    Number(parts.find((p) => p.type === name)?.value);
  return (
    Date.UTC(
      number('year'),
      number('month') - 1,
      number('day'),
      number('hour') % 24,
      number('minute'),
    ) / 60000
  );
}
const dayMinutes = 1440;
const formatters = new Map<string, Intl.DateTimeFormat>();
export function resolveClock(day: string, clock: string, zone: string) {
  let format = formatters.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(zone, format);
  }
  const target = Date.parse(day + 'T' + clock + ':00Z') / 60000;
  const offset = (minute: number) =>
    wallMinute(format, minute * 60000) - minute;
  const earlier = offset(target - dayMinutes);
  const later = offset(target + dayMinutes);
  let minute = target - earlier;
  let adjusted = false;
  let ambiguous = false;
  if (earlier !== later) {
    const second = target - later;
    const validFirst = offset(minute) === earlier;
    const validSecond = offset(second) === later;
    ambiguous = validFirst && validSecond;
    if (!validFirst && validSecond) minute = second;
    if (!validFirst && !validSecond) {
      // Spring gap. Locate the first valid minute after the jump.
      adjusted = true;
      let left = Math.min(second, minute),
        right = Math.max(second, minute);
      while (left + 1 < right) {
        const mid = Math.floor((left + right) / 2);
        if (wallMinute(format, mid * 60000) < target) left = mid;
        else right = mid;
      }
      minute = right;
    }
  }
  const effective = adjusted
    ? new Date(wallMinute(format, minute * 60000) * 60000)
        .toISOString()
        .slice(11, 16)
    : clock;
  return {
    effective,
    instant: new Date(minute * 60000).toISOString(),
    adjusted,
    ambiguous,
  };
}
export function timeSlot(row: QuestOccurrence) {
  const { start, end } = row.snapshot;
  if (!row.localDate || !start) return;
  const from = resolveClock(row.localDate, start, row.timeZone);
  const to = end ? resolveClock(row.localDate, end, row.timeZone) : undefined;
  return {
    from,
    to,
    notice: from.adjusted || from.ambiguous || to?.adjusted || to?.ambiguous,
  };
}
