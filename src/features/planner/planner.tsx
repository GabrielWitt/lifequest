import { useSession } from '../demo/session';
import { useState } from 'react';
import { Page, Card } from '@/components/page';
import { useTheme } from '@/themes';
import type { Journal } from '@/domain/quest';
import {
  restricted,
  causes,
  energies,
  type Energy,
  type PlanRequest,
  type PlanProposal,
} from '@/domain/planning';
import { fixedSlot, getDailyContext } from '@/engines/planner/context';
import { Button, Row, Copy, Options } from '../quests/controls';
import { DateField } from '../quests/pickers';
import { FieldRules } from '../quests/field-group';
import { displayDate } from '../quests/clock';
import { useJournal } from '../quests/store';
import { ScheduleLink } from './schedule-link';
import { Problem, showSpan, useNow, Warning } from './common';
import { Preview } from './preview';

type Mode = 'organize' | 'replan' | 'openPlan';
const toggle = (items: string[], id: string) =>
  items.includes(id) ? items.filter((value) => value !== id) : [...items, id];
export function Planner({
  initialDay,
  mode,
  close,
  book,
}: {
  initialDay: string;
  mode: Mode;
  close: () => void;
  book: Journal;
}) {
  const { label, language } = useTheme();
  const journal = useSession((s) => s.active.journal);
  const { busy, run } = useJournal();

  const [plan, show] = useState<PlanProposal | undefined>(
    mode === 'openPlan' ? book.planning.latest : undefined,
  );
  const [day, setDay] = useState(plan?.request.day ?? initialDay);
  const [energy, declare] = useState<Energy | undefined>(
    book.planning.dailyEnergy[day],
  );
  const [reason, setReason] = useState<PlanRequest['reason']>(
    plan?.request.reason ?? (mode === 'replan' ? 'replan' : 'organize'),
  );
  const [allow, authorize] = useState<NonNullable<PlanRequest['allow']>>(
    plan?.request.allow ?? [],
  );
  const [move, setMove] = useState<string[]>(plan?.request.move ?? []);
  const [late, setLate] = useState<string[]>(plan?.request.overdue ?? []);
  const now = useNow();
  const ctx = getDailyContext(book, day, now, true);
  async function generate() {
    const input = {
      voluntary: ctx.rest,
      allow,
      day,
      energy,
      reason,
      move,
      overdue: late,
    };
    if (await run({ kind: 'generatePlan', input }))
      show(journal.getState().book?.planning.latest);
  }
  if (plan)
    return (
      <Preview
        key={plan.id}
        book={book}
        plan={plan}
        close={close}
        regenerate={() => show(undefined)}
      />
    );
  return (
    <Page title={label('rulesMode')}>
      <Button title={label('back')} onPress={close} />
      <FieldRules.Provider
        value={{ errors: {}, required: (key) => key !== 'energy' }}
      >
        <DateField
          name="planDate"
          value={day}
          optional={false}
          set={(v) => {
            if (v) {
              setDay(v);
              declare(book.planning.dailyEnergy[v]);
              authorize([]);
              setMove([]);
              setLate([]);
            }
          }}
        />
        <Copy>{book.zone}</Copy>
        {!ctx.hasHours && (
          <>
            <Warning name="needsHours" />
            <ScheduleLink />
          </>
        )}
        {ctx.rest && <Copy>{label('voluntaryHint')}</Copy>}
        {ctx.hasHours && (
          <>
            <Card title={label('freeTime')}>
              <Copy>
                {ctx.free.length
                  ? ctx.free.map(showSpan).join(' · ')
                  : label('noSpace')}
              </Copy>
              {ctx.conflicts.length > 0 && <Warning name="overloaded" />}
              <Options
                name="energy"
                items={energies}
                value={energy ?? 'normal'}
                set={declare}
              />
              <Copy>
                {!energy && label('energyDefault')}{' '}
                {book.planning.settings.limits[energy ?? 'normal']}%
              </Copy>
              <Options
                name="reason"
                items={causes}
                value={reason}
                set={setReason}
              />
            </Card>
            {ctx.contextual.length > 0 && (
              <Card title={label('allowContext')}>
                {ctx.contextual.map((r, i) => (
                  <Copy key={i}>
                    {label(r.kind)} · {showSpan(r)}
                  </Copy>
                ))}
                <Row>
                  {restricted
                    .filter((k) => ctx.contextual.some((r) => r.kind === k))
                    .map((k) => (
                      <Button
                        key={k}
                        title={label(k)}
                        selected={allow.includes(k)}
                        onPress={() =>
                          authorize(
                            allow.includes(k)
                              ? allow.filter((a) => a !== k)
                              : [...allow, k],
                          )
                        }
                      />
                    ))}
                </Row>
              </Card>
            )}
            {ctx.pending.some((o) => o.snapshot.start) && (
              <Card title={label('moveFixed')}>
                {ctx.pending.map((row) => {
                  const slot = fixedSlot(row);
                  return (
                    slot && (
                      <Button
                        key={row.id}
                        title={row.snapshot.title + ' · ' + showSpan(slot)}
                        selected={move.includes(row.id)}
                        onPress={() => setMove(toggle(move, row.id))}
                      />
                    )
                  );
                })}
              </Card>
            )}
            {ctx.late.length > 0 && (
              <Card title={label('includeLate')}>
                {ctx.late.map((row) => (
                  <Button
                    key={row.id}
                    title={
                      row.snapshot.title +
                      ' · ' +
                      displayDate(row.localDate ?? day, language)
                    }
                    selected={late.includes(row.id)}
                    onPress={() => setLate(toggle(late, row.id))}
                  />
                ))}
              </Card>
            )}
            {day < ctx.today && <Warning name="pastDay" />}
            <Button
              title={label(ctx.rest ? 'voluntaryPlan' : 'generatePlan')}
              selected
              disabled={busy || day < ctx.today}
              onPress={generate}
            />
          </>
        )}
      </FieldRules.Provider>
      <Problem />
    </Page>
  );
}
export function PlanControls({
  day,
  book,
  launch,
}: {
  day: string;
  book: Journal;
  launch: (mode: Mode) => void;
}) {
  const { label, language } = useTheme();
  const now = useNow();
  const ctx = getDailyContext(book, day, now, true);
  const next = ctx.pending.find((o) => (fixedSlot(o)?.from ?? -1) >= ctx.at);
  const upcoming = next && fixedSlot(next);
  const percent = ctx.progress.percent;
  const latest = book.planning.latest;
  return (
    <>
      {ctx.protectedBlocks.map((b) => (
        <Copy key={b.from}>
          {label('protectedTime')} · {showSpan(b)}
        </Copy>
      ))}
      {!ctx.rest && (
        <Copy>
          {percent === null
            ? label(ctx.rest ? 'restDay' : 'time')
            : label('activeProgress') +
              ' · ' +
              percent.toLocaleString(language) +
              '%'}
        </Copy>
      )}
      <Copy>
        {label('nextQuest')} ·{' '}
        {next && upcoming
          ? next.snapshot.title + ' · ' + showSpan(upcoming)
          : label('noNext')}
      </Copy>
      {ctx.conflicts.some((c) => c.kind === 'contextMismatch') && (
        <Warning name="contextMismatch" />
      )}
      {!ctx.rest && ctx.configured && ctx.conflicts.length > 0 && (
        <Warning name="overloaded" />
      )}
      {day >= ctx.today && (
        <Row>
          <Button
            title={label('organize')}
            selected
            onPress={() => launch('organize')}
          />
          {day === ctx.today && (
            <Button title={label('replan')} onPress={() => launch('replan')} />
          )}
          {!ctx.hasHours && <ScheduleLink />}
          {latest?.status === 'proposed' && latest.request.day === day && (
            <Button
              title={label('openPlan')}
              onPress={() => launch('openPlan')}
            />
          )}
        </Row>
      )}
    </>
  );
}
export type { Mode };
