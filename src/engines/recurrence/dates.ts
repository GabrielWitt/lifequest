// Civil dates use UTC fields only as an arithmetic calendar, never as user instants.
export function shift(day: string, days: number) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export function monthStart(day: string, offset = 0) {
  const date = new Date(day.slice(0, 7) + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 10);
}
export const weekday = (day: string) =>
  new Date(day + 'T12:00:00Z').getUTCDay();
export const distance = (start: string, end: string) =>
  (Date.parse(end) - Date.parse(start)) / 86400000;
export function localDay(zone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  return ['year', 'month', 'day']
    .map((key) => parts.find((p) => p.type === key)?.value)
    .join('-');
}
export function daysBetween(start: string, end: string) {
  const count = distance(start, end) + 1;
  if (!Number.isInteger(count) || count > 366) throw Error('interval');
  return Array.from({ length: Math.max(0, count) }, (_, i) => shift(start, i));
}
