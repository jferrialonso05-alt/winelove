import React from "react";
import { View, ScrollView, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius } from "../../src/theme";
import { H1, Body, Caption } from "../../src/ui";

const ITEMS: { key: string; route: string; icon: keyof typeof Ionicons.glyphMap; label: string; desc: string; color: string }[] = [
  { key: "verema", route: "/verema", icon: "leaf-outline", label: "Verema", desc: "Entrades de verema per parcel·la", color: "#7A282E" },
  { key: "embotellat", route: "/embotellat", icon: "wine-outline", label: "Embotellat", desc: "Nous embotellats des d'un lot", color: "#984047" },
  { key: "neteja", route: "/neteja", icon: "sparkles-outline", label: "Neteja de bodega", desc: "Registre de neteges i checklists", color: "#567382" },
  { key: "vendes", route: "/vendes", icon: "cart-outline", label: "Vendes", desc: "Registra vendes i clients", color: "#425E49" },
  { key: "exportacio", route: "/exportacio", icon: "document-text-outline", label: "Exportació", desc: "Excel amb totes les pestanyes", color: "#B48248" },
];

export default function MesScreen() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ paddingTop: spacing.md, paddingHorizontal: spacing.lg }}>
        <H1>Més</H1>
        <Caption>Operacions de la bodega</Caption>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        {ITEMS.map((it) => (
          <Pressable
            key={it.key}
            testID={`mes-${it.key}`}
            onPress={() => router.push(it.route as any)}
            style={({ pressed }) => [styles.row, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={[styles.iconBox, { backgroundColor: it.color + "22" }]}>
              <Ionicons name={it.icon} size={24} color={it.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: "600" }}>{it.label}</Body>
              <Caption>{it.desc}</Caption>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceTertiary} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  iconBox: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
