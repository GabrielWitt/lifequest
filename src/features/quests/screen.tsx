import { displayDate } from './clock';
import { useState } from 'react';
import { Card, Page } from '@/components/page';
import { useTheme } from '@/themes';
import {
  active,
  history,
  inPeriod,
  overdue,
  progress,
} from '@/engines/planner';
import { shift } from '@/engines/recurrence/dates';
import type { Journal, QuestOccurrence } from '@/domain/quest';
import { useJournal } from './store';
import { Form, type Editor } from './form';
import { Item } from './item';
import { Month } from './calendar';
import { useFilters } from './filters';
import { Button, Row, Copy } from './controls';
type ViewName = 'today' | 'quests' | 'calendar';
export function QuestScreen({ view }: { view: ViewName }) {
  const { book, today, error, run } = useJournal();
  const { label } = useTheme();
  if (!book)
    return (
      <Page title={label(error ? 'error' : 'loading')}>
        {error && <Button title={label('retry')} onPress={() => void run()} />}
      </Page>
    );
  return <Board book={book} today={today} view={view} />;
}
function Board({
  book,
  today,
  view,
}: {
  book: Journal;
  today: string;
  view: ViewName;
}) {
  const { t, label, title, quests, fantasy, language } = useTheme();
  const { error, run } = useJournal();
  const [editor, edit] = useState<Editor>();
  const [selected, select] = useState<string>();
  const [past, showHistory] = useState(false);
  const [limit, setLimit] = useState(25);
  const { controls, matches } = useFilters();
  if (editor) return <Form editor={editor} close={() => edit(undefined)} />;
  const list = view === 'quests';
  const day =
    view === 'today' && selected ? shift(today, 1) : (selected ?? today);
  const rows = list
    ? past
      ? history(book)
      : active(book, today)
    : inPeriod(book, day);
  const stats = progress(rows);
  const late =
    list && !past ? rows.filter((o) => overdue(o, today) && matches(o)) : [];
  const visible = rows.filter(
    (o) => matches(o) && (!list || past || !overdue(o, today)),
  );
  const render = (o: QuestOccurrence) => (
    <Item key={o.id} row={o} edit={edit} />
  );
  const pageTitle = list
    ? quests
    : view === 'calendar'
      ? t('calendar')
      : day === today
        ? title
        : label('tomorrow');
  const groups = list
    ? [[label(past ? 'history' : 'active'), visible] as const]
    : [
        [
          label('pending'),
          visible.filter(
            (o) => o.status === 'pending' || o.status === 'inProgress',
          ),
        ] as const,
        [
          label('done'),
          visible.filter((o) => o.status === 'completed'),
        ] as const,
        [
          label('history'),
          visible.filter((o) =>
            ['skipped', 'cancelled', 'missed'].includes(o.status),
          ),
        ] as const,
      ];
  return (
    <Page title={pageTitle} hero={view === 'today'} day={day}>
      {error && (
        <>
          <Copy>{label('error')}</Copy>
          <Button title={label('retry')} onPress={() => void run()} />
        </>
      )}
      <Row>
        <Button
          selected
          title={label(fantasy ? 'add' : 'addTask')}
          onPress={() => edit({ kind: 'add', date: list ? undefined : day })}
        />
        {list ? (
          <Button
            title={label(past ? 'active' : 'history')}
            onPress={() => showHistory(!past)}
          />
        ) : (
          <>
            <Button
              title={label('today')}
              selected={day === today}
              onPress={() => select(undefined)}
            />
            <Button
              title={label('tomorrow')}
              selected={day === shift(today, 1)}
              onPress={() => select(shift(today, 1))}
            />
          </>
        )}
      </Row>
      {view === 'calendar' && (
        <Month book={book} today={today} day={day} select={select} />
      )}
      {!list && (
        <Card
          title={
            stats.percent === null
              ? label('noDay')
              : label('progress') + ' · ' + stats.percent + '%'
          }
        >
          <Copy>
            {displayDate(day, language)} · {book.zone}
          </Copy>
          <Copy>
            {label('scheduled')} {rows.length} · {label('done')}{' '}
            {stats.completed}/{stats.eligible}
          </Copy>
          <Copy>{label('time')}</Copy>
        </Card>
      )}
      {controls}
      {late.length > 0 && (
        <>
          <Copy>{label('overdue')}</Copy>
          {late.slice(0, limit).map(render)}
        </>
      )}
      {groups.map(
        ([name, items]) =>
          items.length > 0 && (
            <Group key={name} name={name}>
              {items.slice(0, limit).map(render)}
            </Group>
          ),
      )}
      {visible.length + late.length === 0 && <Copy>{label('empty')}</Copy>}
      {Math.max(visible.length, late.length) > limit && (
        <Button title={label('more')} onPress={() => setLimit(limit + 25)} />
      )}
    </Page>
  );
}
function Group({ name, children }: React.PropsWithChildren<{ name: string }>) {
  return (
    <>
      <Copy>{name}</Copy>
      {children}
    </>
  );
}
