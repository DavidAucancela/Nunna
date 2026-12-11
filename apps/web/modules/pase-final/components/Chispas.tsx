"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, type Points } from "three";
import { punto } from "../papel";

export type ModoChispas = "brasas" | "fuegos" | "bengala";

interface Props {
  modo: ModoChispas;
  /** Puntos de salida, en el espacio local de la figura (m). */
  origenes: [number, number, number][];
  /** 0..1: cuánto chisporrotea ahora (se lee en cada cuadro). */
  intensidad: () => number;
}

const N = 160;
const BLANCO = new Color("#ffffff");
const CERO: [number, number, number] = [0, 0, 0];
const COLORES: Record<ModoChispas, string[]> = {
  brasas: ["#FFB347", "#FF7A2E", "#FFD27A"],
  fuegos: ["#FFD54A", "#FF5A3C", "#7CFF9B", "#FFFFFF", "#FF7AD9"],
  bengala: ["#FFE08A", "#FFFFFF", "#FFB347"],
};

/**
 * Chispas de la chamiza, de las ruedas del castillo y de los cohetes de la vaca loca. Puntos
 * aditivos sin niebla (brillan en el atardecer); las partículas se reciclan, no se crean.
 */
export function Chispas({ modo, origenes, intensidad }: Props) {
  const ref = useRef<Points>(null);
  const textura = useMemo(() => new CanvasTexture(punto("#ffffff", 0.25)), []);
  const estado = useMemo(() => {
    const geo = new BufferGeometry();
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const atrPos = new BufferAttribute(pos, 3);
    const atrCol = new BufferAttribute(col, 3);
    geo.setAttribute("position", atrPos);
    geo.setAttribute("color", atrCol);
    return {
      geo,
      pos,
      col,
      atrPos,
      atrCol,
      vel: new Float32Array(N * 3),
      vida: new Float32Array(N),
      duracion: new Float32Array(N).fill(1),
      base: Array.from({ length: N }, () => new Color()),
      acumulado: 0,
      proximaRafaga: 0,
    };
  }, []);
  const paleta = useMemo(() => COLORES[modo].map((c) => new Color(c)), [modo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const e = estado;
    const k = intensidad();
    const gravedad = modo === "brasas" ? 0.6 : -5;

    const nacer = (i: number, o: [number, number, number], vx: number, vy: number, vz: number, vida: number) => {
      e.pos[i * 3] = o[0];
      e.pos[i * 3 + 1] = o[1];
      e.pos[i * 3 + 2] = o[2];
      e.vel[i * 3] = vx;
      e.vel[i * 3 + 1] = vy;
      e.vel[i * 3 + 2] = vz;
      e.vida[i] = vida;
      e.duracion[i] = vida;
      e.base[i]?.copy(paleta[Math.floor(Math.random() * paleta.length)] ?? BLANCO);
    };
    const libre = () => {
      for (let i = 0; i < N; i++) if (e.vida[i]! <= 0) return i;
      return -1;
    };

    if (k > 0.02) {
      if (modo === "fuegos") {
        e.proximaRafaga -= dt;
        if (e.proximaRafaga <= 0) {
          e.proximaRafaga = 0.35 + Math.random() * 0.4;
          const o = origenes[Math.floor(Math.random() * origenes.length)] ?? CERO;
          const cuantas = Math.round(40 * k);
          for (let j = 0; j < cuantas; j++) {
            const i = libre();
            if (i < 0) break;
            const a = Math.random() * Math.PI * 2;
            const v = 2 + Math.random() * 2.5;
            nacer(i, o, Math.cos(a) * v, Math.sin(a) * v + 1, (Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.5);
          }
        }
      } else {
        e.acumulado += dt * (modo === "brasas" ? 40 : 60) * k;
        while (e.acumulado >= 1) {
          e.acumulado -= 1;
          const i = libre();
          if (i < 0) break;
          const o = origenes[Math.floor(Math.random() * origenes.length)] ?? CERO;
          if (modo === "brasas") {
            const ox: [number, number, number] = [o[0] + (Math.random() - 0.5) * 0.9, o[1], o[2]];
            nacer(i, ox, (Math.random() - 0.5) * 0.5, 1 + Math.random() * 1.4, (Math.random() - 0.5) * 0.3, 1 + Math.random() * 0.8);
          } else {
            const a = Math.random() * Math.PI * 2;
            nacer(i, o, Math.cos(a) * 1.6, Math.sin(a) * 1.6 + 1.2, (Math.random() - 0.5) * 0.8, 0.4 + Math.random() * 0.3);
          }
        }
      }
    }

    // Los índices de los arreglos tipados están acotados por N: las aserciones (!) son seguras.
    for (let i = 0; i < N; i++) {
      const vida = e.vida[i]! - dt;
      const color = e.base[i]!;
      if (vida <= 0) {
        e.vida[i] = 0;
        e.col[i * 3] = e.col[i * 3 + 1] = e.col[i * 3 + 2] = 0;
        continue;
      }
      e.vida[i] = vida;
      const vy = e.vel[i * 3 + 1]! + gravedad * dt;
      e.vel[i * 3 + 1] = vy;
      e.pos[i * 3] = e.pos[i * 3]! + e.vel[i * 3]! * dt;
      e.pos[i * 3 + 1] = e.pos[i * 3 + 1]! + vy * dt;
      e.pos[i * 3 + 2] = e.pos[i * 3 + 2]! + e.vel[i * 3 + 2]! * dt;
      // Con mezcla aditiva, apagar el color = desvanecer.
      const brillo = vida / e.duracion[i]!;
      e.col[i * 3] = color.r * brillo;
      e.col[i * 3 + 1] = color.g * brillo;
      e.col[i * 3 + 2] = color.b * brillo;
    }
    e.atrPos.needsUpdate = true;
    e.atrCol.needsUpdate = true;
  });

  return (
    <points ref={ref} geometry={estado.geo} frustumCulled={false}>
      <pointsMaterial
        size={modo === "fuegos" ? 0.38 : 0.14}
        sizeAttenuation
        vertexColors
        map={textura}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        fog={false}
      />
    </points>
  );
}
