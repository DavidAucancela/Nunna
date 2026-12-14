/**
 * Calidad gráfica del pase final según el dispositivo: el pase dibuja cientos de recortes de público, así que en
 * un teléfono modesto se reduce (menos gente, menos resolución) para mantener la fluidez.
 */
export type Calidad = "alta" | "media" | "baja";

export interface PerfilCalidad {
  calidad: Calidad;
  /** Fracción del público que se dibuja (0..1). */
  publico: number;
  /** Gente asomada a los balcones. */
  balconeros: boolean;
  /** Gente que cruza la calle caminando. */
  cruzan: boolean;
  /** Tope de la densidad de píxeles del canvas. */
  dprMax: number;
  antialias: boolean;
}

export const PERFILES: Record<Calidad, PerfilCalidad> = {
  alta: { calidad: "alta", publico: 1, balconeros: true, cruzan: true, dprMax: 1.5, antialias: true },
  media: { calidad: "media", publico: 0.65, balconeros: true, cruzan: false, dprMax: 1.25, antialias: true },
  baja: { calidad: "baja", publico: 0.4, balconeros: false, cruzan: false, dprMax: 1, antialias: false },
};

export interface SenalesDispositivo {
  /** `navigator.deviceMemory` (GB, solo Chromium). */
  memoria?: number | undefined;
  /** `navigator.hardwareConcurrency`. */
  nucleos?: number | undefined;
  /** Pantalla táctil. */
  tactil: boolean;
  /** Ancho de la ventana en px. */
  ancho: number;
}

const esCalidad = (v: string | null | undefined): v is Calidad => v === "alta" || v === "media" || v === "baja";

/** Elige la calidad. `forzada` (`?calidad=baja`, solo desarrollo) manda sobre las señales. */
export function elegirCalidad(s: SenalesDispositivo, forzada?: string | null): Calidad {
  if (esCalidad(forzada)) return forzada;
  if ((s.memoria !== undefined && s.memoria <= 2) || (s.nucleos !== undefined && s.nucleos <= 4)) return "baja";
  if ((s.memoria !== undefined && s.memoria <= 4) || (s.nucleos !== undefined && s.nucleos <= 6)) return "media";
  // Un teléfono sin más datos (iOS no da la memoria): perfil medio.
  if (s.tactil && s.ancho < 700) return "media";
  return "alta";
}

/** Lee las señales del navegador (solo cliente) y devuelve el perfil. */
export function perfilDelDispositivo(search = window.location.search, env = process.env.NODE_ENV): PerfilCalidad {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const forzada = env === "production" ? null : new URLSearchParams(search).get("calidad");
  return PERFILES[
    elegirCalidad(
      {
        memoria: nav.deviceMemory,
        nucleos: nav.hardwareConcurrency,
        tactil: window.matchMedia("(pointer: coarse)").matches,
        ancho: window.innerWidth,
      },
      forzada
    )
  ];
}
