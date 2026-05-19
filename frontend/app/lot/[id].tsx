import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet, Modal, Pressable, Alert } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { colors, spacing, radius, estatColors, estatLabels } from "../../src/theme";
import { Card, H2, Body, Caption, Field, Button, ChipRow, StatusBadge } from "../../src/ui";

const TIPUS_ADD = ["Llevat", "Nutrient", "SO2", "Clarificant", "Altres"];
const TIPUS_MOV = ["trasiego", "correccio", "merma"];

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lot, setLot] = useState<any>(null);
  const [additius, setAdditius] = useState<any[]>([]);
  const [moviments, setMoviments] = useState<any[]>([]);
  const [tab, setTab] = useState<"additius" | "moviments">("additius");
  const [openAdd, setOpenAdd] = useState(false);
  const [openMov, setOpenMov] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [l, a, m] = await Promise.all([
        api.get(`/lots/${id}`),
        api.get(`/additius?lot_id=${id}`),
        api.get(`/moviments?lot_id=${id}`),
      ]);
      setLot(l);
      setAdditius(a);
      setMoviments(m);
    } catch (e) {
      console.log(e);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const updateEstat = async (estat: string) => {
    try {
      await api.patch(`/lots/${id}`, { estat });
      load();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  if (!lot) return <View style={{ flex: 1, backgroundColor: colors.surface }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View>
              <Body style={{ fontWeight: "700", fontSize: 22 }}>{lot.codi}</Body>
              <Caption>
                {lot.varietat} · Dipòsit {lot.diposit}
              </Caption>
            </View>
            <StatusBadge color={estatColors[lot.estat] || colors.info} label={estatLabels[lot.estat] || lot.estat} />
          </View>
          <View style={{ flexDirection: "row", marginTop: spacing.md, gap: spacing.xl }}>
            <View>
              <Caption>Actuals</Caption>
              <Body style={{ fontWeight: "700", fontSize: 22, color: colors.brandPrimary }}>
                {Math.round(lot.litres_actuals)} L
              </Body>
            </View>
            <View>
              <Caption>Inicials</Caption>
              <Body style={{ fontWeight: "600", fontSize: 18 }}>{Math.round(lot.litres_inicials)} L</Body>
            </View>
          </View>
        </Card>

        <Caption style={{ marginBottom: 6 }}>Canviar estat</Caption>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.lg }}>
          {(["fermentacio", "malolactica", "criança", "llest"] as const).map((e) => (
            <Pressable
              key={e}
              testID={`set-estat-${e}`}
              onPress={() => updateEstat(e)}
              style={[
                styles.pill,
                {
                  backgroundColor: lot.estat === e ? estatColors[e] : colors.surfaceSecondary,
                  borderColor: lot.estat === e ? estatColors[e] : colors.border,
                },
              ]}
            >
              <Body style={{ color: lot.estat === e ? "#fff" : colors.onSurface, fontSize: 13 }}>{estatLabels[e]}</Body>
            </Pressable>
          ))}
        </View>

        <ChipRow
          testIDPrefix="lot-tab"
          value={tab}
          onChange={setTab}
          options={[
            { value: "additius", label: `Additius (${additius.length})` },
            { value: "moviments", label: `Moviments (${moviments.length})` },
          ]}
        />

        {tab === "additius" && (
          <View>
            <Button title="Afegir additiu" icon="add" onPress={() => setOpenAdd(true)} testID="add-additiu" />
            <View style={{ height: spacing.md }} />
            {additius.length === 0 && <Caption style={{ textAlign: "center", padding: spacing.lg }}>Cap additiu</Caption>}
            {additius.map((a) => (
              <View key={a.id} style={styles.item}>
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: "600" }}>
                    {a.tipus} · {a.producte}
                  </Body>
                  <Caption>
                    {a.data} · {a.dosi} {a.unitat}
                  </Caption>
                  {a.notes ? <Caption>{a.notes}</Caption> : null}
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === "moviments" && (
          <View>
            <Button title="Afegir moviment" icon="add" onPress={() => setOpenMov(true)} testID="add-moviment" />
            <View style={{ height: spacing.md }} />
            {moviments.length === 0 && <Caption style={{ textAlign: "center", padding: spacing.lg }}>Cap moviment</Caption>}
            {moviments.map((m) => (
              <View key={m.id} style={styles.item}>
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: "600", textTransform: "capitalize" }}>{m.tipus}</Body>
                  <Caption>
                    {m.data} {m.notes ? `· ${m.notes}` : ""}
                  </Caption>
                </View>
                <Body
                  style={{
                    fontWeight: "700",
                    color: m.litres_delta >= 0 ? colors.success : colors.error,
                  }}
                >
                  {m.litres_delta >= 0 ? "+" : ""}
                  {m.litres_delta} L
                </Body>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <AdditiuModal visible={openAdd} onClose={() => setOpenAdd(false)} lotId={id!} onSaved={() => { setOpenAdd(false); load(); }} />
      <MovimentModal visible={openMov} onClose={() => setOpenMov(false)} lotId={id!} onSaved={() => { setOpenMov(false); load(); }} />
    </View>
  );
}

function AdditiuModal({ visible, onClose, lotId, onSaved }: any) {
  const today = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState(today);
  const [tipus, setTipus] = useState(TIPUS_ADD[0]);
  const [producte, setProducte] = useState("");
  const [dosi, setDosi] = useState("");
  const [unitat, setUnitat] = useState("g/L");
  const [notes, setNotes] = useState("");

  const save = async () => {
    if (!producte || !dosi) {
      Alert.alert("Camps incomplets", "Producte i dosi requerits");
      return;
    }
    try {
      await api.post("/additius", { lot_id: lotId, data, tipus, producte, dosi: parseFloat(dosi), unitat, notes });
      setProducte(""); setDosi(""); setNotes("");
      onSaved();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
        <View style={styles.modalHeader}>
          <H2>Nou additiu</H2>
          <Pressable onPress={onClose}><Ionicons name="close" size={28} color={colors.onSurface} /></Pressable>
        </View>
        <Field label="Data" value={data} onChangeText={setData} testID="add-data" />
        <Caption style={{ marginBottom: 6 }}>Tipus</Caption>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md }}>
          {TIPUS_ADD.map((t) => (
            <Pressable key={t} onPress={() => setTipus(t)} style={[styles.pill, { backgroundColor: tipus === t ? colors.brandPrimary : colors.surfaceSecondary, borderColor: tipus === t ? colors.brandPrimary : colors.border }]}>
              <Body style={{ color: tipus === t ? "#fff" : colors.onSurface, fontSize: 13 }}>{t}</Body>
            </Pressable>
          ))}
        </View>
        <Field label="Producte" value={producte} onChangeText={setProducte} testID="add-producte" />
        <Field label="Dosi" value={dosi} onChangeText={setDosi} keyboardType="decimal-pad" testID="add-dosi" />
        <Field label="Unitat" value={unitat} onChangeText={setUnitat} placeholder="g/L, mg/L, kg…" testID="add-unitat" />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline testID="add-notes" />
        <Button title="Guardar" onPress={save} icon="checkmark" testID="add-save" />
      </ScrollView>
    </Modal>
  );
}

function MovimentModal({ visible, onClose, lotId, onSaved }: any) {
  const today = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState(today);
  const [tipus, setTipus] = useState(TIPUS_MOV[0]);
  const [litres, setLitres] = useState("");
  const [signe, setSigne] = useState<"+" | "-">("-");
  const [notes, setNotes] = useState("");

  const save = async () => {
    if (!litres) { Alert.alert("Camps incomplets", "Litres requerits"); return; }
    const delta = (signe === "+" ? 1 : -1) * Math.abs(parseFloat(litres));
    try {
      await api.post("/moviments", { lot_id: lotId, data, tipus, litres_delta: delta, notes });
      setLitres(""); setNotes("");
      onSaved();
    } catch (e: any) { Alert.alert("Error", e.message); }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={{ padding: spacing.lg }}>
        <View style={styles.modalHeader}>
          <H2>Nou moviment</H2>
          <Pressable onPress={onClose}><Ionicons name="close" size={28} color={colors.onSurface} /></Pressable>
        </View>
        <Field label="Data" value={data} onChangeText={setData} testID="mov-data" />
        <Caption style={{ marginBottom: 6 }}>Tipus</Caption>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
          {TIPUS_MOV.map((t) => (
            <Pressable key={t} onPress={() => setTipus(t)} style={[styles.pill, { backgroundColor: tipus === t ? colors.brandPrimary : colors.surfaceSecondary, borderColor: tipus === t ? colors.brandPrimary : colors.border }]}>
              <Body style={{ color: tipus === t ? "#fff" : colors.onSurface, fontSize: 13, textTransform: "capitalize" }}>{t}</Body>
            </Pressable>
          ))}
        </View>
        <Caption style={{ marginBottom: 6 }}>Signe</Caption>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
          {(["-", "+"] as const).map((s) => (
            <Pressable key={s} onPress={() => setSigne(s)} style={[styles.pill, { backgroundColor: signe === s ? (s === "+" ? colors.success : colors.error) : colors.surfaceSecondary, borderColor: signe === s ? (s === "+" ? colors.success : colors.error) : colors.border, paddingHorizontal: 24 }]}>
              <Body style={{ color: signe === s ? "#fff" : colors.onSurface, fontWeight: "700" }}>{s === "+" ? "+ Afegir" : "− Treure"}</Body>
            </Pressable>
          ))}
        </View>
        <Field label="Litres (positiu)" value={litres} onChangeText={setLitres} keyboardType="decimal-pad" testID="mov-litres" />
        <Field label="Notes" value={notes} onChangeText={setNotes} multiline testID="mov-notes" />
        <Button title="Guardar" onPress={save} icon="checkmark" testID="mov-save" />
      </ScrollView>
    </Modal>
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
  pill: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg },
});
