import type { CertificadoLogro, CertificadoPersonaje } from "./components/CertificadoColeccion";
import type { PersonajeLite } from "./types";

/** Datos de un personaje para dibujarlo en un certificado: imán recortado, color de su placa y nombre impreso. */
export function paraCertificado(p: PersonajeLite): CertificadoPersonaje {
  return {
    nombre: p.tarjeta?.nombre ?? p.nombre,
    imagenPortada: p.imagenPortada,
    imagenIman: p.imagenIman ?? null,
    color: p.tarjeta?.color ?? null,
  };
}

/** La fecha de un logro es la del último personaje que lo completó (null si falta alguna). */
export function ultimaFecha(lista: PersonajeLite[], fechas: Map<string, Date>): Date | null {
  const ts = lista.map((p) => fechas.get(p.slug)?.getTime()).filter((x): x is number => x !== undefined);
  return ts.length === lista.length && ts.length > 0 ? new Date(Math.max(...ts)) : null;
}

export function porOrdenDeTarjeta(personajes: PersonajeLite[]): PersonajeLite[] {
  return [...personajes].sort((a, b) => (a.tarjeta?.orden ?? 99) - (b.tarjeta?.orden ?? 99));
}

/** Certificado "Guardián del pase" (colección completa). Los textos vienen traducidos. */
export function certificadoGuardian(
  personajes: PersonajeLite[],
  fechas: Map<string, Date>,
  textos: { titulo: string; descripcion: string }
): CertificadoLogro {
  return {
    tipo: "coleccion",
    ...textos,
    personajes: porOrdenDeTarjeta(personajes).map(paraCertificado),
    fecha: ultimaFecha(personajes, fechas),
  };
}
