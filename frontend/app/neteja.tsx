import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet, Modal, Pressable, Alert, Switch } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { colors, spacing, radius } from "../src/theme";
import { H2, Body, Caption, FAB, Field, Button } from "../src/ui";

const ZONES = ["Dipòsits", "Mangueres", "Bombes", "Embotelladora", "Terra", "Barriques"];
const TIPUS = ["CIP", "Desinfecció", "Alcalí", "Àcid", "Vapor"];

export default function NetejaScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState(today);
  const [zona, setZona] = useState(ZONES[0]);
  const [tipus, setTipus] = useState(TIPUS[0]);
  const [producte, setProducte] = useState("");
  const [concentracio, setConcentracio] = useState("");
  const [responsable, setResponsable] = useState("");
  const [ok, setOk] = useState(true);
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    try {
      setItems(await api.get("/neteja"));
    } catch (e) {
      console.log(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const save = async () => {
    try {
      await api.post("/neteja", { data, zona, tipus, producte, concentracio, responsable, ok, notes });
      setProducte("");
      setConcentracio("");
      setResponsable("");
      setNotes("");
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
            <Ionicons name="sparkles-outline" size={48} color={colors.onSurfaceTertiary} />
            <Body style={{ marginTop: spacing.sm }}>Cap registre de neteja</Body>
          </View>
        )}
        {items.map((n) => (
          <View key={n.id} style={styles.item}>
            <View style={[styles.dot, { backgroundColor: n.ok ? colors.success : colors.warning }]} />
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: "600" }}>
                {n.zona} · {n.tipus}
              </Body>
              <Caption>
                {n.data} {n.responsable ? `· ${n.responsable}` : ""}
              </Caption>
              {n.producte ? (
                <Caption>
                  {n.producte} {n.concentracio ? `(${n.concentracio})` : ""}
                </Caption>
              ) : null}
            </View>
            <Ionicons name={n.ok ? "checkmark-circle" : "alert-circle"} size={22} color={n.ok ? colors.success : colors.warning} />
          </View>
        ))}
      </ScrollView>

      <FAB testID="neteja-add-fab" onPress={() => setOpen(true)} />

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
          <View style={styles.modalHeader}>
            <H2>Nou registre de neteja</H2>
            <Pressable onPress={() => setOpen(false)} testID="close-neteja">
              <Ionicons name="close" size={28} color={colors.onSurface} />
            </Pressable>
          </View>

          <Field label="Data" value={data} onChangeText={setData} testID="neteja-data" />

          <Caption style={{ marginBottom: 6 }}>Zona / equip</Caption>
          <PillsGrid options={ZONES} value={zona} onChange={setZona} />

          <Caption style={{ marginBottom: 6, marginTop: spacing.md }}>Tipus</Caption>
          <PillsGrid options={TIPUS} value={tipus} onChange={setTipus} />

          <View style={{ height: spacing.md }} />
          <Field label="Producte" value={producte} onChangeText={setProducte} testID="neteja-producte" />
          <Field label="Concentració" value={concentracio} onChangeText={setConcentracio} placeholder="Ex: 2%" testID="neteja-conc" />
          <Field label="Responsable" value={responsable} onChangeText={setResponsable} testID="neteja-resp" />
          <Field label="Notes" value={notes} onChangeText={setNotes} multiline testID="neteja-notes" />

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg }}>
            <Body>Tot OK</Body>
            <Switch value={ok} onValueChange={setOk} trackColor={{ true: colors.success, false: colors.border }} />
          </View>

          <Button title="Guardar registre" onPress={save} icon="checkmark" testID="neteja-save" />
        </ScrollView>
      </Modal>
    </View>
  );
}

function PillsGrid({ options, value, onChange }: { options: string[]; value: string; onChange: (s: string) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            style={[
              styles.pill,
              {
                backgroundColor: active ? colors.surfaceInverse : colors.surfaceSecondary,
                borderColor: active ? colors.surfaceInverse : colors.border,
              },
            ]}
          >
            <Body style={{ color: active ? colors.onSurfaceInverse : colors.onSurface, fontSize: 13 }}>{o}</Body>
          </Pressable>
        );
      })}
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
    gap: spacing.md,
  },
  dot: { width: 8, height: 40, borderRadius: 4 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg },
  pill: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
});
