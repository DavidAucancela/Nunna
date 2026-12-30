import { describe, expect, it } from "vitest";
import { crearLectorRueda, totalPasos, ubicarPaso } from "./secciones-movil";

describe("ubicarPaso", () => {
  const pasos = [1, 4, 1]; // hero · "Cómo funciona" (4 escenas) · cierre

  it("reparte la lista plana entre secciones", () => {
    expect(totalPasos(pasos)).toBe(6);
    expect(ubicarPaso(pasos, 0)).toEqual({ seccion: 0, paso: 0 });
    expect(ubicarPaso(pasos, 1)).toEqual({ seccion: 1, paso: 0 });
    expect(ubicarPaso(pasos, 4)).toEqual({ seccion: 1, paso: 3 });
    expect(ubicarPaso(pasos, 5)).toEqual({ seccion: 2, paso: 0 });
  });

  it("no se sale de los extremos", () => {
    expect(ubicarPaso(pasos, -3)).toEqual({ seccion: 0, paso: 0 });
    expect(ubicarPaso(pasos, 99)).toEqual({ seccion: 2, paso: 0 });
  });
});

describe("crearLectorRueda", () => {
  it("un gesto con inercia avanza un solo paso", () => {
    const r = crearLectorRueda();
    const deltas = [2, 8, 30, 60, 50, 35, 20, 10, 5, 2, 1];
    const pasos = deltas.map((d, i) => r.leer(d, 1000 + i * 16));
    expect(pasos.filter((p) => p !== 0)).toEqual([1]);
  });

  it("una pausa o un cambio de sentido son gestos nuevos", () => {
    const r = crearLectorRueda();
    expect(r.leer(40, 0)).toBe(1);
    expect(r.leer(40, 16)).toBe(0);
    expect(r.leer(40, 400)).toBe(1);
    expect(r.leer(-40, 416)).toBe(-1);
  });

  it("un empujón nuevo sobre la inercia ya apagada también avanza", () => {
    const r = crearLectorRueda();
    const pasos = [20, 60, 40, 20, 10, 6, 45, 60, 30].map((d, i) => r.leer(d, i * 16));
    expect(pasos.filter((p) => p !== 0)).toEqual([1, 1]);
  });

  it("la inercia de un scroll interno no cambia de sección", () => {
    const r = crearLectorRueda();
    r.gastar(60, 0);
    expect(r.leer(50, 16)).toBe(0);
    expect(r.leer(50, 500)).toBe(1);
  });
});
