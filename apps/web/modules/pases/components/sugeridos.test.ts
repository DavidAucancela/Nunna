import { describe, expect, it } from "vitest";
import { diasHasta } from "./PasesExplorador";

describe("diasHasta", () => {
  const hoy = new Date(2026, 11, 30);
  it("pone primero lo que viene y al final lo que ya pasó", () => {
    const orden = [
      { id: "20 dic", mes: 12, dia: 20 },
      { id: "sin fecha" },
      { id: "16 ene", mes: 1, dia: 16 },
      { id: "6 ene", mes: 1, dia: 6 },
      { id: "31 dic", mes: 12, dia: 31 },
    ]
      .sort((a, b) => diasHasta(a, hoy) - diasHasta(b, hoy))
      .map((p) => p.id);
    expect(orden).toEqual(["31 dic", "6 ene", "16 ene", "20 dic", "sin fecha"]);
  });
});
