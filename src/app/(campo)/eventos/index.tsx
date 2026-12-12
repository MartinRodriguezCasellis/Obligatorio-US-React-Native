import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../components/Boton";
import { EstadoCarga } from "../../../components/EstadoCarga";
import { CATEGORIAS_EVENTO } from "../../../components/FormularioEvento";
import { useAuth } from "../../../context/AuthContext";
import { useCampo } from "../../../context/CampoContext";
import { ErrorApi } from "../../../services/api";
import { obtenerEventos, obtenerTiposEvento } from "../../../services/eventosApi";
import { conCache } from "../../../storage/cache";
import { Evento, TipoEvento } from "../../../types/evento";
import { formatearFecha, formatearFechaHora } from "../../../utils/formato";

type Resultado = {
  pedido: string | null;
  campaniaId: number | null;
  eventos: Evento[];
  tipos: TipoEvento[];
  error: string | null;
};

export default function EventosScreen() {
  const { token, acceso, empresaActual, cerrarSesion } = useAuth();
  const { establecimiento, potrero, campania } = useCampo();

  const usuarioId = acceso?.usuario.id ?? null;
  const empresaId = empresaActual?.empresaId ?? null;
  const campaniaId = campania?.id ?? null;

  const [intento, setIntento] = useState(0);
  const pedido = `${empresaId}-${campaniaId}-${intento}`;
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    campaniaId: null,
    eventos: [],
    tipos: [],
    error: null,
  });

  useEffect(() => {
    if (!token || !usuarioId || !empresaId || !campaniaId) return;

    const controlador = new AbortController();
    const signal = controlador.signal;
    const actual = `${empresaId}-${campaniaId}-${intento}`;

    Promise.all([
      conCache(`${usuarioId}-${empresaId}-eventos-${campaniaId}`, () =>
        obtenerEventos(token, empresaId, campaniaId, signal)
      ),
      conCache(`${usuarioId}-tipos-evento`, () => obtenerTiposEvento(token, signal)),
    ])
      .then(([eventos, tipos]) => {
        if (signal.aborted) return;
        setResultado({ pedido: actual, campaniaId, eventos, tipos, error: null });
      })
      .catch((e: unknown) => {
        if (signal.aborted) return;
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();
        setResultado({
          pedido: actual,
          campaniaId,
          eventos: [],
          tipos: [],
          error: e instanceof Error ? e.message : "No se pudieron cargar los eventos.",
        });
      });

    return () => controlador.abort();
  }, [token, usuarioId, empresaId, campaniaId, intento, cerrarSesion]);

  function manejarRecargar() {
    setIntento((valor) => valor + 1);
  }

  const primeraVez = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (primeraVez.current) {
        primeraVez.current = false;
        return;
      }
      setIntento((valor) => valor + 1);
    }, [])
  );

  if (!campania) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-canvas p-6">
        <Text className="text-center text-base text-body">
          Elegí una campaña en el contexto de trabajo para ver sus eventos.
        </Text>
        <Boton
          titulo="Elegir contexto de trabajo"
          onPress={() => router.push("/seleccion")}
        />
      </View>
    );
  }

  const esDeEstaCampania = resultado.campaniaId === campaniaId;
  const eventos = esDeEstaCampania ? resultado.eventos : [];
  const cargando = resultado.pedido !== pedido;

  if (cargando && eventos.length === 0) {
    return <EstadoCarga texto="Cargando eventos…" />;
  }

  function nombreTipo(evento: Evento) {
    const tipo = resultado.tipos.find((item) => item.id === evento.tipoEventoId);
    if (!tipo) return `Tipo ${evento.tipoEventoId}`;
    return `${tipo.nombre} · ${CATEGORIAS_EVENTO[tipo.categoria] ?? tipo.categoria}`;
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <FlatList
        data={eventos}
        keyExtractor={(evento) => String(evento.id)}
        refreshing={cargando}
        onRefresh={manejarRecargar}
        contentContainerClassName="gap-4 p-5"
        ListHeaderComponent={
          <View className="mb-2 gap-1">
            <Text className="text-2xl font-bold text-ink">
              Eventos de la campaña
            </Text>
            <Text className="text-base text-muted">
              {establecimiento?.nombre} · {potrero?.nombre} · Desde{" "}
              {formatearFecha(campania.fechaInicio)}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/eventos/${item.id}`)}
            className="gap-1 rounded-2xl border border-hairline bg-white p-5 shadow-sm"
          >
            <Text className="font-bold text-on-primary">Evento N.º {item.id}</Text>
            <Text className="text-base font-semibold text-ink">
              {nombreTipo(item)}
            </Text>
            <Text className="text-base text-body">{item.descripcion}</Text>
            <Text className="text-sm text-muted">
              {formatearFechaHora(item.fechaHoraOcurrencia)}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          resultado.error ? (
            <View className="gap-3">
              <Text accessibilityRole="alert" className="text-base text-red-800">
                {resultado.error}
              </Text>
              <Boton titulo="Reintentar" onPress={manejarRecargar} />
            </View>
          ) : (
            <Text className="text-base text-muted">
              Todavía no hay eventos en esta campaña.
            </Text>
          )
        }
      />
    </SafeAreaView>
  );
}
