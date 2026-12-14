"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { getLenis } from "@/components/ui/LenisProvider";
import { anclasDelPase, armarDesfile, lineaDeTiempo, sPlaza, type PersonajeDesfile } from "@/lib/pase-final/escena";
import { escribirObjetivo, reiniciarCamara } from "@/lib/pase-final/progreso";
import { hayWebGL } from "@/lib/pase-final/webgl";
import { usePasosAnclados } from "@/lib/scroll-por-pasos";
import { CapaRelato } from "./CapaRelato";
import { PaseFinalSinWebgl } from "./PaseFinalSinWebgl";
import { useSonidoPase } from "../useSonidoPase";

const SIN_ANCLAS: number[] = [];

const EscenaPaseFinal = dynamic(() => import("./EscenaPaseFinal").then((m) => m.EscenaPaseFinal), { ssr: false });

/** Scroll de página por parada (vh): más alto = recorrido más lento. */
const VH_POR_PARADA = 80;
const VH_EXTRA = 160;

interface Props {
  personajes: PersonajeDesfile[];
  onCertificado: (() => void) | null;
}

/**
 * El recorrido usa el scroll normal de la página: una pista alta con la escena `sticky` dentro;
 * el progreso de la pista mueve la cámara. Servidor y primer pintado muestran la versión sin
 * 3D; tras montar, si hay WebGL y no se pidió movimiento reducido, se carga la escena (y recién
 * entonces se descarga three.js).
 */
export function PaseFinalExperiencia({ personajes, onCertificado }: Props) {
  const t = useTranslations("pase_final");
  const reducido = useReducedMotion() ?? false;
  const [montado, setMontado] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [pintado, setPintado] = useState(false);
  const pista = useRef<HTMLDivElement>(null);
  const actores = useMemo(() => armarDesfile(personajes), [personajes]);

  useEffect(() => {
    reiniciarCamara();
    setMontado(true);
    setWebgl(hayWebGL());
  }, []);

  const con3d = montado && webgl && !reducido;
  // Un gesto de scroll = una parada: un scroll rápido ya no se salta figuras.
  const anclas = useMemo(() => anclasDelPase(lineaDeTiempo(actores), actores.length), [actores]);
  usePasosAnclados(pista, con3d ? anclas : SIN_ANCLAS);
  const sonido = useSonidoPase(actores, sPlaza(actores));

  const { scrollYProgress } = useScroll({ target: pista, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => escribirObjetivo(v));
  useEffect(() => {
    if (con3d) escribirObjetivo(scrollYProgress.get());
  }, [con3d, scrollYProgress]);

  const irA = useCallback((p: number) => {
    const el = pista.current;
    if (!el) return;
    const inicio = el.getBoundingClientRect().top + window.scrollY;
    const y = inicio + p * (el.offsetHeight - window.innerHeight);
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: p === 0 ? 1.2 : 2.4 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  }, []);

  // La pista existe siempre (también sin 3D) para que `useScroll` tenga su elemento desde el inicio.
  if (!con3d) {
    return (
      <div ref={pista}>
        <PaseFinalSinWebgl actores={actores} onCertificado={onCertificado} />
      </div>
    );
  }

  return (
    <div ref={pista} style={{ height: `${actores.length * VH_POR_PARADA + VH_EXTRA}vh` }}>
      <div className="sticky top-16 h-[calc(100dvh-4rem)] w-full overflow-hidden bg-[#1B2147]">
        <EscenaPaseFinal
          actores={actores}
          personajes={personajes}
          reducido={reducido}
          alPintar={() => setPintado(true)}
        />
        <CapaRelato actores={actores} irA={irA} onCertificado={onCertificado} sonido={sonido} />
        {/* Viñeta: oscurece los bordes, como mirar por el marco de un teatrino. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(10,6,14,0.55)_100%)]"
        />
        {/* Cortina mientras se dibuja el papel y carga three.js. */}
        <motion.div
          aria-hidden={pintado}
          initial={false}
          animate={{ opacity: pintado ? 0 : 1 }}
          transition={{ duration: 0.9 }}
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-fondo-oscuro"
        >
          <p className="animate-pulse text-xs uppercase tracking-[0.24em] text-acento-dorado">{t("cargando")}</p>
        </motion.div>
      </div>
      {/* Para lectores de pantalla: el desfile en texto, independiente del canvas. */}
      <ol className="sr-only">
        {actores.map((a) => (
          <li key={a.id}>
            {a.tipo === "personaje"
              ? `${a.personaje.nombreTarjeta}: ${a.personaje.leyenda ?? ""}`
              : `${t(`elementos.${a.id}.nombre`)}: ${t(`elementos.${a.id}.texto`)}`}
          </li>
        ))}
      </ol>
    </div>
  );
}
