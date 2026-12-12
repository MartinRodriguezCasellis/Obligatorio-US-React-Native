import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../components/Boton";
import { useAuth } from "../../../context/AuthContext";
import {
  borrarFotoLocal,
  listarFotosLocales,
  marcarFotoIncierta,
} from "../../../device/archivosFotos";
import { ErrorApi } from "../../../services/api";
import {
  motivoSinConfirmar,
  obtenerFotografias,
  subirFotografia,
} from "../../../services/fotografiasApi";
import {
  ContextoFoto,
  Fotografia,
  FotoLocal,
} from "../../../types/fotografia";
import { formatearFechaHora } from "../../../utils/formato";

type Resultado = {
  pedido: string | null;
  fotos: Fotografia[];
  error: string | null;
};

function numeroDeRuta(valor?: string) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

function crearContexto(
  eventoId: number | null,
  jornadaId: number | null
): ContextoFoto | null {
  if (eventoId !== null) return { eventoId };
  if (jornadaId !== null) return { ejecucionTareaId: jornadaId };
  return null;
}

export default function FotosScreen() {
  const params = useLocalSearchParams<{
    eventoId?: string;
    ejecucionTareaId?: string;
    latitud?: string;
    longitud?: string;
  }>();
  const { token, empresaActual, cerrarSesion } = useAuth();

  const eventoId = numeroDeRuta(params.eventoId);
  const jornadaId = eventoId === null ? numeroDeRuta(params.ejecucionTareaId) : null;
  const contexto = crearContexto(eventoId, jornadaId);
  const empresaId = empresaActual?.empresaId ?? null;

  const [intento, setIntento] = useState(0);
  const pedido = `${empresaId}-${eventoId}-${jornadaId}-${intento}`;
  const [resultado, setResultado] = useState<Resultado>({
    pedido: null,
    fotos: [],
    error: null,
  });
  const [locales, setLocales] = useState<FotoLocal[]>([]);
  const [subiendo, setSubiendo] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const listarLocales = useCallback(
    () =>
      listarFotosLocales().filter((foto) =>
        eventoId !== null
          ? foto.eventoId === eventoId
          : foto.ejecucionTareaId === jornadaId
      ),
    [eventoId, jornadaId]
  );

  useFocusEffect(
    useCallback(() => {
      setLocales(listarLocales());
      setIntento((valor) => valor + 1);
    }, [listarLocales])
  );

  useEffect(() => {
    const contextoActual = crearContexto(eventoId, jornadaId);
    if (!token || !empresaId || !contextoActual) return;

    const controlador = new AbortController();
    const actual = `${empresaId}-${eventoId}-${jornadaId}-${intento}`;

    obtenerFotografias(token, empresaId, contextoActual, controlador.signal)
      .then((fotos) => setResultado({ pedido: actual, fotos, error: null }))
      .catch((e: unknown) => {
        if (e instanceof ErrorApi && e.tipo === "cancelacion") return;
        if (e instanceof ErrorApi && e.status === 401) void cerrarSesion();
        setResultado({
          pedido: actual,
          fotos: [],
          error: e instanceof Error ? e.message : "No se pudieron cargar las fotos.",
        });
      });

    return () => controlador.abort();
  }, [token, empresaId, eventoId, jornadaId, intento, cerrarSesion]);

  async function manejarSubir(foto: FotoLocal) {
    if (!token || subiendo) return;
    setSubiendo(foto.idLocal);
    setMensaje(null);

    try {
      await subirFotografia(token, foto);
      borrarFotoLocal(foto);
      setIntento((valor) => valor + 1);
    } catch (e) {
      if (e instanceof ErrorApi && e.status === 401) {
        void cerrarSesion();
        return;
      }
      if (
        e instanceof ErrorApi &&
        (e.tipo === "tiempo" || e.tipo === "red" || e.tipo === "respuesta")
      ) {
        marcarFotoIncierta(foto);
        setMensaje(
          `No se pudo confirmar la subida (${motivoSinConfirmar(e.tipo)}). Podés reintentar: la foto no se duplica.`
        );
      } else {
        setMensaje(e instanceof Error ? e.message : "No se pudo subir la foto.");
      }
    } finally {
      setSubiendo(null);
      setLocales(listarLocales());
    }
  }

  function manejarDescartar(foto: FotoLocal) {
    borrarFotoLocal(foto);
    setLocales(listarLocales());
  }

  if (!contexto) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas p-6">
        <Text className="text-base text-body">
          No se indicó a qué registro pertenecen las fotos.
        </Text>
      </View>
    );
  }

  const titulo =
    contexto.eventoId !== undefined
      ? `Fotos del evento N.º ${contexto.eventoId}`
      : `Fotos de la jornada N.º ${contexto.ejecucionTareaId}`;
  const cargando = resultado.pedido !== pedido;

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <Text className="text-xl font-bold text-ink">{titulo}</Text>

        <Boton
          titulo="Tomar foto"
          onPress={() =>
            router.push({
              pathname: "/fotos/camara",
              params: {
                ...(contexto.eventoId !== undefined
                  ? { eventoId: String(contexto.eventoId) }
                  : { ejecucionTareaId: String(contexto.ejecucionTareaId) }),
                ...(params.latitud && params.longitud
                  ? { latitud: params.latitud, longitud: params.longitud }
                  : {}),
              },
            })
          }
        />

        {mensaje ? (
          <Text accessibilityRole="alert" className="text-base text-red-800">
            {mensaje}
          </Text>
        ) : null}

        {locales.length > 0 ? (
          <View className="gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <Text className="text-lg font-bold text-amber-900">
              En el teléfono, sin subir
            </Text>
            {locales.map((foto) => (
              <View key={foto.idLocal} className="gap-2">
                <Image
                  source={{ uri: foto.uri }}
                  className="h-40 w-full rounded-xl"
                />
                <Text className="text-sm text-body">
                  {formatearFechaHora(foto.fechaHoraToma)}
                </Text>
                {foto.estado === "incierta" ? (
                  <Text className="text-sm font-bold text-red-800">
                    Se envió sin respuesta. Podés volver a subirla: no se duplica.
                  </Text>
                ) : null}
                <Boton
                  titulo={subiendo === foto.idLocal ? "Subiendo…" : "Subir"}
                  disabled={subiendo !== null}
                  onPress={() => void manejarSubir(foto)}
                />
                <Boton
                  titulo="Descartar"
                  secundario
                  disabled={subiendo !== null}
                  onPress={() => manejarDescartar(foto)}
                />
              </View>
            ))}
          </View>
        ) : null}

        <Text className="text-lg font-bold text-ink">Subidas</Text>
        {cargando ? (
          <Text className="text-base text-muted">Cargando fotos…</Text>
        ) : resultado.error ? (
          <View className="gap-3">
            <Text accessibilityRole="alert" className="text-base text-red-800">
              {resultado.error}
            </Text>
            <Boton
              titulo="Reintentar"
              secundario
              onPress={() => setIntento((valor) => valor + 1)}
            />
          </View>
        ) : resultado.fotos.length === 0 ? (
          <Text className="text-base text-muted">
            Todavía no hay fotos subidas.
          </Text>
        ) : (
          resultado.fotos.map((foto) => (
            <View key={foto.id} className="gap-2 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
              <Image
                source={{ uri: foto.urlArchivo }}
                className="h-48 w-full rounded-xl"
              />
              <Text className="text-sm text-body">
                Foto N.º {foto.id} · {formatearFechaHora(foto.fechaHoraToma)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
