/**
 * El pase final — guion del desfile y línea de tiempo del scroll.
 *
 * Funciones puras (sin three.js ni React): qué desfila, dónde está cada parada sobre la calle
 * (`s`, en metros desde el arranque) y dónde está la cámara para cada punto del scroll. La
 * escena 3D y las capas HTML leen todo de aquí, así lo que se ve y lo que se cuenta coinciden.
 */

/** Cómo entra cada figura al encuadre. Son recortes de papel: se levantan, giran, cruzan o caen. */
export type EntradaActor = "brota" | "gira" | "cruza" | "cae";

export const ELEMENTOS_PASE = ["chamiza", "banda", "prioste", "castillo", "vaca-loca"] as const;
export type ElementoPaseId = (typeof ELEMENTOS_PASE)[number];

export interface PersonajeDesfile {
  slug: string;
  /** Nombre de la ficha ("Aya Uma"). */
  nombre: string;
  /** Nombre impreso en la tarjeta ("Diablo Huma"). */
  nombreTarjeta: string;
  /** Recorte con fondo transparente (imán o figura del hero). */
  imagen: string;
  /** Color de la placa de su tarjeta. */
  color: string;
  leyenda: string | null;
}

interface ActorBase {
  /** Metros desde el arranque de la calle. */
  s: number;
  /** Lado de la calle donde aparece: 1 derecha, -1 izquierda. */
  lado: 1 | -1;
  entrada: EntradaActor;
  /**
   * Modelo 3D (`.glb`) que reemplazará al recorte de papel cuando exista. Mientras falte, la
   * escena dibuja el recorte: la degradación es por pieza, no hace falta tener todos.
   */
  modelo?: string;
}

export type ActorDesfile =
  | (ActorBase & { tipo: "personaje"; id: string; personaje: PersonajeDesfile })
  | (ActorBase & { tipo: "elemento"; id: ElementoPaseId });

/** Metros entre una parada y la siguiente. */
export const TRAMO = 18;
/** Dónde está la primera parada. */
export const PRIMERA_PARADA = 16;
/** La plaza queda a esta distancia después de la última parada. */
export const HASTA_PLAZA = 26;
/** La cámara se detiene a estos metros de cada figura para mirarla. */
export const DISTANCIA_PARADA = 5.4;
/** El castillo mide 7,5 m: la cámara lo mira desde más lejos para verlo entero. */
const DISTANCIA_PROPIA: Partial<Record<string, number>> = { castillo: 12 };

/** A cuántos metros de la figura se detiene la cámara. */
export function distanciaParada(actor: ActorDesfile): number {
  return DISTANCIA_PROPIA[actor.id] ?? DISTANCIA_PARADA;
}

/** Cuánto avanza la cámara mientras está "detenida" en una parada (para que nunca quede quieta del todo). */
export const AVANCE_EN_PARADA = 0.7;
/** Metros antes de la parada en que la cámara empieza a frenar. */
export const FRENADA = 9;

/** Fracción del scroll para la apertura (cámara quieta, título) y para la plaza final. */
export const P_APERTURA = 0.05;
export const P_FINAL = 0.12;

const ENTRADAS_PERSONAJE: EntradaActor[] = ["brota", "gira", "cruza", "cae", "gira", "brota"];
const ENTRADA_ELEMENTO: Record<ElementoPaseId, EntradaActor> = {
  chamiza: "brota",
  banda: "cruza",
  prioste: "gira",
  castillo: "brota",
  "vaca-loca": "cruza",
};

/**
 * Orden del desfile: abren la chamiza y la banda; los personajes salen de a dos, separados por
 * el prioste y el castillo; cierra la vaca loca. El guion se adapta al número de personajes (la
 * colección completa son 12): los dos elementos intermedios se reparten a lo largo del desfile
 * —con 6 personajes van tras la 1.ª y la 2.ª tanda, igual que siempre— y, con muy pocos, el
 * que no cabe se omite.
 */
export function armarDesfile(personajes: PersonajeDesfile[]): ActorDesfile[] {
  type Paso = { tipo: "elemento"; id: ElementoPaseId } | { tipo: "personaje"; personaje: PersonajeDesfile };
  const pasos: Paso[] = [
    { tipo: "elemento", id: "chamiza" },
    { tipo: "elemento", id: "banda" },
  ];
  const intermedios: ElementoPaseId[] = ["prioste", "castillo"];
  const tandas = Math.ceil(personajes.length / 2);
  // Antes de qué tanda (1…tandas-1) entra cada elemento intermedio.
  const antesDe = new Map<number, ElementoPaseId>();
  intermedios.forEach((el, k) => {
    const t = Math.ceil(((k + 1) * tandas) / (intermedios.length + 1));
    if (t >= 1 && t < tandas && !antesDe.has(t)) antesDe.set(t, el);
  });
  for (let t = 0; t < tandas; t++) {
    const el = antesDe.get(t);
    if (el) pasos.push({ tipo: "elemento", id: el });
    for (const p of personajes.slice(t * 2, t * 2 + 2)) pasos.push({ tipo: "personaje", personaje: p });
  }
  pasos.push({ tipo: "elemento", id: "vaca-loca" });

  let nPersonaje = 0;
  return pasos.map((paso, i) => {
    const base = { s: PRIMERA_PARADA + i * TRAMO, lado: (i % 2 === 0 ? 1 : -1) as 1 | -1 };
    if (paso.tipo === "elemento") {
      return { ...base, tipo: "elemento", id: paso.id, entrada: ENTRADA_ELEMENTO[paso.id] };
    }
    const entrada = ENTRADAS_PERSONAJE[nPersonaje++ % ENTRADAS_PERSONAJE.length] ?? "brota";
    return { ...base, tipo: "personaje", id: paso.personaje.slug, personaje: paso.personaje, entrada };
  });
}

