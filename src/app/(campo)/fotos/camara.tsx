import { CameraView, useCameraPermissions } from "expo-camera";
import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../../components/Boton";
import { CampoPunto } from "../../../components/CampoPunto";
import { useAuth } from "../../../context/AuthContext";
import {
  borrarFotoLocal,
  guardarFotoLocal,
  marcarFotoIncierta,
} from "../../../device/archivosFotos";
import { ErrorApi } from "../../../services/api";
import {
  motivoSinConfirmar,
  subirFotografia,
} from "../../../services/fotografiasApi";
import { isoConOffset, leerCoordenada } from "../../../utils/formato";

type Captura = {
  uri: string;
  fechaHoraToma: string;
};

function numeroDeRuta(valor?: string) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export default function CamaraScreen() {
  const params = useLocalSearchParams<{
    eventoId?: string;
    ejecucionTareaId?: string;
    latitud?: string;
    longitud?: string;
  }>();
  const { token, acceso, cerrarSesion } = useAuth();
  const eventoId = numeroDeRuta(params.eventoId);
  const jornadaId = eventoId === null ? numeroDeRuta(params.ejecucionTareaId) : null;

  const camara = useRef<CameraView>(null);
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [lista, setLista] = useState(false);
  const [tomando, setTomando] = useState(false);
  const [captura, setCaptura] = useState<Captura | null>(null);

  const [latitud, setLatitud] = useState(params.latitud ?? "");
  const [longitud, setLongitud] = useState(params.longitud ?? "");
  const [errorPunto, setErrorPunto] = useState<string | null>(null);

  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const enviando = useRef(false);

  async function manejarTomarFoto() {
    if (!camara.current || !lista || tomando) return;
    setTomando(true);

    try {
      const foto = await camara.current.takePictureAsync({ quality: 0.5 });
      setCaptura({ uri: foto.uri, fechaHoraToma: isoConOffset(new Date()) });
    } catch {
      setResultado("No se pudo tomar la foto. Volvé a intentar.");
    } finally {
      setTomando(false);
    }
  }

  function manejarDescartar() {
    setCaptura(null);
    setResultado(null);
  }

  async function manejarGuardar() {
    if (!captura || !token || enviando.current) return;

    const lat = leerCoordenada(latitud, 90);
    const lon = leerCoordenada(longitud, 180);
    if (lat === undefined || lon === undefined) {
      setErrorPunto("Marcá el punto de la foto en el mapa, con el GPS o a mano.");
      return;
    }
    setErrorPunto(null);

    enviando.current = true;
    setGuardando(true);
    setResultado(null);

    try {
      const local = guardarFotoLocal(captura.uri, {
        usuarioId: acceso?.usuario.id ?? null,
        eventoId,
        ejecucionTareaId: jornadaId,
        fechaHoraToma: captura.fechaHoraToma,
        latitud: lat,
        longitud: lon,
      });

      try {
        await subirFotografia(token, local);
        borrarFotoLocal(local);
        router.back();
      } catch (e) {
        if (e instanceof ErrorApi && e.status === 401) {
          void cerrarSesion();
          return;
        }
        if (
          e instanceof ErrorApi &&
          (e.tipo === "tiempo" || e.tipo === "red" || e.tipo === "respuesta")
        ) {
          marcarFotoIncierta(local);
          setResultado(
            `No se pudo confirmar la subida (${motivoSinConfirmar(e.tipo)}). La foto quedó en el teléfono: revisá "Subidas" en un momento o volvé a subirla desde la lista; no se duplica.`
          );
        } else {
          setResultado(
            `${e instanceof Error ? e.message : "No se pudo subir la foto."} La foto quedó guardada en el teléfono.`
          );
        }
      }
    } catch (e) {
      setResultado(e instanceof Error ? e.message : "No se pudo guardar la foto.");
    } finally {
      enviando.current = false;
      setGuardando(false);
    }
  }

  if (eventoId === null && jornadaId === null) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas p-6">
        <Text className="text-base text-body">
          No se indicó a qué registro pertenece la foto.
        </Text>
      </View>
    );
  }

  if (resultado && captura && !guardando) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {resultado}
        </Text>
        <Boton titulo="Volver a fotos" onPress={() => router.back()} />
      </View>
    );
  }

  if (captura) {
    return (
      <SafeAreaView
        className="flex-1 bg-canvas"
        edges={["bottom", "left", "right"]}
      >
        <ScrollView contentContainerClassName="gap-4 p-5">
          <Image
            source={{ uri: captura.uri }}
            className="h-64 w-full rounded-xl"
          />
          <CampoPunto
            titulo="Ubicación de la foto"
            latitud={latitud}
            longitud={longitud}
            onChange={(lat, lon) => {
              setLatitud(lat);
              setLongitud(lon);
            }}
            error={errorPunto ?? undefined}
          />
          <Boton
            titulo={guardando ? "Subiendo…" : "Guardar y subir"}
            disabled={guardando}
            onPress={() => void manejarGuardar()}
          />
          <Boton
            titulo="Descartar"
            secundario
            disabled={guardando}
            onPress={manejarDescartar}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!permiso?.granted) {
    return (
      <View className="flex-1 justify-center gap-4 bg-canvas p-6">
        <Text className="text-xl font-bold text-ink">
          Permiso de cámara
        </Text>
        <Text className="text-base text-body">
          SIGA usa la cámara para registrar la evidencia fotográfica.
        </Text>
        <Boton titulo="Permitir cámara" onPress={() => void pedirPermiso()} />
      </View>
    );
  }

  return (
    <View className="flex-1 gap-4 bg-canvas p-4">
      <View className="flex-1 overflow-hidden rounded-xl bg-black">
        <CameraView
          ref={camara}
          style={{ flex: 1 }}
          facing="back"
          onCameraReady={() => setLista(true)}
        />
      </View>
      {resultado ? (
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {resultado}
        </Text>
      ) : null}
      <Boton
        titulo={tomando ? "Tomando foto…" : "Tomar foto"}
        disabled={!lista || tomando}
        onPress={() => void manejarTomarFoto()}
      />
    </View>
  );
}
