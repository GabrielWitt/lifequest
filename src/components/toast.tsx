import { useEffect } from 'react';
import { StyleSheet, Text, Pressable, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { actions } from '@/design/tokens';
import { useTheme } from '@/themes';
import { useSession } from '@/features/demo/session';

const enter = FadeInDown.duration(180).reduceMotion(ReduceMotion.System);
export function Toast() {
  const useNotices = useSession((s) => s.active.notices);
  const { message, dismiss } = useNotices();
  const { label } = useTheme();
  useEffect(() => () => dismiss(), [dismiss]);
  if (!message) return null;
  const failed = message === 'errorToast';
  const colors = failed ? actions.danger : actions.success;
  return (
    <View pointerEvents="box-none" style={styles.layer}>
      <Animated.View
        key={message}
        entering={enter}
        style={[styles.toast, { backgroundColor: colors.background }]}
      >
        <Text style={styles.icon}>{failed ? '!' : '✓'}</Text>
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.text}
        >
          {label(message)}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={dismiss}
          style={styles.close}
        >
          <Text style={styles.ok}>OK</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  toast: {
    width: '100%',
    maxWidth: 490,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  text: { flex: 1, color: 'white', fontSize: 16, fontWeight: '600' },
  icon: { color: 'white', fontSize: 22, fontWeight: 'bold' },
  close: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ok: { fontWeight: 'bold', color: 'white', fontSize: 16 },
});
