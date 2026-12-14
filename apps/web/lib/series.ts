// ─────────────────────────────────────────────────────────────────────────────
// Series de la colección.
//
// En la web es UNA sola colección (decisión del autor, 2026-12-11: no se muestra "Serie I/II"). `serie` solo
// dice a qué tarjeta impresa pertenece cada personaje: cada tarjeta tiene su propio reverso de 6 círculos: la Serie I es la tarjeta V2 ya
// impresa (los 6 primeros personajes, sin campo `serie`) y la Serie II es la tarjeta nueva (Mama Negra,
// Curiquingue, Sacha Runa, Rey Moro, Capitán y Ángel de la Estrella — los 12 están publicados desde 2026-12-12,
// con material temporal). La colección completa son las dos series (12) y es lo que abre el pase final. Decisión del autor, 2026-12-11 — ver docs/PLAN-MAMA-NEGRA-SACHA-CURIQUINGUE.md §0.
// ─────────────────────────────────────────────────────────────────────────────

/** Círculos del reverso de cada tarjeta. */
export const TAMANO_SERIE = 6;
/** Series que existen (cada una con su tarjeta). */
export const SERIES = [1, 2] as const;
/** Personajes de la colección completa (la meta del pase final), publicados o por llegar. */
export const TOTAL_COLECCION = SERIES.length * TAMANO_SERIE;

/** Con cuántos imanes guardados se abre el pase final (sale con los que tengas; con los 12, completo). */
export const MIN_PASE_FINAL = 3;

/** Serie de una tarjeta; sin el campo es la 1 (la V2 ya impresa no lo lleva). */
export function serieDe(tarjeta?: { serie?: number | undefined } | null): number {
  return tarjeta?.serie ?? 1;
}

/** Un personaje que ya tiene lugar en su serie pero todavía no tiene ficha (se muestra como "próximamente"). */
export interface PersonajeProximo {
  /** Identificador provisional: NO es un slug (no hay ficha ni QR hasta que se publique). */
  id: string;
  nombre: string;
  serie: number;
  /** Lugar que ocupa en el reverso de su serie. */
  orden: number;
}

/**
 * Los que tienen lugar en su serie pero todavía no tienen ficha. Hoy no queda ninguno (los 12 están publicados);
 * el mecanismo sigue por si la colección crece: se agrega `{ id, nombre, serie, orden }` aquí y, al publicar la
 * ficha, se borra y su entrada en `personajes.json` ocupa el mismo `orden` (así el reverso de la tarjeta no cambia).
 */
export const PROXIMOS: readonly PersonajeProximo[] = [];

export function proximosDeSerie(serie: number): PersonajeProximo[] {
  return PROXIMOS.filter((p) => p.serie === serie).sort((a, b) => a.orden - b.orden);
}

interface ConTarjeta {
  tarjeta?: { serie?: number | undefined; orden: number } | null | undefined;
}

/** Orden de la tarjeta: primero por serie, luego por lugar en su reverso (sin tarjeta, al final). */
export function porSerieYOrden<T extends ConTarjeta>(a: T, b: T): number {
  return (
    serieDe(a.tarjeta) - serieDe(b.tarjeta) ||
    (a.tarjeta?.orden ?? 99) - (b.tarjeta?.orden ?? 99)
  );
}

export interface GrupoSerie<T> {
  serie: number;
  personajes: T[];
  proximos: PersonajeProximo[];
}

/** Agrupa por serie (en orden), con los publicados ordenados como en su reverso y los que faltan aparte. */
export function agruparPorSerie<T extends ConTarjeta>(items: T[]): GrupoSerie<T>[] {
  return SERIES.map((serie) => ({
    serie,
    personajes: items.filter((p) => serieDe(p.tarjeta) === serie).sort(porSerieYOrden),
    proximos: proximosDeSerie(serie),
  })).filter((g) => g.personajes.length + g.proximos.length > 0);
}
