import React, { useCallback, useEffect, useState } from "react";
import { View, ScrollView, StyleSheet, Modal, Pressable, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { colors, spacing, radius } from "../src/theme";
import { H2, Body, Caption, FAB, Field, Button } from "../src/ui";

const CANALS = ["bodega", "horeca", "online"];

export default function VendesScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [embs, setEmbs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState(today);
  const [client, setClient] = useState("");
  const [embId, setEmbId] = useState("");
  const [quantitat, setQuantitat] = useState("");
  const [preu, setPreu] = useState("");
  const [descompte, setDescompte] = useState("");
  const [canal, setCanal] = useState("bodega");

  const load = useCallback(async () => {
    try {
      const [v, e] = await Promise.all([api.get("/vendes"), api.get("/stock/embotellat")]);
      setItems(v);
      setEmbs(e);
    } catch (er) {
      console.log(er);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    if (!embId && embs.length > 0) setEmbId(embs[0].embotellat_id);
  }, [embs, embId]);

  const total = quantitat && preu ? parseFloat(quantitat) * parseFloat(preu) - parseFloat(descompte || "0") : 0;

  const save = async () => {
    if (!client || !embId || !quantitat || !preu) {
      Alert.alert("Camps incomplets", "Omple client, producte, quantitat i preu");
      return;
    }
    try {
      await api.post("/vendes", {
        data,
        client,
        embotellat_id: embId,
        quantitat: parseInt(quantitat, 10),
        preu_unitari: parseFloat(preu),
        descompte: parseFloat(descompte || "0"),
        canal,
      });
      setClient("");
      setQuantitat("");
      setPreu("");
      setDescompte("");
      setOpen(false);
      load();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const totalIngressos = items.reduce(
    (s, v) => s + (v.preu_unitari * v.quantitat - (v.descompte || 0)),
    0
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        <View style={styles.summary}>
          <Caption style={{ color: "#fff" }}>Ingressos totals</Caption>
          <Body style={{ fontSize: 32, fontWeight: "700", color: "#fff" }}>{Math.round(totalIngressos)} €</Body>
          <Caption style={{ color: "#fff", opacity: 0.8 }}>{items.length} vendes</Caption>
        </View>
        {items.length === 0 && (
          <View style={{ alignItems: "center", padding: spacing.xxl }}>
            <Ionicons name="cart-outline" size={48} color={colors.onSurfaceTertiary} />
            <Body style={{ marginTop: spacing.sm }}>Cap venda encara</Body>
          </View>
        )}
        {items.map((v) => (
          <View key={v.id} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: "600" }}>{v.client}</Body>
              <Caption>
                {v.quantitat} u × {v.preu_unitari} € · {v.canal} · {v.data}
              </Caption>
            </View>
            <Body style={{ fontWeight: "700", color: colors.success }}>
              {Math.round(v.preu_unitari * v.quantitat - (v.descompte || 0))} €
            </Body>
          </View>
        ))}
      </ScrollView>

      <FAB testID="venda-add-fab" onPress={() => setOpen(true)} />

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
          <View style={styles.modalHeader}>
            <H2>Nova venda</H2>
            <Pressable onPress={() => setOpen(false)} testID="close-venda">
              <Ionicons name="close" size={28} color={colors.onSurface} />
            </Pressable>
          </View>

          <Field label="Data" value={data} onChangeText={setData} testID="venda-data" />
          <Field label="Client" value={client} onChangeText={setClient} testID="venda-client" />

          <Caption style={{ marginBottom: 6 }}>Producte (SKU embotellat)</Caption>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {embs.length === 0 && <Caption>Crea primer un embotellat</Caption>}
              {embs.map((e) => {
                const active = embId === e.embotellat_id;
                return (
                  <Pressable
                    key={e.embotellat_id}
                    onPress={() => setEmbId(e.embotellat_id)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? colors.brandPrimary : colors.surfaceSecondary,
                        borderColor: active ? colors.brandPrimary : colors.border,
                      },
                    ]}
                  >
                    <Body style={{ color: active ? "#fff" : colors.onSurface, fontSize: 13 }}>
                      {(e.varietat || "Vi")} {e.anyada} · {e.format_l}L ({e.ampolles_actuals})
                    </Body>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Field label="Quantitat (ampolles)" value={quantitat} onChangeText={setQuantitat} keyboardType="numeric" testID="venda-qty" />
          <Field label="Preu unitari (€)" value={preu} onChangeText={setPreu} keyboardType="decimal-pad" testID="venda-preu" />
          <Field label="Descompte (€, opcional)" value={descompte} onChangeText={setDescompte} keyboardType="decimal-pad" testID="venda-desc" />

          <Caption style={{ marginBottom: 6 }}>Canal</Caption>
          <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
            {CANALS.map((c) => {
              const active = c === canal;
              return (
                <Pressable
                  key={c}
                  onPress={() => setCanal(c)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: active ? colors.surfaceInverse : colors.surfaceSecondary,
                      borderColor: active ? colors.surfaceInverse : colors.border,
                    },
                  ]}
                >
                  <Body style={{ color: active ? "#fff" : colors.onSurface, fontSize: 13, textTransform: "capitalize" }}>{c}</Body>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.totalBox}>
            <Caption>Total venda</Caption>
            <Body style={{ fontSize: 24, fontWeight: "700", color: colors.brandPrimary }}>{total.toFixed(2)} €</Body>
          </View>

          <Button title="Guardar venda" onPress={save} icon="checkmark" testID="venda-save" />
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.brandPrimary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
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
  totalBox: {
    backgroundColor: colors.brandTertiary,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
});
