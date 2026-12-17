import { expect, test } from '@jest/globals';
import { intervalRule, rule, type Rule } from '../src/domain/planning';
import { blank, migrate, type Draft, type Journal } from '../src/domain/quest';
import { apply, emptyJournal } from '../src/engines/quests';
import { scheduleFor } from '../src/engines/planner/context';
import {
  effectiveRequired,
  recoverPaused,
  collision,
  pauseAt,
} from '../src/engines/planner/pauses';
import { localDay } from '../src/engines/recurrence/dates';
import {
  inPeriod,
  active as definitions,
  progress,
} from '../src/engines/planner';
import { generateDailyPlan } from '../src/engines/planner/scheduler';
import { validatePlan } from '../src/engines/planner/review';
import {
  applyApprovedPlan,
  handlePlanning,
} from '../src/engines/planner/service';
import { scheduleProposal } from '../src/ai/core';
const vacation: Rule = {
  kind: 'restDay',
  purpose: 'vacation',
  date: '2026-03-08',
  days: [],
  from: 0,
  to: 1440,
};
const active: Rule = {
  kind: 'activeTime',
  purpose: 'personal',
  days: [0, 1, 6],
  from: 480,
  to: 960,
};
test.each(['sick', 'vacation', 'pause'] as const)(
  'whole days only for rest day %s',
  (purpose) => {
    const rest = { ...vacation, purpose };
    expect(rule.safeParse(rest).success).toBe(true);
    expect(intervalRule.safeParse(rest).success).toBe(false);
    expect(rule.safeParse({ ...rest, from: 1 }).success).toBe(false);
    expect(rule.safeParse({ ...rest, to: 1439 }).success).toBe(false);
    expect(scheduleFor([active, rest], '2026-03-08').allowed).toEqual([]);
  },
);
test.each(['sick', 'vacation'] as const)(
  'reject new partial %s and preserve old duration',
  (purpose) => {
    const partial = { ...vacation, purpose, from: 510, to: 570 };
    expect(rule.safeParse({ ...partial, kind: 'breakTime' }).success).toBe(
      false,
    );
    const b = emptyJournal('America/New_York');
    const old = {
      ...b,
      planning: {
        ...b.planning,
        restVersion: undefined,
        settings: { ...b.planning.settings, rules: [active, partial] },
      },
    };
    const restored = migrate(JSON.parse(JSON.stringify(old)));
    const rules = restored.planning.settings.rules;
    expect(rules[1]).toMatchObject({
      kind: 'breakTime',
      legacy: { purpose, kind: 'restDay' },
      from: 510,
      to: 570,
    });
    expect(pauseAt(rules, '2026-03-08')).toBeUndefined();
    expect(scheduleFor(rules, '2026-03-08').allowed).toEqual([
      { from: 480, to: 510 },
      { from: 570, to: 960 },
    ]);
    expect(migrate(restored)).toEqual(restored);
  },
);
test('rest starts and ends at civil midnight over a 23-hour day', () => {
  const paused = (iso: string) =>
    !!pauseAt([vacation], localDay('America/New_York', new Date(iso)));
  expect(paused('2026-03-08T04:59Z')).toBe(false);
  expect(paused('2026-03-08T05:00Z')).toBe(true);
  expect(paused('2026-03-09T03:59Z')).toBe(true);
  expect(paused('2026-03-09T04:00Z')).toBe(false);
});
test('weekly rest avoids duplicate weekdays, dated rule has precedence', () => {
  const weekly = {
    ...vacation,
    date: undefined,
    days: [0],
    purpose: 'pause' as const,
  };
  expect(collision([weekly], { ...weekly, days: [0, 5] })).toEqual(weekly);
  expect(pauseAt([weekly, vacation], '2026-03-08')).toEqual(vacation);
});

const day = '2026-03-08',
  tomorrow = '2026-03-09';
