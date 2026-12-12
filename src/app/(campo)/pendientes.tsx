import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../components/Boton";
import { useAuth } from "../../context/AuthContext";
import { listarFotosLocales } from "../../device/archivosFotos";
import {
  borrarPendiente,
  listarPendientes,
  Pendiente,
} from "../../storage/pendientes";
import { formatearFechaHora } from "../../utils/formato";

export default function PendientesScreen() {
  const { acceso } = useAuth();
  const usuarioId = acceso?.usuario.id ?? null;

  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [fotos, setFotos] = useState(0);

  const cargar = useCallback(() => {
    if (!usuarioId) return;
    void listarPendientes(usuarioId).then(setPendientes);
    setFotos(listarFotosLocales().filter((foto) => foto.usuarioId === usuarioId).length);
  }, [usuarioId]);

  useFocusEffect(cargar);

  async function manejarDescartar(pendiente: Pendiente) {
    await borrarPendiente(pendiente.id);
    cargar();
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <FlatList
        data={pendientes}
        keyExtractor={(item) => String(item.id)}
        contentContainerClassName="gap-4 p-5"
        ListHeaderComponent={
          <Text className="text-base text-muted">
            Se envían en este orden al tocar Sincronizar en Inicio.
            {fotos > 0 ? ` Además hay ${fotos} foto(s) sin subir.` : ""}
          </Text>
        }
        ListEmptyComponent={
          <Text className="text-base text-muted">
            No hay eventos ni jornadas pendientes.
          </Text>
        }
        renderItem={({ item }) => (
          <View className="gap-2 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
            <Text className="text-base font-semibold text-ink">
              {item.descripcion}
            </Text>
            <Text className="text-sm text-muted">
              Guardado el {formatearFechaHora(item.creado)}
            </Text>
            {item.error ? (
              <>
                <Text accessibilityRole="alert" className="text-sm text-red-800">
                  Rechazado: {item.error}
                </Text>
                <Boton
                  titulo="Descartar"
                  secundario
                  onPress={() => void manejarDescartar(item)}
                />
              </>
            ) : (
              <Text className="text-sm text-amber-800">Esperando envío</Text>
            )}
          </View>
        )}
      />
    </SafeAreaView>
  );
}
