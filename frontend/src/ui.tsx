import React from "react";
import { View, Text, Pressable, StyleSheet, TextInput, ScrollView, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, radius, spacing } from "./theme";

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function H1({ children, style }: any) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: any) {
  return <Text style={[styles.h2, style]}>{children}</Text>;
}
export function Body({ children, style }: any) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}
export function Caption({ children, style }: any) {
  return <Text style={[styles.caption, style]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  icon,
  testID,
  disabled,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  icon?: keyof typeof Ionicons.glyphMap;
  testID?: string;
  disabled?: boolean;
}) {
  const bg =
    variant === "primary" ? colors.brandPrimary : variant === "secondary" ? colors.surfaceTertiary : "transparent";
  const fg =
    variant === "primary" ? colors.onBrandPrimary : variant === "secondary" ? colors.onSurface : colors.brandPrimary;
  return (
    <Pressable
      testID={testID}
      disabled={disabled}
      onPress={() => {
        if (!disabled) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          onPress();
        }
      }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8 }} />}
      <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function FAB({
  onPress,
  testID,
  icon = "add",
}: {
  onPress: () => void;
  testID?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      testID={testID}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [styles.fab, { opacity: pressed ? 0.9 : 1 }]}
    >
      <Ionicons name={icon} size={28} color={colors.onBrandPrimary} />
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  testID,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "decimal-pad";
  testID?: string;
  multiline?: boolean;
}) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceTertiary}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[styles.input, multiline && { height: 80, textAlignVertical: "top" }]}
      />
    </View>
  );
}

export function ChipRow<T extends string>({
  options,
  value,
  onChange,
  testIDPrefix,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  testIDPrefix?: string;
}) {
  return (
    <View style={{ height: 56, justifyContent: "center" }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" }}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              testID={testIDPrefix ? `${testIDPrefix}-${o.value}` : undefined}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                onChange(o.value);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.surfaceInverse : colors.surfaceSecondary,
                  borderColor: active ? colors.surfaceInverse : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? colors.onSurfaceInverse : colors.onSurface, fontWeight: "500" }}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function BarChart({ data, maxBars = 6 }: { data: { label: string; value: number }[]; maxBars?: number }) {
  const slice = data.slice(-maxBars);
  const max = Math.max(1, ...slice.map((d) => d.value));
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", height: 140, gap: spacing.sm, paddingTop: spacing.sm }}>
      {slice.length === 0 && (
        <Text style={[styles.caption, { textAlign: "center", flex: 1, alignSelf: "center" }]}>
          Sense dades encara
        </Text>
      )}
      {slice.map((d, i) => {
        const h = Math.max(4, (d.value / max) * 110);
        return (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            <Text style={[styles.caption, { fontSize: 10, marginBottom: 4 }]}>
              {d.value > 0 ? Math.round(d.value) : ""}
            </Text>
            <View style={{ height: h, width: "70%", backgroundColor: colors.brandPrimary, borderRadius: 4 }} />
            <Text style={[styles.caption, { fontSize: 10, marginTop: 4 }]} numberOfLines={1}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function StatusBadge({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
      <Text style={[styles.caption, { color: colors.onSurfaceSecondary, textTransform: "capitalize" }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  h1: { fontSize: 28, fontWeight: "600", color: colors.onSurface, letterSpacing: -0.5 },
  h2: { fontSize: 22, fontWeight: "600", color: colors.onSurface, letterSpacing: -0.3 },
  body: { fontSize: 16, color: colors.onSurface },
  caption: { fontSize: 13, color: colors.onSurfaceTertiary },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
  },
  btnText: { fontSize: 16, fontWeight: "600" },
  fab: {
    position: "absolute",
    right: spacing.xl,
    bottom: spacing.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.onSurface,
  },
  label: { fontSize: 13, color: colors.onSurfaceSecondary, marginBottom: 6, fontWeight: "500" },
  chip: {
    paddingHorizontal: spacing.lg,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
