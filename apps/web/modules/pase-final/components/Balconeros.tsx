"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { type Group } from "three";
import { ENTUSIASTAS_PERSONA, persona } from "../papel";
import { aTextura } from "../texturas";

interface Balconero {
  x: number;
  y: number;
  z: number;
  giro: number;
  v: number;
}

const ALTO = 1.5;

/** Gente asomada a los balcones, saludando con la bandera: dan saltitos y se mecen. */
export function Balconeros({ lista }: { lista: Balconero[] }) {
  const arte = useMemo(
    () =>
      ENTUSIASTAS_PERSONA.map((v) => {
        const rec = persona(v, 900 + v * 7);
        return { mapa: aTextura(rec.frente), aspecto: rec.aspecto, talla: rec.talla };
      }),
    []
  );
  const grupos = useRef<(Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    lista.forEach((b, i) => {
      const g = grupos.current[i];
      if (!g) return;
      const fase = b.v * 0.37;
      g.position.y = b.y + Math.max(0, Math.sin(t * 3.4 + fase)) * 0.12;
      g.rotation.z = Math.sin(t * 2.2 + fase) * 0.06;
    });
  });

  return (
    <group>
      {lista.map((b, i) => {
        const a = arte[b.v % arte.length];
        if (!a) return null;
        const alto = ALTO * a.talla;
        return (
          <group key={i} position={[b.x, 0, b.z]} rotation={[0, b.giro, 0]}>
            <group
              ref={(g) => {
                grupos.current[i] = g;
              }}
              position={[0, b.y, 0]}
            >
              <mesh position={[0, alto / 2, 0]}>
                <planeGeometry args={[alto * a.aspecto, alto]} />
                <meshBasicMaterial map={a.mapa} alphaTest={0.5} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}
