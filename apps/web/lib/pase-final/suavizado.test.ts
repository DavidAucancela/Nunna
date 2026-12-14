import { describe, expect, it } from "vitest";
import { amortiguar, amortiguarAngulo, difAngulo } from "./suavizado";

describe("amortiguar", () => {
  it("llega al objetivo sin pasarse", () => {
    const vel = { v: 0 };
    let x = 0;
    let max = 0;
    for (let i = 0; i < 600; i++) {
      x = amortiguar(x, 10, vel, 0.5, 1 / 60);
      max = Math.max(max, x);
    }
    expect(x).toBeCloseTo(10, 3);
    expect(max).toBeLessThanOrEqual(10);
  });

  it("respeta la velocidad máxima aunque el objetivo salte lejos", () => {
    const vel = { v: 0 };
    let x = 0;
    const dt = 1 / 60;
    for (let i = 0; i < 120; i++) {
      const antes = x;
      x = amortiguar(x, 200, vel, 0.5, dt, 8);
      expect((x - antes) / dt).toBeLessThanOrEqual(8.01);
    }
  });
});

describe("ángulos", () => {
  it("gira por el camino corto", () => {
    expect(difAngulo(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    const vel = { v: 0 };
    let a = 3;
    for (let i = 0; i < 300; i++) a = amortiguarAngulo(a, -3, vel, 0.3, 1 / 60);
    expect(Math.abs(difAngulo(a, -3))).toBeLessThan(1e-3);
    expect(a).toBeGreaterThan(3);
  });
});
