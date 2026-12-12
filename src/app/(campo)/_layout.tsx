import { Stack } from "expo-router";

export default function CampoLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#ffffff" },
        headerTintColor: "#0e0f0c",
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="inicio" options={{ title: "SIGA" }} />
      <Stack.Screen name="contexto" options={{ title: "Empresa de trabajo" }} />
      <Stack.Screen name="seleccion" options={{ title: "Contexto de trabajo" }} />
      <Stack.Screen name="tareas/index" options={{ title: "Tareas" }} />
      <Stack.Screen name="tareas/[id]/index" options={{ title: "Detalle de tarea" }} />
      <Stack.Screen name="tareas/[id]/ejecucion" options={{ title: "Registrar jornada" }} />
      <Stack.Screen name="eventos/index" options={{ title: "Eventos" }} />
      <Stack.Screen name="eventos/nuevo" options={{ title: "Registrar evento" }} />
      <Stack.Screen name="eventos/[id]" options={{ title: "Evento" }} />
      <Stack.Screen name="fotos/index" options={{ title: "Fotos" }} />
      <Stack.Screen name="fotos/camara" options={{ title: "Tomar foto" }} />
      <Stack.Screen name="pendientes" options={{ title: "Pendientes" }} />
    </Stack>
  );
}
