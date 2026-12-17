import { useState } from 'react';
import type { Journal } from '@/domain/quest';
import type { Rule } from '@/domain/planning';
import {
  restType,
  collision,
  finishPause,
  pauseEnd,
} from '@/engines/planner/pauses';
import { distance, shift } from '@/engines/recurrence/dates';
import { useTheme } from '@/themes';
import { Page } from '@/components/page';
import { FieldRules } from '../quests/field-group';
import { Button, Copy, Field, Options, Row } from '../quests/controls';
import { displayDate } from '../quests/clock';
import { DateField } from '../quests/pickers';
import { useJournal } from '../quests/store';
import { Problem, Warning } from './common';
const types = ['vacation', 'sick', 'pause'] as const;
const pauseType = restType;
export function TimeOff({
  book,
  day,
  index,
  close,
}: {
  book: Journal;
  day: string;
  index: number;
  close: () => void;
}) {
  const { label, language } = useTheme();
  const { run, busy, today } = useJournal();
  const [base] = useState(book);
  const settings = base.planning.settings;
  const rules = settings.rules;
  const old = rules[index];
  const [type, choose] = useState<(typeof types)[number]>(
    old ? pauseType(old) : 'vacation',
  );
  const [start, setStart] = useState(old?.date ?? day);
  const [days, count] = useState(
    String(old?.date ? distance(old.date, old.until ?? old.date) + 1 : 1),
  );
  const [comment, write] = useState(old?.comment ?? '');
  const [ending, finish] = useState(false);
  const end = pauseEnd(start, Number(days));
  const active = !!old?.date && old.date <= today;
  const invalid =
    !end || !/^\d+$/.test(days) || end < today || (!active && start < today);
  const candidate: Rule = {
    kind: 'restDay',
    purpose: type,
    date: start,
    until: end,
    days: [],
    from: 0,
    to: 1440,
    comment: comment.trim() || undefined,
  };
  const conflict = collision(rules, candidate, index);
  const date = (value: string) => displayDate(value, language);
  async function save() {
    const updated = ending
      ? finishPause(rules, index, today)
      : [...rules.filter((_, i) => i !== index), candidate];
    if (
      await run({
        kind: 'saveHours',
        settings: { ...settings, rules: updated },
        revision: base.revision,
      })
    )
      close();
  }
  return (
    <Page title={label('pauseTitle')}>
      <FieldRules.Provider
        value={{ errors: {}, required: (key) => key !== 'comment' }}
      >
        {ending ? (
          <Copy>
            {label(active ? 'resumeNow' : 'cancelPause')} · {date(start)} –{' '}
            {end && date(end)}
          </Copy>
        ) : (
          <>
            <Options name="pauseType" items={types} value={type} set={choose} />
            {active ? (
              <Copy>{date(start)}</Copy>
            ) : (
              <DateField
                name="date"
                value={start}
                optional={false}
                set={(d) => d && setStart(d)}
              />
            )}
            <Field name="pauseDays" numeric value={days} set={count} />
            <Field name="comment" multiline value={comment} set={write} />
            {invalid ? (
              <Warning name="pauseInvalid" />
            ) : (
              <Copy>
                {date(start)} – {date(end)}
                {'\n'}
                {label('resumeOn')} · {date(shift(end, 1))}
              </Copy>
            )}
            {comment.length > 500 && <Warning name="tooLong" />}
            {conflict?.date && (
              <>
                <Warning name="pauseOverlap" />
                <Copy>
                  {label(pauseType(conflict))} · {date(conflict.date)} –{' '}
                  {date(conflict.until ?? conflict.date)}
                </Copy>
              </>
            )}
            {old && (
              <Button
                tone="danger"
                title={label(active ? 'resumeNow' : 'cancelPause')}
                onPress={() => finish(true)}
              />
            )}
          </>
        )}
        <Problem />
        <Row>
          <Button
            title={label('accept')}
            tone={ending ? 'danger' : 'success'}
            disabled={
              busy ||
              (!ending && (invalid || !!conflict || comment.length > 500))
            }
            onPress={save}
          />
          <Button title={label('cancel')} onPress={close} />
        </Row>
      </FieldRules.Provider>
    </Page>
  );
}
