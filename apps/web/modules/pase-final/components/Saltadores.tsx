"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { type Group } from "three";
import { clamp01, suave } from "@/lib/pase-final/escena";
import { ENTUSIASTAS_PERSONA, azar, persona } from "../papel";
import { aTextura } from "../texturas";

const ALTO_ADULTO = 1.68;
const N = 12;

interface Saltador {
  x: number;
  z: number;
  alto: number;
  fase: number;
  ritmo: number;
  salto: number;
  variante: number;
}

/**
 * La gente que salta la chamiza: un corro alrededor de la hoguera, cada quien con su propio
 * ritmo y altura de salto; los de atrás asoman por encima de las llamas.
 */
export function Saltadores({ ancho, fuerza, reducido }: { ancho: number; fuerza: () => number; reducido: boolean }) {
  const texturas = useMemo(
    () =>
      ENTUSIASTAS_PERSONA.map((v) => {
        const rec = persona(v, 700 + v * 17);
        return { mapa: aTextura(rec.frente), aspecto: rec.aspecto, talla: rec.talla };
      }),
    []
  );

  const gente = useMemo<Saltador[]>(() => {
    const r = azar(3131);
    return Array.from({ length: N }, (_, i) => {
      const t = i / (N - 1);
      const ang = Math.PI * (0.08 + 0.84 * t);
      const delante = i % 3 !== 1;
      const radio = ancho * (delante ? 0.95 : 0.7) + r() * 0.3;
      const variante = i % Math.max(1, texturas.length);
      return {
        x: -Math.cos(ang) * radio,
        z: delante ? 0.5 + Math.sin(ang) * 0.9 : -0.5 - Math.sin(ang) * 0.4,
        alto: ALTO_ADULTO * 0.9 * (texturas[variante]?.talla ?? 1) * (0.92 + r() * 0.14),
        fase: r() * Math.PI * 2,
        ritmo: 3.4 + r() * 1.6,
        salto: 0.55 + r() * 0.55,
        variante,
      };
    });
  }, [ancho, texturas]);

  const grupos = useRef<(Group | null)[]>([]);

  useFrame(({ clock }) => {
    const f = fuerza();
    const t = clock.elapsedTime;
    gente.forEach((p, i) => {
      const g = grupos.current[i];
      if (!g) return;
      const aparece = suave(clamp01((f - 0.15) / 0.5));
      g.visible = aparece > 0.01;
      if (!g.visible) return;
      const onda = reducido ? 0 : Math.max(0, Math.sin(t * p.ritmo + p.fase));
      g.position.set(p.x, onda * p.salto * aparece, p.z);
      // Se estiran al despegar y se aplastan al caer.
      g.scale.set(aparece * (1 - onda * 0.04), aparece * (1 + onda * 0.05), 1);
      g.rotation.z = Math.sin(t * p.ritmo * 0.5 + p.fase) * 0.06;
    });
  });

  return (
    <group>
      {gente.map((p, i) => {
        const tex = texturas[p.variante];
        if (!tex) return null;
        return (
          <group
            key={i}
            ref={(g) => {
              grupos.current[i] = g;
            }}
            visible={false}
          >
            <mesh position={[0, p.alto / 2, 0]}>
              <planeGeometry args={[p.alto * tex.aspecto, p.alto]} />
              <meshBasicMaterial map={tex.mapa} alphaTest={0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
