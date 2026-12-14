import { describe, expect, it } from "vitest";
import { PERFILES, elegirCalidad } from "./calidad";

const pc = { tactil: false, ancho: 1440, memoria: 8, nucleos: 10 };

describe("elegirCalidad", () => {
  it("un computador potente va en alta", () => {
    expect(elegirCalidad(pc)).toBe("alta");
  });
  it("poca memoria o pocos núcleos bajan a baja", () => {
    expect(elegirCalidad({ ...pc, memoria: 2 })).toBe("baja");
    expect(elegirCalidad({ ...pc, nucleos: 4 })).toBe("baja");
  });
  it("gama media baja a media", () => {
    expect(elegirCalidad({ ...pc, memoria: 4 })).toBe("media");
    expect(elegirCalidad({ ...pc, nucleos: 6 })).toBe("media");
  });
  it("un teléfono sin datos de memoria (iOS) va en media", () => {
    expect(elegirCalidad({ tactil: true, ancho: 390 })).toBe("media");
  });
  it("?calidad forzada manda sobre las señales", () => {
    expect(elegirCalidad(pc, "baja")).toBe("baja");
    expect(elegirCalidad({ tactil: true, ancho: 390 }, "alta")).toBe("alta");
    expect(elegirCalidad(pc, "rara")).toBe("alta");
  });
  it("cada perfil reduce más que el anterior", () => {
    expect(PERFILES.alta.publico).toBeGreaterThan(PERFILES.media.publico);
    expect(PERFILES.media.publico).toBeGreaterThan(PERFILES.baja.publico);
    expect(PERFILES.baja.dprMax).toBeLessThanOrEqual(PERFILES.media.dprMax);
  });
});
