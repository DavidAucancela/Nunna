// ─────────────────────────────────────────────────────────────────────────────
// Series de la colección.
//
// En la web es UNA sola colección (decisión del autor, 2026-12-11: no se muestra "Serie I/II"). `serie` solo
// dice a qué tarjeta impresa pertenece cada personaje: cada tarjeta tiene su propio reverso de 6 círculos: la Serie I es la tarjeta V2 ya
// impresa (los 6 primeros personajes, sin campo `serie`) y la Serie II es la tarjeta nueva (Sacha Runa, Curiquingue,
// Mama Negra, Rey Moro, Capitán y Ángel de la Estrella). Desde 2026-12-14 los tres últimos están como "próximamente"
// (`PROXIMOS`): su ficha completa quedó apartada en `lib/data/personajes-pendientes.json` hasta tener su arte de la tarjeta.
// **Desde 2026-12-16 la colección son los 9 imanes físicos que existen** (decisión del autor): Rey Moro, Capitán y
// Ángel de la Estrella solo son ideas, así que no cuentan en el total, ni salen como "Pronto", ni bloquean el
// premio. Sus fichas siguen apartadas en `lib/data/personajes-pendientes.json`. La tarjeta impresa de la Serie II
// conserva sus 6 círculos: los 3 sin personaje salen vacíos ("?") solo en su reverso (`HUECOS_TARJETA`).
// Quien guarda los 9 es Guardián del pase. Si un día se publican más, se suman a `TOTAL_COLECCION`.
// ─────────────────────────────────────────────────────────────────────────────

/** Círculos del reverso de cada tarjeta. */
export const TAMANO_SERIE = 6;
/** Series que existen (cada una con su tarjeta). */
export const SERIES = [1, 2] as const;
/** Personajes de la colección completa (la meta del pase final): los imanes que existen hoy. */
export const TOTAL_COLECCION = 9;

/** Con cuántos imanes guardados se abre el pase final (sale con los que tengas; con todos, completo). */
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
 * Los que tienen lugar en su serie pero todavía no se publican: se ven como "próximamente" donde la colección los
 * necesita (`/personajes`, `/mis-personajes`, el reverso de la tarjeta) y no existen en ningún otro sitio (sin ficha,
 * sin QR público, sin cross-sell, sin pase final). Hoy no hay ninguno (ver arriba). Para agregar uno: `{ id, nombre, serie, orden }` aquí.
 *
 * Para PUBLICAR uno de los apartados: mover su entrada de `lib/data/personajes-pendientes.json` a `personajes.json`
 * (mismo `orden`, así el reverso de la tarjeta no cambia), borrarlo de esta lista, mover su QR de
 * `recursos/qr-imprenta/` solo si hace falta (el QR de imprenta NO va en `public/`) y volver a poner su
 * `personajeSlug` en los waypoints del recorrido que lo nombran (hoy "Ángel" y "Rey Moro" de Latacunga son texto propio).
 */
export const PROXIMOS: readonly PersonajeProximo[] = [];

/** Lugares de la tarjeta impresa de la Serie II que aún no tienen personaje: solo se dibujan vacíos en su reverso. */
export const HUECOS_TARJETA: readonly { serie: number; orden: number }[] = [
  { serie: 2, orden: 4 },
  { serie: 2, orden: 5 },
  { serie: 2, orden: 6 },
];

export function huecosDeSerie(serie: number): { serie: number; orden: number }[] {
  return HUECOS_TARJETA.filter((h) => h.serie === serie).sort((a, b) => a.orden - b.orden);
}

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
