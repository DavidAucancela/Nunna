/**
 * Amortiguado crítico (el "SmoothDamp" clásico): lleva un valor hacia su objetivo sin rebotes,
 * arrancando y frenando con suavidad, con velocidad máxima opcional. La velocidad vive en
 * `estado.v` entre cuadros. Es lo que evita los tirones de la cámara cuando el objetivo salta
 * (un scroll rápido, un "Ir a la plaza").
 */
export interface Velocidad {
  v: number;
}

export function amortiguar(
  actual: number,
  objetivo: number,
  estado: Velocidad,
  tiempo: number,
  dt: number,
  velMax = Number.POSITIVE_INFINITY
): number {
  if (dt <= 0) return actual;
  const t = Math.max(0.0001, tiempo);
  const omega = 2 / t;
  const x = omega * dt;
  const decae = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const destino = objetivo;
  const maxCambio = velMax * t;
  const cambio = Math.max(-maxCambio, Math.min(maxCambio, actual - objetivo));
  const objetivoAcotado = actual - cambio;
  const temp = (estado.v + omega * cambio) * dt;
  estado.v = (estado.v - omega * temp) * decae;
  let salida = objetivoAcotado + (cambio + temp) * decae;
  // No pasarse del destino.
  if (destino - actual > 0 === salida > destino) {
    salida = destino;
    estado.v = 0;
  }
  return salida;
}

/** Diferencia de ángulos en (-π, π]. */
export function difAngulo(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** `amortiguar` para ángulos: gira por el camino corto. */
export function amortiguarAngulo(actual: number, objetivo: number, estado: Velocidad, tiempo: number, dt: number): number {
  return amortiguar(actual, actual + difAngulo(actual, objetivo), estado, tiempo, dt);
}
