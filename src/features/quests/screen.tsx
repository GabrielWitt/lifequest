import { useSession } from '../demo/session';
import { todaySections } from '@/engines/planner/today';
import { useNow } from '../planner/common';
import { TodayEnergy } from '../planner/energy';
import { TimeOff } from '../planner/time-off';
import { pauseAt, restType as pauseType } from '@/engines/planner/pauses';
import { Planner, PlanControls, type Mode } from '../planner/planner';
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
  const [mode, launch] = useState<Mode>();
  const [editor, edit] = useState<Editor>();
  const monday = useSession((s) => s.active.adventure?.monday);
  const [selected, select] = useState<string | undefined>(
    view === 'calendar' ? monday : undefined,
  );
  const [pause, setPause] = useState<number>();
  const [past, showHistory] = useState(false);
  const [limit, setLimit] = useState(25);
  const { controls, matches } = useFilters();
  if (editor) return <Form editor={editor} close={() => edit(undefined)} />;
  const list = view === 'quests';
  const day =
    view === 'today' && selected ? shift(today, 1) : (selected ?? today);
  const rules = book.planning.settings.rules;
  const current = pauseAt(rules, day);
  if (pause !== undefined)
    return (
      <TimeOff
        book={book}
        day={day}
        index={pause}
        close={() => setPause(undefined)}
      />
    );
  if (mode)
    return (
      <Planner
        initialDay={day}
        mode={mode}
        book={book}
        close={() => launch(undefined)}
      />
    );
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
  const render = (o: QuestOccurrence, now?: Date) => (
    <Item now={now} key={o.id} row={o} edit={edit} rest={!list && !!current} />
  );
  const pageTitle = list
    ? quests
    : view === 'calendar'
      ? t('calendar')
      : day === today
        ? title
        : label('tomorrow');
  const groups =
    view === 'today'
      ? []
      : list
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
        <>
          <Month book={book} today={today} day={day} select={select} />
          {current && (
            <Copy>
              {label(pauseType(current))} {current.date} {current.until}{' '}
              {current.comment}
            </Copy>
          )}
          <Row>
            <Button
              title={label('pauseTitle')}
              disabled={day < today}
              onPress={() => setPause(-1)}
            />
            {current?.date && (current.until ?? current.date) >= today && (
              <Button
                title={label('edit') + ' · ' + label(pauseType(current))}
                onPress={() => setPause(rules.indexOf(current))}
              />
            )}
          </Row>
        </>
      )}
      {!list && (
        <Card
          title={
            current
              ? label(
                  pauseType(current) === 'pause'
                    ? 'restDay'
                    : pauseType(current),
                )
              : stats.percent === null
                ? label('noDay')
                : label('progress') + ' · ' + stats.percent + '%'
          }
        >
          <Copy>
            {displayDate(day, language)} · {book.zone}
          </Copy>
          <Copy>
            {current ? (
              <>
                {label('voluntaryDone')} · {stats.voluntary}
              </>
            ) : (
              <>
                {label('scheduled')} {rows.length} · {label('done')}{' '}
                {stats.completed}/{stats.eligible}
              </>
            )}
          </Copy>
          {view === 'today' && day === today && (
            <TodayEnergy key={day} day={day} book={book} />
          )}
          <PlanControls day={day} book={book} launch={launch} />
        </Card>
      )}
      {controls}
      {late.length > 0 && (
        <>
          <Copy>{label('overdue')}</Copy>
          {late.slice(0, limit).map((row) => render(row))}
        </>
      )}
      {view === 'today' && (
        <TodayGroups
          key={day}
          rows={visible}
          render={render}
          limit={limit}
          more={() => setLimit(limit + 25)}
        />
      )}
      {groups.map(
        ([name, items]) =>
          items.length > 0 && (
            <Group key={name} name={name}>
              {items.slice(0, limit).map((row) => render(row))}
            </Group>
          ),
      )}
      {visible.length + late.length === 0 && <Copy>{label('empty')}</Copy>}
      {view !== 'today' && Math.max(visible.length, late.length) > limit && (
        <Button title={label('more')} onPress={() => setLimit(limit + 25)} />
      )}
    </Page>
  );
}
function Group({
  name,
  children,
}: React.PropsWithChildren<{ name: React.ReactNode }>) {
  return (
    <>
      {typeof name === 'string' ? <Copy>{name}</Copy> : name}
      {children}
    </>
  );
}

function TodayGroups({
  rows,
  render,
  limit,
  more,
}: {
  rows: QuestOccurrence[];
  render: (row: QuestOccurrence, now: Date) => React.ReactNode;
  limit: number;
  more: () => void;
}) {
  const now = useNow();
  const { label } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const groups = todaySections(rows);
  return (
    <>
      {(['urgentGroup', 'byTime', 'untimed', 'history', 'done'] as const).map(
        (name) => {
          const items = groups[name];
          if (!items.length) return null;
          const completed = name === 'done';
          const show = !completed || expanded;
          return (
            <Group
              key={name}
              name={
                completed ? (
                  <Button
                    title={label(name) + ' · ' + items.length}
                    expanded={expanded}
                    onPress={() => setExpanded(!expanded)}
                  />
                ) : (
                  label(name)
                )
              }
            >
              {show && items.slice(0, limit).map((row) => render(row, now))}
              {show && items.length > limit && (
                <Button title={label('more')} onPress={more} />
              )}
            </Group>
          );
        },
      )}
    </>
  );
}
