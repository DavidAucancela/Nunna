"use client";

import { useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useMotionValue, useTransform } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { P_APERTURA, sPlaza, tarjetaActiva, type ActorDesfile } from "@/lib/pase-final/escena";
import { camara, suscribirCamara, useDerivadoCamara } from "@/lib/pase-final/progreso";
import { TARJETA } from "@/modules/personajes/components/TarjetaNunna";

interface Props {
  actores: ActorDesfile[];
  sonido: { activo: boolean; alternar: () => void };
  /** Mueve el scroll a un progreso del recorrido (0..1). */
  irA: (p: number) => void;
  onCertificado: (() => void) | null;
}

function IconoSonido({ activo }: { activo: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
      {activo ? (
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
      ) : (
        <path d="M17 9l5 6M22 9l-5 6" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** Sombra difusa detrás de los textos grandes: se leen sobre la calle sin taparla con una caja. */
function Velo() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 -z-10 scale-x-125 rounded-full bg-[radial-gradient(closest-side,rgba(15,10,20,0.88),rgba(15,10,20,0))]"
    />
  );
}

/**
 * Lo que se lee encima del pase: la apertura, el nombre y la leyenda de la figura que baila
 * delante, el avance por paradas y el cierre en la plaza. Se re-renderiza solo cuando cambia
 * lo que hay que mostrar, no en cada cuadro.
 */
export function CapaRelato({ actores, irA, onCertificado, sonido }: Props) {
  const t = useTranslations("pase_final");
  const plaza = sPlaza(actores);

  const fase = useDerivadoCamara(
    useCallback(
      (c: { p: number; s: number }) =>
        c.p < P_APERTURA * 0.7 && c.s < 1 ? "apertura" : c.s > plaza - 1.5 ? "cierre" : "desfile",
      [plaza]
    )
  );
  const activa = useDerivadoCamara(
    useCallback(
      (c: { p: number; s: number }) => {
        const { indice, opacidad } = tarjetaActiva(actores, c.s);
        return opacidad > 0.02 ? indice : -1;
      },
      [actores]
    )
  );
  // Cuántas paradas quedaron atrás (para los puntos de avance).
  const pasadas = useDerivadoCamara(
    useCallback((c: { p: number; s: number }) => actores.filter((a) => a.s - c.s < 3).length, [actores])
  );
  const enPlaza = useDerivadoCamara(useCallback((c: { p: number; s: number }) => c.s > plaza - 6, [plaza]));

  const actor = activa >= 0 ? actores[activa] : null;

  // La tarjeta aparece cuando la cámara llega a la figura y se apaga poco a poco al seguir;
  // la opacidad sigue a la cámara cuadro a cuadro sin volver a renderizar.
  const opacidad = useMotionValue(0);
  const subida = useTransform(opacidad, (o) => (1 - o) * 18);
  useEffect(() => {
    const seguir = () => opacidad.set(tarjetaActiva(actores, camara.s).opacidad);
    seguir();
    return suscribirCamara(seguir);
  }, [actores, opacidad]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
      {/* Avance por paradas + saltar al final */}
      <div className="flex items-center gap-3 px-4 pt-3 sm:px-6 sm:pt-4">
        <ol className="flex flex-1 items-center gap-1" aria-label={t("avance")}>
          {actores.map((a, i) => (
            <li
              key={a.id}
              className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
                i < pasadas ? "bg-acento-dorado" : i === activa ? "bg-acento-dorado/60" : "bg-white/20"
              }`}
            />
          ))}
          <li className={`h-1 flex-1 rounded-full ${enPlaza ? "bg-[#F0D98A]" : "bg-white/20"}`} />
        </ol>
        <button
          type="button"
          onClick={sonido.alternar}
          aria-pressed={sonido.activo}
          aria-label={sonido.activo ? t("sonido_apagar") : t("sonido_encender")}
          className={`pointer-events-auto flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium backdrop-blur transition-colors ${
            sonido.activo
              ? "border-acento-dorado/70 bg-acento-dorado/20 text-[#F0D98A]"
              : "border-white/25 bg-black/30 text-white/85 hover:bg-black/50"
          }`}
        >
          <IconoSonido activo={sonido.activo} />
          <span className="hidden sm:inline">{sonido.activo ? t("sonido_on") : t("sonido_off")}</span>
        </button>
        {fase !== "cierre" && (
          <button
            type="button"
            onClick={() => irA(1)}
            className="pointer-events-auto shrink-0 rounded-full border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur transition-colors hover:bg-black/50"
          >
            {t("saltar")}
          </button>
        )}
      </div>

      <div className="relative flex-1">
        <AnimatePresence mode="wait">
          {fase === "apertura" && (
            <motion.div
              key="apertura"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-x-0 top-[10%] mx-auto max-w-lg px-6 py-6 text-center"
            >
              <Velo />
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#F0D98A] drop-shadow">
                {t("eyebrow")}
              </p>
              <h1 className="mt-2 font-[family-name:var(--font-rotulo)] font-normal text-4xl leading-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-5xl">
                {t("titulo")}
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-base font-medium leading-snug text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_0_18px_rgba(0,0,0,0.85)] sm:text-lg">
                {t("intro")}
              </p>
              <p className="mx-auto mt-7 flex w-fit flex-col items-center gap-0.5 rounded-full border border-[#F0D98A]/50 bg-black/55 px-5 py-2 text-sm font-semibold text-[#F0D98A] backdrop-blur-sm">
                {t("desliza")}
                <motion.span
                  aria-hidden="true"
                  animate={{ y: [0, 6, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                  className="text-lg"
                >
                  ↓
                </motion.span>
              </p>
            </motion.div>
          )}

          {fase === "cierre" && (
            <motion.div
              key="cierre"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="absolute inset-x-0 top-[4%] mx-auto max-w-lg px-6 py-5 text-center"
            >
              <Velo />
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#F0D98A] drop-shadow">
                {t("eyebrow")}
              </p>
              <h2 className="mt-2 font-[family-name:var(--font-rotulo)] font-normal text-3xl leading-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-5xl">
                {onCertificado ? t("cierre_titulo") : t("cierre_titulo_parcial")}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-white/90 drop-shadow sm:text-base">
                {onCertificado
                  ? t("cierre_texto", { total: actores.filter((a) => a.tipo === "personaje").length })
                  : t("cierre_texto_parcial", { total: actores.filter((a) => a.tipo === "personaje").length })}
              </p>
              <div className="pointer-events-auto mt-5 flex flex-wrap justify-center gap-2">
                {onCertificado ? (
                  <button
                    type="button"
                    onClick={onCertificado}
                    className="inline-flex h-11 items-center rounded-full bg-acento-dorado px-5 text-sm font-semibold text-fondo-oscuro shadow-lg"
                  >
                    {t("certificado")}
                  </button>
                ) : (
                  <Link
                    href={{ pathname: "/personajes", query: { comprar: "1" } }}
                    className="inline-flex h-11 items-center rounded-full bg-acento-dorado px-5 text-sm font-semibold text-fondo-oscuro shadow-lg"
                  >
                    {t("sumar_imanes")}
                  </Link>
                )}
                <Link
                  href="/mis-personajes"
                  className="inline-flex h-11 items-center rounded-full border border-white/40 bg-black/30 px-5 text-sm font-semibold text-white backdrop-blur"
                >
                  {t("volver")}
                </Link>
                <button
                  type="button"
                  onClick={() => irA(0)}
                  className="inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-white/80 underline-offset-4 hover:underline"
                >
                  {t("otra_vez")}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* La figura que baila delante */}
        <AnimatePresence>
          {fase === "desfile" && actor && (
            <motion.div
              key={actor.id}
              style={{ opacity: opacidad, y: subida }}
              className="absolute inset-x-3 bottom-4 mx-auto max-w-md sm:bottom-8"
            >
              {/* Con el aire de la tarjeta impresa: fondo café, doble filete dorado, placa crema. */}
              <div
                className="pointer-events-auto rounded-xl p-[5px] shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
                style={{ background: TARJETA.fondo, boxShadow: `inset 0 0 0 1.5px ${TARJETA.filete}` }}
              >
                <div
                  className="rounded-lg px-4 pb-4 pt-3 text-center sm:px-5 sm:pb-5"
                  style={{ boxShadow: `inset 0 0 0 1px ${TARJETA.filete}99` }}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: TARJETA.dorado }}>
                    {actor.tipo === "personaje" ? t("se_une") : t("en_el_pase")}
                  </p>
                  <h3
                    className="mx-auto mt-2 inline-block rounded-md px-4 py-1 font-[family-name:var(--font-rotulo)] font-normal text-xl leading-tight shadow-[0_2px_0_rgba(0,0,0,0.35)] sm:text-2xl"
                    style={{
                      background: TARJETA.placa,
                      color: actor.tipo === "personaje" ? actor.personaje.color : TARJETA.fondo,
                    }}
                  >
                    {actor.tipo === "personaje" ? actor.personaje.nombreTarjeta : t(`elementos.${actor.id}.nombre`)}
                  </h3>
                  {actor.tipo === "personaje" ? (
                    <>
                      {actor.personaje.nombreTarjeta !== actor.personaje.nombre && (
                        <p className="mt-1 text-xs text-[#E9D9B0]/70">{actor.personaje.nombre}</p>
                      )}
                      {actor.personaje.leyenda && (
                        <p className="mx-auto mt-2 max-w-sm font-serif text-sm italic leading-relaxed text-[#F3E7C6] sm:text-base">
                          {actor.personaje.leyenda}
                        </p>
                      )}
                      <Link
                        href={{ pathname: "/personajes/[slug]", params: { slug: actor.personaje.slug } }}
                        className="mt-3 inline-flex text-sm font-semibold underline-offset-4 hover:underline"
                        style={{ color: TARJETA.dorado }}
                      >
                        {t("ver_ficha")} →
                      </Link>
                    </>
                  ) : (
                    <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#F3E7C6]/90">
                      {t(`elementos.${actor.id}.texto`)}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
