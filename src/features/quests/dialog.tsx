import type { PropsWithChildren } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/themes';
import { Button } from './controls';
export function Dialog({
  closeTitle,
  title,
  close,
  children,
}: PropsWithChildren<{
  closeTitle?: string;
  title: string;
  close: () => void;
}>) {
  const { surface, radius, text, label } = useTheme();
  return (
    <Modal transparent visible onRequestClose={close}>
      <SafeAreaView style={styles.scrim}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.wrap}
        >
          <View
            accessibilityViewIsModal
            style={[
              styles.panel,
              { backgroundColor: surface, borderRadius: radius },
            ]}
          >
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: text }]}
            >
              {title}
            </Text>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.body}
            >
              {children}
            </ScrollView>
            <Button title={closeTitle ?? label('cancel')} onPress={close} />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: '#0008' },
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 8 },
  panel: {
    maxHeight: '96%',
    width: '100%',
    maxWidth: 470,
    padding: 12,
    gap: 8,
  },
  title: { fontSize: 20, fontWeight: '700' },
  body: { gap: 12, paddingVertical: 4 },
});
