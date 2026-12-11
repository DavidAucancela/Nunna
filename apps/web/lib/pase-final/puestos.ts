/** Dónde van los puestos callejeros (canelazo, borrachitos…): se reparten a lo largo de la calle. */
export interface PuestoPos {
  s: number;
  lado: 1 | -1;
  /** Índice del tipo de puesto (módulo el número de tipos). */
  tipo: number;
}

/** Separación entre puestos (m). */
const CADA = 8;

export function puestosDe(plaza: number): PuestoPos[] {
  const lista: PuestoPos[] = [];
  let k = 0;
  for (let s = 12; s < plaza - 14; s += CADA + ((k * 7) % 5)) {
    lista.push({ s, lado: k % 2 ? 1 : -1, tipo: k });
    k++;
  }
  return lista;
}

/** ¿Hay un puesto cerca de este punto de la acera? (para que el público no se le meta encima). */
export function hayPuesto(puestos: readonly PuestoPos[], s: number, lado: 1 | -1, margen = 1.8): boolean {
  return puestos.some((p) => p.lado === lado && Math.abs(p.s - s) < margen);
}
