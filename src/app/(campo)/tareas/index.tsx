import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../components/Boton";
import { EstadoCarga } from "../../../components/EstadoCarga";
import { TarjetaTarea } from "../../../components/TarjetaTarea";
import { useAuth } from "../../../context/AuthContext";
import { useCampo } from "../../../context/CampoContext";
import { ErrorApi } from "../../../services/api";
import { obtenerTareas, obtenerTiposTarea } from "../../../services/tareasApi";
import { conCache } from "../../../storage/cache";
import { Tarea, TipoTarea } from "../../../types/tarea";
import { formatearFecha } from "../../../utils/formato";

type Filtro = "activas" | "realizadas" | "canceladas" | "todas";

const FILTROS: { valor: Filtro; titulo: string }[] = [
  { valor: "activas", titulo: "Pendientes y en curso" },
  { valor: "realizadas", titulo: "Realizadas" },
  { valor: "canceladas", titulo: "Canceladas" },
  { valor: "todas", titulo: "Todas" },
];

function cumpleFiltro(tarea: Tarea, filtro: Filtro) {
  switch (filtro) {
    case "activas":
      return tarea.estado === "Pendiente" || tarea.estado === "EnCurso";
    case "realizadas":
      return tarea.estado === "Realizada";
    case "canceladas":
      return tarea.estado === "Cancelada";
    default:
      return true;
  }
}

type Resultado = {
  pedido: string | null;
  campaniaId: number | null;
  tareas: Tarea[];
  tipos: TipoTarea[];
  error: string | null;
};

type BotonFiltroProps = {
  titulo: string;
  activo: boolean;
  onPress: () => void;
};

function BotonFiltro({ titulo, activo, onPress }: BotonFiltroProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
      onPress={onPress}
      className={`rounded-full border px-3 py-2 ${
        activo ? "border-primary bg-primary" : "border-hairline bg-white"
      }`}
    >
      <Text
        className={`text-sm font-semibold ${
          activo ? "text-on-primary" : "text-body"
        }`}
      >
        {titulo}
      </Text>
    </Pressable>
  );
}

export default function TareasScreen() {
  const { token, acceso, empresaActual, cerrarSesion } = useAuth();
  const { establecimiento, potrero, campania } = useCampo();

  const usuarioId = acceso?.usuario.id ?? null;
  const empresaId = empresaActual?.empresaId ?? null;
  const campaniaId = campania?.id ?? null;

  const [filtro, setFiltro] = useState<Filtro>("activas");

  const [intento, setIntento] = useState(0);
  const pedido = `${empresaId}-${campaniaId}-${intento}`;
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    campaniaId: null,
    tareas: [],
    tipos: [],
    error: null,
  });

  useEffect(() => {
    if (!token || !usuarioId || !empresaId || !campaniaId) return;

    const controlador = new AbortController();
    const actual = `${empresaId}-${campaniaId}-${intento}`;

    Promise.all([
      conCache(`${usuarioId}-${empresaId}-tareas-${campaniaId}`, () =>
        obtenerTareas(token, empresaId, campaniaId, controlador.signal)
      ),
      conCache(`${usuarioId}-tipos-tarea`, () =>
        obtenerTiposTarea(token, controlador.signal)
      ),
    ])
      .then(([tareas, tipos]) => {
        setResultado({ pedido: actual, campaniaId, tareas, tipos, error: null });
      })
      .catch((e: unknown) => {
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();
        setResultado({
          pedido: actual,
          campaniaId,
          tareas: [],
          tipos: [],
          error: e instanceof Error ? e.message : "No se pudieron cargar las tareas.",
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

  const esDeEstaCampania = resultado.campaniaId === campaniaId;
  const tareas = esDeEstaCampania ? resultado.tareas : [];
  const tipos = esDeEstaCampania ? resultado.tipos : [];
  const cargando = resultado.pedido !== pedido;
  const error = !cargando ? resultado.error : null;

  function nombreDelTipo(tarea: Tarea) {
    return (
      tipos.find((tipo) => tipo.id === tarea.tipoTareaId)?.nombre ??
      tarea.tipoTareaCodigo
    );
  }

  if (!campania) {
    return (
      <SafeAreaView
        className="flex-1 items-center justify-center gap-4 bg-canvas p-6"
        edges={["bottom", "left", "right"]}
      >
        <Text className="text-center text-base text-body">
          Elegí una campaña en el contexto de trabajo para ver sus tareas.
        </Text>
        <Boton
          titulo="Elegir contexto de trabajo"
          onPress={() => router.push("/seleccion")}
        />
      </SafeAreaView>
    );
  }

  if (cargando && tareas.length === 0) {
    return <EstadoCarga texto="Cargando tareas…" />;
  }

  const tareasFiltradas = tareas.filter((tarea) => cumpleFiltro(tarea, filtro));

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <FlatList
        data={tareasFiltradas}
        keyExtractor={(tarea) => String(tarea.id)}
        renderItem={({ item }) => (
          <TarjetaTarea tarea={item} nombreTipo={nombreDelTipo(item)} />
        )}
        refreshing={cargando}
        onRefresh={manejarRecargar}
        contentContainerClassName="gap-4 p-5"
        ListHeaderComponent={
          <View className="mb-2 gap-3">
            <Text className="text-2xl font-bold text-ink">
              Tareas de la campaña
            </Text>
            <Text className="text-base text-muted">
              {establecimiento?.nombre} · {potrero?.nombre} · Desde{" "}
              {formatearFecha(campania.fechaInicio)}
            </Text>

            <View className="flex-row flex-wrap gap-2">
              {FILTROS.map((opcion) => (
                <BotonFiltro
                  key={opcion.valor}
                  titulo={opcion.titulo}
                  activo={filtro === opcion.valor}
                  onPress={() => setFiltro(opcion.valor)}
                />
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          error ? (
            <View className="gap-3">
              <Text accessibilityRole="alert" className="text-base text-red-800">
                {error}
              </Text>
              <Boton titulo="Reintentar" onPress={manejarRecargar} />
            </View>
          ) : (
            <Text className="text-base text-muted">
              No hay tareas para este filtro en la campaña.
            </Text>
          )
        }
      />
    </SafeAreaView>
  );
}
