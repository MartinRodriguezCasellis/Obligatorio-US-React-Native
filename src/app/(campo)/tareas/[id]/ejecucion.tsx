import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../../components/Boton";
import { EstadoCarga } from "../../../../components/EstadoCarga";
import { FormularioEjecucion } from "../../../../components/FormularioEjecucion";
import { codigoTarea } from "../../../../components/TarjetaTarea";
import { useAuth } from "../../../../context/AuthContext";
import { ErrorApi } from "../../../../services/api";
import {
  crearEjecucion,
  obtenerEjecutoresDisponibles,
  obtenerInsumos,
  obtenerMaquinarias,
} from "../../../../services/ejecucionesApi";
import { obtenerTarea } from "../../../../services/tareasApi";
import { conCache } from "../../../../storage/cache";
import { encolar } from "../../../../storage/pendientes";
import {
  CrearEjecucion,
  Ejecucion,
  EjecutorDisponible,
} from "../../../../types/ejecucion";
import { Insumo, Maquinaria } from "../../../../types/recursos";
import { Tarea } from "../../../../types/tarea";

type Opciones = {
  tarea: Tarea;
  ejecutores: EjecutorDisponible[];
  insumos: Insumo[];
  maquinarias: Maquinaria[];
};

type Resultado = {
  pedido: string | null;
  opciones: Opciones | null;
  error: string | null;
};

function mensajeDeError(error: unknown) {
  if (error instanceof ErrorApi) {
    const detalles = Object.values(error.errores).flat();
    return detalles.length > 0 ? detalles.join(" ") : error.message;
  }
  return "No se pudo registrar la jornada.";
}

export default function RegistrarEjecucionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, acceso, empresaActual, cerrarSesion } = useAuth();

  const tareaId = Number(id);
  const empresaId = empresaActual?.empresaId ?? null;
  const usuarioId = acceso?.usuario.id ?? null;

  const [intento, setIntento] = useState(0);
  const pedido = `${empresaId}-${tareaId}-${intento}`;
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    opciones: null,
    error: null,
  });

  const [confirmada, setConfirmada] = useState<Ejecucion | null>(null);
  const [guardadaLocal, setGuardadaLocal] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);

  useEffect(() => {
    if (
      !token ||
      !empresaId ||
      !usuarioId ||
      !Number.isInteger(tareaId) ||
      tareaId <= 0
    ) {
      return;
    }

    const controlador = new AbortController();
    const signal = controlador.signal;
    const actual = `${empresaId}-${tareaId}-${intento}`;
    const prefijo = `${usuarioId}-${empresaId}`;

    Promise.all([
      conCache(`${prefijo}-tarea-${tareaId}`, () =>
        obtenerTarea(token, tareaId, signal)
      ),
      conCache(`${prefijo}-ejecutores-${tareaId}`, () =>
        obtenerEjecutoresDisponibles(token, tareaId, signal)
      ),
      conCache(`${prefijo}-insumos`, () =>
        obtenerInsumos(token, empresaId, signal)
      ),
      conCache(`${prefijo}-maquinarias`, () =>
        obtenerMaquinarias(token, empresaId, signal)
      ),
    ])
      .then(([tarea, ejecutores, insumos, maquinarias]) => {
        if (signal.aborted) return;
        setResultado({
          pedido: actual,
          opciones: { tarea, ejecutores, insumos, maquinarias },
          error: null,
        });
      })
      .catch((e: unknown) => {
        if (signal.aborted) return;
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();
        setResultado({
          pedido: actual,
          opciones: null,
          error:
            e instanceof ErrorApi && e.status === 404
              ? "La tarea no está disponible."
              : e instanceof Error
                ? e.message
                : "No se pudieron cargar los datos.",
        });
      });

    return () => controlador.abort();
  }, [token, empresaId, usuarioId, tareaId, intento, cerrarSesion]);

  async function manejarGuardar(datos: CrearEjecucion) {
    if (!token || !usuarioId || !empresaId) return;
    setErrorEnvio(null);

    try {
      const jornada = await crearEjecucion(token, datos);
      setConfirmada(jornada);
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
          { tipo: "jornada", payload: datos },
          usuarioId,
          empresaId,
          `Jornada de ${codigoTarea(datos.tareaId)}`
        );
        setGuardadaLocal(true);
        return;
      }
      setErrorEnvio(mensajeDeError(e));
    }
  }

  if (confirmada) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text className="text-xl font-bold text-on-primary">
          Jornada registrada
        </Text>
        <Text className="text-base text-body">
          La API confirmó la jornada N.º {confirmada.id}.
        </Text>
        <Boton titulo="Volver al detalle" onPress={() => router.back()} />
      </View>
    );
  }

  if (guardadaLocal) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text className="text-xl font-bold text-amber-800">
          Guardada en el teléfono
        </Text>
        <Text accessibilityRole="alert" className="text-base text-body">
          No hubo conexión con la API. La jornada quedó pendiente y se envía
          al tocar Sincronizar en Inicio. No se duplica.
        </Text>
        <Boton titulo="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  if (resultado.pedido !== pedido) {
    return <EstadoCarga texto="Preparando el formulario…" />;
  }

  if (resultado.error || !resultado.opciones) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {resultado.error}
        </Text>
        <Boton titulo="Reintentar" onPress={() => setIntento((v) => v + 1)} />
      </View>
    );
  }

  const { tarea, ejecutores, insumos, maquinarias } = resultado.opciones;

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <Text className="text-base text-muted">
          {codigoTarea(tarea.id)} · {tarea.descripcion}
        </Text>

        {errorEnvio ? (
          <Text accessibilityRole="alert" className="text-base text-red-800">
            {errorEnvio}
          </Text>
        ) : null}

        <FormularioEjecucion
          tareaId={tarea.id}
          tieneContratista={tarea.contratistaId !== null}
          ejecutores={ejecutores}
          insumos={insumos}
          maquinarias={maquinarias}
          onGuardar={manejarGuardar}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
