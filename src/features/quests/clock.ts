export type Period = 'AM' | 'PM';
const pad = (n: number) => String(n).padStart(2, '0');
export function fromClock(value: string) {
  const [h, minute] = value.split(':').map(Number);
  const period: Period = h >= 12 ? 'PM' : 'AM';
  return { hour: h % 12 || 12, minute, period };
}
export function toClock(hour: number, minute: number, period: Period) {
  return pad((hour % 12) + (period === 'PM' ? 12 : 0)) + ':' + pad(minute);
}
export function displayTime(value: string) {
  const { hour, minute, period } = fromClock(value);
  return hour + ':' + pad(minute) + ' ' + period;
}
export function displayDate(date: string, language: string) {
  return new Date(date + 'T12:00Z').toLocaleDateString(language, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
