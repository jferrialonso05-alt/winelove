import React, { useCallback, useState } from "react";
import { View, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../src/api";
import { colors, spacing, radius } from "../../src/theme";
import { Card, H1, H2, Body, Caption, BarChart } from "../../src/ui";

type Dashboard = {
  total_litres_granel: number;
  lots_actius: number;
  ampolles_aquest_mes: number;
  ingressos_mes: number;
  marge_mes: number;
  produccio_mensual: { mes: string; kilos: number }[];
  embotellat_mensual: { mes: string; ampolles: number }[];
  alertes_stock_baix: number;
  neteja_pendent: number;
};

const HERO =
  "https://images.unsplash.com/photo-1760140014362-8f522354ae54?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODF8MHwxfHNlYXJjaHwxfHx2aW5leWFyZCUyMGxhbmRzY2FwZSUyMGJyaWdodCUyMGxpZ2h0fGVufDB8fHx8MTc3OTIwOTY1Mnww&ixlib=rb-4.1.0&q=85";

export default function DashboardScreen() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api.get("/dashboard");
      setData(d);
    } catch (e) {
      console.log("dashboard error", e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefresh(true);
    await load();
    setRefresh(false);
  };

  return (
    <ScrollView
      testID="dashboard-screen"
      style={{ flex: 1, backgroundColor: colors.surface }}
      refreshControl={<RefreshControl refreshing={refresh} onRefresh={onRefresh} tintColor={colors.brandPrimary} />}
      contentContainerStyle={{ paddingBottom: spacing.xl }}
    >
      <View style={styles.hero}>
        <Image source={HERO} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradient
          colors={["transparent", "rgba(45,40,38,0.85)"]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.heroContent}>
          <Caption style={{ color: "#EBE5D9", letterSpacing: 1, textTransform: "uppercase" }}>Finca Bodega</Caption>
          <H1 style={{ color: "#FDFBF7", fontSize: 32 }}>Bon dia</H1>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.row}>
          <MetricCard
            testID="metric-litres"
            icon="water-outline"
            label="Litres en estoc"
            value={data ? `${Math.round(data.total_litres_granel)} L` : "—"}
            color={colors.info}
          />
          <MetricCard
            testID="metric-lots"
            icon="flask-outline"
            label="Lots actius"
            value={data ? `${data.lots_actius}` : "—"}
            color={colors.brandPrimary}
          />
        </View>
        <View style={styles.row}>
          <MetricCard
            testID="metric-ampolles"
            icon="wine-outline"
            label="Ampolles aquest mes"
            value={data ? `${data.ampolles_aquest_mes}` : "—"}
            color={colors.success}
          />
          <MetricCard
            testID="metric-ingressos"
            icon="cash-outline"
            label="Ingressos mes"
            value={data ? `${Math.round(data.ingressos_mes)} €` : "—"}
            sub={data ? `Marge: ${Math.round(data.marge_mes)} €` : ""}
            color={colors.warning}
          />
        </View>

        <Card style={{ marginTop: spacing.lg }}>
          <H2>Producció (kilos verema)</H2>
          <Caption style={{ marginTop: 2 }}>Últims mesos</Caption>
          <BarChart
            data={(data?.produccio_mensual || []).map((p) => ({ label: p.mes.slice(5), value: p.kilos }))}
          />
        </Card>

        <Card style={{ marginTop: spacing.lg }}>
          <H2>Embotellat mensual</H2>
          <Caption style={{ marginTop: 2 }}>Ampolles per mes</Caption>
          <BarChart
            data={(data?.embotellat_mensual || []).map((p) => ({ label: p.mes.slice(5), value: p.ampolles }))}
          />
        </Card>

        <Card style={{ marginTop: spacing.lg, backgroundColor: colors.brandTertiary, borderColor: colors.brandTertiary }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <Ionicons name="warning-outline" size={28} color={colors.brandPrimary} />
            <View style={{ flex: 1 }}>
              <Body style={{ fontWeight: "600", color: colors.brandPrimary }}>
                {data?.alertes_stock_baix || 0} alertes d&apos;estoc baix
              </Body>
              <Caption style={{ color: colors.onBrandTertiary }}>Revisa l&apos;estoc per actuar a temps.</Caption>
            </View>
          </View>
        </Card>
      </View>
    </ScrollView>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  color,
  testID,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  sub?: string;
  color: string;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[styles.metricCard]}>
      <View style={[styles.iconBox, { backgroundColor: color + "22" }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Caption style={{ marginTop: spacing.sm }}>{label}</Caption>
      <Body style={{ fontSize: 22, fontWeight: "700", marginTop: 2 }}>{value}</Body>
      {sub ? <Caption style={{ marginTop: 2, color: colors.onSurfaceTertiary }}>{sub}</Caption> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 200, position: "relative", justifyContent: "flex-end" },
  heroContent: { padding: spacing.lg, paddingBottom: spacing.xl },
  content: { padding: spacing.lg, marginTop: -spacing.lg },
  row: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
