"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clamp01, paradaActiva, protagonismo, suave, type ActorDesfile } from "@/lib/pase-final/escena";
import { camara } from "@/lib/pase-final/progreso";
import { SonidoPase } from "./sonido";

/**
 * Sonido del pase final: apagado por defecto (nunca suena solo), se enciende con el botón.
 * Mientras suena, ajusta la mezcla en cada cuadro según dónde está la cámara: la banda se oye
 * de lejos y crece al acercarse, la chamiza chisporrotea al pasar, el castillo y la vaca loca
 * revientan cohetes cuando están delante, y en la plaza suena todo.
 */
export function useSonidoPase(actores: ActorDesfile[], plaza: number) {
  const motor = useRef<SonidoPase | null>(null);
  const [activo, setActivo] = useState(false);

  const alternar = useCallback(async () => {
    if (activo) {
      motor.current?.apagar();
      setActivo(false);
      return;
    }
    try {
      motor.current ??= new SonidoPase();
      await motor.current.encender();
      setActivo(true);
    } catch {
      setActivo(false);
    }
  }, [activo]);

  useEffect(() => {
    if (!activo) return;
    const m = motor.current;
    if (!m) return;
    const buscar = (id: string) => actores.find((a) => a.id === id);
    const banda = buscar("banda");
    const chamiza = buscar("chamiza");
    const castillo = buscar("castillo");
    const vaca = buscar("vaca-loca");
    let activaAntes = -1;
    let enPlazaAntes = camara.s > plaza - 1.5;
    let raf = 0;

    const tick = () => {
      const s = camara.s;
      const enPlaza = suave((s - (plaza - 14)) / 12);
      const cerca = (a: ActorDesfile | undefined, radio: number) => (a ? clamp01(1 - Math.abs(a.s - s) / radio) : 0);
      m.actualizar({
        banda: Math.max(cerca(banda, 50), enPlaza),
        publico: 0.45 + 0.55 * enPlaza,
        chamiza: cerca(chamiza, 22),
        castillo: castillo ? protagonismo(castillo.s - s) : 0,
        vaca: vaca ? protagonismo(vaca.s - s) : 0,
      });

      const { indice, fuerza } = paradaActiva(actores, s);
      const activa = fuerza > 0.6 ? indice : -1;
      if (activa !== activaAntes && activa >= 0 && actores[activa]?.tipo === "personaje") m.campana();
      activaAntes = activa;
      const llego = s > plaza - 1.5;
      if (llego && !enPlazaAntes) m.fanfarria();
      enPlazaAntes = llego;

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // Pestaña oculta: se pausa; al volver, sigue.
    const alCambiarVisibilidad = () => {
      if (document.hidden) m.apagar();
      else void m.encender();
    };
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, [activo, actores, plaza]);

  useEffect(
    () => () => {
      motor.current?.cerrar();
      motor.current = null;
    },
    []
  );

  return { activo, alternar };
}
