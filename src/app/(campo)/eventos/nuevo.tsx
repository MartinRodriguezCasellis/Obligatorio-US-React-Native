import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../components/Boton";
import { EstadoCarga } from "../../../components/EstadoCarga";
import { FormularioEvento } from "../../../components/FormularioEvento";
import { useAuth } from "../../../context/AuthContext";
import { useCampo } from "../../../context/CampoContext";
import { ErrorApi } from "../../../services/api";
import { crearEvento, obtenerTiposEvento } from "../../../services/eventosApi";
import { conCache } from "../../../storage/cache";
import { encolar } from "../../../storage/pendientes";
import { CrearEvento, TipoEvento } from "../../../types/evento";
import { formatearFecha } from "../../../utils/formato";

type Resultado = {
  pedido: number | null;
  tipos: TipoEvento[];
  error: string | null;
};

function mensajeDeError(error: unknown) {
  if (error instanceof ErrorApi) {
    const detalles = Object.values(error.errores).flat();
    return detalles.length > 0 ? detalles.join(" ") : error.message;
  }
  return "No se pudo registrar el evento.";
}

export default function NuevoEventoScreen() {
  const { token, acceso, empresaActual, cerrarSesion } = useAuth();
  const { establecimiento, potrero, campania } = useCampo();

  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    tipos: [],
    error: null,
  });
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [guardadoLocal, setGuardadoLocal] = useState(false);

  const usuarioId = acceso?.usuario.id ?? null;
  const empresaId = empresaActual?.empresaId ?? null;

  useEffect(() => {
    if (!token || !usuarioId) return;

    const controlador = new AbortController();
    const signal = controlador.signal;

    conCache(`${usuarioId}-tipos-evento`, () => obtenerTiposEvento(token, signal))
      .then((tipos) => {
        if (signal.aborted) return;
        setResultado({ pedido: intento, tipos, error: null });
      })
      .catch((e: unknown) => {
        if (signal.aborted) return;
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();
        setResultado({
          pedido: intento,
          tipos: [],
          error: e instanceof Error ? e.message : "No se pudieron cargar los datos.",
        });
      });

    return () => controlador.abort();
  }, [token, usuarioId, intento, cerrarSesion]);

  async function manejarGuardar(datos: CrearEvento) {
    if (!token || !usuarioId || !empresaId) return;
    setErrorEnvio(null);

    try {
      const evento = await crearEvento(token, datos);
      router.replace(`/eventos/${evento.id}`);
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 401) {
        void cerrarSesion();
        return;
      }
      if (
        e instanceof ErrorApi &&
        (e.tipo === "tiempo" || e.tipo === "red" || e.tipo === "respuesta")
      ) {
        await encolar(
          { tipo: "evento", payload: datos },
          usuarioId,
          empresaId,
          `Evento del ${datos.fechaHoraOcurrencia.slice(0, 10)}`
        );
        setGuardadoLocal(true);
        return;
      }
      setErrorEnvio(mensajeDeError(e));
    }
  }

  if (!campania) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-canvas p-6">
        <Text className="text-center text-base text-body">
          Elegí una campaña en el contexto de trabajo para registrar un evento.
        </Text>
        <Boton
          titulo="Elegir contexto de trabajo"
          onPress={() => router.push("/seleccion")}
        />
      </View>
    );
  }

  if (guardadoLocal) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text className="text-xl font-bold text-amber-800">
          Guardado en el teléfono
        </Text>
        <Text accessibilityRole="alert" className="text-base text-body">
          No hubo conexión con la API. El evento quedó pendiente y se envía al
          tocar Sincronizar en Inicio. No se duplica.
        </Text>
        <Boton titulo="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  if (resultado.pedido !== intento) {
    return <EstadoCarga texto="Preparando el formulario…" />;
  }

  if (resultado.error) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {resultado.error}
        </Text>
        <Boton titulo="Reintentar" onPress={() => setIntento((v) => v + 1)} />
      </View>
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <Text className="text-base text-muted">
          {establecimiento?.nombre} · {potrero?.nombre} · Campaña desde{" "}
          {formatearFecha(campania.fechaInicio)}
        </Text>

        {campania.fechaFin ? (
          <Text className="text-base text-amber-800">
            La campaña está finalizada: la API no admite eventos nuevos.
          </Text>
        ) : null}

        {errorEnvio ? (
          <Text accessibilityRole="alert" className="text-base text-red-800">
            {errorEnvio}
          </Text>
        ) : null}

        <FormularioEvento
          campaniaId={campania.id}
          tipos={resultado.tipos}
          onGuardar={manejarGuardar}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
