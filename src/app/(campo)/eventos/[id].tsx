import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../components/Boton";
import { EstadoCarga } from "../../../components/EstadoCarga";
import { MapaPunto } from "../../../components/MapaPunto";
import { CATEGORIAS_EVENTO } from "../../../components/FormularioEvento";
import { TarjetaTarea } from "../../../components/TarjetaTarea";
import { useAuth } from "../../../context/AuthContext";
import { ErrorApi } from "../../../services/api";
import {
  obtenerEvento,
  obtenerTareasDeEvento,
  obtenerTiposEvento,
} from "../../../services/eventosApi";
import { obtenerTiposTarea } from "../../../services/tareasApi";
import { Evento, TipoEvento } from "../../../types/evento";
import { Tarea, TipoTarea } from "../../../types/tarea";
import { formatearFechaHora } from "../../../utils/formato";

type Detalle = {
  evento: Evento;
  tiposEvento: TipoEvento[];
  tareas: Tarea[];
  tiposTarea: TipoTarea[];
};

type Resultado = {
  pedido: string | null;
  detalle: Detalle | null;
  error: string | null;
};

export default function DetalleEventoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, empresaActual, cerrarSesion } = useAuth();

  const eventoId = Number(id);
  const empresaId = empresaActual?.empresaId ?? null;

  const [intento, setIntento] = useState(0);
  const pedido = `${empresaId}-${eventoId}-${intento}`;
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    detalle: null,
    error: null,
  });

  useEffect(() => {
    if (!token || !empresaId || !Number.isInteger(eventoId) || eventoId <= 0) {
      return;
    }

    const controlador = new AbortController();
    const signal = controlador.signal;
    const actual = `${empresaId}-${eventoId}-${intento}`;

    Promise.all([
      obtenerEvento(token, eventoId, signal),
      obtenerTiposEvento(token, signal),
      obtenerTareasDeEvento(token, empresaId, eventoId, signal),
      obtenerTiposTarea(token, signal),
    ])
      .then(([evento, tiposEvento, tareas, tiposTarea]) => {
        setResultado({
          pedido: actual,
          detalle: { evento, tiposEvento, tareas, tiposTarea },
          error: null,
        });
      })
      .catch((e: unknown) => {
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();
        setResultado({
          pedido: actual,
          detalle: null,
          error:
            e instanceof ErrorApi && e.status === 404
              ? "El evento no está disponible."
              : e instanceof Error
                ? e.message
                : "No se pudo cargar el evento.",
        });
      });

    return () => controlador.abort();
  }, [token, empresaId, eventoId, intento, cerrarSesion]);

  if (resultado.pedido !== pedido) {
    return <EstadoCarga texto="Cargando evento…" />;
  }

  if (resultado.error || !resultado.detalle) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {resultado.error}
        </Text>
        {resultado.error !== "El evento no está disponible." ? (
          <Boton titulo="Reintentar" onPress={() => setIntento((v) => v + 1)} />
        ) : null}
      </View>
    );
  }

  const { evento, tiposEvento, tareas, tiposTarea } = resultado.detalle;
  const tipo = tiposEvento.find((item) => item.id === evento.tipoEventoId);

  function nombreTipoTarea(tarea: Tarea) {
    return (
      tiposTarea.find((item) => item.id === tarea.tipoTareaId)?.nombre ??
      tarea.tipoTareaCodigo
    );
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <View className="gap-2 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
          <Text className="font-bold text-on-primary">Evento N.º {evento.id}</Text>
          <Text className="text-xl font-bold text-ink">
            {tipo?.nombre ?? `Tipo ${evento.tipoEventoId}`}
          </Text>
          {tipo ? (
            <Text className="text-sm text-muted">
              {CATEGORIAS_EVENTO[tipo.categoria] ?? tipo.categoria}
            </Text>
          ) : null}
          <Text className="text-base text-body">{evento.descripcion}</Text>
          <Text className="text-sm text-muted">
            {formatearFechaHora(evento.fechaHoraOcurrencia)}
          </Text>
          <Text className="text-sm text-muted">
            {evento.latitud.toFixed(6)}, {evento.longitud.toFixed(6)}
          </Text>
        </View>

        {}
        <MapaPunto latitud={evento.latitud} longitud={evento.longitud} alto={180} />

        <Boton
          titulo="Fotos del evento"
          onPress={() =>
            router.push({
              pathname: "/fotos",
              params: {
                eventoId: String(evento.id),
                latitud: evento.latitud.toFixed(6),
                longitud: evento.longitud.toFixed(6),
              },
            })
          }
        />

        <Text className="text-lg font-bold text-ink">
          Tareas originadas
        </Text>
        {tareas.length === 0 ? (
          <Text className="text-base text-muted">
            Este evento todavía no originó tareas.
          </Text>
        ) : (
          tareas.map((tarea) => (
            <TarjetaTarea
              key={tarea.id}
              tarea={tarea}
              nombreTipo={nombreTipoTarea(tarea)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
