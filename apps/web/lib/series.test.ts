import { describe, expect, it } from "vitest";
import {
  MIN_PASE_FINAL,
  PROXIMOS,
  SERIES,
  TAMANO_SERIE,
  TOTAL_COLECCION,
  agruparPorSerie,
  porSerieYOrden,
  proximosDeSerie,
  serieDe,
} from "./series";

const item = (slug: string, serie: number | undefined, orden: number) => ({
  slug,
  tarjeta: serie === undefined ? { orden } : { serie, orden },
});

describe("series", () => {
  it("el pase final se abre con 3 imanes y sale con los que tengas", () => {
    expect(MIN_PASE_FINAL).toBe(3);
    expect(MIN_PASE_FINAL).toBeLessThan(TOTAL_COLECCION);
  });

  it("la colección completa son los 9 imanes que existen (la Serie II imprime 6 círculos)", () => {
    expect(TAMANO_SERIE).toBe(6);
    expect(SERIES).toEqual([1, 2]);
    expect(TOTAL_COLECCION).toBe(9);
  });

  it("sin campo `serie` la tarjeta es de la Serie I (la V2 ya impresa)", () => {
    expect(serieDe({ })).toBe(1);
    expect(serieDe(undefined)).toBe(1);
    expect(serieDe({ serie: 2 })).toBe(2);
  });

  it("ordena por serie y, dentro de ella, por lugar en el reverso", () => {
    const lista = [item("c", 2, 1), item("b", undefined, 2), item("d", 2, 3), item("a", undefined, 1)];
    expect(lista.sort(porSerieYOrden).map((p) => p.slug)).toEqual(["a", "b", "c", "d"]);
  });

  it("los próximos son de la Serie II y están ordenados", () => {
    expect(proximosDeSerie(1)).toEqual([]);
    const orden = proximosDeSerie(2).map((p) => p.orden);
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
    expect(PROXIMOS.every((p) => p.serie === 2)).toBe(true);
  });

  it("agrupa por serie con los próximos de cada una", () => {
    const grupos = agruparPorSerie([item("a", undefined, 1), item("c", 2, 1)]);
    expect(grupos.map((g) => g.serie)).toEqual([1, 2]);
    expect(grupos[0]!.proximos).toEqual([]);
    expect(grupos[1]!.proximos).toEqual(proximosDeSerie(2));
  });
});
