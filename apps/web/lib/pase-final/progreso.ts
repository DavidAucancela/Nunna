import { useEffect, useState } from "react";

/**
 * Estado compartido del pase final, fuera de React: lo escribe la cámara en cada cuadro y lo
 * leen las figuras (dentro del canvas) y las capas de texto (fuera). Un módulo y no estado de
 * React para que cada cuadro no dispare renders.
 */

/** Hacia dónde va el scroll (0..1); lo escribe la página. */
let objetivo = 0;
export function escribirObjetivo(p: number) {
  objetivo = p < 0 ? 0 : p > 1 ? 1 : p;
}
export function leerObjetivo() {
  return objetivo;
}

/** Dónde está la cámara de verdad (ya suavizada): progreso y metros recorridos. */
export const camara = { p: 0, s: 0 };

/**
 * La vaca loca: dónde está en el mundo (x, z) y cuánto "corre" (0..1). La escribe su figura y la lee el
 * público, que se aparta de su camino.
 */
export const vaca = { x: 0, z: 0, fuerza: 0 };

type Oyente = () => void;
const oyentes = new Set<Oyente>();

export function escribirCamara(p: number, s: number) {
  if (p === camara.p && s === camara.s) return;
  camara.p = p;
  camara.s = s;
  for (const o of oyentes) o();
}

export function reiniciarCamara() {
  objetivo = 0;
  camara.p = 0;
  camara.s = 0;
  vaca.fuerza = 0;
}

/**
 * Valor derivado de la cámara para las capas HTML. Solo re-renderiza cuando `derivar` cambia
 * de resultado (compara con ===), no en cada cuadro.
 */
export function useDerivadoCamara<T>(derivar: (c: { p: number; s: number }) => T): T {
  const [valor, setValor] = useState(() => derivar(camara));
  useEffect(() => {
    const o = () => setValor(derivar(camara));
    oyentes.add(o);
    o();
    return () => {
      oyentes.delete(o);
    };
    // `derivar` debe ser estable (definida fuera del componente o con useCallback).
  }, [derivar]);
  return valor;
}

export function suscribirCamara(o: Oyente) {
  oyentes.add(o);
  return () => {
    oyentes.delete(o);
  };
}
