"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { aLado, centro } from "@/lib/pase-final/camino";
import {
  clamp01,
  distanciaParada,
  lateralFigura,
  protagonismo,
  sEnProgreso,
  sPlaza,
  suave,
  type ActorDesfile,
  type Nudo,
} from "@/lib/pase-final/escena";
import { escribirCamara, leerObjetivo } from "@/lib/pase-final/progreso";
import { amortiguar, amortiguarAngulo, type Velocidad } from "@/lib/pase-final/suavizado";

const ALTURA_OJOS = 1.6;
/** Caminar: tiempo de respuesta (s) y velocidad máxima (m/s) al ir de una parada a otra. */
const T_CAMINAR = 0.7;
const VEL_CAMINAR = 8;
/** Cerca de cada parada la cámara va despacio: a esta distancia (m) vuelve a la velocidad de crucero… */
const ZONA_FRENADO = 8;
/** …y justo en la parada camina a esta velocidad (m/s). */
const VEL_EN_PARADA = 1.1;
/** Si el destino queda muy lejos (saltar a la plaza, volver al inicio), se permite ir más rápido. */
const VEL_EXTRA_POR_METRO = 0.5;
/** Tiempo de respuesta (s) de la mirada: más alto = giros más lentos y suaves. */
const T_MIRADA = 0.55;
/** Cuánto gira la cabeza hacia las figuras que bailan delante (0 = nada, 1 = las mira de frente). */
const GIRO_HACIA_FIGURA = 0.6;
const FOV_CAMINANDO = 62;
const FOV_MIRANDO = 54;
/** Largo de un paso (m) para el balanceo. */
const PASO = 0.75;

interface Props {
  actores: ActorDesfile[];
  nudos: Nudo[];
  reducido: boolean;
}

interface Estado {
  iniciado: boolean;
  p: number;
  s: number;
  vs: Velocidad;
  yaw: number;
  vyaw: Velocidad;
  pitch: number;
  vpitch: Velocidad;
  fov: number;
  vfov: Velocidad;
  andado: number;
}

/**
 * Cámara en primera persona. Todo pasa por amortiguado crítico, así nada salta:
 * - **Posición**: camina hacia donde indica el scroll con velocidad máxima (como alguien que
 *   avanza en la comparsa), arrancando y frenando suave.
 * - **Mirada**: mira la calle por delante y se gira hacia las figuras que bailan, ponderando a
 *   todas las cercanas por su protagonismo (sin saltar de una a otra).
 * - **Encuadre**: cierra un poco el campo de visión mientras mira a una figura.
 * - **Pasos**: el balanceo depende de la velocidad: quieto, no se mueve.
 */
export function CamaraPase({ actores, nudos, reducido }: Props) {
  const e = useRef<Estado>({
    iniciado: false,
    p: 0,
    s: 0,
    vs: { v: 0 },
    yaw: 0,
    vyaw: { v: 0 },
    pitch: 0,
    vpitch: { v: 0 },
    fov: FOV_CAMINANDO,
    vfov: { v: 0 },
    andado: 0,
  }).current;

  // Dónde se detiene la cámara a mirar cada figura, y la plaza al final.
  const paradas = useMemo(() => [...actores.map((a) => a.s - distanciaParada(a)), sPlaza(actores)], [actores]);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const objetivo = leerObjetivo();
    const sObjetivo = sEnProgreso(nudos, objetivo);
    const primerCuadro = !e.iniciado;
    if (primerCuadro) {
      // También al recargar a media página: la cámara aparece donde va, sin viajar.
      e.iniciado = true;
      e.p = objetivo;
      e.s = sObjetivo;
    }

    e.p += (objetivo - e.p) * (1 - Math.exp(-6 * dt));
    const lejos = Math.abs(sObjetivo - e.s);
    // Frenado de llegada y arranque suave: cuanto más cerca de una parada, más despacio. Si el
    // salto es largo (ir a la plaza, volver al inicio) no se frena en las del camino.
    let cercania = Infinity;
    for (const sp of paradas) cercania = Math.min(cercania, Math.abs(e.s - sp));
    const freno = Math.max(suave(cercania / ZONA_FRENADO), clamp01((lejos - 20) / 10));
    const velCrucero = VEL_CAMINAR + Math.max(0, lejos - 20) * VEL_EXTRA_POR_METRO;
    const velMax = reducido ? velCrucero : VEL_EN_PARADA + (velCrucero - VEL_EN_PARADA) * freno;
    const sAntes = e.s;
    e.s = reducido ? sObjetivo : amortiguar(e.s, sObjetivo, e.vs, T_CAMINAR, dt, velMax);
    const velocidad = Math.abs(e.s - sAntes) / Math.max(dt, 1e-4);

    // Hacia dónde mira: la calle por delante, atraída por las figuras que bailan.
    const [cx, cz] = centro(e.s);
    const [ax, az] = centro(e.s + 9);
    let tx = ax;
    let ty = 1.45;
    let tz = az;
    let peso = 0;
    let fx = 0;
    let fy = 0;
    let fz = 0;
    for (const a of actores) {
      const d = a.s - e.s;
      const w = protagonismo(d);
      if (w <= 0) continue;
      const [px, pz] = aLado(a.s, a.lado * lateralFigura(a, d));
      fx += px * w;
      fy += (a.tipo === "elemento" && a.id === "castillo" ? 3.6 : 1.3) * w;
      fz += pz * w;
      peso += w;
    }
    if (peso > 0) {
      const k = Math.min(1, peso) * GIRO_HACIA_FIGURA;
      tx += (fx / peso - tx) * k;
      ty += (fy / peso - ty) * k;
      tz += (fz / peso - tz) * k;
    }
    const dx = tx - cx;
    const dz = tz - cz;
    const yawObjetivo = Math.atan2(-dx, -dz);
    const pitchObjetivo = Math.atan2(ty - ALTURA_OJOS, Math.hypot(dx, dz));
    if (primerCuadro) {
      e.yaw = yawObjetivo;
      e.pitch = pitchObjetivo;
    }
    e.yaw = amortiguarAngulo(e.yaw, yawObjetivo, e.vyaw, T_MIRADA, dt);
    e.pitch = amortiguar(e.pitch, pitchObjetivo, e.vpitch, T_MIRADA, dt);

    // Pasos: balanceo vertical y un leve vaivén lateral, proporcionales a la velocidad.
    e.andado += velocidad * dt;
    const intensidad = reducido ? 0 : Math.min(1, velocidad / 3.5);
    const fase = (e.andado / PASO) * Math.PI;
    const bob = Math.abs(Math.sin(fase)) * 0.045 * intensidad;
    const vaiven = Math.sin(fase) * 0.0045 * intensidad;

    camera.position.set(cx, ALTURA_OJOS + bob, cz);
    camera.rotation.set(e.pitch, e.yaw, vaiven, "YXZ");

    const fovObjetivo = reducido ? FOV_CAMINANDO : FOV_CAMINANDO - (FOV_CAMINANDO - FOV_MIRANDO) * Math.min(1, peso);
    e.fov = amortiguar(e.fov, fovObjetivo, e.vfov, 0.9, dt);
    const cam = camera as PerspectiveCamera;
    if (Math.abs(cam.fov - e.fov) > 0.01) {
      cam.fov = e.fov;
      cam.updateProjectionMatrix();
    }

    escribirCamara(e.p, e.s);
  });

  return null;
}
