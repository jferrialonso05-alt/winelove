import React, { useState } from "react";
import { View, ScrollView, StyleSheet, Alert, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { api } from "../src/api";
import { colors, spacing, radius } from "../src/theme";
import { Card, Body, Caption, Button, H2 } from "../src/ui";

const SHEETS = [
  { key: "Verema", desc: "Entrades de verema per parcel·la" },
  { key: "Lots", desc: "Lots de vi i estats" },
  { key: "Additius", desc: "Additius, llevats i productes" },
  { key: "Moviments", desc: "Trasiegos i correccions" },
  { key: "Embotellats", desc: "Tirades embotellades" },
  { key: "Neteja", desc: "Registres de neteja" },
  { key: "Vendes", desc: "Vendes i ingressos" },
  { key: "Estoc Granel", desc: "Estoc actual per lot" },
  { key: "Estoc Embotellat", desc: "Estoc per SKU" },
];

export default function ExportacioScreen() {
  const [busy, setBusy] = useState(false);

  const exportar = async () => {
    setBusy(true);
    try {
      const url = api.exportUrl();
      if (Platform.OS === "web") {
        // On web open url to trigger download
        window.open(url, "_blank");
        Alert.alert("Exportació", "S'està descarregant el fitxer Excel.");
      } else {
        const fname = `finca_bodega_${Date.now()}.xlsx`;
        const dest = (FileSystem as any).cacheDirectory + fname;
        const dl = await FileSystem.downloadAsync(url, dest);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(dl.uri, {
            mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            dialogTitle: "Exporta a Excel",
            UTI: "com.microsoft.excel.xlsx",
          });
        } else {
          Alert.alert("Exportat", `Guardat a ${dl.uri}`);
        }
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
      <Card style={{ marginBottom: spacing.lg, backgroundColor: colors.surfaceInverse, borderColor: colors.surfaceInverse }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <Ionicons name="document-text" size={32} color="#FDFBF7" />
          <View style={{ flex: 1 }}>
            <Body style={{ color: "#FDFBF7", fontWeight: "700", fontSize: 18 }}>Exportació a Excel</Body>
            <Caption style={{ color: "#EBE5D9" }}>Llibre amb pestanyes per cada entitat</Caption>
          </View>
        </View>
      </Card>

      <H2 style={{ marginBottom: spacing.sm }}>Pestanyes incloses</H2>
      {SHEETS.map((s) => (
        <View key={s.key} style={styles.row}>
          <Ionicons name="document-outline" size={20} color={colors.brandPrimary} />
          <View style={{ flex: 1 }}>
            <Body style={{ fontWeight: "600" }}>{s.key}</Body>
            <Caption>{s.desc}</Caption>
          </View>
        </View>
      ))}

      <View style={{ height: spacing.lg }} />
      <Button
        title={busy ? "Generant..." : "Generar i compartir Excel"}
        onPress={exportar}
        icon="download-outline"
        disabled={busy}
        testID="export-btn"
      />
      <Caption style={{ marginTop: spacing.md, textAlign: "center" }}>
        El fitxer .xlsx es pot obrir amb Excel, Numbers o Google Sheets.
      </Caption>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
