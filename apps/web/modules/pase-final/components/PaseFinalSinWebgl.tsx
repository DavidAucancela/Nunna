"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ActorDesfile } from "@/lib/pase-final/escena";

interface Props {
  actores: ActorDesfile[];
  onCertificado: (() => void) | null;
}

/**
 * El pase final sin 3D (sin WebGL o con movimiento reducido, y mientras carga): el mismo
 * desfile, en orden, como una procesión de tarjetas, y el mismo cierre.
 */
export function PaseFinalSinWebgl({ actores, onCertificado }: Props) {
  const t = useTranslations("pase_final");
  const total = actores.filter((a) => a.tipo === "personaje").length;
  return (
    <section className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6">
      <header className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-acento-dorado">{t("eyebrow")}</p>
        <h1 className="mt-2 font-[family-name:var(--font-rotulo)] font-normal text-4xl text-texto-claro sm:text-5xl">{t("titulo")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-stone-400 sm:text-base">{t("intro")}</p>
      </header>

      <ol className="mt-10 space-y-4">
        {actores.map((a, i) => (
          <li
            key={a.id}
            className={`flex items-center gap-4 rounded-2xl border border-borde-sutil bg-[#15110A] p-4 ${i % 2 ? "sm:ml-10" : "sm:mr-10"}`}
            style={a.tipo === "personaje" ? { borderLeftColor: a.personaje.color, borderLeftWidth: 4 } : undefined}
          >
            {a.tipo === "personaje" ? (
              <>
                <Image
                  src={a.personaje.imagen}
                  alt=""
                  width={80}
                  height={110}
                  sizes="64px"
                  className="h-20 w-auto shrink-0 object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-acento-dorado">{t("se_une")}</p>
                  <h2 className="font-[family-name:var(--font-rotulo)] font-normal text-xl text-texto-claro">{a.personaje.nombreTarjeta}</h2>
                  {a.personaje.leyenda && (
                    <p className="mt-1 font-serif text-sm italic text-stone-300">{a.personaje.leyenda}</p>
                  )}
                  <Link
                    href={{ pathname: "/personajes/[slug]", params: { slug: a.personaje.slug } }}
                    className="mt-2 inline-flex text-sm font-semibold text-acento-dorado underline-offset-4 hover:underline"
                  >
                    {t("ver_ficha")} →
                  </Link>
                </div>
              </>
            ) : (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-acento-dorado">{t("en_el_pase")}</p>
                <h2 className="font-[family-name:var(--font-rotulo)] font-normal text-xl text-texto-claro">{t(`elementos.${a.id}.nombre`)}</h2>
                <p className="mt-1 text-sm text-stone-300">{t(`elementos.${a.id}.texto`)}</p>
              </div>
            )}
          </li>
        ))}
      </ol>

      <div className="mt-12 rounded-[28px] border-2 border-[#F0D98A] bg-[radial-gradient(ellipse_at_top,rgba(200,155,60,0.32),#15110A_70%)] px-6 py-8 text-center">
        <h2 className="font-[family-name:var(--font-rotulo)] font-normal text-3xl text-[#F0D98A]">{onCertificado ? t("cierre_titulo") : t("cierre_titulo_parcial")}</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-stone-300">{onCertificado ? t("cierre_texto", { total }) : t("cierre_texto_parcial", { total })}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {onCertificado ? (
            <button
              type="button"
              onClick={onCertificado}
              className="inline-flex h-11 items-center rounded-full bg-acento-dorado px-5 text-sm font-semibold text-fondo-oscuro"
            >
              {t("certificado")}
            </button>
          ) : (
            <Link
              href={{ pathname: "/personajes", query: { comprar: "1" } }}
              className="inline-flex h-11 items-center rounded-full bg-acento-dorado px-5 text-sm font-semibold text-fondo-oscuro"
            >
              {t("sumar_imanes")}
            </Link>
          )}
          <Link
            href="/mis-personajes"
            className="inline-flex h-11 items-center rounded-full border border-[#F0D98A]/70 px-5 text-sm font-semibold text-[#F0D98A]"
          >
            {t("volver")}
          </Link>
        </div>
      </div>
    </section>
  );
}
