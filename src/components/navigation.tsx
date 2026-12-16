import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { layoutFor, spacing } from '@/design/tokens';
import { useTheme } from '@/themes';
import { Icon } from './art';

export function Navigation({
  layout,
}: {
  layout: ReturnType<typeof layoutFor>;
}) {
  const { primary, gold, surface, text, muted, t, quests, fontFamily, radius } =
    useTheme();
  const path = usePathname();
  const bottom = layout === 'bottom';
  const wide = layout === 'sidebar';
  const items = [
    ['/', 'today', t('today')],
    ['/quests', 'quests', quests],
    ['/calendar', 'calendar', t('calendar')],
    ['/companion', 'companion', t('companion')],
    ['/profile', 'profile', t('profile')],
    ['/settings', 'settings', t('settings')],
  ] as const;
  return (
    <View
      style={[
        styles.bar,
        bottom ? styles.bottom : wide ? styles.side : styles.rail,
        { backgroundColor: surface },
      ]}
    >
      {!bottom && (
        <View style={styles.brand}>
          <Icon name="crest" color={text} size={32} />
          {wide && (
            <Text style={[styles.logo, { color: text, fontFamily }]}>
              LifeQuest
            </Text>
          )}
        </View>
      )}
      {items.map(([href, name, label]) => {
        const selected = path === href;
        const color = selected ? gold : muted;
        return (
          <Link key={href} href={href} replace asChild>
            <Pressable
              accessibilityLabel={label}
              aria-selected={selected}
              style={StyleSheet.flatten([
                styles.link,
                bottom && styles.equal,
                {
                  borderRadius: radius,
                  backgroundColor: selected ? primary : surface,
                },
              ])}
            >
              <Icon name={name} color={color} />
              {wide && <Text style={[styles.label, { color }]}>{label}</Text>}
            </Pressable>
          </Link>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { padding: 8, gap: 6 },
  bottom: { flexDirection: 'row', gap: 3 },
  side: { width: 238, padding: 16 },
  rail: { width: 76 },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 24,
  },
  logo: { fontSize: 25, fontWeight: 'bold' },
  equal: { flex: 1 },
  link: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: spacing.touch,
    gap: 12,
    paddingHorizontal: 4,
    paddingVertical: 12,
  },
  label: { flex: 1, fontWeight: '600', fontSize: 16 },
});
