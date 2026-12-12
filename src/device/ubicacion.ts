import * as Location from "expo-location";

export const PRECISION_MAXIMA_METROS = 50;

const ESPERA_MAXIMA_MS = 15000;

export type LecturaGps = {
  latitud: number;
  longitud: number;
  precision: number | null;
};

export async function obtenerUbicacionActual(): Promise<LecturaGps> {
  let permiso = await Location.getForegroundPermissionsAsync();
  if (!permiso.granted) {
    permiso = await Location.requestForegroundPermissionsAsync();
  }
  if (!permiso.granted) {
    throw new Error(
      permiso.canAskAgain
        ? "Necesitás aceptar el permiso de ubicación. También podés tocar el mapa o escribir el punto."
        : "El permiso de ubicación fue denegado. Habilitalo en Ajustes o marcá el punto a mano."
    );
  }

  if (!(await Location.hasServicesEnabledAsync())) {
    throw new Error(
      "Activá la ubicación del teléfono o marcá el punto en el mapa."
    );
  }

  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const vencida = new Promise<never>((_, rechazar) => {
    temporizador = setTimeout(
      () =>
        rechazar(
          new Error("El GPS no respondió a tiempo. Volvé a intentar o marcá el punto en el mapa.")
        ),
      ESPERA_MAXIMA_MS
    );
  });

  try {
    const posicion = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      vencida,
    ]);
    return {
      latitud: posicion.coords.latitude,
      longitud: posicion.coords.longitude,
      precision: posicion.coords.accuracy ?? null,
    };
  } finally {
    clearTimeout(temporizador);
  }
}
