import { ComponentType, RefAttributes, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { WebView as WebViewBase, WebViewMessageEvent } from "react-native-webview";
import { Boton } from "./Boton";

type ControlMapa = { injectJavaScript: (codigo: string) => void };
type PropsWebView = {
  testID: string;
  originWhitelist: string[];
  source: { html: string; baseUrl: string };
  onMessage: (evento: WebViewMessageEvent) => void;
  onError: () => void;
  style: { flex: number };
};
const WebView = WebViewBase as unknown as ComponentType<
  PropsWebView & RefAttributes<ControlMapa>
>;

const CENTRO_INICIAL = { latitud: -34.4626, longitud: -57.8398 };

type Punto = { latitud: number; longitud: number };

function paginaMapa(centro: Punto, punto: Punto | null, elegible: boolean) {
  const zoom = punto ? 16 : 11;
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>html, body, #mapa { height: 100%; margin: 0; }</style>
</head>
<body>
<div id="mapa"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
function enviar(datos) { window.ReactNativeWebView.postMessage(JSON.stringify(datos)); }
var mapa = null;
var marcador = null;
function ponerPunto(lat, lon) {
  if (!mapa) return;
  if (marcador) { marcador.setLatLng([lat, lon]); }
  else {
    marcador = L.circleMarker([lat, lon], {
      radius: 9, color: "#163300", weight: 3, fillColor: "#9fe870", fillOpacity: 1
    }).addTo(mapa);
  }
  mapa.setView([lat, lon], Math.max(mapa.getZoom(), 16));
}
if (!window.L) {
  enviar({ tipo: "error" });
} else {
  mapa = L.map("mapa").setView([${centro.latitud}, ${centro.longitud}], ${zoom});
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: "&copy; OpenStreetMap"
  }).addTo(mapa);
  var punto = ${punto ? `[${punto.latitud}, ${punto.longitud}]` : "null"};
  if (punto) ponerPunto(punto[0], punto[1]);
  if (${elegible}) {
    mapa.on("click", function (e) {
      enviar({ tipo: "toque", latitud: e.latlng.lat, longitud: e.latlng.lng });
    });
  }
  mapa.on("moveend", function () {
    var c = mapa.getCenter();
    enviar({ tipo: "centro", latitud: c.lat, longitud: c.lng });
  });
  enviar({ tipo: "listo" });
}
</script>
</body>
</html>`;
}

function leerMensaje(datos: string): { tipo: string; punto: Punto | null } | null {
  try {
    const mensaje = JSON.parse(datos) as { tipo?: unknown; latitud?: unknown; longitud?: unknown };
    if (typeof mensaje.tipo !== "string") return null;
    const { latitud, longitud } = mensaje;
    const valido =
      typeof latitud === "number" && typeof longitud === "number" &&
      Math.abs(latitud) <= 90 && Math.abs(longitud) <= 180;
    return { tipo: mensaje.tipo, punto: valido ? { latitud, longitud } : null };
  } catch {
    return null;
  }
}

type Props = {
  latitud: number | null;
  longitud: number | null;
  onElegir?: (latitud: number, longitud: number) => void;
  alto?: number;
};

export function MapaPunto({ latitud, longitud, onElegir, alto = 220 }: Props) {
  const web = useRef<ControlMapa>(null);
  const hayPunto = latitud !== null && longitud !== null;

  const [pagina] = useState(() =>
    paginaMapa(
      hayPunto ? { latitud, longitud } : CENTRO_INICIAL,
      hayPunto ? { latitud, longitud } : null,
      onElegir !== undefined
    )
  );
  const [listo, setListo] = useState(false);
  const [sinMapa, setSinMapa] = useState(false);

  const ultimoCentro = useRef<Punto>(hayPunto ? { latitud, longitud } : CENTRO_INICIAL);

  useEffect(() => {
    if (listo && latitud !== null && longitud !== null) {
      web.current?.injectJavaScript(`ponerPunto(${latitud}, ${longitud}); true;`);
    }
  }, [listo, latitud, longitud]);

  function manejarMensaje(evento: WebViewMessageEvent) {
    const mensaje = leerMensaje(evento.nativeEvent.data);
    if (!mensaje) return;

    if (mensaje.tipo === "listo") setListo(true);
    if (mensaje.tipo === "error") setSinMapa(true);
    if (mensaje.tipo === "centro" && mensaje.punto) ultimoCentro.current = mensaje.punto;
    if (mensaje.tipo === "toque" && mensaje.punto && onElegir) {
      onElegir(mensaje.punto.latitud, mensaje.punto.longitud);
    }
  }

  function manejarMarcarCentro() {
    if (!onElegir) return;
    onElegir(ultimoCentro.current.latitud, ultimoCentro.current.longitud);
  }

  if (sinMapa) {
    return (
      <View className="rounded-2xl border border-hairline bg-mint p-4">
        <Text className="text-base text-ink">
          No se pudo cargar el mapa (sin conexión).
          {onElegir ? " Usá el GPS o escribí la latitud y la longitud." : ""}
        </Text>
      </View>
    );
  }

  return (
    <View className="gap-2">
      <View className="overflow-hidden rounded-xl" style={{ height: alto }}>
        <WebView
          ref={web}
          testID="mapa-punto"
          originWhitelist={["*"]}
          source={{ html: pagina, baseUrl: "https://siga.local/" }}
          onMessage={manejarMensaje}
          onError={() => setSinMapa(true)}
          style={{ flex: 1 }}
        />

        {}
        {onElegir ? (
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center"
          >
            <Text className="text-3xl font-bold text-on-primary">+</Text>
          </View>
        ) : null}
      </View>

      {onElegir ? (
        <Boton
          titulo="Marcar el centro del mapa"
          secundario
          onPress={manejarMarcarCentro}
        />
      ) : null}
    </View>
  );
}
