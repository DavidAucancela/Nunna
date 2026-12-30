/**
 * Lógica pura de `SeccionesMovil` (components/ui): una lista plana de pasos repartida entre
 * secciones (una sección puede traer varios, p. ej. los capítulos de la historia) y la lectura
 * de los gestos de la rueda, que con la inercia de un trackpad llegan como decenas de eventos.
 */

export interface Ubicacion {
  seccion: number;
  /** Paso dentro de la sección (0 si solo tiene uno). */
  paso: number;
}

export function totalPasos(pasos: number[]): number {
  return pasos.reduce((a, b) => a + b, 0);
}

export function ubicarPaso(pasos: number[], indice: number): Ubicacion {
  let resto = Math.max(0, Math.min(totalPasos(pasos) - 1, indice));
  for (let s = 0; s < pasos.length; s++) {
    const n = pasos[s]!;
    if (resto < n) return { seccion: s, paso: resto };
    resto -= n;
  }
  return { seccion: 0, paso: 0 };
}

/** Pausa entre eventos de rueda que marca un gesto nuevo (ms). */
const PAUSA_MS = 200;
/** Recorrido acumulado para que la rueda cuente como gesto (px). */
const MIN_RUEDA = 10;

/**
 * "Un gesto = un paso" para la rueda: devuelve 1 / −1 una sola vez por gesto y 0 en el resto
 * (inercia incluida). Un empujón nuevo encima de la inercia también cuenta como gesto.
 */
export function crearLectorRueda() {
  let ultima = Number.NEGATIVE_INFINITY;
  let previo = 0;
  let acumulado = 0;
  let usado = false;
  // Pico del gesto y lo más bajo que llegó después: solo tras apagarse a la mitad puede haber otro empujón.
  let pico = 0;
  let valle = 0;
  const seguir = (fuerza: number) => {
    if (fuerza > pico) pico = valle = fuerza;
    else valle = Math.min(valle, fuerza);
  };
  return {
    leer(delta: number, ahora: number): -1 | 0 | 1 {
      const pausa = ahora - ultima > PAUSA_MS;
      const giro = Math.sign(delta) !== Math.sign(previo) && previo !== 0;
      const fuerza = Math.abs(delta);
      const empujon = usado && valle < pico / 2 && fuerza > valle * 2 && fuerza > 15;
      if (pausa || giro || empujon) {
        acumulado = 0;
        usado = false;
        pico = valle = 0;
      }
      seguir(fuerza);
      ultima = ahora;
      previo = delta;
      acumulado += delta;
      if (usado || Math.abs(acumulado) < MIN_RUEDA) return 0;
      usado = true;
      return acumulado > 0 ? 1 : -1;
    },
    /** El gesto se gastó desplazando el contenido de la sección: su inercia no cambia de sección. */
    gastar(delta: number, ahora: number) {
      ultima = ahora;
      previo = delta;
      seguir(Math.abs(delta));
      usado = true;
    },
  };
}
