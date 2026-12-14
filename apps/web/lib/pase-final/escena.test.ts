import { describe, expect, it } from "vitest";
import {
  P_APERTURA,
  anclasDelPase,
  aparicion,
  armarDesfile,
  distanciaParada,
  lineaDeTiempo,
  opacidadTarjeta,
  paradaActiva,
  progresoDeParada,
  protagonismo,
  sEnProgreso,
  sPlaza,
  tarjetaActiva,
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

  it("con la colección completa (12) reparte prioste y castillo a lo largo del desfile y nadie se pierde", () => {
    const doce = "abcdefghijkl".split("").map(personaje);
    const ids = armarDesfile(doce).map((a) => a.id);
    expect(ids).toEqual([
      "chamiza", "banda",
      "a", "b", "c", "d", "prioste",
      "e", "f", "g", "h", "castillo",
      "i", "j", "k", "l",
      "vaca-loca",
    ]);
  });

  it("con 9 personajes (los publicados hoy) también cierra con la vaca loca y no repite nada", () => {
    const nueve = "abcdefghi".split("").map(personaje);
    const ids = armarDesfile(nueve).map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => nueve.some((p) => p.slug === id))).toHaveLength(9);
    expect(ids.at(-1)).toBe("vaca-loca");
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

describe("tarjeta de la figura", () => {
  const actores = armarDesfile(seis);
  const nudos = lineaDeTiempo(actores);
  const anclas = anclasDelPase(nudos, actores.length);

  it("opacidadTarjeta: apagada lejos, 1 en la parada y se apaga gradual al alejarse", () => {
    const dp = 5.4;
    expect(opacidadTarjeta(dp + 10, dp)).toBe(0);
    expect(opacidadTarjeta(dp, dp)).toBe(1);
    expect(opacidadTarjeta(dp - 8, dp)).toBe(0);
    const entrando = opacidadTarjeta(dp + 2, dp);
    const saliendo = opacidadTarjeta(dp - 1.5, dp);
    expect(entrando).toBeGreaterThan(0);
    expect(entrando).toBeLessThan(1);
    expect(saliendo).toBeGreaterThan(0);
    expect(saliendo).toBeLessThan(1);
  });

  it("tarjetaActiva: en cada ancla la tarjeta de esa parada está del todo visible", () => {
    actores.forEach((_, i) => {
      const sCam = sEnProgreso(nudos, anclas[i] ?? 0);
      const t = tarjetaActiva(actores, sCam);
      expect(t.indice).toBe(i);
      expect(t.opacidad).toBeGreaterThan(0.99);
    });
  });

  it("tarjetaActiva: al inicio de la calle no hay tarjeta", () => {
    expect(tarjetaActiva(actores, 0).opacidad).toBe(0);
  });
});

describe("la cámara frena hacia cada parada", () => {
  it("la velocidad por unidad de progreso es mucho menor en la parada que a medio tramo", () => {
    const actores = armarDesfile(seis);
    const nudos = lineaDeTiempo(actores);
    const ancla = anclasDelPase(nudos, actores.length)[1] ?? 0;
    const paso = 0.001;
    const vParada = Math.abs(sEnProgreso(nudos, ancla + paso) - sEnProgreso(nudos, ancla)) / paso;
    const mitad = (ancla + (anclasDelPase(nudos, actores.length)[2] ?? 1)) / 2;
    const vTramo = Math.abs(sEnProgreso(nudos, mitad + paso) - sEnProgreso(nudos, mitad)) / paso;
    expect(vParada).toBeLessThan(vTramo / 4);
  });
});
