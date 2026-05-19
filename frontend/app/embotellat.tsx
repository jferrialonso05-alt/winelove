import React, { useCallback, useEffect, useState } from "react";
import { View, ScrollView, StyleSheet, Modal, Pressable, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { colors, spacing, radius } from "../src/theme";
import { H2, Body, Caption, FAB, Field, Button } from "../src/ui";

export default function EmbotellatScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [lots, setLots] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [lotId, setLotId] = useState("");
  const [data, setData] = useState(today);
  const [litres, setLitres] = useState("");
  const [formatL, setFormatL] = useState("0.75");
  const [codiTirada, setCodiTirada] = useState("");
  const [anyada, setAnyada] = useState(String(new Date().getFullYear()));
  const [costUnitari, setCostUnitari] = useState("");

  const load = useCallback(async () => {
    try {
      const [embs, lts] = await Promise.all([api.get("/embotellats"), api.get("/lots")]);
      setItems(embs);
      setLots(lts);
    } catch (e) {
      console.log(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    if (!lotId && lots.length > 0) setLotId(lots[0].id);
  }, [lots, lotId]);

  const ampolles = litres && formatL ? Math.floor(parseFloat(litres) / parseFloat(formatL || "0.75")) : 0;
  const lotSel = lots.find((l) => l.id === lotId);

  const save = async () => {
    if (!lotId || !litres || !formatL) {
      Alert.alert("Camps incomplets", "Selecciona lot, litres i format");
      return;
    }
    try {
      await api.post("/embotellats", {
        lot_id: lotId,
        data,
        litres: parseFloat(litres),
        format_l: parseFloat(formatL),
        ampolles,
        codi_tirada: codiTirada,
        varietat: lotSel?.varietat || "",
        anyada,
        cost_unitari: parseFloat(costUnitari || "0"),
      });
      setLitres("");
      setCodiTirada("");
      setCostUnitari("");
      setOpen(false);
      load();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        {items.length === 0 && (
          <View style={{ alignItems: "center", padding: spacing.xxl }}>
            <Ionicons name="wine-outline" size={48} color={colors.onSurfaceTertiary} />
            <Body style={{ marginTop: spacing.sm }}>Cap embotellat encara</Body>
          </View>
        )}
        {items.map((e) => (
          <View key={e.id} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: "600" }}>
                {e.varietat || "Vi"} · {e.anyada} · {e.format_l} L
              </Body>
              <Caption>
                {e.data} · {e.codi_tirada || "sense codi"}
              </Caption>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Body style={{ fontWeight: "700", color: colors.brandPrimary }}>{e.ampolles} amp.</Body>
              <Caption>{Math.round(e.litres)} L</Caption>
            </View>
          </View>
        ))}
      </ScrollView>

      <FAB testID="emb-add-fab" onPress={() => setOpen(true)} />

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
          <View style={styles.modalHeader}>
            <H2>Nou embotellat</H2>
            <Pressable onPress={() => setOpen(false)} testID="close-emb">
              <Ionicons name="close" size={28} color={colors.onSurface} />
            </Pressable>
          </View>

          <Caption style={{ marginBottom: 6 }}>Lot origen</Caption>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {lots.length === 0 && <Caption>Crea primer un lot a Producció</Caption>}
              {lots.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() => setLotId(l.id)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: lotId === l.id ? colors.brandPrimary : colors.surfaceSecondary,
                      borderColor: lotId === l.id ? colors.brandPrimary : colors.border,
                    },
                  ]}
                >
                  <Body style={{ color: lotId === l.id ? "#fff" : colors.onSurface, fontSize: 13 }}>{l.codi}</Body>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <Field label="Data" value={data} onChangeText={setData} testID="emb-data" />
          <Field label="Litres embotellats" value={litres} onChangeText={setLitres} keyboardType="decimal-pad" testID="emb-litres" />
          <Field label="Format (L per ampolla)" value={formatL} onChangeText={setFormatL} keyboardType="decimal-pad" testID="emb-format" />
          <View style={[styles.summary]}>
            <Caption>Ampolles resultants (càlcul automàtic)</Caption>
            <Body style={{ fontSize: 22, fontWeight: "700", color: colors.brandPrimary }}>{ampolles}</Body>
          </View>
          <Field label="Anyada" value={anyada} onChangeText={setAnyada} testID="emb-anyada" />
          <Field label="Codi tirada (opcional)" value={codiTirada} onChangeText={setCodiTirada} testID="emb-codi" />
          <Field label="Cost per ampolla (€, opcional)" value={costUnitari} onChangeText={setCostUnitari} keyboardType="decimal-pad" testID="emb-cost" />

          <Button title="Guardar embotellat" onPress={save} icon="checkmark" testID="emb-save" />
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg },
  pill: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  summary: {
    backgroundColor: colors.brandTertiary,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
});