/** Dónde queda la plaza (fin de la calle). */
export function sPlaza(actores: ActorDesfile[]): number {
  const ultimo = actores[actores.length - 1];
  return (ultimo ? ultimo.s : PRIMERA_PARADA) + HASTA_PLAZA;
}

export interface Nudo {
  /** Progreso del scroll (0..1). */
  p: number;
  /** Posición de la cámara sobre la calle (m). */
  s: number;
}

/**
 * Puntos de paso de la cámara. Cada parada recibe la misma porción de scroll: una parte para
 * caminar hasta ella y otra (más larga) casi detenida delante de la figura. Así un scroll
 * parejo da un recorrido con ritmo: avanza, se frena, mira, sigue.
 */
export function lineaDeTiempo(actores: ActorDesfile[]): Nudo[] {
  const nudos: Nudo[] = [
    { p: 0, s: 0 },
    { p: P_APERTURA, s: 0 },
  ];
  const porParada = actores.length ? (1 - P_APERTURA - P_FINAL) / actores.length : 0;
  actores.forEach((a, i) => {
    const p0 = P_APERTURA + i * porParada;
    const d = distanciaParada(a);
    // Camina, empieza a frenar, llega, casi se queda quieta mirando y vuelve a arrancar poco a poco.
    nudos.push({ p: p0 + porParada * 0.2, s: a.s - d - FRENADA });
    nudos.push({ p: p0 + porParada * 0.36, s: a.s - d - FRENADA * 0.25 });
    nudos.push({ p: p0 + porParada * 0.52, s: a.s - d });
    nudos.push({ p: p0 + porParada * 0.92, s: a.s - d + AVANCE_EN_PARADA });
  });
  const plaza = sPlaza(actores);
  nudos.push({ p: 1 - P_FINAL * 0.4, s: plaza });
  nudos.push({ p: 1, s: plaza + 1 });
  return nudos;
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function suave(u: number): number {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
}

/**
 * Pendientes de una interpolación cúbica monótona (Fritsch–Carlson): la cámara pasa por los
 * nudos sin detenerse en seco en cada uno (la versión anterior frenaba a cero en cada nudo y
 * daba tirones) y sin retroceder nunca.
 */
function pendientes(nudos: Nudo[]): number[] {
  const n = nudos.length;
  const sec: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = nudos[i]!;
    const b = nudos[i + 1]!;
    const h = b.p - a.p;
    sec.push(h > 0 ? (b.s - a.s) / h : 0);
  }
  const m: number[] = nudos.map((_, i) => {
    if (i === 0) return sec[0] ?? 0;
    if (i === n - 1) return sec[n - 2] ?? 0;
    const izq = sec[i - 1]!;
    const der = sec[i]!;
    // Media armónica: al llegar a un tramo lento la cámara ya va despacio (con la media aritmética
    // llegaba a la parada a toda velocidad y frenaba de golpe).
    return izq * der <= 0 ? 0 : (2 * izq * der) / (izq + der);
  });
  for (let i = 0; i < n - 1; i++) {
    const d = sec[i]!;
    if (d === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const alfa = m[i]! / d;
    const beta = m[i + 1]! / d;
    const r = alfa * alfa + beta * beta;
    if (r > 9) {
      const tau = 3 / Math.sqrt(r);
      m[i] = tau * alfa * d;
      m[i + 1] = tau * beta * d;
    }
  }
  return m;
}

const cachePendientes = new WeakMap<Nudo[], number[]>();

/** Posición de la cámara (m) para un progreso de scroll: curva suave y monótona por los nudos. */
export function sEnProgreso(nudos: Nudo[], p: number): number {
  const primero = nudos[0];
  const ultimo = nudos[nudos.length - 1];
  if (!primero || !ultimo) return 0;
  if (p <= primero.p) return primero.s;
  if (p >= ultimo.p) return ultimo.s;
  let m = cachePendientes.get(nudos);
  if (!m) {
    m = pendientes(nudos);
    cachePendientes.set(nudos, m);
  }
  for (let i = 0; i < nudos.length - 1; i++) {
    const a = nudos[i]!;
    const b = nudos[i + 1]!;
    if (p > b.p) continue;
    const h = b.p - a.p;
    if (h <= 0) return b.s;
    const t = (p - a.p) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * a.s +
      (t3 - 2 * t2 + t) * h * m[i]! +
      (-2 * t3 + 3 * t2) * b.s +
      (t3 - t2) * h * m[i + 1]!
    );
  }
  return ultimo.s;
}

