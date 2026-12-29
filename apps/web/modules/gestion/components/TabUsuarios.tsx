"use client";

import { useEffect, useState } from "react";

import { supabase } from "@/lib/supabase/client";
import { TOTAL_COLECCION } from "@/lib/series";
import { leerUsuarios, USUARIOS_POR_PAGINA, type InfoSistema, type PaginaUsuarios } from "../datos";
import { ErrorCarga } from "./ErrorCarga";

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric" }) : "nunca";

export function TabUsuarios({ personajes }: { personajes: InfoSistema["personajes"] }) {
  const [texto, setTexto] = useState("");
  // Búsqueda y página van juntas: buscar siempre vuelve a la primera página en un solo cambio.
  const [consulta, setConsulta] = useState({ buscar: "", pagina: 0, intento: 0 });
  const [datos, setDatos] = useState<PaginaUsuarios | null | "error">(null);

  useEffect(() => {
    const t = setTimeout(
      () => setConsulta((c) => (c.buscar === texto.trim() ? c : { ...c, buscar: texto.trim(), pagina: 0 })),
      300,
    );
    return () => clearTimeout(t);
  }, [texto]);

  useEffect(() => {
    if (!supabase) return;
    let vigente = true;
    void leerUsuarios(supabase, consulta.buscar, consulta.pagina).then((d) => vigente && setDatos(d ?? "error"));
    return () => {
      vigente = false;
    };
  }, [consulta]);

  const nombres = new Map(personajes.map((p) => [p.slug, p.nombre]));
  const paginas = datos && datos !== "error" ? Math.max(1, Math.ceil(datos.total / USUARIOS_POR_PAGINA)) : 1;
  const irA = (pagina: number) => setConsulta((c) => ({ ...c, pagina }));

  return (
    <div>
      <label className="block text-sm text-stone-400">
        Buscar por correo o nombre
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="mt-2 block h-11 w-full max-w-md rounded-lg border border-borde-sutil bg-stone-950 px-3 text-base text-texto-claro focus:border-acento-dorado focus:outline-none"
        />
      </label>

      <div className="mt-6">
        {datos === "error" ? (
          <ErrorCarga onReintentar={() => setConsulta((c) => ({ ...c, intento: c.intento + 1 }))} />
        ) : !datos ? (
          <p className="text-sm text-stone-400" role="status">Cargando usuarios…</p>
        ) : (
          <>
            <p className="text-xs text-stone-500" role="status">
              {datos.total === 1 ? "1 cuenta" : `${datos.total} cuentas`}
            </p>
            <ul className="mt-3 divide-y divide-borde-sutil border-y border-borde-sutil">
              {datos.usuarios.map((u) => {
                // Solo cuentan los publicados: un slug retirado no debe dar "10 de 9".
                const suyos = u.personajes.filter((p) => nombres.has(p.slug));
                return (
                  <li key={u.id} className="py-4 sm:flex sm:items-start sm:justify-between sm:gap-8">
                    <div className="min-w-0">
                      <p className="break-words text-texto-claro">{u.nombre ?? u.correo ?? "Sin correo"}</p>
                      {u.nombre && <p className="break-all text-sm text-stone-400">{u.correo}</p>}
                      <p className="mt-1 text-xs text-stone-500">
                        {u.proveedor === "google" ? "Google" : "Correo"} · desde {fecha(u.creado)} · último ingreso {fecha(u.ultimo_ingreso)}
                      </p>
                    </div>
                    <div className="mt-3 shrink-0 sm:mt-0 sm:w-80">
                      <p className="text-sm tabular-nums text-stone-300">
                        {suyos.length} de {TOTAL_COLECCION} personajes
                      </p>
                      {suyos.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-1.5">
                          {suyos.map((p) => (
                            <li key={p.slug} className="rounded-md bg-stone-800/70 px-2 py-1 text-xs text-stone-300">
                              {nombres.get(p.slug)} <span className="text-stone-500">{fecha(p.fecha)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                );
              })}
              {datos.usuarios.length === 0 && <li className="py-8 text-sm text-stone-400">Ninguna cuenta coincide.</li>}
            </ul>
            {paginas > 1 && (
              <nav aria-label="Páginas de usuarios" className="mt-4 flex items-center gap-4 text-sm text-stone-400">
                <Paso onClick={() => irA(consulta.pagina - 1)} disabled={consulta.pagina === 0}>Anterior</Paso>
                <span className="tabular-nums">{consulta.pagina + 1} de {paginas}</span>
                <Paso onClick={() => irA(consulta.pagina + 1)} disabled={consulta.pagina + 1 >= paginas}>Siguiente</Paso>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Paso({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="min-h-11 rounded-full border border-borde-sutil px-4 text-texto-claro hover:border-acento-dorado disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
