import { type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/themes';
import { Icon, type IconName, Landscape } from './art';

export function Page({
  title,
  children,
  scrollRef,
  hero = false,
  day,
}: PropsWithChildren<{
  title: string;
  scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>;
  hero?: boolean;
  day?: string;
}>) {
  const { text, muted, fontFamily, primary, gold, radius, language } =
    useTheme();
  const date = new Intl.DateTimeFormat(language, {
    timeZone: day ? 'UTC' : undefined,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(day ? new Date(day + 'T12:00:00Z') : new Date());
  return (
    <ScrollView
      ref={scrollRef}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.container}
    >
      <View style={styles.brand}>
        <Icon name="crest" color={muted} />
        <Text style={[styles.caption, { color: muted }]}>LifeQuest</Text>
      </View>
      <View
        style={
          hero && [
            styles.hero,
            { backgroundColor: primary, borderRadius: radius },
          ]
        }
      >
        {hero && <Text style={[styles.date, { color: gold }]}>{date}</Text>}
        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            { fontFamily, color: hero ? 'white' : text },
            hero && styles.inset,
          ]}
        >
          {title}
        </Text>
        {hero && <Landscape />}
      </View>
      {children}
    </ScrollView>
  );
}
export function Card({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  const { border, surface, text, radius, fontFamily } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: surface, borderColor: border, borderRadius: radius },
      ]}
    >
      <Text style={[styles.heading, { color: text, fontFamily }]}>{title}</Text>
      {children}
    </View>
  );
}
export function Pending({ name, detail }: { name: IconName; detail: string }) {
  const { t, muted, empty } = useTheme();
  return (
    <Card title={name === 'today' ? empty : t('pending')}>
      <View style={styles.brand}>
        <Icon name={name} color={muted} />
        <Text style={[styles.body, { color: muted }]}>{detail}</Text>
      </View>
    </Card>
  );
}
const styles = StyleSheet.create({
  container: {
    maxWidth: 860,
    width: '100%',
    alignSelf: 'center',
    padding: 20,
    paddingVertical: 32,
    gap: 20,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  caption: { fontWeight: '700', letterSpacing: 2, textTransform: 'uppercase' },
  hero: { overflow: 'hidden', paddingTop: 26 },
  date: {
    paddingHorizontal: 22,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  title: { fontSize: 34, fontWeight: '700' },
  inset: { paddingHorizontal: 22, marginTop: 8 },
  card: { padding: 18, borderWidth: 1, gap: 14 },
  heading: { fontSize: 22, fontWeight: '600' },
  body: { flex: 1, fontSize: 16, lineHeight: 24 },
});
