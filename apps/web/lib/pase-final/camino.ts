/**
 * La calle del pase final: una calle genérica que avanza hacia -Z con una ondulación suave
 * (no es una ruta real — el pase final es "un pase", no uno en particular). Todo se coloca con
 * `s`, los metros recorridos desde el arranque. Funciones puras, sin objetos de three.js.
 */

const AMPLITUD = 3.2;
const LONGITUD_ONDA = 55;

/** Centro de la calle en `s` → [x, z] (el suelo es y = 0). */
export function centro(s: number): [number, number] {
  return [AMPLITUD * Math.sin(s / LONGITUD_ONDA), -s];
}

/** Vector unitario hacia la derecha de quien camina la calle en `s` → [x, z]. */
export function derecha(s: number): [number, number] {
  const pendiente = (AMPLITUD / LONGITUD_ONDA) * Math.cos(s / LONGITUD_ONDA); // dx/ds
  const n = Math.hypot(1, pendiente);
  return [1 / n, pendiente / n];
}

/** Punto a `lateral` metros del centro (positivo = derecha) → [x, z]. */
export function aLado(s: number, lateral: number): [number, number] {
  const [cx, cz] = centro(s);
  const [dx, dz] = derecha(s);
  return [cx + dx * lateral, cz + dz * lateral];
}

/**
 * Giro en Y para que un plano (normal +Z) mire hacia el centro de la calle desde el lado
 * `lado` (1 derecha, -1 izquierda).
 */
export function giroHaciaLaCalle(s: number, lado: 1 | -1): number {
  const [dx, dz] = derecha(s);
  return Math.atan2(-dx * lado, -dz * lado);
}

/** Giro en Y para que un plano en (x, z) mire hacia el punto (hx, hz). */
export function giroHacia(x: number, z: number, hx: number, hz: number): number {
  return Math.atan2(hx - x, hz - z);
}
