import "../../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { EstadoCarga } from "../components/EstadoCarga";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { CampoProvider } from "../context/CampoContext";

export function NavegacionSesion() {
  const { autenticada, verificando } = useAuth();

  if (verificando) {
    return <EstadoCarga />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#ffffff" },
        headerTintColor: "#0e0f0c",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />

      {}
      <Stack.Screen
        name="configuracion"
        options={{ title: "Configuración del servidor" }}
      />

      {}
      <Stack.Protected guard={!autenticada}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>

      {}
      <Stack.Protected guard={autenticada}>
        <Stack.Screen name="(campo)" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        {}
        <CampoProvider>
          <NavegacionSesion />
        </CampoProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
