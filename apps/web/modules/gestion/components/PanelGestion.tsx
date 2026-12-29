"use client";

import { useCallback, useEffect, useState } from "react";

import { useColeccion } from "@/components/auth/ColeccionProvider";
import { supabase } from "@/lib/supabase/client";
import { LoginCard } from "@/modules/auth/components/LoginCard";
import { leerAcceso, type Acceso, type InfoSistema } from "../datos";
import { TabResumen } from "./TabResumen";
import { TabSistema } from "./TabSistema";
import { TabUsuarios } from "./TabUsuarios";

const TABS = [
  { id: "resumen", nombre: "Resumen" },
  { id: "usuarios", nombre: "Usuarios" },
  { id: "sistema", nombre: "Sistema" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Panel de gestión: decide qué ve cada quien; los permisos de verdad están en las RPC de Supabase. */
export function PanelGestion({ info }: { info: InfoSistema }) {
  const { ready, user, authActiva, signOut } = useColeccion();
  const [acceso, setAcceso] = useState<Acceso | null>(null);
  const [tab, setTab] = useState<Tab>("resumen");
  const uid = user?.id ?? null;

  const comprobar = useCallback(async () => {
    if (!supabase || !uid) return;
    setAcceso(null);
    setAcceso(await leerAcceso(supabase));
  }, [uid]);

  useEffect(() => {
    let vigente = true;
    setAcceso(null);
    if (supabase && uid) void leerAcceso(supabase).then((a) => vigente && setAcceso(a));
    return () => {
      vigente = false;
    };
  }, [uid]);

  if (!authActiva) return <Aviso titulo="Falta configurar Supabase">Sin las variables de Supabase no hay cuentas que mostrar.</Aviso>;
  if (!ready) return <Aviso titulo="Cargando…" />;
  if (!uid) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-12">
        <LoginCard redirectPath="/es/gestion" subtitulo="Entra con la cuenta de administrador." />
      </div>
    );
  }
  if (acceso === null) return <Aviso titulo="Comprobando permisos…" />;
  if (acceso === "sin_instalar") {
    return (
      <Aviso titulo="Falta preparar la base de datos">
        Aplica <code className="text-stone-300">supabase/panel-gestion.sql</code> en el proyecto de Supabase.
      </Aviso>
    );
  }
  if (acceso !== "admin") {
    const sinPermiso = acceso === "sin_permiso";
    return (
      <Aviso titulo={sinPermiso ? "Esta cuenta no es administradora" : "No se pudo comprobar el permiso"}>
        {sinPermiso ? <>Entraste como {user?.email}.</> : <>Revisa tu conexión y vuelve a intentar.</>}
        <button
          type="button"
          onClick={() => void (sinPermiso ? signOut() : comprobar())}
          className="mx-auto mt-6 block min-h-11 rounded-full border border-borde-sutil px-5 text-sm text-texto-claro hover:border-acento-dorado"
        >
          {sinPermiso ? "Entrar con otra cuenta" : "Reintentar"}
        </button>
      </Aviso>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-serif text-3xl font-bold text-texto-claro">Gestión</h1>
      <div role="tablist" aria-label="Secciones del panel" className="mt-6 flex gap-1 border-b border-borde-sutil">
        {TABS.map(({ id, nombre }) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls="panel-gestion"
            onClick={() => setTab(id)}
            className={`-mb-px min-h-11 border-b-2 px-4 text-sm transition-colors ${
              tab === id ? "border-acento-dorado text-texto-claro" : "border-transparent text-stone-400 hover:text-texto-claro"
            }`}
          >
            {nombre}
          </button>
        ))}
      </div>
      <div id="panel-gestion" role="tabpanel" aria-labelledby={`tab-${tab}`} className="pt-8">
        {tab === "resumen" && <TabResumen personajes={info.personajes} />}
        {tab === "usuarios" && <TabUsuarios personajes={info.personajes} />}
        {tab === "sistema" && <TabSistema info={info} />}
      </div>
    </div>
  );
}

function Aviso({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-6 text-center" role="status">
      <div className="max-w-sm text-sm text-stone-400">
        <h1 className="mb-2 font-serif text-2xl font-bold text-texto-claro">{titulo}</h1>
        {children}
      </div>
    </div>
  );
}
