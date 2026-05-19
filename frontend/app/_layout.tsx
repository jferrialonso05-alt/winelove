import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { colors } from "../src/theme";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTitleStyle: { color: colors.onSurface, fontWeight: "600" },
            headerTintColor: colors.brandPrimary,
            contentStyle: { backgroundColor: colors.surface },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="verema" options={{ title: "Verema" }} />
          <Stack.Screen name="embotellat" options={{ title: "Embotellat" }} />
          <Stack.Screen name="neteja" options={{ title: "Neteja de Bodega" }} />
          <Stack.Screen name="vendes" options={{ title: "Vendes" }} />
          <Stack.Screen name="exportacio" options={{ title: "Exportació Excel" }} />
          <Stack.Screen name="lot/[id]" options={{ title: "Detall del Lot" }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
