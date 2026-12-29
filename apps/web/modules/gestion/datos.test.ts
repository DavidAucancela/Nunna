import { describe, expect, it } from "vitest";
import { accesoDesde, filasPorPersonaje, sumar, type Resumen } from "./datos";

const resumen: Resumen = {
  usuarios: 3, usuarios_7d: 0, usuarios_30d: 1, con_coleccion: 2, guardados: 3, guardados_30d: 1,
  por_personaje: { perro: 2, "slug-viejo": 1 },
  metricas_desde: "2026-12-29",
  metricas: [
    { tipo: "escaneo_qr", slug: "perro", d7: 1, d30: 4, total: 9 },
    { tipo: "escaneo_qr", slug: "payaso", d7: 2, d30: 5, total: 5 },
    { tipo: "ficha_vista", slug: "perro", d7: 7, d30: 7, total: 7 },
  ],
};

describe("panel de gestión", () => {
  it("solo da acceso con un `true` explícito", () => {
    expect(accesoDesde(true, null)).toBe("admin");
    expect(accesoDesde(false, null)).toBe("sin_permiso");
    expect(accesoDesde(null, null)).toBe("sin_permiso");
    expect(accesoDesde(null, { code: "PGRST202" })).toBe("sin_instalar");
    expect(accesoDesde(true, { code: "42501" })).toBe("error");
  });

  it("suma un tipo de evento en todos los personajes", () => {
    expect(sumar(resumen.metricas, "escaneo_qr", "d30")).toBe(9);
    expect(sumar(resumen.metricas, "pedido_whatsapp", "total")).toBe(0);
  });

  it("arma una fila por personaje publicado, sin inventar slugs", () => {
    const filas = filasPorPersonaje(
      [{ slug: "payaso", nombre: "Payaso" }, { slug: "perro", nombre: "Perro" }],
      resumen,
    );
    expect(filas).toEqual([
      { slug: "perro", nombre: "Perro", escaneos: 4, vistas: 7, guardados: 2 },
      { slug: "payaso", nombre: "Payaso", escaneos: 5, vistas: 0, guardados: 0 },
    ]);
  });
});
