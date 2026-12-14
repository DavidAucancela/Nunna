import { describe, expect, it } from "vitest";
import { MIN_PASE_FINAL } from "@/lib/series";
import { estadoPuerta, imanesSimulados } from "./puerta";

describe("estadoPuerta", () => {
  it("se abre con 3 imanes, no antes", () => {
    expect(estadoPuerta(0, 6)).toMatchObject({ abierta: false, faltanParaAbrir: 3 });
    expect(estadoPuerta(2, 6)).toMatchObject({ abierta: false, faltanParaAbrir: 1 });
    expect(estadoPuerta(MIN_PASE_FINAL, 6)).toMatchObject({ abierta: true, faltanParaAbrir: 0 });
    expect(estadoPuerta(5, 6).abierta).toBe(true);
  });

  it("la colección está completa con todos los publicados, sean 6 o 12 (sin próximos por llegar)", () => {
    expect(estadoPuerta(5, 6, 0).completa).toBe(false);
    expect(estadoPuerta(6, 6, 0).completa).toBe(true);
    expect(estadoPuerta(11, 12, 0).completa).toBe(false);
    expect(estadoPuerta(12, 12, 0).completa).toBe(true);
  });

  it("con personajes por llegar la colección no está completa, aunque tengas todos los publicados", () => {
    expect(estadoPuerta(9, 9, 3)).toMatchObject({ completa: false, total: 12 });
  });

  it("sin publicados no hay colección completa", () => {
    expect(estadoPuerta(0, 0, 0).completa).toBe(false);
  });

  it("el total es publicados + los que llegan pronto", () => {
    expect(estadoPuerta(0, 6).total).toBeGreaterThanOrEqual(6);
  });
});

describe("imanesSimulados", () => {
  it("lee ?imanes=N en desarrollo", () => {
    expect(imanesSimulados("?imanes=3", "development")).toBe(3);
    expect(imanesSimulados("?x=1&imanes=0", "development")).toBe(0);
  });
  it("ignora valores raros y no existe en producción", () => {
    expect(imanesSimulados("?imanes=abc", "development")).toBeNull();
    expect(imanesSimulados("", "development")).toBeNull();
    expect(imanesSimulados("?imanes=3", "production")).toBeNull();
  });
});
