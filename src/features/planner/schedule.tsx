import { useState } from 'react';
import { Card, Page } from '@/components/page';
import { useTheme } from '@/themes';
import {
  restricted,
  intervalKinds,
  intervalPurposes,
  intervalRule,
  rule,
  settings,
  energies,
  type Rule,
  type Settings,
} from '@/domain/planning';
import { compatibleZone } from '@/engines/planner/context';

import { collision } from '@/engines/planner/pauses';
import { minutes } from '@/engines/planner/intervals';
import { useJournal } from '../quests/store';
import { Button, Copy, Row, Options, Field } from '../quests/controls';
import { DateField, TimeField } from '../quests/pickers';
import { FieldGroup, FieldRules } from '../quests/field-group';
import { displayDate } from '../quests/clock';
import { Problem, Warning, showSpan } from './common';

function weekdayName(day: number, language: string) {
  return new Date(2024, 0, 7 + day).toLocaleDateString(language, {
    weekday: 'short',
  });
}
function BlockForm({
  rules,
  rest,
  add,
  cancel,
}: {
  rules: Rule[];
  rest: boolean;
  add: (value: Rule) => void;
  cancel: () => void;
}) {
  const { language, label } = useTheme();
  const [kind, setKind] = useState<Rule['kind']>('activeTime');
  const [purpose, setPurpose] = useState<Rule['purpose']>('personal');
  const [mode, setMode] = useState<'weekly' | 'exception'>('weekly');
  const [days, setDays] = useState<number[]>([]);
  const [date, setDate] = useState<string>();
  const [until, setUntil] = useState<string>();
  const [from, setFrom] = useState<string>();
  const [to, setTo] = useState<string>();
  const [midnight, setMidnight] = useState(false);
  const [attempted, attempt] = useState(false);

  const weekly = mode === 'weekly';
  const parsed = (rest ? rule : intervalRule).safeParse({
    kind: rest ? 'restDay' : kind,
    purpose: rest ? 'pause' : purpose,
    days: weekly ? days : [],
    date: weekly ? undefined : date,
    until: weekly ? undefined : until,
    from: rest ? 0 : from ? minutes(from) : undefined,
    to: rest || midnight ? 1440 : to ? minutes(to) : undefined,
  });
  const overlap = parsed.success && collision(rules, parsed.data);
  return (
    <Card title={label(rest ? 'weeklyRest' : 'addBlock')}>
      <FieldRules.Provider
        value={{ errors: {}, required: (name) => name !== 'endsAt' }}
      >
        {!rest && (
          <>
            <Options
              name="blockType"
              items={intervalKinds}
              value={kind}
              set={(value) => {
                setKind(value);
                if (
                  value === 'workBlock' ||
                  value === 'study' ||
                  value === 'personal'
                )
                  setPurpose(value);
              }}
            />
            <Copy>{label('blockHint')}</Copy>
            {!restricted.some((k) => k === kind) && (
              <Options
                name="purpose"
                items={intervalPurposes}
                value={purpose}
                set={(value) => {
                  setPurpose(value);

                  if (value === 'pause') setKind('breakTime');
                }}
              />
            )}
            <Row>
              <Button
                title={label('repeatWeek')}
                selected={weekly}
                onPress={() => setMode('weekly')}
              />
              <Button
                title={label('exception')}
                selected={!weekly}
                onPress={() => setMode('exception')}
              />
            </Row>
          </>
        )}
        {weekly ? (
          <FieldGroup name="weekdays">
            <Row>
              {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                <Button
                  key={day}
                  title={weekdayName(day, language)}
                  selected={days.includes(day)}
                  onPress={() =>
                    setDays(
                      days.includes(day)
                        ? days.filter((n) => n !== day)
                        : [...days, day],
                    )
                  }
                />
              ))}
            </Row>
          </FieldGroup>
        ) : (
          <>
            <DateField
              name="date"
              optional={false}
              value={date}
              set={setDate}
            />
            <DateField name="endsAt" optional value={until} set={setUntil} />
          </>
        )}
        {!rest && (
          <>
            <TimeField name="start" value={from} set={setFrom} />
            {!midnight && <TimeField name="end" value={to} set={setTo} />}
            <Button
              title={label('untilMidnight')}
              selected={midnight}
              onPress={() => setMidnight(!midnight)}
            />
          </>
        )}

        {overlap && <Warning name="pauseOverlap" />}
        {attempted && !parsed.success && <Warning name="invalidHours" />}
        <Row>
          <Button
            title={label(rest ? 'weeklyRest' : 'addBlock')}
            selected
            disabled={!!overlap}
            onPress={() => (parsed.success ? add(parsed.data) : attempt(true))}
          />
          <Button title={label('cancel')} onPress={cancel} />
        </Row>
      </FieldRules.Provider>
    </Card>
  );
}
export function Schedule({
  initial,
  revision,
  close,
}: {
  initial: Settings;
  revision: number;
  close: () => void;
}) {
  const { label, language } = useTheme();
  const { run, busy, book } = useJournal();
  const [zone, setZone] = useState(book?.zone ?? '');
  const validZone =
    !!book && compatibleZone(book.zone, zone.trim(), new Date());
  const [base] = useState(revision);
  const [rules, setRules] = useState(initial.rules);
  const [limits, setLimits] = useState(initial.limits);
  const [editing, setEditing] = useState<'interval' | 'rest'>();
  const [added, setAdded] = useState(false);
  const parsed = settings.safeParse({ rules, limits });
  async function save() {
    if (
      validZone &&
      parsed.success &&
      (await run({
        kind: 'saveHours',
        zone: zone.trim(),
        settings: parsed.data,
        revision: base,
      }))
    )
      close();
  }
  return (
    <Page title={label('hoursSettings')}>
      <FieldRules.Provider value={{ errors: {}, required: () => true }}>
        <Field name="zone" value={zone} set={setZone} />
      </FieldRules.Provider>
      <Copy>{label('zoneHint')}</Copy>
      {!validZone && <Warning name="invalidZone" />}
      <Copy>{label('scheduleHint')}</Copy>
      {rules.map((r, i) => (
        <Card
          key={i}
          title={
            r.kind === r.purpose
              ? label(r.kind)
              : label(r.kind) + ' · ' + label(r.purpose)
          }
        >
          <Copy>
            {r.date
              ? displayDate(r.date, language) +
                (r.until ? ' – ' + displayDate(r.until, language) : '')
              : r.days.map((n) => weekdayName(n, language)).join(', ')}
            {r.kind !== 'restDay' ? ' · ' + showSpan(r) : ''}
          </Copy>
          {r.legacy && (
            <Copy>
              {label('oldBreak')} · {label(r.legacy.purpose)}
            </Copy>
          )}
          {r.kind === 'restDay' && r.date && initial.rules.includes(r) ? (
            <Copy>
              {label('managePause')} {r.comment}
            </Copy>
          ) : (
            <Button
              title={label('removeBlock')}
              tone="danger"
              onPress={() => {
                setRules(rules.filter((_, index) => index !== i));
                setAdded(false);
              }}
            />
          )}
        </Card>
      ))}
      {editing ? (
        <BlockForm
          rules={rules}
          rest={editing === 'rest'}
          cancel={() => setEditing(undefined)}
          add={(block) => {
            setRules([...rules, block]);
            setEditing(undefined);
            setAdded(true);
          }}
        />
      ) : (
        <>
          {added && <Copy>{label('blockSaved')}</Copy>}
          <Button
            title={label('addBlock')}
            selected
            onPress={() => setEditing('interval')}
          />
          <Button
            title={label('weeklyRest')}
            onPress={() => setEditing('rest')}
          />
          <Card title={label('limits')}>
            <FieldRules.Provider value={{ errors: {}, required: () => true }}>
              {energies.map((e) => (
                <Field
                  key={e}
                  numeric
                  name={e}
                  value={String(limits[e] || '')}
                  set={(v) => setLimits({ ...limits, [e]: Number(v) })}
                />
              ))}
            </FieldRules.Provider>
            {!parsed.success && <Warning name="invalidLimits" />}
          </Card>
          <Problem />
          <Row>
            <Button
              title={label('saveHours')}
              tone="success"
              disabled={busy || !validZone || !parsed.success}
              onPress={save}
            />
            <Button title={label('cancel')} onPress={close} />
          </Row>
        </>
      )}
    </Page>
  );
}
