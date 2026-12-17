import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useTheme } from '@/themes';
import { useJournal } from '../quests/store';
import { Button } from '../quests/controls';
import { displayTime } from '../quests/clock';
import { clock } from '@/engines/planner/intervals';
import type { Span } from '@/domain/planning';
import type { Label } from '@/locales/quests';

export const showTime = (n: number) => displayTime(clock(n % 1440));
export const showSpan = (span: Span) =>
  showTime(span.from) + ' – ' + showTime(span.to);
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function Warning({ name }: { name: Label }) {
  const { errorColor, label } = useTheme();
  return (
    <Text accessibilityRole="alert" style={{ color: errorColor }}>
      {label(name)}
    </Text>
  );
}
export function Problem() {
  const { error, problem, run } = useJournal();
  const { label } = useTheme();
  return error ? (
    <>
      <Warning name={problem ?? 'error'} />
      <Button title={label('retry')} onPress={() => void run()} />
    </>
  ) : null;
}
