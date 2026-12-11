"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, type Mesh, type MeshBasicMaterial } from "three";
import { aLado, giroHaciaLaCalle } from "@/lib/pase-final/camino";
import { puestosDe } from "@/lib/pase-final/puestos";
import { ALTO_PUESTO, TIPOS_PUESTO, puesto } from "../papel";
import { aTextura, texturaResplandor } from "../texturas";

/** Distancia al borde de las casas, sobre la acera (m). */
const LATERAL = 6.2;

/**
 * Puestos callejeros de papel sobre la acera: canelazo, borrachitos, colada morada con guaguas
 * de pan y hornado. El del canelazo echa vapor.
 */
export function Puestos({ plaza }: { plaza: number }) {
  const arte = useMemo(
    () =>
      TIPOS_PUESTO.map((tipo) => {
        const rec = puesto(tipo);
        return { tipo, frente: aTextura(rec.frente), dorso: aTextura(rec.dorso), aspecto: rec.aspecto };
      }),
    []
  );
  const lista = useMemo(() => puestosDe(plaza), [plaza]);

  return (
    <group>
      {lista.map((p, i) => {
        const a = arte[p.tipo % arte.length]!;
        const [x, z] = aLado(p.s, p.lado * LATERAL);
        const ancho = ALTO_PUESTO * a.aspecto;
        return (
          <group key={i} position={[x, 0, z]} rotation={[0, giroHaciaLaCalle(p.s, p.lado), 0]}>
            <mesh position={[0, ALTO_PUESTO / 2, 0]}>
              <planeGeometry args={[ancho, ALTO_PUESTO]} />
              <meshBasicMaterial map={a.frente} alphaTest={0.5} />
            </mesh>
            <mesh position={[0, ALTO_PUESTO / 2, -0.01]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[ancho, ALTO_PUESTO]} />
              <meshBasicMaterial map={a.dorso} alphaTest={0.5} />
            </mesh>
            {a.tipo === "canelazo" && <Vapor x={-ancho * 0.2} y={ALTO_PUESTO * 0.55} />}
          </group>
        );
      })}
    </group>
  );
}

const VAPORES = 4;

/** Vaho que sube de la olla: manchas de luz tenues que ascienden y se desvanecen. */
function Vapor({ x, y }: { x: number; y: number }) {
  const mapa = texturaResplandor();
  const mallas = useRef<(Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    for (let i = 0; i < VAPORES; i++) {
      const m = mallas.current[i];
      if (!m) continue;
      const u = (clock.elapsedTime * 0.35 + i / VAPORES) % 1;
      m.position.set(Math.sin(u * 6 + i) * 0.08, u * 0.75, 0.05);
      m.scale.setScalar(0.18 + u * 0.3);
      (m.material as MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.35;
    }
  });
  return (
    <group position={[x, y, 0.02]}>
      {Array.from({ length: VAPORES }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            mallas.current[i] = m;
          }}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={mapa} color="#F4F0E6" transparent opacity={0} blending={AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
