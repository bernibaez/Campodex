import Constants from "expo-constants";

/** Datos que se muestran en Configuración → Acerca de. Completa los que falten. */
export const appInfo = {
  name: "CampoDex",
  version: Constants.expoConfig?.version ?? "1.0.0",
  developer: "Equipo CampoDex",
  /** Correo donde los usuarios pueden escribir (soporte y privacidad). Pendiente de definir. */
  contactEmail: "",
  country: "República Dominicana",
  credits: [
    "Datos de zonas, distritos e iglesias tomados de las webs oficiales de ACD, ADOSE, ADN y Nordeste (consultadas en noviembre de 2026).",
    "Iconos: Lucide (licencia ISC).",
    "Base de datos y autenticación: Supabase.",
    "Construida con Expo y React Native (licencia MIT).",
  ],
};
