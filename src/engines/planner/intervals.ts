import type { Span } from '../../domain/planning';
export const minutes = (clock: string) =>
  Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
export const clock = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') +
  ':' +
  String(n % 60).padStart(2, '0');
export const overlaps = (a: Span, b: Span) => a.from < b.to && b.from < a.to;
export const contains = (a: Span, b: Span) => a.from <= b.from && a.to >= b.to;
export function merge(blocks: Span[]) {
  const result: Span[] = [];
  for (const { from, to } of blocks
    .filter((b) => b.to > b.from)
    .sort((a, b) => a.from - b.from)) {
    const last = result[result.length - 1];
    if (last && last.to >= from) last.to = Math.max(last.to, to);
    else result.push({ from, to });
  }
  return result;
}
export function subtract(source: Span[], busy: Span[]) {
  const blocked = merge(busy);
  const free: Span[] = [];
  for (const { from, to } of merge(source)) {
    let cursor = from;
    for (const b of blocked) {
      if (b.from >= to || cursor >= to) break;
      if (b.from > cursor) free.push({ from: cursor, to: b.from });
      cursor = Math.max(cursor, b.to);
    }
    if (cursor < to) free.push({ from: cursor, to });
  }
  return free;
}
export function intersect(left: Span[], right: Span[]) {
  return merge(
    left.flatMap((a) =>
      right.map((b) => ({
        from: Math.max(a.from, b.from),
        to: Math.min(a.to, b.to),
      })),
    ),
  );
}
export const lengthOf = (blocks: Span[]) =>
  merge(blocks).reduce((sum, b) => sum + b.to - b.from, 0);
export function elapsed(active: Span[], at: number) {
  const total = lengthOf(active);
  const passed = lengthOf(
    intersect(active, [{ from: 0, to: Math.min(1440, at) }]),
  );
  return {
    total,
    passed,
    percent: total ? Math.round((10000 * passed) / total) / 100 : null,
  };
}
