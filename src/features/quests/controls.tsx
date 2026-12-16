import { actions } from '@/design/tokens';
import { FieldGroup } from './field-group';
import type { PropsWithChildren } from 'react';
import { View, Pressable, Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '@/themes';
import type { Label } from '@/locales/quests';
export function Row({ children }: PropsWithChildren) {
  return <View style={styles.row}>{children}</View>;
}
export function Copy({ children }: PropsWithChildren) {
  return (
    <Text style={[styles.copy, { color: useTheme().text }]}>{children}</Text>
  );
}
export function Button({
  title,
  onPress,
  tone,
  expanded,
  accessibilityLabel,
  selected = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  tone?: 'edit' | 'danger' | 'success';
  expanded?: boolean;
  accessibilityLabel?: string;
  selected?: boolean;
  disabled?: boolean;
}) {
  const { primary, gold, border, text, radius, surface } = useTheme();
  const colors = tone ? actions[tone] : undefined;
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      aria-expanded={expanded}
      accessibilityRole="button"
      aria-disabled={disabled}
      disabled={disabled}
      aria-selected={selected}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: radius,
          borderColor: border,
          backgroundColor: colors?.background ?? (selected ? primary : surface),
          opacity: disabled || pressed ? 0.55 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: colors?.foreground ?? (selected ? gold : text) },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Field({
  name,
  value,
  set,
  hint,
  numeric = false,
  multiline = false,
}: {
  name: Label;
  value: string;
  set: (v: string) => void;
  hint?: string;
  numeric?: boolean;
  multiline?: boolean;
}) {
  const { text, muted, border, radius, label } = useTheme();
  return (
    <FieldGroup name={name}>
      <TextInput
        accessibilityLabel={label(name)}
        style={[
          styles.input,
          { borderColor: border, borderRadius: radius, color: text },
        ]}
        multiline={multiline}
        keyboardType={numeric ? 'number-pad' : 'default'}
        placeholder={hint}
        placeholderTextColor={muted}
        value={value}
        onChangeText={set}
      />
    </FieldGroup>
  );
}
export function Options<T extends Label>({
  name,
  items,
  value,
  set,
}: {
  name: Label;
  items: readonly T[];
  value: T;
  set: (v: T) => void;
}) {
  const { label } = useTheme();
  return (
    <FieldGroup name={name}>
      <Row>
        {items.map((key) => (
          <Button
            key={key}
            title={label(key)}
            selected={value === key}
            onPress={() => set(key)}
          />
        ))}
      </Row>
    </FieldGroup>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  copy: { fontSize: 16, lineHeight: 24 },
  label: { fontWeight: '600', fontSize: 15, textAlign: 'center' },
  button: {
    minHeight: 44,
    minWidth: 44,
    maxWidth: '100%',
    padding: 10,
    justifyContent: 'center',
    borderWidth: 1,
  },
  input: { minHeight: 48, borderWidth: 1, fontSize: 16, padding: 10 },
});
