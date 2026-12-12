import { router } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../../components/Boton";
import { Opcion } from "../../components/Opcion";
import { useAuth } from "../../context/AuthContext";
import { useCampo } from "../../context/CampoContext";
import { ErrorApi } from "../../services/api";
import {
  obtenerCampanias,
  obtenerCultivos,
  obtenerEstablecimientos,
  obtenerPotreros,
} from "../../services/contextoApi";
import {
  Campania,
  Cultivo,
  Establecimiento,
  Potrero,
} from "../../types/contexto";
import { formatearFecha } from "../../utils/formato";

function esCancelacion(error: unknown) {
  return error instanceof ErrorApi && error.tipo === "cancelacion";
}

function mensajeDeError(error: unknown, cerrarSesion: () => Promise<void>) {
  if (error instanceof ErrorApi && error.status === 401) {
    void cerrarSesion();
  }
  return error instanceof Error ? error.message : "No se pudieron cargar los datos.";
}

type SeccionProps = {
  titulo: string;
  cargando: boolean;
  error: string | null;
  vacio: boolean;
  textoVacio: string;
  children: ReactNode;
};

function Seccion({
  titulo,
  cargando,
  error,
  vacio,
  textoVacio,
  children,
}: SeccionProps) {
  return (
    <View className="gap-3">
      <Text className="text-lg font-bold text-ink">{titulo}</Text>

      {cargando ? (
        <View className="flex-row items-center gap-3">
          <ActivityIndicator color="#163300" />
          <Text className="text-base text-muted">Cargando…</Text>
        </View>
      ) : error ? (
        <Text accessibilityRole="alert" className="text-base text-red-800">
          {error}
        </Text>
      ) : vacio ? (
        <Text className="text-base text-muted">{textoVacio}</Text>
      ) : (
        children
      )}
    </View>
  );
}

export default function SeleccionScreen() {
  const { token, empresaActual, cerrarSesion } = useAuth();
  const {
    establecimiento,
    potrero,
    campania,
    elegirEstablecimiento,
    elegirPotrero,
    elegirCampania,
  } = useCampo();

  const empresaId = empresaActual?.empresaId ?? null;
  const establecimientoId = establecimiento?.id ?? null;
  const potreroId = potrero?.id ?? null;

  const [establecimientos, setEstablecimientos] = useState<Establecimiento[]>([]);
  const [potreros, setPotreros] = useState<Potrero[]>([]);
  const [campanias, setCampanias] = useState<Campania[]>([]);
  const [cultivos, setCultivos] = useState<Cultivo[]>([]);

  const [cargandoEstablecimientos, setCargandoEstablecimientos] = useState(false);
  const [cargandoPotreros, setCargandoPotreros] = useState(false);
  const [cargandoCampanias, setCargandoCampanias] = useState(false);

  const [errorEstablecimientos, setErrorEstablecimientos] = useState<string | null>(null);
  const [errorPotreros, setErrorPotreros] = useState<string | null>(null);
  const [errorCampanias, setErrorCampanias] = useState<string | null>(null);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      setEstablecimientos([]);
      setErrorEstablecimientos(null);
      if (!token || !empresaId) return;

      setCargandoEstablecimientos(true);
      try {
        const [lista, catalogo] = await Promise.all([
          obtenerEstablecimientos(token, empresaId, controlador.signal),
          obtenerCultivos(token, controlador.signal),
        ]);
        setEstablecimientos(lista);
        setCultivos(catalogo);
      } catch (error) {
        if (esCancelacion(error)) return;
        setErrorEstablecimientos(mensajeDeError(error, cerrarSesion));
      } finally {
        if (!controlador.signal.aborted) setCargandoEstablecimientos(false);
      }
    }

    void cargar();
    return () => controlador.abort();
  }, [token, empresaId, cerrarSesion]);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      setPotreros([]);
      setErrorPotreros(null);
      if (!token || !establecimientoId) return;

      setCargandoPotreros(true);
      try {
        const lista = await obtenerPotreros(
          token,
          establecimientoId,
          controlador.signal
        );
        setPotreros(lista);
      } catch (error) {
        if (esCancelacion(error)) return;
        setErrorPotreros(mensajeDeError(error, cerrarSesion));
      } finally {
        if (!controlador.signal.aborted) setCargandoPotreros(false);
      }
    }

    void cargar();
    return () => controlador.abort();
  }, [token, establecimientoId, cerrarSesion]);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      setCampanias([]);
      setErrorCampanias(null);
      if (!token || !empresaId || !potreroId) return;

      setCargandoCampanias(true);
      try {
        const lista = await obtenerCampanias(
          token,
          empresaId,
          potreroId,
          controlador.signal
        );
        setCampanias(lista);
      } catch (error) {
        if (esCancelacion(error)) return;
        setErrorCampanias(mensajeDeError(error, cerrarSesion));
      } finally {
        if (!controlador.signal.aborted) setCargandoCampanias(false);
      }
    }

    void cargar();
    return () => controlador.abort();
  }, [token, empresaId, potreroId, cerrarSesion]);

  function describirCampania(item: Campania) {
    const nombres = item.cultivos
      .filter((cultivo) => cultivo.activo)
      .map(
        (cultivo) =>
          cultivos.find((c) => c.id === cultivo.cultivoId)?.nombre ??
          `Cultivo ${cultivo.cultivoId}`
      );

    const partes = [`Desde ${formatearFecha(item.fechaInicio)}`];
    if (nombres.length > 0) partes.push(nombres.join(", "));
    partes.push(item.fechaFin ? `Finalizada el ${formatearFecha(item.fechaFin)}` : "Abierta");

    return partes.join(" · ");
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView contentContainerClassName="gap-4 p-5">
        <Text className="text-base text-muted">
          Empresa: {empresaActual?.nombre}
        </Text>

        <Seccion
          titulo="1. Establecimiento"
          cargando={cargandoEstablecimientos}
          error={errorEstablecimientos}
          vacio={establecimientos.length === 0}
          textoVacio="La empresa no tiene establecimientos activos."
        >
          {establecimientos.map((item) => (
            <Opcion
              key={item.id}
              titulo={item.nombre}
              detalle={`${item.superficieHa} ha`}
              seleccionada={establecimiento?.id === item.id}
              onPress={() => elegirEstablecimiento(item)}
            />
          ))}
        </Seccion>

        {establecimiento ? (
          <Seccion
            titulo="2. Potrero"
            cargando={cargandoPotreros}
            error={errorPotreros}
            vacio={potreros.length === 0}
            textoVacio="El establecimiento no tiene potreros activos."
          >
            {potreros.map((item) => (
              <Opcion
                key={item.id}
                titulo={item.nombre}
                detalle={`${item.superficieHa} ha`}
                seleccionada={potrero?.id === item.id}
                onPress={() => elegirPotrero(item)}
              />
            ))}
          </Seccion>
        ) : null}

        {potrero ? (
          <Seccion
            titulo="3. Campaña"
            cargando={cargandoCampanias}
            error={errorCampanias}
            vacio={campanias.length === 0}
            textoVacio="El potrero no tiene campañas registradas."
          >
            {campanias.map((item) => (
              <Opcion
                key={item.id}
                titulo={`Campaña ${item.id}`}
                detalle={describirCampania(item)}
                seleccionada={campania?.id === item.id}
                onPress={() => elegirCampania(item)}
              />
            ))}
          </Seccion>
        ) : null}

        <Boton
          titulo="Listo"
          disabled={!campania}
          onPress={() => router.back()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
