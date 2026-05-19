import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { colors, spacing, radius } from "../../src/theme";
import { Card, H1, H2, Body, Caption, ChipRow, Button } from "../../src/ui";

type Granel = {
  lot_id: string;
  codi: string;
  varietat: string;
  diposit: string;
  estat: string;
  litres_inicials: number;
  litres_actuals: number;
};

type Bottled = {
  embotellat_id: string;
  data: string;
  varietat: string;
  anyada: string;
  format_l: number;
  codi_tirada: string;
  ampolles_inicials: number;
  ampolles_actuals: number;
  cost_unitari: number;
};

export default function EstocScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<"granel" | "embotellat" | "vendes">("granel");
  const [granel, setGranel] = useState<Granel[]>([]);
  const [bot, setBot] = useState<Bottled[]>([]);
  const [vendes, setVendes] = useState<any[]>([]);

  const load = useCallback(async () => {
    try {
      const [g, b, v] = await Promise.all([
        api.get("/stock/granel"),
        api.get("/stock/embotellat"),
        api.get("/vendes"),
      ]);
      setGranel(g);
      setBot(b);
      setVendes(v);
    } catch (e) {
      console.log(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const totalIngressos = vendes.reduce(
    (s, v) => s + (v.preu_unitari * v.quantitat - (v.descompte || 0)),
    0
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ paddingTop: spacing.md, paddingHorizontal: spacing.lg }}>
        <H1>Estoc i Vendes</H1>
        <Caption>Vista general de l&apos;inventari</Caption>
      </View>

      <ChipRow
        testIDPrefix="estoc-tab"
        value={tab}
        onChange={setTab}
        options={[
          { value: "granel", label: "Granel" },
          { value: "embotellat", label: "Embotellat" },
          { value: "vendes", label: "Vendes" },
        ]}
      />

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingTop: 0, paddingBottom: 80 }}>
        {tab === "granel" && (
          <>
            <SummaryRow
              left={{ label: "Total litres", value: `${Math.round(granel.reduce((s, g) => s + g.litres_actuals, 0))} L` }}
              right={{ label: "Lots", value: `${granel.length}` }}
            />
            {granel.length === 0 && <Empty msg="Cap lot en estoc." />}
            {granel.map((g) => {
              const low = g.litres_actuals < 50 && g.litres_actuals > 0;
              return (
                <View key={g.lot_id} style={styles.item}>
                  <View style={{ flex: 1 }}>
                    <Body style={{ fontWeight: "600" }}>{g.codi}</Body>
                    <Caption>
                      {g.varietat} · Dipòsit {g.diposit}
                    </Caption>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Body style={{ fontWeight: "700", color: low ? colors.error : colors.brandPrimary, fontSize: 18 }}>
                      {Math.round(g.litres_actuals)} L
                    </Body>
                    {low && <Caption style={{ color: colors.error }}>Estoc baix</Caption>}
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === "embotellat" && (
          <>
            <SummaryRow
              left={{
                label: "Total ampolles",
                value: `${bot.reduce((s, b) => s + b.ampolles_actuals, 0)}`,
              }}
              right={{ label: "SKUs", value: `${bot.length}` }}
            />
            {bot.length === 0 && <Empty msg="Cap producte embotellat." />}
            {bot.map((b) => {
              const low = b.ampolles_actuals < 12 && b.ampolles_actuals > 0;
              return (
                <View key={b.embotellat_id} style={styles.item}>
                  <View style={{ flex: 1 }}>
                    <Body style={{ fontWeight: "600" }}>
                      {b.varietat || "Vi"} {b.anyada}
                    </Body>
                    <Caption>
                      {b.format_l} L · {b.codi_tirada || "—"} · {b.data}
                    </Caption>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Body style={{ fontWeight: "700", color: low ? colors.error : colors.brandPrimary, fontSize: 18 }}>
                      {b.ampolles_actuals}
                    </Body>
                    <Caption>de {b.ampolles_inicials}</Caption>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === "vendes" && (
          <>
            <SummaryRow
              left={{ label: "Total ingressos", value: `${Math.round(totalIngressos)} €` }}
              right={{ label: "Vendes", value: `${vendes.length}` }}
            />
            <Button title="Nova venda" icon="add" onPress={() => router.push("/vendes")} testID="goto-vendes" />
            <View style={{ height: spacing.md }} />
            {vendes.length === 0 && <Empty msg="Cap venda registrada." />}
            {vendes.map((v) => (
              <View key={v.id} style={styles.item}>
                <View style={{ flex: 1 }}>
                  <Body style={{ fontWeight: "600" }}>{v.client}</Body>
                  <Caption>
                    {v.quantitat} u · {v.canal} · {v.data}
                  </Caption>
                </View>
                <Body style={{ fontWeight: "700", color: colors.success }}>
                  {Math.round(v.preu_unitari * v.quantitat - (v.descompte || 0))} €
                </Body>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function SummaryRow({ left, right }: { left: { label: string; value: string }; right: { label: string; value: string } }) {
  return (
    <View style={{ flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg }}>
      <Card style={{ flex: 1, padding: spacing.md }}>
        <Caption>{left.label}</Caption>
        <Body style={{ fontWeight: "700", fontSize: 22, marginTop: 2 }}>{left.value}</Body>
      </Card>
      <Card style={{ flex: 1, padding: spacing.md }}>
        <Caption>{right.label}</Caption>
        <Body style={{ fontWeight: "700", fontSize: 22, marginTop: 2 }}>{right.value}</Body>
      </Card>
    </View>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <Card>
      <View style={{ alignItems: "center", padding: spacing.md }}>
        <Ionicons name="cube-outline" size={40} color={colors.onSurfaceTertiary} />
        <Body style={{ marginTop: spacing.sm, color: colors.onSurfaceSecondary }}>{msg}</Body>
      </View>
    </Card>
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
});
