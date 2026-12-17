import { pastSchedule } from '@/engines/planner/today';
import { Warning } from '../planner/common';
import { effectiveRequired } from '@/engines/planner/pauses';
import { QuestActions } from './actions';
import { displayTime, displayDate } from './clock';
import { timeSlot } from '@/engines/recurrence/time';
import { useState } from 'react';
import { Card } from '@/components/page';
import { useTheme } from '@/themes';
import type { QuestOccurrence } from '@/domain/quest';
import { canComplete } from '@/engines/quests';
import { localDay } from '@/engines/recurrence/dates';
import { Button, Row, Copy } from './controls';
import type { Editor } from './form';
import { useJournal } from './store';
export function Item({
  now,
  rest = false,
  row,
  edit,
}: {
  now?: Date;
  rest?: boolean;
  row: QuestOccurrence;
  edit: (editor: Editor) => void;
}) {
  const { label, language } = useTheme();
  const { today, book, busy, run } = useJournal();
  const [expanded, expand] = useState(false);

  const q = row.snapshot;
  const archived = book?.quests.find((item) => item.id === q.id)?.archived;

  const early =
    row.completedAt &&
    row.localDate &&
    localDay(row.timeZone, new Date(row.completedAt)) < row.localDate;
  const act = (kind: 'complete' | 'undo') => void run({ kind, target: row });
  const action = (kind: 'complete' | 'undo') => (
    <Button
      disabled={busy}
      title={label(kind)}
      tone={kind === 'complete' ? 'success' : undefined}
      onPress={() => act(kind)}
    />
  );
  const slot = timeSlot(row);
  const timing = q.start
    ? [slot?.from.effective ?? q.start, slot?.to?.effective ?? q.end]
        .filter((v): v is string => !!v)
        .map(displayTime)
        .join(' – ')
    : label('flexible');
  const changes =
    book?.changes.filter((event) => event.occurrenceId === row.id) ?? [];
  return (
    <Card title={q.title}>
      <Copy>
        {row.localDate
          ? displayDate(row.localDate, language)
          : label('backlog')}{' '}
        · {timing} · {q.duration} min{'\n'}
        {label(q.context)} · {label(q.category)} · {label(q.priority)} · {q.xp}{' '}
        XP{'\n'}
        {label(row.status)} · {label(q.repeat)}
      </Copy>
      {rest && (row.status === 'pending' || row.status === 'inProgress') && (
        <Warning name="restOptional" />
      )}
      {now && pastSchedule(row, now, slot) && <Warning name="pastSchedule" />}
      {slot?.notice && <Copy>{label('dst')}</Copy>}
      {early && <Copy>{label('early')}</Copy>}
      <Row>
        {!archived && canComplete(row, today) && action('complete')}
        {row.status === 'completed' && !archived && action('undo')}
        <Button
          title={label('details')}
          selected={expanded}
          onPress={() => {
            expand(!expanded);
          }}
        />
      </Row>
      {expanded && (
        <>
          {!!q.description && <Copy>{q.description}</Copy>}
          <Copy>
            {label(q.difficulty)} ·{' '}
            {label(effectiveRequired(row, rest) ? 'required' : 'optional')} ·{' '}
            {q.timeZone}
          </Copy>
          {row.completedAt && (
            <Copy>
              {label('completedAt')} ·{' '}
              {new Date(row.completedAt).toLocaleString(language, {
                timeZone: q.timeZone,
                hour12: true,
              })}
            </Copy>
          )}
          {row.restExcuse && (
            <Copy>
              {label('restDay')} · {label(row.restExcuse.type)} ·{' '}
              {displayDate(row.restExcuse.date, language)}
            </Copy>
          )}
          {changes.length > 0 && <Copy>{label('changeLog')}</Copy>}
          {changes.map((entry, index) => (
            <Copy key={index}>
              {label(entry.kind)} ·{' '}
              {new Date(entry.occurredAt).toLocaleString(language, {
                timeZone: q.timeZone,
                hour12: true,
              })}
              {'\n'}
              {entry.before.date
                ? displayDate(entry.before.date, language)
                : label('backlog')}{' '}
              ·{' '}
              {entry.before.start
                ? displayTime(entry.before.start)
                : label('flexible')}
              {entry.before.end ? ' – ' + displayTime(entry.before.end) : ''}
              {entry.justification
                ? ' · ' + label(entry.justification.reason)
                : ''}
              {entry.justification?.comment
                ? ' · ' + entry.justification.comment
                : ''}
            </Copy>
          ))}
          {!archived && <QuestActions row={row} edit={edit} />}
        </>
      )}
    </Card>
  );
}
