import { useRef, useState } from "react";
import { Text, View } from "react-native";
import { CrearEjecucion, EjecutorDisponible } from "../types/ejecucion";
import { Insumo, Maquinaria } from "../types/recursos";
import { crearClaveCliente } from "../utils/clave";
import { aIsoConOffset, fechaYHoraActual, leerDecimal } from "../utils/formato";
import { Boton } from "./Boton";
import { CampoFormulario } from "./CampoFormulario";
import { Opcion } from "./Opcion";

type Props = {
  tareaId: number;
  tieneContratista: boolean;
  ejecutores: EjecutorDisponible[];
  insumos: Insumo[];
  maquinarias: Maquinaria[];
  onGuardar: (datos: CrearEjecucion) => Promise<void>;
};

type Errores = Record<string, string>;

export function FormularioEjecucion({
  tareaId,
  tieneContratista,
  ejecutores,
  insumos,
  maquinarias,
  onGuardar,
}: Props) {
  const [fechaInicial, horaInicial] = fechaYHoraActual();
  const [claveCliente] = useState(crearClaveCliente);

  const [fecha, setFecha] = useState(fechaInicial);
  const [hora, setHora] = useState(horaInicial);
  const [ejecutorId, setEjecutorId] = useState<number | null>(null);
  const [superficie, setSuperficie] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [cantidades, setCantidades] = useState<Record<number, string>>({});
  const [maquinariaIds, setMaquinariaIds] = useState<number[]>([]);
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);

  const enviando = useRef(false);

  function manejarCantidad(insumoId: number, texto: string) {
    setCantidades((actual) => ({ ...actual, [insumoId]: texto }));
  }

  function manejarMaquinaria(id: number) {
    setMaquinariaIds((actual) =>
      actual.includes(id)
        ? actual.filter((item) => item !== id)
        : [...actual, id]
    );
  }

  function armarDatos(): CrearEjecucion | null {
    const nuevos: Errores = {};

    const fechaHora = aIsoConOffset(fecha, hora);
    if (!fechaHora) {
      nuevos.fecha = "Ingresá fecha dd/mm/aaaa y hora hh:mm válidas.";
    }

    const superficieHa = leerDecimal(superficie, 4);
    if (superficieHa === undefined) {
      nuevos.superficie = "Ingresá hectáreas mayores a 0, con hasta 4 decimales.";
    }

    const insumosUtilizados: CrearEjecucion["insumosUtilizados"] = [];
    for (const insumo of insumos) {
      const cantidad = leerDecimal(cantidades[insumo.id] ?? "", 3);
      if (cantidad === undefined) {
        nuevos[`insumo-${insumo.id}`] =
          "Ingresá una cantidad mayor a 0, con hasta 3 decimales.";
      } else if (cantidad !== null) {
        insumosUtilizados.push({ insumoId: insumo.id, cantidad });
      }
    }

    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0 || !fechaHora) return null;

    return {
      tareaId,
      claveCliente,
      fechaHoraRealizacion: fechaHora,
      realizadaPorId: tieneContratista ? null : ejecutorId,
      superficieTrabajadaHa: superficieHa ?? null,
      observaciones: observaciones.trim() === "" ? null : observaciones.trim(),
      insumosUtilizados,
      maquinariaUtilizadaIds: maquinariaIds,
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

      <View className="gap-3">
        <Text className="text-base font-semibold text-ink">
          Quién la realizó
        </Text>
        {tieneContratista ? (
          <Text className="text-base text-muted">
            Trabajo del contratista de la tarea.
          </Text>
        ) : (
          <>
            <Opcion
              titulo="Sin indicar"
              seleccionada={ejecutorId === null}
              onPress={() => setEjecutorId(null)}
            />
            {ejecutores.map((ejecutor) => (
              <Opcion
                key={ejecutor.usuarioId}
                titulo={ejecutor.nombreCompleto}
                seleccionada={ejecutorId === ejecutor.usuarioId}
                onPress={() => setEjecutorId(ejecutor.usuarioId)}
              />
            ))}
          </>
        )}
      </View>

      <CampoFormulario
        etiqueta="Superficie trabajada (ha, opcional)"
        value={superficie}
        onChangeText={setSuperficie}
        keyboardType="decimal-pad"
        error={errores.superficie}
      />

      <CampoFormulario
        etiqueta="Observaciones (opcional)"
        value={observaciones}
        onChangeText={setObservaciones}
        multiline
        textAlignVertical="top"
      />

      <View className="gap-3">
        <Text className="text-base font-semibold text-ink">
          Insumos usados (opcional)
        </Text>
        {insumos.length === 0 ? (
          <Text className="text-base text-muted">
            La empresa no tiene insumos activos.
          </Text>
        ) : (
          insumos.map((insumo) => (
            <CampoFormulario
              key={insumo.id}
              etiqueta={`${insumo.nombre} (${insumo.unidadMedida})`}
              value={cantidades[insumo.id] ?? ""}
              onChangeText={(texto) => manejarCantidad(insumo.id, texto)}
              placeholder="Sin usar"
              keyboardType="decimal-pad"
              error={errores[`insumo-${insumo.id}`]}
            />
          ))
        )}
      </View>

      <View className="gap-3">
        <Text className="text-base font-semibold text-ink">
          Maquinaria usada (opcional)
        </Text>
        {maquinarias.length === 0 ? (
          <Text className="text-base text-muted">
            La empresa no tiene maquinaria activa.
          </Text>
        ) : (
          maquinarias.map((maquinaria) => (
            <Opcion
              key={maquinaria.id}
              titulo={maquinaria.nombre}
              detalle={maquinaria.identificacion ?? undefined}
              seleccionada={maquinariaIds.includes(maquinaria.id)}
              onPress={() => manejarMaquinaria(maquinaria.id)}
            />
          ))
        )}
      </View>

      <Boton
        titulo={guardando ? "Guardando…" : "Guardar jornada"}
        disabled={guardando}
        onPress={() => void manejarGuardar()}
      />
    </View>
  );
}
