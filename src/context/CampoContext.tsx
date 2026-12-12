import {
  createContext,
  PropsWithChildren,
  useContext,
  useState,
} from "react";
import { Campania, Establecimiento, Potrero } from "../types/contexto";
import { useAuth } from "./AuthContext";

type CampoContextType = {
  establecimiento: Establecimiento | null;
  potrero: Potrero | null;
  campania: Campania | null;
  elegirEstablecimiento: (establecimiento: Establecimiento) => void;
  elegirPotrero: (potrero: Potrero) => void;
  elegirCampania: (campania: Campania) => void;
  limpiarContexto: () => void;
};

const CampoContext = createContext<CampoContextType | null>(null);

export function CampoProvider({ children }: PropsWithChildren) {
  const { empresaActual, autenticada } = useAuth();

  const [establecimiento, setEstablecimiento] =
    useState<Establecimiento | null>(null);
  const [potrero, setPotrero] = useState<Potrero | null>(null);
  const [campania, setCampania] = useState<Campania | null>(null);

  function limpiarContexto() {
    setEstablecimiento(null);
    setPotrero(null);
    setCampania(null);
  }

  const ambito = `${autenticada}-${empresaActual?.empresaId ?? null}`;
  const [ambitoAnterior, setAmbitoAnterior] = useState(ambito);

  if (ambito !== ambitoAnterior) {
    setAmbitoAnterior(ambito);
    limpiarContexto();
  }

  function elegirEstablecimiento(nuevo: Establecimiento) {
    setEstablecimiento(nuevo);
    setPotrero(null);
    setCampania(null);
  }

  function elegirPotrero(nuevo: Potrero) {
    setPotrero(nuevo);
    setCampania(null);
  }

  function elegirCampania(nueva: Campania) {
    setCampania(nueva);
  }

  return (
    <CampoContext.Provider
      value={{
        establecimiento,
        potrero,
        campania,
        elegirEstablecimiento,
        elegirPotrero,
        elegirCampania,
        limpiarContexto,
      }}
    >
      {children}
    </CampoContext.Provider>
  );
}

export function useCampo() {
  const contexto = useContext(CampoContext);

  if (!contexto) {
    throw new Error("useCampo debe usarse dentro de CampoProvider.");
  }

  return contexto;
}
