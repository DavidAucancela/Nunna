"use client";

import { useCallback, useEffect, useState } from "react";

import { supabase } from "@/lib/supabase/client";
import { filasPorPersonaje, leerResumen, sumar, type InfoSistema, type Resumen } from "../datos";
import { ErrorCarga } from "./ErrorCarga";

const EVENTOS = [
  { tipo: "escaneo_qr", nombre: "Escaneos de QR" },
  { tipo: "ficha_vista", nombre: "Fichas vistas" },
  { tipo: "compra_abierta", nombre: "Abrieron la compra" },
  { tipo: "pedido_whatsapp", nombre: "Pedidos por WhatsApp" },
] as const;

const n = (v: number) => v.toLocaleString("es-EC");

export function TabResumen({ personajes }: { personajes: InfoSistema["personajes"] }) {
  const [datos, setDatos] = useState<Resumen | null | "error">(null);
  const cargar = useCallback(async () => {
    if (!supabase) return;
    setDatos(null);
    setDatos((await leerResumen(supabase)) ?? "error");
  }, []);
  useEffect(() => void cargar(), [cargar]);

  if (datos === "error") return <ErrorCarga onReintentar={cargar} />;
  if (!datos) return <p className="text-sm text-stone-400" role="status">Cargando métricas…</p>;

  const cifras = [
    { nombre: "Cuentas", valor: datos.usuarios, nota: `${n(datos.usuarios_30d)} nuevas en 30 días` },
    { nombre: "Con colección", valor: datos.con_coleccion, nota: "guardaron al menos un personaje" },
    { nombre: "Personajes guardados", valor: datos.guardados, nota: `${n(datos.guardados_30d)} en 30 días` },
  ];

  return (
    <div className="space-y-10">
      <dl className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-3">
        {cifras.map((c) => (
          <div key={c.nombre}>
            <dt className="text-sm text-stone-400">{c.nombre}</dt>
            <dd className="mt-1 text-4xl font-semibold tabular-nums text-texto-claro">{n(c.valor)}</dd>
            <dd className="mt-1 text-xs text-stone-500">{c.nota}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="font-serif text-xl font-bold text-texto-claro">Actividad en el sitio</h2>
        <p className="mt-1 text-xs text-stone-500">
          {datos.metricas_desde
            ? `Se cuenta desde el ${new Date(`${datos.metricas_desde}T12:00:00`).toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" })}. Conteo anónimo.`
            : "Todavía no hay eventos registrados."}
        </p>
        <Tabla cabeceras={["", "7 días", "30 días", "Total"]}>
          {EVENTOS.map((e) => (
            <Fila
              key={e.tipo}
              nombre={e.nombre}
              valores={(["d7", "d30", "total"] as const).map((p) => sumar(datos.metricas, e.tipo, p))}
            />
          ))}
        </Tabla>
      </section>

      <section>
        <h2 className="font-serif text-xl font-bold text-texto-claro">Por personaje</h2>
        <p className="mt-1 text-xs text-stone-500">Escaneos y vistas de los últimos 30 días; guardados, de siempre.</p>
        <Tabla cabeceras={["", "Escaneos", "Vistas", "Guardados"]}>
          {filasPorPersonaje(personajes, datos).map((f) => (
            <Fila key={f.slug} nombre={f.nombre} valores={[f.escaneos, f.vistas, f.guardados]} />
          ))}
        </Tabla>
      </section>
    </div>
  );
}

function Tabla({ cabeceras, children }: { cabeceras: string[]; children: React.ReactNode }) {
  return (
    <table className="mt-4 w-full text-sm">
      <thead>
        <tr className="border-b border-borde-sutil text-xs text-stone-500">
          {cabeceras.map((c, i) => (
            <th key={i} scope="col" className={`py-2 font-normal ${i === 0 ? "text-left" : "pl-2 text-right"}`}>
              {c || <span className="sr-only">Nombre</span>}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Fila({ nombre, valores }: { nombre: string; valores: number[] }) {
  return (
    <tr className="border-b border-borde-sutil/60">
      <th scope="row" className="py-3 text-left font-normal text-stone-300">{nombre}</th>
      {valores.map((v, i) => (
        <td key={i} className={`py-3 pl-2 text-right tabular-nums ${v === 0 ? "text-stone-600" : "text-texto-claro"}`}>{n(v)}</td>
      ))}
    </tr>
  );
}
