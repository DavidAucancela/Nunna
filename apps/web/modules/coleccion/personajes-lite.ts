import { getPersonajes } from "@/lib/data";
import type { PersonajeLite } from "./types";

/** Los personajes publicados, reducidos a lo que usa la colección (servidor). */
export async function getPersonajesLite(): Promise<PersonajeLite[]> {
  const personajes = await getPersonajes({});
  return personajes.map((p) => ({
    slug: p.slug,
    nombre: p.nombre,
    nombreKichwa: p.nombreKichwa ?? null,
    origen: p.origen ?? null,
    imagenPortada: p.imagenPortada ?? null,
    imagenBanner: p.imagenBanner ?? null,
    imagenGrupo: p.imagenGrupo ?? null,
    imagenIman: p.imagenIman ?? null,
    leyenda: p.leyenda ?? null,
    tarjeta: p.tarjeta ?? null,
  }));
}
