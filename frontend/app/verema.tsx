import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet, Modal, Pressable, Alert } from "react-native";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../src/api";
import { colors, spacing, radius } from "../src/theme";
import { H2, Body, Caption, FAB, Field, Button } from "../src/ui";

export default function VeremaScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState(today);
  const [parcela, setParcela] = useState("");
  const [varietat, setVarietat] = useState("");
  const [kilos, setKilos] = useState("");
  const [brix, setBrix] = useState("");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    try {
      setItems(await api.get("/veremes"));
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
    if (!parcela || !varietat || !kilos) {
      Alert.alert("Camps incomplets", "Parcel·la, varietat i kilos són obligatoris");
      return;
    }
    try {
      await api.post("/veremes", {
        data,
        parcela,
        varietat,
        kilos: parseFloat(kilos),
        brix: brix ? parseFloat(brix) : null,
        notes,
      });
      setParcela("");
      setVarietat("");
      setKilos("");
      setBrix("");
      setNotes("");
      setOpen(false);
      load();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const totalKilos = items.reduce((s, i) => s + i.kilos, 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        <View style={[styles.summary]}>
          <Caption>Total kilos registrats</Caption>
          <Body style={{ fontSize: 28, fontWeight: "700", color: colors.brandPrimary }}>{Math.round(totalKilos)} kg</Body>
          <Caption>{items.length} entrades</Caption>
        </View>

        {items.length === 0 && (
          <View style={[styles.empty]}>
            <Ionicons name="leaf-outline" size={48} color={colors.onSurfaceTertiary} />
            <Body style={{ marginTop: spacing.sm }}>Sense entrades de verema</Body>
            <Caption>Toca el + per afegir-ne</Caption>
          </View>
        )}

        {items.map((v) => (
          <View key={v.id} style={styles.item}>
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: "600" }}>
                {v.varietat} · {v.parcela}
              </Body>
              <Caption>
                {v.data} {v.brix ? `· ${v.brix}º Brix` : ""}
              </Caption>
              {v.notes ? <Caption style={{ marginTop: 4 }}>{v.notes}</Caption> : null}
            </View>
            <Body style={{ fontWeight: "700", color: colors.brandPrimary }}>{Math.round(v.kilos)} kg</Body>
          </View>
        ))}
      </ScrollView>

      <FAB testID="verema-add-fab" onPress={() => setOpen(true)} />

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
          <View style={styles.modalHeader}>
            <H2>Nova entrada de verema</H2>
            <Pressable onPress={() => setOpen(false)} testID="close-verema-modal">
              <Ionicons name="close" size={28} color={colors.onSurface} />
            </Pressable>
          </View>
          <Field label="Data" value={data} onChangeText={setData} placeholder={today} testID="verema-data" />
          <Field label="Parcel·la" value={parcela} onChangeText={setParcela} placeholder="Ex: Vinya Nord" testID="verema-parcela" />
          <Field label="Varietat" value={varietat} onChangeText={setVarietat} placeholder="Ex: Garnatxa" testID="verema-varietat" />
          <Field label="Kilos" value={kilos} onChangeText={setKilos} keyboardType="decimal-pad" testID="verema-kilos" />
          <Field label="ºBrix (opcional)" value={brix} onChangeText={setBrix} keyboardType="decimal-pad" testID="verema-brix" />
          <Field label="Notes" value={notes} onChangeText={setNotes} multiline testID="verema-notes" />
          <Button title="Guardar entrada" onPress={save} icon="checkmark" testID="verema-save" />
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.brandTertiary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.brandTertiary,
  },
  empty: { alignItems: "center", padding: spacing.xxl },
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
});
