import { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useTheme } from '@/themes';
import { Button, Copy, Row } from './controls';
import { Dialog } from './dialog';
import { Month } from './calendar';
import { FieldGroup } from './field-group';
import { useJournal } from './store';
import {
  displayDate,
  displayTime,
  fromClock,
  toClock,
  type Period,
} from './clock';

export function DateField({
  name,
  value,
  optional,
  set,
}: {
  name: 'date' | 'until' | 'deadline' | 'endsAt' | 'planDate';
  value?: string;
  optional: boolean;
  set: (day?: string) => void;
}) {
  const { label, language } = useTheme();
  const today = useJournal().today;
  const [draft, select] = useState<string>();
  const [cursor, navigate] = useState(today);
  const close = () => select(undefined);
  function open() {
    select(value ?? today);
    navigate(value ?? today);
  }
  function save(day?: string) {
    set(day);
    close();
  }
  return (
    <FieldGroup name={name}>
      <Button
        title={
          value
            ? displayDate(value, language)
            : label(
                !optional
                  ? 'choose'
                  : name === 'date'
                    ? 'backlog'
                    : 'optionalDate',
              )
        }
        accessibilityLabel={label(name)}
        onPress={open}
      />
      {draft && (
        <Dialog title={label(name)} close={close}>
          <Month
            day={draft}
            today={today}
            cursor={cursor}
            navigate={navigate}
            select={select}
          />
          <Copy>{displayDate(draft, language)}</Copy>
          <Row>
            <Button
              title={label('today')}
              onPress={() => {
                select(today);
                navigate(today);
              }}
            />
            {optional && (
              <Button title={label('clear')} onPress={() => save()} />
            )}
            <Button
              tone="success"
              title={label('accept')}
              onPress={() => save(draft)}
            />
          </Row>
        </Dialog>
      )}
    </FieldGroup>
  );
}

function Column({
  name,
  count,
  value,
  set,
}: {
  name: 'hours' | 'minutes';
  count: number;
  value: number;
  set: (n: number) => void;
}) {
  const { label } = useTheme();
  const offset = name === 'hours' ? 1 : 0;
  return (
    <View style={styles.column}>
      <Copy>{label(name)}</Copy>
      <ScrollView
        nestedScrollEnabled
        style={styles.list}
        contentOffset={{ x: 0, y: Math.max(0, value - offset - 1) * 44 }}
      >
        {Array.from({ length: count }, (_, index) => {
          const n = index + offset;
          const title =
            name === 'minutes' ? String(n).padStart(2, '0') : String(n);
          return (
            <Button
              key={n}
              title={title}
              accessibilityLabel={label(name) + ' ' + title}
              selected={value === n}
              onPress={() => set(n)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}
export function ClockChoice({
  value,
  confirm,
}: {
  value?: string;
  confirm: (v: string) => void;
}) {
  const { label } = useTheme();
  const initial = fromClock(value ?? '09:00');
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);
  const [period, setPeriod] = useState<Period>(initial.period);
  const selection = toClock(hour, minute, period);
  return (
    <>
      <Copy>{displayTime(selection)}</Copy>
      <View style={styles.columns}>
        <Column name="hours" count={12} value={hour} set={setHour} />
        <Column name="minutes" count={60} value={minute} set={setMinute} />
        <View style={styles.column}>
          <Copy>{label('period')}</Copy>
          {(['AM', 'PM'] as const).map((p) => (
            <Button
              key={p}
              title={p}
              selected={period === p}
              onPress={() => setPeriod(p)}
            />
          ))}
        </View>
      </View>
      <Button
        title={label('accept')}
        tone="success"
        onPress={() => confirm(selection)}
      />
    </>
  );
}
export function TimeField({
  name,
  value,
  set,
}: {
  name: 'start' | 'end' | 'suggested';
  value?: string;
  set: (v: string) => void;
}) {
  const { label } = useTheme();
  const [visible, show] = useState(false);
  return (
    <FieldGroup name={name}>
      <Button
        title={value ? displayTime(value) : label('choose')}
        accessibilityLabel={label(name)}
        onPress={() => show(true)}
      />
      {visible && (
        <Dialog title={label(name)} close={() => show(false)}>
          <ClockChoice
            value={value}
            confirm={(next) => {
              set(next);
              show(false);
            }}
          />
        </Dialog>
      )}
    </FieldGroup>
  );
}
const styles = StyleSheet.create({
  column: { flex: 1, gap: 4, minWidth: 0 },
  columns: { flexDirection: 'row', gap: 6 },
  list: { height: 188 },
});
