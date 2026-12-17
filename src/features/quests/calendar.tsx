import { pauseAt } from '@/engines/planner/pauses';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/themes';
import type { Journal } from '@/domain/quest';
import { inPeriod } from '@/engines/planner';
import {
  daysBetween,
  monthStart,
  shift,
  weekday,
} from '@/engines/recurrence/dates';
import { Button, Row, Copy } from './controls';
export function Month({
  book,
  day,
  select,
  cursor = day,
  today,
  navigate = select,
}: {
  book?: Journal;
  cursor?: string;
  today?: string;
  navigate?: (day: string) => void;
  day: string;
  select: (d: string) => void;
}) {
  const { language, label, primary, text, gold } = useTheme();
  const first = monthStart(cursor),
    last = shift(monthStart(cursor, 1), -1);
  const marked = new Set(
    (book ? inPeriod(book, first, last) : [])
      .filter((o) => o.status !== 'cancelled')
      .map((o) => o.localDate),
  );
  const marks = new Map(
    daysBetween(first, last).map((d) => {
      const r = book && pauseAt(book.planning.settings.rules, d);
      return [
        d,
        r
          ? r.purpose === 'vacation'
            ? '☀'
            : r.purpose === 'sick'
              ? '✚'
              : '☾'
          : '',
      ];
    }),
  );
  const title = new Date(cursor + 'T12:00Z').toLocaleDateString(language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (
    <>
      <Row>
        <Button
          title="«"
          accessibilityLabel={label('yearBack')}
          disabled={first < '1901-01-01'}
          onPress={() => navigate(monthStart(cursor, -12))}
        />
        <Button
          title="‹"
          accessibilityLabel={label('previous')}
          disabled={first <= '1900-01-01'}
          onPress={() => navigate(monthStart(cursor, -1))}
        />
        <Button
          title="›"
          accessibilityLabel={label('next')}
          disabled={first >= '9998-12-01'}
          onPress={() => navigate(monthStart(cursor, 1))}
        />
        <Button
          title="»"
          accessibilityLabel={label('yearNext')}
          disabled={first >= '9998-01-01'}
          onPress={() => navigate(monthStart(cursor, 12))}
        />
      </Row>
      <Copy>
        {title}
        {book
          ? ' · • ' +
            label('activity') +
            ' · ☀ ' +
            label('vacation') +
            ' · ✚ ' +
            label('sick') +
            ' · ☾ ' +
            label('pause')
          : ''}
      </Copy>
      <View style={styles.grid}>
        {[1, 2, 3, 4, 5, 6, 0].map((n) => (
          <Text key={n} style={[styles.cell, { color: text }]}>
            {new Date(2024, 0, 7 + n).toLocaleDateString(language, {
              weekday: 'narrow',
            })}
          </Text>
        ))}
        {Array.from({ length: (weekday(first) + 6) % 7 }, (_, i) => (
          <View key={i} style={styles.cell} />
        ))}
        {daysBetween(first, last).map((d) => (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityLabel={
              d +
              (marked.has(d) ? ' ' + label('activity') : '') +
              (marks.get(d)
                ? ' ' +
                  label(
                    marks.get(d) === '☀'
                      ? 'vacation'
                      : marks.get(d) === '✚'
                        ? 'sick'
                        : 'pause',
                  )
                : '')
            }
            aria-selected={day === d}
            onPress={() => select(d)}
            style={[
              styles.day,
              d === today && { borderWidth: 2, borderColor: text },
              { backgroundColor: d === day ? primary : 'transparent' },
            ]}
          >
            <Text style={{ color: d === day ? gold : text }}>
              {Number(d.slice(-2))}
              {marked.has(d) ? '•' : ''}
            </Text>
            {!!marks.get(d) && (
              <Text style={{ color: d === day ? gold : text }}>
                {marks.get(d)}
              </Text>
            )}
          </Pressable>
        ))}
      </View>
    </>
  );
}
const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', textAlign: 'center' },
  day: {
    width: '14.28%',
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
});
