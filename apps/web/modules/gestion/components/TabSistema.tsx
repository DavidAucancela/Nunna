"use client";

import { useEffect, useState } from "react";

import { cotizar, PRECIOS, TAMANO_COLECCION, TAMANO_TRIO } from "@/lib/contacto/precios";
import { MIN_PASE_FINAL, TOTAL_COLECCION } from "@/lib/series";
import type { InfoSistema } from "../datos";

/** Estado y configuración vigentes. Solo lectura: se cambian en Railway o en el código. */
export function TabSistema({ info }: { info: InfoSistema }) {
  const [salud, setSalud] = useState<{ ok: boolean; ms: number } | null>(null);

  useEffect(() => {
    let vigente = true;
    const inicio = performance.now();
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.ok, () => false)
      .then((ok) => vigente && setSalud({ ok, ms: Math.round(performance.now() - inicio) }));
    return () => {
      vigente = false;
    };
  }, []);

  const grupos: { titulo: string; filas: [string, string, boolean?][] }[] = [
    {
      titulo: "Servicios",
      filas: [
        ["Servidor", salud ? (salud.ok ? `Responde (${salud.ms} ms)` : "No responde") : "Comprobando…", salud?.ok === false],
        ["Cuentas (Supabase)", "Conectado"],
        ["Ingreso con Google", info.google ? "Activo" : "Apagado", !info.google],
        ["Pedidos por WhatsApp", info.whatsapp ? "Número configurado" : "Falta el número", !info.whatsapp],
        ["Dirección del sitio", info.sitio.replace(/^https?:\/\//, "")],
        [
          "Última publicación",
          new Date(info.compilado).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Guayaquil" }),
        ],
      ],
    },
    {
      titulo: "Contenido",
      filas: [
        ["Personajes publicados", String(info.personajes.length)],
        ["Pases en el calendario", String(info.pases)],
        ["Recorridos trazados", `${info.recorridos} (${info.recorridosDemo} de referencia)`],
      ],
    },
    {
      titulo: "Colección y precios",
      filas: [
        ["Tamaño de la colección", `${TOTAL_COLECCION} personajes`],
        ["El pase final se abre con", `${MIN_PASE_FINAL} personajes`],
        ["Precio por imán", `$${PRECIOS.unidad}`],
        [`${TAMANO_TRIO} imanes`, `$${PRECIOS.trio}`],
        [`${TAMANO_COLECCION} imanes`, `$${PRECIOS.coleccion}`],
        [`Colección completa (${TOTAL_COLECCION})`, `$${cotizar(TOTAL_COLECCION).total}`],
      ],
    },
  ];

  return (
    <div className="space-y-10">
      {grupos.map((g) => (
        <section key={g.titulo}>
          <h2 className="font-serif text-xl font-bold text-texto-claro">{g.titulo}</h2>
          <dl className="mt-3 divide-y divide-borde-sutil border-y border-borde-sutil text-sm">
            {g.filas.map(([nombre, valor, alerta]) => (
              <div key={nombre} className="flex items-baseline justify-between gap-6 py-3">
                <dt className="text-stone-400">{nombre}</dt>
                <dd className={`text-right ${alerta ? "text-red-300" : "text-texto-claro"}`}>{valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <p className="text-xs text-stone-500">Estos valores se cambian en Railway o en el código, no desde aquí.</p>
    </div>
  );
}
