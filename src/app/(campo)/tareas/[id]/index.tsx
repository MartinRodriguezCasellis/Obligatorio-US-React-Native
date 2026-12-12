import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../../components/Boton";
import { EstadoCarga } from "../../../../components/EstadoCarga";
import { MapaPunto } from "../../../../components/MapaPunto";
import {
  codigoTarea,
  describirAvance,
  ESTADOS_TAREA,
} from "../../../../components/TarjetaTarea";
import { useAuth } from "../../../../context/AuthContext";
import { ErrorApi } from "../../../../services/api";
import { obtenerEjecuciones } from "../../../../services/ejecucionesApi";
import { conCache } from "../../../../storage/cache";
import {
  obtenerContratistas,
  obtenerInsumosTarea,
  obtenerMaquinariasTarea,
  obtenerTarea,
  obtenerTiposTarea,
} from "../../../../services/tareasApi";
import { Ejecucion } from "../../../../types/ejecucion";
import {
  Contratista,
  TareaInsumo,
  TareaMaquinaria,
} from "../../../../types/recursos";
import { ResultadoEvaluacion, Tarea, TipoTarea } from "../../../../types/tarea";
import { formatearFechaHora } from "../../../../utils/formato";

type Detalle = {
  tarea: Tarea;
  tipos: TipoTarea[];
  ejecuciones: Ejecucion[];
  insumos: TareaInsumo[];
  maquinarias: TareaMaquinaria[];
  contratistas: Contratista[];
};

type Resultado = {
  pedido: string | null;
  detalle: Detalle | null;
  error: string | null;
};

const RESULTADOS: Record<ResultadoEvaluacion, string> = {
  Resuelto: "Resuelto",
  Parcial: "Parcial",
  NoResuelto: "No resuelto",
  NoConcluyente: "No concluyente",
};

function coordenada(valor: number) {
  return valor.toFixed(6);
}

type SeccionProps = {
  titulo: string;
  children: ReactNode;
};

function Seccion({ titulo, children }: SeccionProps) {
  return (
    <View className="gap-3 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
      <Text className="text-lg font-bold text-ink">{titulo}</Text>
      {children}
    </View>
  );
}

type DatoProps = {
  etiqueta: string;
  valor: string;
};

function Dato({ etiqueta, valor }: DatoProps) {
  return (
    <View className="gap-1">
      <Text className="text-sm text-muted">{etiqueta}</Text>
      <Text className="text-base text-ink">{valor}</Text>
    </View>
  );
}

