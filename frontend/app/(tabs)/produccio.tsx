import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet, Pressable, Modal, TextInput, Alert } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { colors, spacing, radius, estatColors, estatLabels } from "../../src/theme";
import { Card, H1, H2, Body, Caption, FAB, Field, Button, ChipRow, StatusBadge } from "../../src/ui";

type Lot = {
  id: string;
  codi: string;
  data_inici: string;
  varietat: string;
  litres_inicials: number;
  diposit: string;
  estat: string;
};

type LotStock = Lot & { litres_actuals: number };

export default function ProduccioScreen() {
  const router = useRouter();
  const [lots, setLots] = useState<LotStock[]>([]);
  const [filter, setFilter] = useState<"tots" | "fermentacio" | "malolactica" | "criança" | "llest">("tots");
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    try {
      const stock = await api.get("/stock/granel");
      const lotsList = await api.get("/lots");
      const map = new Map(stock.map((s: any) => [s.lot_id, s.litres_actuals]));
      setLots(lotsList.map((l: Lot) => ({ ...l, litres_actuals: map.get(l.id) ?? l.litres_inicials })));
    } catch (e) {
      console.log(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filtered = lots.filter((l) => filter === "tots" || l.estat === filter);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ paddingTop: spacing.md, paddingHorizontal: spacing.lg }}>
        <H1>Producció</H1>
        <Caption>Lots de vi i estats</Caption>
      </View>

      <ChipRow
        testIDPrefix="filter-estat"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "tots", label: "Tots" },
          { value: "fermentacio", label: "Fermentació" },
          { value: "malolactica", label: "Malolàctica" },
          { value: "criança", label: "Criança" },
          { value: "llest", label: "Llest" },
        ]}
      />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: 0, paddingBottom: 120 }}>
        {filtered.length === 0 && (
          <Card>
            <Body style={{ textAlign: "center" }}>Cap lot. Crea&apos;n un de nou amb el botó +</Body>
          </Card>
        )}
        {filtered.map((l) => (
          <Pressable
            key={l.id}
            testID={`lot-card-${l.codi}`}
            onPress={() => router.push(`/lot/${l.id}`)}
            style={({ pressed }) => [styles.lotCard, { opacity: pressed ? 0.85 : 1 }]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Body style={{ fontWeight: "600", fontSize: 18 }}>{l.codi}</Body>
                <Caption style={{ marginTop: 2 }}>
                  {l.varietat} · Dipòsit {l.diposit}
                </Caption>
              </View>
              <StatusBadge color={estatColors[l.estat] || colors.info} label={estatLabels[l.estat] || l.estat} />
            </View>
            <View style={{ flexDirection: "row", marginTop: spacing.md, gap: spacing.lg }}>
              <View>
                <Caption>Litres actuals</Caption>
                <Body style={{ fontWeight: "600", fontSize: 18, color: colors.brandPrimary }}>
                  {Math.round(l.litres_actuals)} L
                </Body>
              </View>
              <View>
                <Caption>Litres inicials</Caption>
                <Body style={{ fontWeight: "500" }}>{Math.round(l.litres_inicials)} L</Body>
              </View>
              <View>
                <Caption>Inici</Caption>
                <Body style={{ fontWeight: "500" }}>{l.data_inici}</Body>
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      <FAB testID="lot-add-fab" onPress={() => setShowForm(true)} />

      <NouLotModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSaved={() => {
          setShowForm(false);
          load();
        }}
      />
    </View>
  );
}

function NouLotModal({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [codi, setCodi] = useState("");
  const [data, setData] = useState(today);
  const [varietat, setVarietat] = useState("");
  const [litres, setLitres] = useState("");
  const [diposit, setDiposit] = useState("");
  const [estat, setEstat] = useState<"fermentacio" | "malolactica" | "criança" | "llest">("fermentacio");

  const reset = () => {
    setCodi("");
    setData(today);
    setVarietat("");
    setLitres("");
    setDiposit("");
    setEstat("fermentacio");
  };

  const save = async () => {
    if (!codi || !varietat || !litres || !diposit) {
      Alert.alert("Camps incomplets", "Omple codi, varietat, litres i dipòsit.");
      return;
    }
    try {
      await api.post("/lots", {
        codi,
        data_inici: data,
        varietat,
        litres_inicials: parseFloat(litres),
        diposit,
        estat,
      });
      reset();
      onSaved();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
          <H2>Nou Lot</H2>
          <Pressable onPress={onClose} testID="close-lot-modal">
            <Ionicons name="close" size={28} color={colors.onSurface} />
          </Pressable>
        </View>

        <Field label="Codi del lot" value={codi} onChangeText={setCodi} placeholder="Ex: L-2025-01" testID="lot-codi" />
        <Field label="Data inici (AAAA-MM-DD)" value={data} onChangeText={setData} placeholder={today} testID="lot-data" />
        <Field label="Varietat / corte" value={varietat} onChangeText={setVarietat} placeholder="Ex: Garnatxa" testID="lot-varietat" />
        <Field label="Litres inicials" value={litres} onChangeText={setLitres} keyboardType="decimal-pad" placeholder="0" testID="lot-litres" />
        <Field label="Dipòsit / tina" value={diposit} onChangeText={setDiposit} placeholder="Ex: D-01" testID="lot-diposit" />

        <Caption style={{ marginBottom: 6 }}>Estat</Caption>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.lg }}>
          {(["fermentacio", "malolactica", "criança", "llest"] as const).map((e) => (
            <Pressable
              key={e}
              onPress={() => setEstat(e)}
              style={[
                styles.estatPill,
                {
                  backgroundColor: estat === e ? estatColors[e] : colors.surfaceSecondary,
                  borderColor: estat === e ? estatColors[e] : colors.border,
                },
              ]}
            >
              <Body style={{ color: estat === e ? "#fff" : colors.onSurface, fontSize: 13 }}>{estatLabels[e]}</Body>
            </Pressable>
          ))}
        </View>

        <Button title="Crear lot" onPress={save} icon="checkmark" testID="lot-save" />
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  lotCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  estatPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
