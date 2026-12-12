import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../components/Boton";
import { useAuth } from "../../context/AuthContext";
import { EmpresaAccesible } from "../../types/auth";

export default function ContextoScreen() {
  const {
    acceso,
    empresaActual,
    seleccionarEmpresa,
    restaurarSesion,
    cerrarSesion,
    aviso,
  } = useAuth();

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function manejarElegirEmpresa(empresaId: number) {
    if (guardando) return;

    setGuardando(true);
    setError(null);

    try {
      await seleccionarEmpresa(empresaId);
      router.replace("/inicio");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  }

  function renderEmpresa({ item }: { item: EmpresaAccesible }) {
    const esActual = empresaActual?.empresaId === item.empresaId;

    return (
      <View className="mb-3 gap-2 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
        {}
        <Text className="text-base text-muted">
          {item.roles.map((rol) => rol.nombre).join(", ") || "Sin rol"}
          {esActual ? " · Empresa actual" : ""}
        </Text>
        <Boton
          titulo={item.nombre}
          disabled={guardando}
          onPress={() => void manejarElegirEmpresa(item.empresaId)}
        />
      </View>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <FlatList
        data={acceso?.empresas ?? []}
        keyExtractor={(empresa) => String(empresa.empresaId)}
        renderItem={renderEmpresa}
        contentContainerClassName="gap-4 p-5"
        ListHeaderComponent={
          <View className="mb-4 gap-3">
            <Text className="text-2xl font-bold text-ink">
              Elegí una empresa
            </Text>
            <Text className="text-base text-muted">
              {acceso?.usuario.nombreCompleto}
            </Text>

            {aviso ? <Text accessibilityRole="alert">{aviso}</Text> : null}
            {error ? <Text accessibilityRole="alert">{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          <Text className="text-base text-body">
            Tu cuenta no tiene empresas disponibles. Consultá con un
            administrador o actualizá tus accesos.
          </Text>
        }
        ListFooterComponent={
          <View className="mt-5 gap-3">
            <Boton
              titulo="Actualizar mis empresas"
              secundario
              disabled={guardando}
              onPress={() => void restaurarSesion()}
            />
            <Boton
              titulo="Salir"
              secundario
              disabled={guardando}
              onPress={() => void cerrarSesion()}
            />
          </View>
        }
      />
    </SafeAreaView>
  );
}