/** Progreso de scroll en el que la cámara llega a mirar la parada `i`. */
export function progresoDeParada(nudos: Nudo[], i: number): number {
  return nudos[4 + i * 4]?.p ?? 0;
}

/**
 * Dónde se asienta el scroll: el medio de cada parada y el final (la plaza). Con
 * `usePasosAnclados`, un gesto de scroll avanza como máximo una parada (un scroll rápido ya no
 * se salta figuras). El inicio no lleva ancla: el primer gesto lleva directo a la primera figura.
 */
export function anclasDelPase(nudos: Nudo[], paradas: number): number[] {
  const anclas: number[] = [];
  for (let i = 0; i < paradas; i++) {
    const llega = nudos[4 + i * 4];
    const sigue = nudos[5 + i * 4];
    if (llega && sigue) anclas.push((llega.p + sigue.p) / 2);
  }
  anclas.push(1);
  return anclas;
}

// Distancias (m) de la figura por delante de la cámara que gobiernan su animación.
export const D_APARECE = 34;
export const D_ENTERA = 20;
const D_SALE_AL_CENTRO = 20;
const D_EN_EL_CENTRO = 11;
const D_VUELVE_A_LA_ACERA = 3.4;
const D_EN_LA_ACERA = 0.9;

/** 0 → aún no aparece; 1 → ya está de pie y entera. Reversible: depende solo de la distancia. */
export function aparicion(d: number): number {
  return clamp01((D_APARECE - d) / (D_APARECE - D_ENTERA));
}

/**
 * Cuánto protagonismo tiene la figura (0..1): sale al centro de la calle y baila mientras la
 * cámara está delante de ella; vuelve a su acera cuando la cámara pasa, para no atravesarla.
 */
export function protagonismo(d: number): number {
  if (d >= D_SALE_AL_CENTRO || d <= D_EN_LA_ACERA) return 0;
  if (d > D_EN_EL_CENTRO) return suave((D_SALE_AL_CENTRO - d) / (D_SALE_AL_CENTRO - D_EN_EL_CENTRO));
  if (d >= D_VUELVE_A_LA_ACERA) return 1;
  return suave((d - D_EN_LA_ACERA) / (D_VUELVE_A_LA_ACERA - D_EN_LA_ACERA));
}

/** Distancia al centro de la calle de una figura en la acera y cuando sale a bailar (m). */
export const LATERAL_ACERA = 3.6;
export const LATERAL_CENTRO = 1.1;

/**
 * Elementos que no caminan: la chamiza arde en medio de la calle y el castillo se levanta en la
 * acera. La cámara pasa a su lado.
 */
const LATERAL_FIJO: Partial<Record<string, number>> = { chamiza: 2.2, castillo: 5 };

/** A cuántos metros del centro de la calle está la figura, según su distancia a la cámara. */
export function lateralFigura(actor: ActorDesfile, d: number): number {
  const fijo = actor.tipo === "elemento" ? LATERAL_FIJO[actor.id] : undefined;
  if (fijo !== undefined) return fijo;
  return LATERAL_ACERA - (LATERAL_ACERA - LATERAL_CENTRO) * protagonismo(d);
}

/**
 * Opacidad (0..1) de la tarjeta de una figura según la distancia `d` a la que está de la cámara:
 * aparece poco a poco cuando la cámara llega a su parada (la figura ya está entera, a su
 * distancia) y se va apagando de a poco cuando la cámara retoma el camino.
 */
export function opacidadTarjeta(d: number, dParada: number): number {
  const entra = suave((dParada + 3 - d) / 2.5);
  const sale = suave((d - (dParada - 3.2)) / 2);
  return Math.min(entra, sale);
}

/** La figura cuya tarjeta se ve para la cámara en `sCam` y con cuánta opacidad. */
export function tarjetaActiva(actores: ActorDesfile[], sCam: number): { indice: number; opacidad: number } {
  let indice = -1;
  let opacidad = 0;
  actores.forEach((a, i) => {
    const o = opacidadTarjeta(a.s - sCam, distanciaParada(a));
    if (o > opacidad) {
      opacidad = o;
      indice = i;
    }
  });
  return { indice, opacidad };
}

/** La parada con más protagonismo para la cámara en `sCam` (o -1 si ninguna está al frente). */
export function paradaActiva(actores: ActorDesfile[], sCam: number): { indice: number; fuerza: number } {
  let indice = -1;
  let fuerza = 0;
  actores.forEach((a, i) => {
    const f = protagonismo(a.s - sCam);
    if (f > fuerza) {
      fuerza = f;
      indice = i;
    }
  });
  return { indice, fuerza };
}
