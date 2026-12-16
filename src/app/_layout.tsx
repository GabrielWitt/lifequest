import { Toast } from '@/components/toast';
import { localDay } from '@/engines/recurrence/dates';
import { useJournal } from '@/features/quests/store';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {
  AppState,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Navigation } from '@/components/navigation';
import { layoutFor } from '@/design/tokens';
import { usePreferences, useTheme } from '@/themes';

export default function Layout() {
  const layout = layoutFor(useWindowDimensions().width);
  const { hydrate, error, current } = usePreferences();
  const { background, text, t } = useTheme();
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  useEffect(() => {
    const refresh = () => {
      void useJournal.getState().run();
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const timer = setInterval(() => {
      const { book, today, error } = useJournal.getState();
      if (book && !error && localDay(book.zone) !== today) refresh();
    }, 60000);
    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, []);
  const nav = <Navigation layout={layout} />;
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: background }]}>
      <StatusBar style={current.mode === 'dark' ? 'light' : 'dark'} />
      <View style={[styles.fill, layout !== 'bottom' && styles.row]}>
        {layout !== 'bottom' && nav}
        <View style={styles.fill}>
          {error && (
            <Text accessibilityRole="alert" style={{ color: text }}>
              {t('error')}
            </Text>
          )}
          <Slot />
          <Toast />
        </View>
        {layout === 'bottom' && nav}
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row' },
});
