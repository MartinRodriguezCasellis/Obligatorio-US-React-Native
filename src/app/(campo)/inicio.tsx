import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../components/Boton";
import { Tarjeta } from "../../components/Tarjeta";
import { Titulo } from "../../components/Titulo";
import { useAuth } from "../../context/AuthContext";
import { useCampo } from "../../context/CampoContext";
import {
  contarTodoPendiente,
  sincronizarPendientes,
} from "../../sync/syncService";
import { formatearFecha } from "../../utils/formato";

export default function InicioScreen() {
  const {
    token,
    acceso,
    empresaActual,
    aviso,
    cerrarSesion,
  } = useAuth();
  const { establecimiento, potrero, campania } = useCampo();

  const usuarioId = acceso?.usuario.id ?? null;
  const [pendientes, setPendientes] = useState(0);
  const [sincronizando, setSincronizando] = useState(false);
  const [mensajeSync, setMensajeSync] = useState<string | null>(null);

  const actualizarPendientes = useCallback(() => {
    if (!usuarioId) return;
    void contarTodoPendiente(usuarioId).then(setPendientes);
  }, [usuarioId]);

  useFocusEffect(actualizarPendientes);

  async function manejarSincronizar() {
    if (!token || !usuarioId || sincronizando) return;
    setSincronizando(true);
    setMensajeSync(null);

    try {
      const resultado = await sincronizarPendientes(token, usuarioId);
      if (resultado.sesionVencida) {
        void cerrarSesion();
        return;
      }
      const enviados =
        resultado.enviados > 0
          ? `Se enviaron ${resultado.enviados} pendiente(s).`
          : "No se envió nada.";
      const mensaje = resultado.mensaje
        ? `${enviados} ${resultado.mensaje}`
        : resultado.enviados > 0
          ? `Listo: se enviaron ${resultado.enviados} pendiente(s).`
          : "No hay pendientes para enviar.";
      setMensajeSync(mensaje);
      Alert.alert("Sincronización", mensaje);
    } finally {
      setSincronizando(false);
      actualizarPendientes();
    }
  }

  if (!empresaActual) {
    return <Redirect href="/contexto" />;
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <Titulo
          etiqueta="SIGA · TRABAJO DE CAMPO"
          titulo={`Hola, ${acceso?.usuario.nombreCompleto ?? ""}`}
        />

        {aviso ? (
          <Text accessibilityRole="alert" className="text-base text-body">
            {aviso}
          </Text>
        ) : null}

        <Tarjeta titulo="Empresa de trabajo">
          <Text className="text-xl font-bold text-ink">
            {empresaActual.nombre}
          </Text>
          <Boton
            titulo="Cambiar empresa"
            secundario
            onPress={() => router.push("/contexto")}
          />
        </Tarjeta>

        <Tarjeta titulo="Contexto de trabajo">
          {campania && establecimiento && potrero ? (
            <View className="gap-1">
              <Text className="text-lg font-bold text-ink">
                {establecimiento.nombre} · {potrero.nombre}
              </Text>
              <Text className="text-base text-muted">
                Campaña desde {formatearFecha(campania.fechaInicio)}
                {campania.fechaFin ? " (finalizada)" : " (abierta)"}
              </Text>
            </View>
          ) : (
            <Text className="text-base text-muted">
              Todavía no elegiste establecimiento, potrero y campaña.
            </Text>
          )}
          <Boton
            titulo={campania ? "Cambiar contexto de trabajo" : "Elegir contexto de trabajo"}
            secundario={Boolean(campania)}
            onPress={() => router.push("/seleccion")}
          />
        </Tarjeta>

        <Tarjeta titulo="Trabajo" subtitulo="Tareas y eventos de la campaña elegida">
          <Boton
            titulo="Ver tareas"
            onPress={() => router.push("/tareas")}
          />
          <Boton
            titulo="Registrar evento"
            onPress={() => router.push("/eventos/nuevo")}
          />
          <Boton
            titulo="Ver eventos"
            secundario
            onPress={() => router.push("/eventos")}
          />
        </Tarjeta>

        {}
        <Tarjeta titulo="Pendientes de enviar">
          <Text
            className={`text-lg font-bold ${
              pendientes === 0 ? "text-ink" : "text-amber-800"
            }`}
          >
            {pendientes === 0
              ? "Nada pendiente"
              : `${pendientes} pendiente(s) en el teléfono`}
          </Text>
          {mensajeSync ? (
            <Text accessibilityRole="alert" className="text-base text-body">
              {mensajeSync}
            </Text>
          ) : null}
          <Boton
            titulo={sincronizando ? "Sincronizando…" : "Sincronizar"}
            disabled={sincronizando}
            onPress={() => void manejarSincronizar()}
          />
          <Boton
            titulo="Ver pendientes"
            secundario
            onPress={() => router.push("/pendientes")}
          />
        </Tarjeta>

        <Boton
          titulo="Configurar servidor"
          secundario
          onPress={() => router.push("/configuracion")}
        />

        <Boton titulo="Salir" secundario onPress={() => void cerrarSesion()} />
      </ScrollView>
    </SafeAreaView>
  );
}
