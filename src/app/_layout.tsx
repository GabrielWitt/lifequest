import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
