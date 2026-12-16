import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Page } from '@/components/page';
import { usePreferences, useTheme } from '@/themes';
import type { UserPreferences } from '@/domain/models';

function Choices<K extends keyof UserPreferences>({
  field,
  options,
  title,
}: {
  field: K;
  title: string;
  options: [UserPreferences[K], string][];
}) {
  const { current, update, ready } = usePreferences();
  const { primary, gold, text, border, radius } = useTheme();
  return (
    <Card title={title}>
      <View style={styles.row}>
        {options.map(([value, label]) => {
          const selected = current[field] === value;
          return (
            <Pressable
              key={value}
              disabled={!ready}
              accessibilityRole="radio"
              aria-checked={selected}
              onPress={() => void update({ [field]: value })}
              style={[
                styles.button,
                {
                  borderColor: border,
                  borderRadius: radius,
                  backgroundColor: selected ? primary : 'transparent',
                },
              ]}
            >
              <Text style={[styles.label, { color: selected ? gold : text }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}
export default function Settings() {
  const { t, muted } = useTheme();
  return (
    <Page title={t('settings')}>
      <Choices
        field="theme"
        title={t('universe')}
        options={[
          ['fantasy', 'Fantasy Quest'],
          ['modern', 'Modern Life'],
        ]}
      />
      <Choices
        field="mode"
        title={t('appearance')}
        options={[
          ['light', t('light')],
          ['dark', t('dark')],
        ]}
      />
      <Choices
        field="language"
        title={t('language')}
        options={[
          ['es', 'Español'],
          ['en', 'English'],
        ]}
      />
      <Text style={{ color: muted }}>{t('local')}</Text>
    </Page>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 48,
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
  },
  label: { fontWeight: '600', textAlign: 'center' },
});
