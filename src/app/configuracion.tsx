import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "../components/Boton";
import { CampoFormulario } from "../components/CampoFormulario";
import { Tarjeta } from "../components/Tarjeta";
import { Titulo } from "../components/Titulo";
import { useAuth } from "../context/AuthContext";
import {
  guardarUrlApi,
  obtenerUrlApi,
  probarConexion,
  restablecerUrlApi,
  urlPorDefecto,
} from "../utils/configuracion";

function urlActual() {
  try {
    return obtenerUrlApi();
  } catch {
    return "";
  }
}

export default function ConfiguracionScreen() {
  const { autenticada, cerrarSesion } = useAuth();

  const [direccion, setDireccion] = useState(urlActual);
  const [probando, setProbando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [correcto, setCorrecto] = useState(false);

  const porDefecto = urlPorDefecto();

  async function manejarProbar() {
    setProbando(true);
    setMensaje(null);
    const resultado = await probarConexion(direccion);
    setCorrecto(resultado.correcta);
    setMensaje(resultado.mensaje);
    setProbando(false);
  }

  async function aplicarCambio(anterior: string, nueva: string | null) {
    if (autenticada && nueva !== anterior) {
      await cerrarSesion();
      router.replace("/login");
      return;
    }
    router.back();
  }

  async function manejarGuardar() {
    const anterior = urlActual();
    try {
      const nueva = await guardarUrlApi(direccion);
      setDireccion(nueva);
      await aplicarCambio(anterior, nueva);
    } catch (error) {
      setCorrecto(false);
      setMensaje((error as Error).message);
    }
  }

  async function manejarRestablecer() {
    const anterior = urlActual();
    await restablecerUrlApi();
    setDireccion(porDefecto ?? "");
    await aplicarCambio(anterior, porDefecto);
  }

  return (
    <SafeAreaView
      className="flex-1 bg-canvas"
      edges={["bottom", "left", "right"]}
    >
      <ScrollView
        contentContainerClassName="gap-4 p-5"
        keyboardShouldPersistTaps="handled"
      >
        <Titulo
          etiqueta="SIGA"
          titulo="Servidor de la API"
          descripcion="Escribí la IP de la PC donde corre la API y el puerto, por ejemplo 192.168.1.22:5121, o una dirección https."
        />

        <Tarjeta titulo="Dirección">
          <CampoFormulario
            etiqueta="Dirección del servidor"
            value={direccion}
            onChangeText={(texto) => {
              setDireccion(texto);
              setMensaje(null);
            }}
            placeholder="192.168.1.22:5121"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          {mensaje ? (
            <Text
              accessibilityRole="alert"
              className={`text-base ${correcto ? "text-green-800" : "text-red-800"}`}
            >
              {mensaje}
            </Text>
          ) : null}
          <Boton
            titulo={probando ? "Probando…" : "Probar conexión"}
            secundario
            disabled={probando}
            onPress={() => void manejarProbar()}
          />
          <Boton titulo="Guardar" onPress={() => void manejarGuardar()} />
        </Tarjeta>

        <Tarjeta
          titulo="Valor por defecto"
          subtitulo={porDefecto ?? "Esta versión no trae una dirección por defecto."}
        >
          <Boton
            titulo="Restablecer"
            secundario
            onPress={() => void manejarRestablecer()}
          />
        </Tarjeta>

        {autenticada ? (
          <Text className="text-sm text-muted">
            Si cambiás de servidor se cierra la sesión y hay que ingresar de nuevo.
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
