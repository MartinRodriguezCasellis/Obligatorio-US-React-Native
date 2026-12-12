import { Directory, File, Paths } from "expo-file-system";
import { FotoLocal } from "../types/fotografia";
import { crearClaveCliente } from "../utils/clave";

export const TAMANIO_MAXIMO_BYTES = 10 * 1024 * 1024;

const carpeta = new Directory(Paths.document, "siga-fotos");

function asegurarCarpeta() {
  if (!carpeta.exists) {
    carpeta.create({ idempotent: true, intermediates: true });
  }
}

function archivoDatos(idLocal: string) {
  return new File(carpeta, `${idLocal}.json`);
}

export function guardarFotoLocal(
  uriTemporal: string,
  datos: Omit<FotoLocal, "idLocal" | "uri" | "estado" | "claveCliente">
): FotoLocal {
  asegurarCarpeta();

  const temporal = new File(uriTemporal);
  if (temporal.size !== null && temporal.size > TAMANIO_MAXIMO_BYTES) {
    throw new Error("La foto supera los 10 MB que admite la API.");
  }

  const claveCliente = crearClaveCliente();
  const idLocal = `foto-${claveCliente}`;
  const imagen = new File(carpeta, `${idLocal}.jpg`);
  temporal.copySync(imagen);

  const foto: FotoLocal = {
    ...datos,
    idLocal,
    claveCliente,
    uri: imagen.uri,
    estado: "pendiente",
  };
  const archivo = archivoDatos(idLocal);
  archivo.create({ overwrite: true });
  archivo.writeSync(JSON.stringify(foto));
  return foto;
}

export function listarFotosLocales(): FotoLocal[] {
  if (!carpeta.exists) return [];

  return (
    carpeta
      .list()
      .filter((item): item is File => item instanceof File)
      .filter((item) => item.name.endsWith(".json"))
      .map((item) => {
        try {
          return JSON.parse(item.textSync()) as FotoLocal;
        } catch {
          return null;
        }
      })
      .filter((foto): foto is FotoLocal => foto !== null)
      .filter((foto) => new File(foto.uri).exists)
      .map((foto) => {
        if (foto.claveCliente) return foto;
        const conClave: FotoLocal = { ...foto, claveCliente: crearClaveCliente() };
        archivoDatos(foto.idLocal).writeSync(JSON.stringify(conClave));
        return conClave;
      })
  );
}

export function marcarFotoIncierta(foto: FotoLocal): FotoLocal {
  const actualizada: FotoLocal = { ...foto, estado: "incierta" };
  archivoDatos(foto.idLocal).writeSync(JSON.stringify(actualizada));
  return actualizada;
}

export function borrarFotoLocal(foto: FotoLocal) {
  const imagen = new File(foto.uri);
  if (imagen.exists) imagen.delete();
  const datos = archivoDatos(foto.idLocal);
  if (datos.exists) datos.delete();
}
