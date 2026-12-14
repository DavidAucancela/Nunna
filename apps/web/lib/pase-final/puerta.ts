import { MIN_PASE_FINAL, PROXIMOS } from "@/lib/series";

export interface EstadoPuerta {
  /** Hay imanes suficientes para entrar al pase. */
  abierta: boolean;
  /** Tiene guardados todos los personajes publicados (y no queda ninguno por llegar). */
  completa: boolean;
  /** Imanes que faltan para abrir el pase (0 si ya está abierto). */
  faltanParaAbrir: number;
  /** Tamaño de la colección: publicados más los que llegan pronto. */
  total: number;
}

/**
 * Puerta del pase final. Se abre con `MIN_PASE_FINAL` imanes y sale con los guardados. La colección está
 * "completa" cuando tienes todos los publicados (decisión del autor, 2026-12-14): así el premio no depende de
 * que la Serie II esté lista; cuando haya "próximos" por llegar, la colección crece y deja de estar completa.
 */
export function estadoPuerta(guardados: number, publicados: number, proximos: number = PROXIMOS.length): EstadoPuerta {
  const total = publicados + proximos;
  return {
    abierta: guardados >= MIN_PASE_FINAL,
    completa: publicados > 0 && proximos === 0 && guardados >= publicados,
    faltanParaAbrir: Math.max(0, MIN_PASE_FINAL - guardados),
    total,
  };
}

/**
 * Solo en desarrollo: `?imanes=N` simula tener N imanes guardados para probar el pase sin una cuenta real.
 * En producción siempre devuelve null.
 */
export function imanesSimulados(search: string, env: string | undefined = process.env.NODE_ENV): number | null {
  if (env === "production") return null;
  const v = new URLSearchParams(search).get("imanes");
  if (v === null || !/^\d{1,2}$/.test(v)) return null;
  return Number(v);
}
