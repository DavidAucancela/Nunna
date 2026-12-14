import { describe, expect, it } from "vitest";
import { getPersonaje, getPersonajes } from "./personajes.service";

describe("getPersonajes", () => {
  it("devuelve un PersonajeListItem por cada entrada de personajes.json", async () => {
    const personajes = await getPersonajes({});
    expect(personajes.length).toBeGreaterThan(0);
    for (const p of personajes) {
      expect(p.slug).toBeTruthy();
      expect(p.nombre).toBeTruthy();
    }
  });

  it("withImage filtra a los que tienen imagenPortada", async () => {
    const todos = await getPersonajes({});
    const conImagen = await getPersonajes({ withImage: true });
    expect(conImagen.length).toBeLessThanOrEqual(todos.length);
    expect(conImagen.every((p) => !!p.imagenPortada)).toBe(true);
  });

  it("respeta limit/offset", async () => {
    const pagina = await getPersonajes({ limit: 1, offset: 0 });
    expect(pagina).toHaveLength(1);
  });
});

describe("getPersonaje", () => {
  it("construye multimedia con imagenPortada como primer elemento", async () => {
    const personaje = await getPersonaje("aya-uma");
    expect(personaje).not.toBeNull();
    expect(personaje?.multimedia[0]?.id).toBe("aya-uma-portada");
  });

  it("devuelve null para un slug inexistente", async () => {
    const personaje = await getPersonaje("no-existe");
    expect(personaje).toBeNull();
  });

  it("solo mapea experiencia/hotspots cuando el flag está activo", async () => {
    const personaje = await getPersonaje("aya-uma");
    expect(personaje?.experiencia).toBe(true);
    expect(personaje?.hotspots?.length).toBeGreaterThan(0);
  });
});

describe("tarjeta impresa", () => {
  it("cada personaje trae el arte de su tarjeta, con archivos en public/ y orden único", async () => {
    const { existsSync } = await import("node:fs");
    const personajes = await getPersonajes({});
    const lugares = new Set<string>();
    for (const p of personajes) {
      expect(p.tarjeta, p.slug).toBeDefined();
      expect(existsSync(`public${p.tarjeta!.ilustracion}`), p.tarjeta!.ilustracion).toBe(true);
      expect(existsSync(`public${p.tarjeta!.icono}`), p.tarjeta!.icono).toBe(true);
      lugares.add(`${p.tarjeta!.serie ?? 1}-${p.tarjeta!.orden}`);
    }
    // El reverso de cada serie ordena sus círculos: dos personajes en el mismo lugar se pisarían.
    expect(lugares.size).toBe(personajes.length);
  });

  it("cada serie cabe en su tarjeta de 6 círculos, con los próximos en los lugares que quedan libres", async () => {
    const { SERIES, TAMANO_SERIE, PROXIMOS } = await import("@/lib/series");
    const personajes = await getPersonajes({});
    for (const serie of SERIES) {
      const publicados = personajes.filter((p) => (p.tarjeta?.serie ?? 1) === serie).map((p) => p.tarjeta!.orden);
      const proximos = PROXIMOS.filter((x) => x.serie === serie).map((x) => x.orden);
      const lugares = [...publicados, ...proximos];
      expect(new Set(lugares).size, `serie ${serie}: lugares repetidos`).toBe(lugares.length);
      expect(lugares.every((o) => o >= 1 && o <= TAMANO_SERIE), `serie ${serie}: orden fuera de 1–${TAMANO_SERIE}`).toBe(true);
      expect(lugares.length, `serie ${serie}`).toBeLessThanOrEqual(TAMANO_SERIE);
    }
    // La colección completa tiene todos sus lugares ocupados, publicados o por llegar.
    const { TOTAL_COLECCION } = await import("@/lib/series");
    expect(personajes.length + PROXIMOS.length, "lugares ocupados de la colección").toBe(TOTAL_COLECCION);
    // Un "próximo" no puede ser también un personaje publicado (se borra de PROXIMOS al publicarlo).
    for (const x of PROXIMOS) expect(personajes.some((p) => p.slug === x.id), x.id).toBe(false);
  });
});
