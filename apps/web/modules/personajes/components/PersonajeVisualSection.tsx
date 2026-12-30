"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { Hotspot, Media } from "@seres-del-pase/types";
import { useSeccionMovil } from "@/components/ui/SeccionesMovil";
import { RevealText } from "@/components/ui/RevealText";
import { AnatomiaSection } from "./AnatomiaSection";
import { GaleriaSection } from "./GaleriaSection";
import { RanuraEscanear } from "@/modules/coleccion/components/GuardarPersonaje";

interface PersonajeVisualSectionProps {
  slug: string;
  nombre: string;
  accentColor: string;
  multimedia: Media[];
  /** Retrato para la anatomía (pines). */
  imagen?: { url: string; altText: string } | undefined;
  hotspots?: Hotspot[] | undefined;
  /** Solo con experiencia v2 se muestra la anatomía interactiva. */
  experiencia?: boolean | undefined;
  eyebrow: string;
  titulo: string;
}

/**
 * Fusión de "Anatomía" (las partes del personaje) + "Galería" en UNA sola
 * sección visual: un solo fondo/borde/acento y una cabecera paraguas, con dos
 * movimientos internos. Elimina los headers duplicados y evita que el retrato
 * compita en dos secciones. Sin experiencia v2 o sin hotspots, solo queda
 * la galería.
 */
export function PersonajeVisualSection({
  slug,
  nombre,
  accentColor,
  multimedia,
  imagen,
  hotspots,
  experiencia,
  eyebrow,
  titulo,
}: PersonajeVisualSectionProps) {
  const reduced = useReducedMotion();
  const mostrarAnatomia = !!(experiencia && hotspots?.length && imagen);
  // Celular por secciones: primero la anatomía y después la galería, cada una en su pantalla.
  const seccion = useSeccionMovil();
  const verAnatomia = !seccion || seccion.paso === 0;
  const verGaleria = !seccion || !mostrarAnatomia || seccion.paso === 1;

  return (
    <section className="border-y border-borde-sutil bg-stone-950 py-20 secciones:border-y-0 secciones:bg-transparent secciones:py-3 sm:py-28">
      {/* ── Cabecera paraguas ── */}
      <div className="mx-auto max-w-7xl px-5 secciones:hidden sm:px-6">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center"
        >
          <p className="mb-3 text-[11px] uppercase tracking-[0.3em]" style={{ color: `${accentColor}80` }}>
            {eyebrow}
          </p>
          <RevealText
            as="h2"
            by="word"
            text={titulo}
            className="font-display block text-[clamp(2.5rem,7vw,5rem)] leading-[1.0] text-texto-claro"
          />
          <p className="mt-3 font-display-italic text-xl sm:text-2xl" style={{ color: accentColor }}>
            {nombre}
          </p>
        </motion.div>
      </div>

      {/* ── Movimiento I: sus partes. El divisor vive dentro de la anatomía
             embedded, así no queda huérfano si no se renderiza. ── */}
      {mostrarAnatomia && imagen && (
        <div className={`mt-12 secciones:mt-0 sm:mt-16 ${verAnatomia ? "" : "hidden"}`}>
          <AnatomiaSection
            slug={slug}
            imagen={imagen}
            hotspots={hotspots!}
            accentColor={accentColor}
            nombre={nombre}
            embedded
          />
        </div>
      )}

      {/* Tarjeta "¿Tienes el imán?" — la pinta GuardarPersonaje solo si puede escanear. */}
      <div className={verGaleria ? undefined : "hidden"}>
        <RanuraEscanear className="mx-auto mt-12 max-w-3xl px-5 secciones:mb-5 secciones:mt-0 sm:mt-16 sm:px-6" />

      {/* ── Movimiento II: galería ── */}
        <div className="mt-12 secciones:mt-0 sm:mt-16">
          <GaleriaSection multimedia={multimedia} accentColor={accentColor} nombre={nombre} embedded />
        </div>
      </div>
    </section>
  );
}
