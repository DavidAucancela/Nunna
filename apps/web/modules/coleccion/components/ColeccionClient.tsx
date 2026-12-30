"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence } from "framer-motion";
import type { Origen } from "@/lib/origen-styles";
import { useColeccion } from "@/components/auth/ColeccionProvider";
import { EnBody } from "@/components/ui/EnBody";
import { estadoPuerta } from "@/lib/pase-final/puerta";
import { TAMANO_SERIE, serieDe } from "@/lib/series";
import { ColeccionSerpentina } from "./ColeccionSerpentina";
import { CertificadoColeccion, type CertificadoLogro } from "./CertificadoColeccion";
import { useFechasColeccion } from "../useFechasColeccion";
import { certificadoGuardian, paraCertificado, ultimaFecha } from "../certificado-datos";
import type { PersonajeLite } from "../types";

const ORIGEN_ORDER = ["prehispanico", "colonial", "mestizo", "mixto"] as const;

export function ColeccionClient({ personajes }: { personajes: PersonajeLite[] }) {
  const t = useTranslations("coleccion");
  const tl = useTranslations("logros");
  const tg = useTranslations("guardar");
  const tc = useTranslations("comun");
  const { ready, has } = useColeccion();
  const fechas = useFechasColeccion();
  const [certificado, setCertificado] = useState<CertificadoLogro | null>(null);

  // El tamaño de la colección: los publicados más los que llegan pronto (hoy 9, sin ninguno por llegar).
  const total = estadoPuerta(0, personajes.length).total;
  const guardados = new Set(personajes.filter((p) => has(p.slug)).map((p) => p.slug));
  const unlockedCount = guardados.size;

  // Logros derivados: completar cada origen presente + colección completa.
  const origenes = ORIGEN_ORDER.filter((o) => personajes.some((p) => p.origen === o)).map((o) => {
    const grupo = personajes.filter((p) => p.origen === o);
    const got = grupo.filter((p) => has(p.slug)).length;
    return { origen: o, total: grupo.length, got, earned: got === grupo.length };
  });
  const fullCollection = estadoPuerta(unlockedCount, personajes.length).completa;

  // Evita parpadeo: hasta resolver, no afirmamos "vacío".
  const empty = ready && unlockedCount === 0;

  function abrirCertificadoOrigen(slug: string) {
    const grupo = personajes.filter((p) => p.origen === slug && has(p.slug));
    setCertificado({
      tipo: "origen",
      origen: slug as Origen,
      titulo: tl("origen_completo", { origen: tc(`origen.${slug}` as "origen.prehispanico") }),
      descripcion: tl("origen_completo_desc", { origen: tc(`origen.${slug}` as "origen.prehispanico").toLowerCase() }),
      personajes: grupo.map(paraCertificado),
      fecha: ultimaFecha(grupo, fechas),
    });
  }

  function abrirCertificadoPersonaje(p: PersonajeLite) {
    setCertificado({
      tipo: "personaje",
      ...(p.origen ? { origen: p.origen as Origen } : {}),
      titulo: p.tarjeta?.nombre ?? p.nombre,
      descripcion: tg("certificado_descripcion", { nombre: p.nombre }),
      personajes: [paraCertificado(p)],
      fecha: fechas.get(p.slug) ?? null,
      numero: p.tarjeta?.orden
        ? t("cert_numero", { n: (serieDe(p.tarjeta) - 1) * TAMANO_SERIE + p.tarjeta.orden, total })
        : null,
      leyenda: p.leyenda ?? null,
    });
  }

  function abrirCertificadoColeccion() {
    setCertificado(
      certificadoGuardian(personajes, fechas, {
        titulo: tl("coleccion_completa"),
        descripcion: tl("coleccion_completa_desc", { total }),
      })
    );
  }

  const cabecera = (
      <header className="mb-6 text-center secciones:mb-3">
        <p className="text-xs uppercase tracking-[0.22em] text-acento-dorado">{t("eyebrow")}</p>
        <h1 className="mt-1.5 font-serif text-4xl font-bold text-texto-claro secciones:text-3xl sm:text-5xl">{t("titulo")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm secciones:mt-1.5 text-stone-400 sm:text-base">
          {empty ? t("vacio_texto") : fullCollection ? t("progreso_completo") : t("progreso", { n: unlockedCount, total })}
        </p>
      </header>
  );

  return (
    <section className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pb-24 sm:pt-14">
      {personajes.length === 0 ? (
        cabecera
      ) : (
        <ColeccionSerpentina
          cabecera={cabecera}
          personajes={personajes}
          guardados={guardados}
          fechas={fechas}
          origenes={origenes}
          fullCollection={fullCollection}
          onCertificadoPersonaje={abrirCertificadoPersonaje}
          onCertificadoOrigen={abrirCertificadoOrigen}
          onCertificadoColeccion={abrirCertificadoColeccion}
        />
      )}

      <EnBody>
        <AnimatePresence>
          {certificado && <CertificadoColeccion logro={certificado} onClose={() => setCertificado(null)} />}
        </AnimatePresence>
      </EnBody>
    </section>
  );
}
