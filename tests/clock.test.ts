import { expect, test } from '@jest/globals';
import { resolveClock } from '../src/engines/recurrence/time';
test('spring gap resolves to first valid minute', () => {
  expect(resolveClock('2024-03-10', '02:30', 'America/New_York')).toMatchObject(
    { adjusted: true, effective: '03:00', instant: '2024-03-10T07:00:00.000Z' },
  );
});
test('autumn overlap uses first instant', () => {
  expect(resolveClock('2024-11-03', '01:30', 'America/New_York')).toMatchObject(
    { ambiguous: true, instant: '2024-11-03T05:30:00.000Z' },
  );
});
