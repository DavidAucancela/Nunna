"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { MIN_PASE_FINAL } from "@/lib/series";
import { estadoPuerta, imanesSimulados } from "@/lib/pase-final/puerta";
import { useColeccion } from "@/components/auth/ColeccionProvider";
import { certificadoGuardian, porOrdenDeTarjeta } from "@/modules/coleccion/certificado-datos";
import { CertificadoColeccion, type CertificadoLogro } from "@/modules/coleccion/components/CertificadoColeccion";
import { useFechasColeccion } from "@/modules/coleccion/useFechasColeccion";
import type { PersonajeLite } from "@/modules/coleccion/types";
import type { PersonajeDesfile } from "@/lib/pase-final/escena";
import { PaseFinalExperiencia } from "./PaseFinalExperiencia";

/**
 * Puerta del pase final: es el premio de la colección completa. Con Supabase activo hay que
 * tener guardados a todos; sin Supabase (desarrollo) queda abierto, como el resto del sitio.
 */
export function PaseFinalCliente({ personajes }: { personajes: PersonajeLite[] }) {
  const t = useTranslations("pase_final");
  const tl = useTranslations("logros");
  const { ready, has, authActiva } = useColeccion();
  const fechas = useFechasColeccion();
  const [certificado, setCertificado] = useState<CertificadoLogro | null>(null);

  // Sale a la calle quien tengas guardado (sin Supabase, en desarrollo, todos).
  // En desarrollo, `?imanes=N` simula tener N guardados (los primeros por orden de tarjeta).
  // Se lee tras montar para no desajustar la hidratación con el HTML del servidor.
  const [simulados, setSimulados] = useState<number | null>(null);
  useEffect(() => setSimulados(imanesSimulados(window.location.search)), []);
  const guardados = useMemo(() => {
    if (simulados !== null) return porOrdenDeTarjeta(personajes).slice(0, simulados);
    return authActiva ? personajes.filter((p) => has(p.slug)) : personajes;
  }, [simulados, authActiva, personajes, has]);
  const puerta = estadoPuerta(guardados.length, personajes.length);
  const completa = puerta.completa;

  const desfile = useMemo<PersonajeDesfile[]>(
    () =>
      porOrdenDeTarjeta(guardados).flatMap((p) => {
        const imagen = p.imagenIman ?? p.imagenPortada;
        if (!imagen) return [];
        return [
          {
            slug: p.slug,
            nombre: p.nombre,
            nombreTarjeta: p.tarjeta?.nombre ?? p.nombre,
            imagen,
            color: p.tarjeta?.color ?? "#C89B3C",
            leyenda: p.leyenda ?? null,
          },
        ];
      }),
    [guardados]
  );

  if (authActiva && !ready && simulados === null) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <p className="animate-pulse text-xs uppercase tracking-[0.24em] text-acento-dorado">{t("cargando")}</p>
      </div>
    );
  }

  // El pase final se abre con 3 imanes y sale con los que tengas; con todos, completo.
  if (!puerta.abierta) {
    const faltan = personajes.filter((p) => !has(p.slug));
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-acento-dorado">{t("eyebrow")}</p>
        <h1 className="mt-2 font-[family-name:var(--font-rotulo)] font-normal text-3xl text-texto-claro sm:text-4xl">{t("bloqueado_titulo")}</h1>
        <p className="mt-3 text-sm text-stone-400 sm:text-base">
          {t("bloqueado_texto", { n: puerta.faltanParaAbrir, min: MIN_PASE_FINAL })}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link
            href={{ pathname: "/personajes", query: { personajes: faltan.map((p) => p.slug).join(",") } }}
            className="inline-flex h-11 items-center rounded-full bg-acento-dorado px-5 text-sm font-semibold text-fondo-oscuro"
          >
            {t("bloqueado_conseguir")}
          </Link>
          <Link
            href="/mis-personajes"
            className="inline-flex h-11 items-center rounded-full border border-borde-sutil px-5 text-sm font-semibold text-texto-claro"
          >
            {t("volver")}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <PaseFinalExperiencia
        personajes={desfile}
        onCertificado={
          completa
            ? () =>
          setCertificado(
            certificadoGuardian(personajes, fechas, {
              titulo: tl("coleccion_completa"),
              descripcion: tl("coleccion_completa_desc", { total: puerta.total }),
            })
          )
            : null
        }
      />
      <AnimatePresence>
        {certificado && <CertificadoColeccion logro={certificado} onClose={() => setCertificado(null)} />}
      </AnimatePresence>
    </>
  );
}
