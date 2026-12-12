import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { CrearEvento, TipoEvento } from "../types/evento";
import { crearClaveCliente } from "../utils/clave";
import { aIsoConOffset, fechaYHoraActual, leerCoordenada } from "../utils/formato";
import { Boton } from "./Boton";
import { CampoFormulario } from "./CampoFormulario";
import { CampoPunto } from "./CampoPunto";
import { Opcion } from "./Opcion";

type Props = {
  campaniaId: number;
  tipos: TipoEvento[];
  onGuardar: (datos: CrearEvento) => Promise<void>;
};

type Errores = Record<string, string>;

export const CATEGORIAS_EVENTO: Record<TipoEvento["categoria"], string> = {
  Maleza: "Maleza",
  Plaga: "Plaga",
  Enfermedad: "Enfermedad",
  Climatico: "Climático",
  Otro: "Otro",
};

export function FormularioEvento({ campaniaId, tipos, onGuardar }: Props) {
  const [fechaInicial, horaInicial] = fechaYHoraActual();
  const [claveCliente] = useState(crearClaveCliente);

  const [tipoId, setTipoId] = useState<number | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [fecha, setFecha] = useState(fechaInicial);
  const [hora, setHora] = useState(horaInicial);
  const [latitud, setLatitud] = useState("");
  const [longitud, setLongitud] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);

  const enviando = useRef(false);

  function manejarPunto(nuevaLatitud: string, nuevaLongitud: string) {
    setLatitud(nuevaLatitud);
    setLongitud(nuevaLongitud);
  }

  function armarDatos(): CrearEvento | null {
    const nuevos: Errores = {};

    if (tipoId === null) {
      nuevos.tipo = "Elegí el tipo de evento.";
    }
    if (descripcion.trim() === "") {
      nuevos.descripcion = "Describí lo observado.";
    }

    const fechaHora = aIsoConOffset(fecha, hora);
    if (!fechaHora) {
      nuevos.fecha = "Ingresá fecha dd/mm/aaaa y hora hh:mm válidas.";
    }

    const lat = leerCoordenada(latitud, 90);
    const lon = leerCoordenada(longitud, 180);
    if (lat === undefined || lon === undefined) {
      nuevos.punto =
        "Ingresá latitud (-90 a 90) y longitud (-180 a 180) con hasta 6 decimales.";
    }

    setErrores(nuevos);
    if (
      Object.keys(nuevos).length > 0 ||
      tipoId === null ||
      !fechaHora ||
      lat === undefined ||
      lon === undefined
    ) {
      return null;
    }

    return {
      campaniaId,
      claveCliente,
      tipoEventoId: tipoId,
      fechaHoraOcurrencia: fechaHora,
      latitud: lat,
      longitud: lon,
      descripcion: descripcion.trim(),
    };
  }

  async function manejarGuardar() {
    if (enviando.current) return;

    const datos = armarDatos();
    if (!datos) return;

    enviando.current = true;
    setGuardando(true);
    try {
      await onGuardar(datos);
    } finally {
      enviando.current = false;
      setGuardando(false);
    }
  }

  return (
    <View className="gap-5">
      <View className="gap-3">
        <Text className="text-base font-semibold text-ink">
          Tipo de evento
        </Text>
        {tipos.length === 0 ? (
          <Text className="text-base text-muted">
            No hay tipos de evento activos.
          </Text>
        ) : (
          tipos.map((tipo) => (
            <Opcion
              key={tipo.id}
              titulo={tipo.nombre}
              detalle={CATEGORIAS_EVENTO[tipo.categoria] ?? tipo.categoria}
              seleccionada={tipoId === tipo.id}
              onPress={() => setTipoId(tipo.id)}
            />
          ))
        )}
        {errores.tipo ? (
          <Text accessibilityRole="alert" className="text-sm text-red-800">
            {errores.tipo}
          </Text>
        ) : null}
      </View>

      <CampoFormulario
        etiqueta="Descripción"
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
        textAlignVertical="top"
        error={errores.descripcion}
      />

      <View className="gap-3">
        <CampoFormulario
          etiqueta="Fecha"
          value={fecha}
          onChangeText={setFecha}
          placeholder="dd/mm/aaaa"
          keyboardType="numbers-and-punctuation"
        />
        <CampoFormulario
          etiqueta="Hora"
          value={hora}
          onChangeText={setHora}
          placeholder="hh:mm"
          keyboardType="numbers-and-punctuation"
          error={errores.fecha}
        />
      </View>

      <CampoPunto
        latitud={latitud}
        longitud={longitud}
        onChange={manejarPunto}
        error={errores.punto}
      />

      {}
      <Text className="text-sm text-muted">
        Las fotos se agregan después de guardar, desde el detalle del evento.
      </Text>

      <Boton
        titulo={guardando ? "Guardando…" : "Guardar evento"}
        disabled={guardando}
        onPress={() => void manejarGuardar()}
      />
    </View>
  );
}
