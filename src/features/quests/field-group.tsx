import { createContext, useContext, type PropsWithChildren } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import type { Label } from '@/locales/quests';
import { useTheme } from '@/themes';
export type Errors = Partial<Record<Label, Label>>;
interface Rules {
  errors: Errors;
  required: (key: Label) => boolean;
  register?: (key: Label, node: React.ComponentRef<typeof View> | null) => void;
}
export const FieldRules = createContext<Rules>({
  errors: {},
  required: () => false,
});
export function FieldGroup({
  name,
  children,
}: PropsWithChildren<{ name: Label }>) {
  const { required, register, errors } = useContext(FieldRules);
  const { text, errorColor, label } = useTheme();
  const error = errors[name];
  return (
    <View
      collapsable={false}
      ref={(node) => register?.(name, node)}
      style={error && [styles.invalid, { borderColor: errorColor }]}
    >
      <Text style={[styles.heading, { color: text }]}>
        {label(name)}
        {required(name) && <Text style={{ color: errorColor }}> *</Text>}
      </Text>
      {children}
      {error && (
        <Text accessibilityRole="alert" style={{ color: errorColor }}>
          {label(error)}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  heading: { fontSize: 16, lineHeight: 24, marginBottom: 4 },
  invalid: { borderWidth: 2, borderRadius: 8, padding: 5, gap: 5 },
});
