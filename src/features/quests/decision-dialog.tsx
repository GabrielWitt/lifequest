import { useState } from 'react';
import type { QuestOccurrence } from '@/domain/quest';
import { justification, reasons, type Justification } from '@/domain/decisions';
import { useTheme } from '@/themes';
import { Button, Copy, Field, Options, Row } from './controls';
import { ClockChoice } from './pickers';
import { Dialog } from './dialog';
import { FieldGroup, FieldRules, type Errors } from './field-group';
import { useJournal } from './store';
import { displayTime } from './clock';
import type { SchedulePatch } from '@/engines/quests/decisions';
interface Props {
  row: QuestOccurrence;
  close: () => void;
  reschedule: () => void;
}
export function DecisionDialog({ row, close, reschedule }: Props) {
  const { label } = useTheme();
  const { run, busy, error } = useJournal();
  const [reason, choose] = useState<Justification['reason']>();
  const [comment, write] = useState('');
  const [submitted, submit] = useState(false);
  const [mode, show] = useState<'reason' | 'later' | 'start' | 'end'>('reason');
  const q = row.snapshot;
  const [start, setStart] = useState(q.start);
  const [end, setEnd] = useState(q.end);
  const [range, setRange] = useState(q.timing === 'range');
  const validation = justification.safeParse({
    reason,
    comment: comment.trim() || undefined,
  });
  const errors: Errors = {};
  if (submitted && !validation.success)
    errors[!reason ? 'reason' : 'comment'] = 'fieldRequired';
  async function skip() {
    submit(true);
    if (
      validation.success &&
      (await run({ kind: 'skip', target: row, justification: validation.data }))
    )
      close();
  }
  async function later(schedule: SchedulePatch) {
    if (await run({ kind: 'postpone', target: row, schedule })) close();
  }
  const invalid = range && (!end || !start || start >= end);
  const same = start === q.start && (range ? end : undefined) === q.end;
  const editing = mode === 'start' || mode === 'end';
  return (
    <Dialog
      title={label(
        mode === 'reason' ? 'skip' : mode === 'later' ? 'postpone' : mode,
      )}
      close={() => (editing ? show('later') : close())}
    >
      {mode === 'reason' ? (
        <>
          <FieldRules.Provider
            value={{
              errors,
              required: (key) => key === 'reason' || reason === 'other',
            }}
          >
            <FieldGroup name="reason">
              <Row>
                {reasons.map((option) => (
                  <Button
                    key={option}
                    title={label(option)}
                    selected={reason === option}
                    onPress={() => choose(option)}
                  />
                ))}
              </Row>
            </FieldGroup>
            <Field name="comment" multiline value={comment} set={write} />
          </FieldRules.Provider>
          <Button title={label('skip')} disabled={busy} onPress={skip} />
          {q.start && (
            <Button
              tone="edit"
              title={label('postpone')}
              onPress={() => show('later')}
            />
          )}
        </>
      ) : editing ? (
        <ClockChoice
          key={mode}
          value={mode === 'start' ? start : end}
          confirm={(clock) => {
            if (mode === 'start') setStart(clock);
            else setEnd(clock);
            show('later');
          }}
        />
      ) : (
        <>
          <Button
            title={label('removeTime')}
            disabled={busy}
            onPress={() => later({ timing: 'flexible' })}
          />
          <FieldRules.Provider
            value={{
              errors: invalid ? { end: 'invalidRange' } : {},
              required: () => true,
            }}
          >
            <Options
              name="timing"
              items={['exact', 'range'] as const}
              value={range ? 'range' : 'exact'}
              set={(v) => setRange(v === 'range')}
            />
            <FieldGroup name="start">
              <Button
                title={start ? displayTime(start) : label('choose')}
                accessibilityLabel={label('start')}
                onPress={() => show('start')}
              />
            </FieldGroup>
            {range && (
              <FieldGroup name="end">
                <Button
                  title={end ? displayTime(end) : label('choose')}
                  accessibilityLabel={label('end')}
                  onPress={() => show('end')}
                />
              </FieldGroup>
            )}
          </FieldRules.Provider>
          {!invalid && same && <Copy>{label('unchanged')}</Copy>}
          <Button
            title={label('postpone')}
            tone="success"
            disabled={busy || invalid || same}
            onPress={() =>
              later({
                timing: range ? 'range' : 'exact',
                start,
                end: range ? end : undefined,
              })
            }
          />
          <Button
            title={label('reschedule')}
            tone="edit"
            onPress={reschedule}
          />
          <Button title={label('back')} onPress={() => show('reason')} />
        </>
      )}
      {error && <Copy>{label('error')}</Copy>}
    </Dialog>
  );
}