const now = new Date(day + 'T07:00Z');
const request = {
  day,
  move: [],
  overdue: [],
  reason: 'organize' as const,
  voluntary: true,
};
function add(b: Journal, task: Partial<Draft> = {}) {
  return apply(
    b,
    { kind: 'add', data: { ...blank(day), title: 'Synthetic', ...task } },
    day,
    now.toISOString(),
  );
}
function restBook() {
  const b = emptyJournal('UTC');
  b.planning.settings.rules = [
    vacation,
    { ...active, kind: 'workBlock' },
    { ...active, kind: 'protectedTime', from: 480, to: 540 },
    { ...active, kind: 'breakTime', from: 600, to: 660 },
  ];
  return b;
}
test('all contexts stay visible without changing the required flag', () => {
  let b = restBook();
  for (const context of ['workBlock', 'general', 'study', 'personal'] as const)
    b = add(b, { context });
  const rows = inPeriod(b, day);
  expect(rows).toHaveLength(4);
  expect(rows.every((r) => !effectiveRequired(r))).toBe(true);
  expect(definitions(b, day)).toHaveLength(4);
  expect(b.quests.every((q) => q.required)).toBe(true);
  expect(progress(rows)).toMatchObject({
    eligible: 0,
    percent: null,
    voluntary: 0,
  });
});
test('voluntary completion and undo keep identity and normal future recurrence', () => {
  const b = add(restBook(), { repeat: 'daily' });
  const target = inPeriod(b, day)[0];
  const done = apply(b, { kind: 'complete', target }, day, now.toISOString());
  expect(progress(inPeriod(done, day))).toMatchObject({
    voluntary: 1,
    completed: 0,
    percent: null,
  });
  const undone = apply(
    done,
    { kind: 'undo', target: inPeriod(done, day)[0] },
    day,
    now.toISOString(),
  );
  expect(inPeriod(undone, day)[0]).toMatchObject({
    id: target.id,
    status: 'pending',
  });
  expect(effectiveRequired(inPeriod(undone, tomorrow)[0])).toBe(true);
});
test('no automatic skipping on creation, close retains dated reason for pending singles and habits', () => {
  const b = add(add(restBook()), { repeat: 'daily' });
  expect(inPeriod(b, day).every((o) => o.status === 'pending')).toBe(true);
  const after = apply(b, undefined, tomorrow, now.toISOString());
  for (const row of inPeriod(after, day))
    expect(row.restExcuse).toEqual({ date: day, type: 'vacation' });
  expect(after.records.q1.status).toBe('pending');
});
test('manual skips, historical rows and completions never reopen', () => {
  let b = add(
    add(add(add(add(restBook()), {}), { date: '2026-03-07' }), {
      date: tomorrow,
    }),
    {},
  );
  b = apply(
    b,
    {
      kind: 'skip',
      target: b.records.q1,
      justification: { reason: 'other', comment: 'manual' },
    },
    day,
    now.toISOString(),
  );
  b = apply(
    b,
    { kind: 'complete', target: b.records.q2 },
    day,
    now.toISOString(),
  );
  for (const id of ['q3', 'q4', 'q5']) b.records[id].status = 'skipped';
  for (const row of Object.values(b.records)) row.pauseExcused = true;
  const result = recoverPaused(b, day);
  expect(result.records.q1).toEqual(b.records.q1);
  expect(result.records.q2).toEqual(b.records.q2);
  expect(result.records.q3).toEqual(b.records.q3);
  expect(result.records.q4.status).toBe('pending');
  expect(result.records.q5.status).toBe('pending');
  expect(recoverPaused(result, day)).toBe(result);
});
test('explicit rest proposal respects protected time, fixed hours, break, effective priority and ordinary energy limit', () => {
  const b = add(
    add(add(restBook(), { context: 'study', duration: 60 }), {
      context: 'personal',
      duration: 60,
    }),
    { timing: 'exact', start: '11:00' },
  );
  const p = generateDailyPlan(b, request, now);
  expect(p.actions.map((a) => a.suggested.from)).toEqual([540, 690]);
  expect(p.actions[0].factors).toEqual([{ key: 'priority', points: 20 }]);
  expect(p.budget).toBe(264);
  expect(() =>
    validatePlan(b, p, [{ id: p.actions[0].id, from: 490 }], now),
  ).toThrow('invalidSlot');
  const applied = applyApprovedPlan(
    { ...b, planning: { ...b.planning, latest: p } },
    p.id,
    [{ id: p.actions[0].id, from: 540 }],
    now,
  );
  expect(applied.records.q1.snapshot.start).toBe('09:00');
  expect(applied.records.q3.snapshot.start).toBe('11:00');
  expect(applied.quests[0].required).toBe(true);
});
test('rest alone does not invent availability', () => {
  const b = add(restBook());
  b.planning.settings.rules = [vacation];
  expect(generateDailyPlan(b, request, now).actions).toHaveLength(0);
});
test('changing availability invalidates a voluntary plan without changing tasks', () => {
  const b = add(restBook());
  b.planning.latest = generateDailyPlan(b, request, now);
  const changed = handlePlanning(
    b,
    {
      kind: 'saveHours',
      settings: { ...b.planning.settings, rules: [active] },
      revision: b.revision,
    },
    now,
  );
  expect(changed.planning.latest?.status).toBe('stale');
  expect(changed.records).toEqual(b.records);
});
test('agent schedule contract requires explicit approval', () => {
  const proposal = {
    action: 'proposeSchedule',
    settings: restBook().planning.settings,
    expectedRevision: 2,
    reason: 'Synthetic',
  };
  expect(scheduleProposal.safeParse(proposal).success).toBe(false);
  expect(
    scheduleProposal.safeParse({ ...proposal, requiresApproval: true }).success,
  ).toBe(true);
});
