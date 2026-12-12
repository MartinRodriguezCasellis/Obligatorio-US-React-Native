import { useState } from "react";
import { Text, View } from "react-native";
import {
  obtenerUbicacionActual,
  PRECISION_MAXIMA_METROS,
} from "../device/ubicacion";
import { leerCoordenada } from "../utils/formato";
import { Boton } from "./Boton";
import { CampoFormulario } from "./CampoFormulario";
import { MapaPunto } from "./MapaPunto";

type Props = {
  latitud: string;
  longitud: string;
  onChange: (latitud: string, longitud: string) => void;
  error?: string;
  titulo?: string;
};

export function CampoPunto({
  latitud,
  longitud,
  onChange,
  error,
  titulo = "Ubicación del evento",
}: Props) {
  const [buscando, setBuscando] = useState(false);
  const [precision, setPrecision] = useState<number | null>(null);
  const [errorGps, setErrorGps] = useState<string | null>(null);

  const lat = leerCoordenada(latitud, 90) ?? null;
  const lon = leerCoordenada(longitud, 180) ?? null;

  function manejarElegirEnMapa(nuevaLatitud: number, nuevaLongitud: number) {
    setPrecision(null);
    setErrorGps(null);
    onChange(nuevaLatitud.toFixed(6), nuevaLongitud.toFixed(6));
  }

  function manejarEscribir(nuevaLatitud: string, nuevaLongitud: string) {
    setPrecision(null);
    onChange(nuevaLatitud, nuevaLongitud);
  }

  async function manejarUsarGps() {
    setBuscando(true);
    setErrorGps(null);

    try {
      const lectura = await obtenerUbicacionActual();
      setPrecision(lectura.precision);
      onChange(lectura.latitud.toFixed(6), lectura.longitud.toFixed(6));
    } catch (e) {
      setErrorGps(
        e instanceof Error ? e.message : "No fue posible obtener la ubicación."
      );
    } finally {
      setBuscando(false);
    }
  }

  const precisionMala =
    precision !== null && precision > PRECISION_MAXIMA_METROS;

  return (
    <View className="gap-3">
      <Text className="text-base font-semibold text-ink">
        {titulo}
      </Text>

      <MapaPunto latitud={lat} longitud={lon} onElegir={manejarElegirEnMapa} />

      <Text className="text-sm text-muted">
        Tocá el mapa para marcar el punto, o movelo hasta la cruz y usá
        «Marcar el centro del mapa». También podés usar el GPS o escribir las
        coordenadas.
      </Text>

      <Boton
        titulo={buscando ? "Obteniendo ubicación…" : "Usar mi ubicación actual"}
        secundario
        disabled={buscando}
        onPress={() => void manejarUsarGps()}
      />

      {errorGps ? (
        <Text accessibilityRole="alert" className="text-sm text-red-800">
          {errorGps}
        </Text>
      ) : null}

      {precision !== null ? (
        <Text
          className={`text-sm ${
            precisionMala ? "font-bold text-red-800" : "text-green-800"
          }`}
        >
          {precisionMala
            ? `Precisión ±${Math.round(precision)} m: es peor que ±${PRECISION_MAXIMA_METROS} m. Podés volver a intentar o marcar el punto en el mapa.`
            : `Precisión ±${Math.round(precision)} m`}
        </Text>
      ) : null}

      <CampoFormulario
        etiqueta="Latitud"
        value={latitud}
        onChangeText={(texto) => manejarEscribir(texto, longitud)}
        placeholder="-34.462600"
        keyboardType="numbers-and-punctuation"
      />
      <CampoFormulario
        etiqueta="Longitud"
        value={longitud}
        onChangeText={(texto) => manejarEscribir(latitud, texto)}
        placeholder="-57.839800"
        keyboardType="numbers-and-punctuation"
        error={error}
      />
    </View>
  );
}
