import { describe, expect, it } from "vitest";
import {
  P_APERTURA,
  anclasDelPase,
  aparicion,
  armarDesfile,
  distanciaParada,
  lineaDeTiempo,
  paradaActiva,
  progresoDeParada,
  protagonismo,
  sEnProgreso,
  sPlaza,
  type PersonajeDesfile,
} from "./escena";
import { aLado, centro, derecha, giroHaciaLaCalle } from "./camino";

const personaje = (slug: string): PersonajeDesfile => ({
  slug,
  nombre: slug,
  nombreTarjeta: slug,
  imagen: `/personajes/${slug}.webp`,
  color: "#000000",
  leyenda: null,
});
const seis = ["a", "b", "c", "d", "e", "f"].map(personaje);

describe("armarDesfile", () => {
  it("con 6 personajes: chamiza, banda, pares separados por prioste y castillo, cierra la vaca loca", () => {
    const ids = armarDesfile(seis).map((a) => a.id);
    expect(ids).toEqual(["chamiza", "banda", "a", "b", "prioste", "c", "d", "castillo", "e", "f", "vaca-loca"]);
  });

  it("los 6 personajes desfilan, una sola vez cada uno", () => {
    const slugs = armarDesfile(seis).flatMap((a) => (a.tipo === "personaje" ? [a.personaje.slug] : []));
    expect(slugs).toEqual(["a", "b", "c", "d", "e", "f"]);
  });

  it("las paradas avanzan por la calle y alternan de lado", () => {
    const actores = armarDesfile(seis);
    actores.slice(1).forEach((a, i) => {
      const anterior = actores[i]!;
      expect(a.s).toBeGreaterThan(anterior.s);
      expect(a.lado).toBe(-anterior.lado);
    });
    expect(sPlaza(actores)).toBeGreaterThan(actores.at(-1)!.s);
  });

  it("se adapta a otro número de personajes sin repetir elementos", () => {
    const ids = armarDesfile(seis.slice(0, 3)).map((a) => a.id);
    expect(ids).toEqual(["chamiza", "banda", "a", "b", "prioste", "c", "vaca-loca"]);
  });
});

describe("lineaDeTiempo / sEnProgreso", () => {
  const actores = armarDesfile(seis);
  const nudos = lineaDeTiempo(actores);

  it("la cámara no se mueve durante la apertura", () => {
    expect(sEnProgreso(nudos, 0)).toBe(0);
    expect(sEnProgreso(nudos, P_APERTURA)).toBe(0);
  });

  it("nunca retrocede al avanzar el scroll", () => {
    let antes = -Infinity;
    for (let p = 0; p <= 1; p += 0.002) {
      const s = sEnProgreso(nudos, p);
      expect(s).toBeGreaterThanOrEqual(antes);
      antes = s;
    }
  });

  it("pasa exactamente por cada nudo", () => {
    for (const n of nudos) expect(sEnProgreso(nudos, n.p)).toBeCloseTo(n.s);
  });

  it("no da saltos: entre dos puntos de scroll cercanos la cámara se mueve poco", () => {
    let antes = sEnProgreso(nudos, 0);
    for (let p = 0.001; p <= 1; p += 0.001) {
      const s = sEnProgreso(nudos, p);
      expect(s - antes).toBeLessThan(1.5);
      antes = s;
    }
  });

  it("anclas: una por parada (delante de su figura) y el final", () => {
    const anclas = anclasDelPase(nudos, actores.length);
    expect(anclas).toHaveLength(actores.length + 1);
    expect(anclas[0]).toBeGreaterThan(0);
    expect(anclas.at(-1)).toBe(1);
    anclas.slice(1).forEach((a, i) => expect(a).toBeGreaterThan(anclas[i]!));
    actores.forEach((a, i) => {
      const s = sEnProgreso(nudos, anclas[i]!);
      expect(paradaActiva(actores, s).indice).toBe(i);
    });
  });

  it("al final está en la plaza", () => {
    expect(sEnProgreso(nudos, 1)).toBeCloseTo(sPlaza(actores) + 1);
  });

  it("al saltar a una parada, la cámara queda delante de esa figura", () => {
    actores.forEach((a, i) => {
      const s = sEnProgreso(nudos, progresoDeParada(nudos, i));
      expect(a.s - s).toBeCloseTo(distanciaParada(a));
      expect(paradaActiva(actores, s).indice).toBe(i);
    });
  });
});

describe("aparicion / protagonismo", () => {
  it("la figura aparece al acercarse y está entera a 20 m", () => {
    expect(aparicion(40)).toBe(0);
    expect(aparicion(20)).toBe(1);
    expect(aparicion(5)).toBe(1);
  });

  it("sale al centro delante de la cámara y vuelve a la acera antes de que la cámara pase", () => {
    expect(protagonismo(25)).toBe(0);
    expect(protagonismo(6)).toBe(1);
    expect(protagonismo(0.5)).toBe(0);
    expect(protagonismo(-3)).toBe(0);
  });
});

describe("camino", () => {
  it("la calle avanza hacia -Z", () => {
    expect(centro(100)[1]).toBe(-100);
  });

  it("derecha es unitaria y perpendicular al avance", () => {
    for (const s of [0, 30, 77, 140]) {
      const [dx, dz] = derecha(s);
      expect(Math.hypot(dx, dz)).toBeCloseTo(1);
      const [x0, z0] = centro(s - 0.01);
      const [x1, z1] = centro(s + 0.01);
      expect(dx * (x1 - x0) + dz * (z1 - z0)).toBeCloseTo(0);
    }
  });

  it("un plano en la acera derecha mira hacia el centro de la calle", () => {
    const s = 40;
    const giro = giroHaciaLaCalle(s, 1);
    const [px, pz] = aLado(s, 6);
    const [cx, cz] = centro(s);
    expect(Math.sin(giro) * (cx - px) + Math.cos(giro) * (cz - pz)).toBeGreaterThan(0);
  });
});