export default function DetalleTareaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, acceso, empresaActual, cerrarSesion } = useAuth();

  const tareaId = Number(id);
  const usuarioId = acceso?.usuario.id ?? null;
  const idValido = Number.isInteger(tareaId) && tareaId > 0;
  const empresaId = empresaActual?.empresaId ?? null;

  const [intento, setIntento] = useState(0);
  const pedido = `${empresaId}-${tareaId}-${intento}`;
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    detalle: null,
    error: null,
  });

  useEffect(() => {
    if (!token || !usuarioId || !empresaId || !idValido) return;

    const controlador = new AbortController();
    const signal = controlador.signal;
    const actual = `${empresaId}-${tareaId}-${intento}`;

    async function cargar(token: string, empresaId: number) {
      const prefijo = `${usuarioId}-${empresaId}`;
      const [tarea, tipos, ejecuciones, insumos, maquinarias] =
        await Promise.all([
          conCache(`${prefijo}-tarea-${tareaId}`, () =>
            obtenerTarea(token, tareaId, signal)
          ),
          conCache(`${usuarioId}-tipos-tarea`, () =>
            obtenerTiposTarea(token, signal)
          ),
          conCache(`${prefijo}-jornadas-${tareaId}`, () =>
            obtenerEjecuciones(token, empresaId, tareaId, signal)
          ),
          conCache(`${prefijo}-insumos-tarea-${tareaId}`, () =>
            obtenerInsumosTarea(token, tareaId, signal)
          ),
          conCache(`${prefijo}-maquinarias-tarea-${tareaId}`, () =>
            obtenerMaquinariasTarea(token, tareaId, signal)
          ),
        ]);

      const contratistas =
        tarea.contratistaId !== null
          ? await obtenerContratistas(token, empresaId, signal).catch(() => [])
          : [];

      return { tarea, tipos, ejecuciones, insumos, maquinarias, contratistas };
    }

    cargar(token, empresaId)
      .then((detalle) => {
        if (!signal.aborted) {
          setResultado({ pedido: actual, detalle, error: null });
        }
      })
      .catch((e: unknown) => {
        if (signal.aborted) return;
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();

        const mensaje =
          e instanceof ErrorApi && e.status === 404
            ? "La tarea no está disponible."
            : e instanceof Error
              ? e.message
              : "No se pudo cargar la tarea.";
        setResultado({ pedido: actual, detalle: null, error: mensaje });
      });

    return () => controlador.abort();
  }, [token, usuarioId, empresaId, tareaId, idValido, intento, cerrarSesion]);

  function manejarReintentar() {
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

  if (!idValido) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas p-6">
        <Text className="text-base text-body">
          La tarea no está disponible.
        </Text>
      </View>
    );
  }

  const cargando = resultado.pedido !== pedido;

  const yaHayDetalle = resultado.detalle?.tarea.id === tareaId;
  if (cargando && !yaHayDetalle) {
    return <EstadoCarga texto="Cargando tarea…" />;
  }

  if (resultado.error || !resultado.detalle) {
    const noDisponible = resultado.error === "La tarea no está disponible.";

    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {resultado.error}
        </Text>
        {noDisponible ? null : (
          <Boton titulo="Reintentar" onPress={manejarReintentar} />
        )}
      </View>
    );
  }

  const { tarea, tipos, ejecuciones, insumos, maquinarias, contratistas } =
    resultado.detalle;
  const estado = ESTADOS_TAREA[tarea.estado];
  const nombreTipo =
    tipos.find((tipo) => tipo.id === tarea.tipoTareaId)?.nombre ??
    tarea.tipoTareaCodigo;
  const nombreContratista =
    tarea.contratistaId === null
      ? null
      : (contratistas.find((c) => c.id === tarea.contratistaId)
          ?.nombreORazonSocial ?? `Contratista ${tarea.contratistaId}`);
  const cerrada = tarea.estado === "Realizada" || tarea.estado === "Cancelada";
  const admiteJornadas = tarea.activo && !cerrada;

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <View className="gap-2 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
          <View className="flex-row items-center justify-between">
            <Text className="font-bold text-on-primary">
              {codigoTarea(tarea.id)}
            </Text>
            <Text
              className={`rounded-full px-3 py-1 text-xs font-bold ${estado.clase}`}
            >
              {estado.texto}
            </Text>
          </View>
          <Text className="text-xl font-bold text-ink">{nombreTipo}</Text>
          <Text className="text-base text-body">{tarea.descripcion}</Text>
        </View>

        <Seccion titulo="Datos">
          <Dato
            etiqueta="Creada"
            valor={formatearFechaHora(tarea.fechaHoraCreacion)}
          />
          <Dato
            etiqueta="Superficie objetivo"
            valor={
              tarea.superficieObjetivoHa !== null
                ? `${tarea.superficieObjetivoHa} ha`
                : "Sin superficie objetivo"
            }
          />
          <Dato
            etiqueta={
              tarea.ubicacionEfectiva.origen === "Propia"
                ? "Punto propio"
                : "Punto del evento"
            }
            valor={`${coordenada(tarea.ubicacionEfectiva.latitud)}, ${coordenada(tarea.ubicacionEfectiva.longitud)}`}
          />
          {tarea.eventoOrigenId !== null ? (
            <Text className="text-base text-body">
              Originada por el evento {tarea.eventoOrigenId}
            </Text>
          ) : null}
          {nombreContratista ? (
            <Dato etiqueta="Contratista" valor={nombreContratista} />
          ) : null}
          <Dato
            etiqueta="Avance"
            valor={describirAvance(tarea.avance, tarea.superficieObjetivoHa)}
          />
          {tarea.evaluacionActual ? (
            <Dato
              etiqueta="Evaluación actual"
              valor={`${RESULTADOS[tarea.evaluacionActual.resultado]} · ${formatearFechaHora(tarea.evaluacionActual.fechaHoraEvaluacion)}`}
            />
          ) : null}
          {cerrada && tarea.fechaHoraCierre ? (
            <Dato
              etiqueta="Cierre"
              valor={formatearFechaHora(tarea.fechaHoraCierre)}
            />
          ) : null}
          {cerrada && tarea.costoTotal !== null ? (
            <Dato etiqueta="Costo total" valor={`${tarea.costoTotal} UYU`} />
          ) : null}
        </Seccion>

        {}
        <MapaPunto
          latitud={tarea.ubicacionEfectiva.latitud}
          longitud={tarea.ubicacionEfectiva.longitud}
          alto={180}
        />

        {admiteJornadas ? (
          <Boton
            titulo="Registrar jornada"
            onPress={() => router.push(`/tareas/${tarea.id}/ejecucion`)}
          />
        ) : null}

        <Seccion titulo="Jornadas">
          {ejecuciones.length === 0 ? (
            <Text className="text-base text-muted">
              Todavía no hay jornadas registradas.
            </Text>
          ) : (
            ejecuciones.map((ejecucion) => (
              <View
                key={ejecucion.id}
                className="gap-1 border-t border-hairline pt-3"
              >
                <Text className="text-base font-semibold text-ink">
                  {formatearFechaHora(ejecucion.fechaHoraRealizacion)}
                </Text>
                <Text className="text-sm text-muted">
                  {ejecucion.superficieTrabajadaHa !== null
                    ? `${ejecucion.superficieTrabajadaHa} ha trabajadas`
                    : "Superficie no informada"}
                </Text>
                {ejecucion.observaciones ? (
                  <Text className="text-sm text-body">
                    {ejecucion.observaciones}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/fotos",
                      params: {
                        ejecucionTareaId: String(ejecucion.id),
                        latitud: tarea.ubicacionEfectiva.latitud.toFixed(6),
                        longitud: tarea.ubicacionEfectiva.longitud.toFixed(6),
                      },
                    })
                  }
                  className="py-1"
                >
                  <Text className="text-base font-semibold text-on-primary">
                    Fotos de la jornada
                  </Text>
                </Pressable>
              </View>
            ))
          )}
        </Seccion>

        <Seccion titulo="Recursos">
          <Text className="text-base font-semibold text-ink">Insumos</Text>
          {insumos.length === 0 ? (
            <Text className="text-base text-muted">
              No hay insumos registrados.
            </Text>
          ) : (
            insumos.map((insumo) => (
              <Text key={insumo.insumoId} className="text-base text-body">
                {insumo.nombre || `Insumo ${insumo.insumoId}`}: {insumo.cantidad}{" "}
                {insumo.unidadMedida}
              </Text>
            ))
          )}

          <Text className="text-base font-semibold text-ink">
            Maquinarias
          </Text>
          {maquinarias.length === 0 ? (
            <Text className="text-base text-muted">
              No hay maquinarias registradas.
            </Text>
          ) : (
            maquinarias.map((maquinaria) => (
              <Text
                key={maquinaria.maquinariaId}
                className="text-base text-body"
              >
                {maquinaria.nombre || `Maquinaria ${maquinaria.maquinariaId}`}
                {maquinaria.identificacion
                  ? ` · ${maquinaria.identificacion}`
                  : ""}
              </Text>
            ))
          )}
        </Seccion>
      </ScrollView>
    </SafeAreaView>
  );
}
