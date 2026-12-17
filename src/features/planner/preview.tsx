import { useState } from 'react';
import { Card, Page } from '@/components/page';
import type { Journal } from '@/domain/quest';
import type { PlanProposal, Selection } from '@/domain/planning';
import { clock, minutes } from '@/engines/planner/intervals';
import { timeSummary, getDailyContext } from '@/engines/planner/context';
import { roomForExtra } from '@/engines/planner/energy';
import { validatePlan } from '@/engines/planner/review';
import { useTheme } from '@/themes';
import { Button, Copy, Field, Row } from '../quests/controls';
import { FieldRules } from '../quests/field-group';
import { TimeField } from '../quests/pickers';
import { displayDate } from '../quests/clock';
import { useJournal } from '../quests/store';
import { Problem, showSpan, useNow, Warning } from './common';

function check(
  book: Journal,
  plan: PlanProposal,
  choices: Selection,
  now: Date,
) {
  try {
    const { margin, extra } = validatePlan(book, plan, choices, now);
    return { margin, extra };
  } catch (error) {
    if (!(error instanceof Error) || error.name === 'ZodError')
      return { issue: 'invalidDuration' as const };
    const code = error instanceof Error ? error.message : '';
    const issue =
      code === 'invalidSlot' ||
      code === 'energyLimit' ||
      code === 'planOverlap' ||
      code === 'emptySelection'
        ? code
        : 'stale';
    return { issue } as const;
  }
}
interface PreviewProps {
  book: Journal;
  plan: PlanProposal;
  close: () => void;
  regenerate: () => void;
}
export function Preview({ book, plan, close, regenerate }: PreviewProps) {
  const { label, language } = useTheme();
  const { run, busy, problem } = useJournal();
  const [excluded, exclude] = useState<string[]>([]);
  const [edits, edit] = useState<Record<string, number>>({});
  const [durations, resize] = useState<Record<string, string>>({});
  const [comment, setComment] = useState('');
  const now = useNow();
  const day = plan.request.day;
  const ctx = getDailyContext(book, day, now, plan.request.voluntary);
  const rows = new Map([...ctx.rows, ...ctx.late].map((o) => [o.id, o]));
  const selected = plan.actions.filter((a) => !excluded.includes(a.id));
  const choices = selected.map((a) => ({
    id: a.id,
    duration:
      durations[a.id] === undefined ? undefined : Number(durations[a.id]),
    from: edits[a.id] ?? a.suggested.from,
  }));
  const summary = timeSummary(ctx, book.planning.settings.limits[plan.energy]);
  const newMinutes = selected.reduce(
    (sum, a) =>
      sum +
      (!a.original.slot || a.original.day !== day
        ? Number(durations[a.id] ?? a.duration) || 0
        : 0),
    0,
  );
  const validation = check(book, plan, choices, now);
  const outdated = problem === 'stale' || plan.revision !== book.revision;
  const stale = validation.issue === 'stale' || outdated;
  const tips = plan.recommendations?.filter((tip) => {
    if (tip.kind !== 'optionalExtra') return true;
    if (plan.actions.length) return !!validation.extra;
    return (
      !summary.over &&
      roomForExtra(
        ctx,
        ctx.free,
        [],
        Math.min(plan.budget, summary.budget),
        now,
      )
    );
  });
  const invalid = comment.trim().length > 500;
  async function finish(approve: boolean) {
    const details = { id: plan.id, comment: comment.trim() || undefined };
    if (
      await run(
        approve
          ? { ...details, kind: 'applyPlan', choices }
          : { ...details, kind: 'rejectPlan' },
      )
    )
      close();
  }
  return (
    <Page title={label('preview')}>
      <Card title={displayDate(day, language) + ' · ' + label(plan.energy)}>
        <Copy>
          {label(ctx.rest ? 'voluntaryPlan' : plan.request.reason)} ·{' '}
          {plan.zone}
        </Copy>
        <Copy>
          {label('scheduled')} {selected.length}/
          {plan.actions.length + plan.unscheduled.length}
        </Copy>
        <Copy>
          {label('activeTotal')} · {ctx.progress.total} min{'\n'}
          {label('occupied')} · {summary.occupied} min{'\n'}
          {label('newMinutes')} · {newMinutes} min{'\n'}
          {label('freeTime')} · {summary.free} min
        </Copy>
        <Copy>
          {label('budget')} · {Math.min(summary.budget, plan.budget)} min
        </Copy>
        <Copy>
          {label('assigned')} ·{' '}
          {selected.reduce(
            (sum, a) => sum + (Number(durations[a.id] ?? a.duration) || 0),
            0,
          )}{' '}
          min
        </Copy>
        <Copy>
          {label('margin')} ·{' '}
          {validation.margin ?? (choices.length ? plan.margin : plan.free)} min
        </Copy>
        {plan.conflicts.map((c, i) => (
          <Copy key={i}>
            ⚠ {label(c.kind)} {rows.get(c.id)?.snapshot.title}{' '}
            {c.other && rows.get(c.other)?.snapshot.title}
          </Copy>
        ))}
        {!!plan.request.allow?.length && (
          <Copy>
            {label('contextPermission')} ·{' '}
            {plan.request.allow.map((k) => label(k)).join(', ')}
          </Copy>
        )}
        <Copy>{label('checkHours')}</Copy>
      </Card>
      {!stale && tips?.length ? (
        <Card title={label('energyAdvice')}>
          {tips.map((tip) =>
            tip.kind === 'reviewEffort' ? (
              <Copy key={tip.occurrenceId}>
                {rows.get(tip.occurrenceId)?.snapshot.title} · {label(tip.kind)}
              </Copy>
            ) : (
              <Copy key={tip.kind}>{label(tip.kind)}</Copy>
            ),
          )}
        </Card>
      ) : null}
      {!plan.actions.length ? (
        <Copy>{label('noActions')}</Copy>
      ) : (
        <Button title={label('selectAll')} onPress={() => exclude([])} />
      )}
      {plan.actions.map((action) => {
        const row = rows.get(action.occurrenceId);
        const active = !excluded.includes(action.id);
        const from = edits[action.id] ?? action.suggested.from;
        return (
          <Card
            key={action.id}
            title={row?.snapshot.title ?? action.occurrenceId}
          >
            <Copy>
              {displayDate(action.original.day, language)} ·{' '}
              {action.original.slot
                ? showSpan(action.original.slot)
                : label('flexible')}{' '}
              → {showSpan(action.suggested)}
            </Copy>
            <Copy>
              {row && label(row.snapshot.context)} ·{' '}
              {row && label(row.snapshot.difficulty)} ·{' '}
              {row && label(row.snapshot.priority)} · {action.duration} min ·{' '}
              {action.score} (
              {action.factors
                .map((f) => label(f.key) + ' +' + f.points)
                .join(', ')}
              )
            </Copy>
            <Copy>
              {label(action.placement)}
              {action.estimated ? ' · ' + label('estimated') : ''}
            </Copy>
            <Button
              title={label(active ? 'exclude' : 'include')}
              selected={active}
              onPress={() =>
                exclude(
                  active
                    ? [...excluded, action.id]
                    : excluded.filter((id) => id !== action.id),
                )
              }
            />
            {active && (
              <FieldRules.Provider value={{ errors: {}, required: () => true }}>
                {action.estimated && (
                  <Field
                    name="duration"
                    numeric
                    value={durations[action.id] ?? String(action.duration)}
                    set={(text) => resize({ ...durations, [action.id]: text })}
                  />
                )}
                <TimeField
                  name="suggested"
                  value={clock(from)}
                  set={(v) => edit({ ...edits, [action.id]: minutes(v) })}
                />
              </FieldRules.Provider>
            )}
            {active &&
              !validation.issue &&
              (edits[action.id] !== undefined ||
                durations[action.id] !== undefined) && (
                <Copy>
                  {showSpan({
                    from,
                    to: from + Number(durations[action.id] ?? action.duration),
                  })}
                </Copy>
              )}
          </Card>
        );
      })}
      {plan.unscheduled.length > 0 && (
        <Card title={label('notPlaced')}>
          {plan.unscheduled.map((o) => (
            <Copy key={o.occurrenceId}>
              {rows.get(o.occurrenceId)?.snapshot.title} · {label(o.why)}{' '}
              {rows.get(o.occurrenceId) &&
                label(rows.get(o.occurrenceId)?.snapshot.context ?? 'general')}
            </Copy>
          ))}
        </Card>
      )}
      <Field name="comment" value={comment} set={setComment} multiline />
      {invalid && <Warning name="tooLong" />}
      {stale ? (
        <Warning name="stale" />
      ) : validation.issue && choices.length > 0 ? (
        <Warning name={validation.issue} />
      ) : null}
      <Problem />
      <Row>
        <Button
          title={label('approve')}
          tone="success"
          disabled={busy || invalid || stale || !!validation.issue}
          onPress={() => finish(true)}
        />
        <Button
          title={label('regenerate')}
          onPress={regenerate}
          disabled={busy}
        />
        <Button
          title={label('reject')}
          tone="danger"
          disabled={busy || invalid || outdated}
          onPress={() => finish(false)}
        />
        <Button title={label('back')} onPress={close} />
      </Row>
    </Page>
  );
}
