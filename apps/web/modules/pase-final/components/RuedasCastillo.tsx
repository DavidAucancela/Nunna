"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, type Group, type MeshBasicMaterial } from "three";
import { clamp01 } from "@/lib/pase-final/escena";
import { RUEDAS_CASTILLO, geometriaRecorte, rueda } from "../papel";
import { aTextura, texturaResplandor } from "../texturas";
import type { ArteFigura } from "./Figura";

const LIENZO = { w: 300, h: 900, borde: 0.012 };
/** Una rueda se enciende cuando la cámara llega a su umbral: de abajo hacia arriba. */
const UMBRAL_BASE = 0.12;
const UMBRAL_PASO = 0.2;

/**
 * Las ruedas de fuego del castillo: giran y se encienden cuerpo por cuerpo, de abajo arriba,
 * a medida que la cámara se acerca. `fuerza` (0..1) es el protagonismo del castillo.
 */
export function RuedasCastillo({ arte, fuerza }: { arte: ArteFigura; fuerza: () => number }) {
  const g = useMemo(() => geometriaRecorte(LIENZO.w, LIENZO.h, LIENZO.borde), []);
  const ancho = arte.alto * arte.aspecto;
  const papel = useMemo(() => {
    const rec = rueda();
    const gr = geometriaRecorte(220, 220, 0.03);
    return { frente: aTextura(rec.frente), dorso: aTextura(rec.dorso), lado: gr.H / 220 };
  }, []);

  return (
    <group>
      {RUEDAS_CASTILLO.map((w, i) => {
        const x = ((g.b + w.x) / g.W - 0.5) * ancho;
        const y = (1 - (g.b + w.y) / g.H) * arte.alto;
        const radio = (w.r / g.H) * arte.alto;
        return (
          <Rueda
            key={i}
            x={x}
            y={y}
            radio={radio}
            lado={papel.lado}
            frente={papel.frente}
            dorso={papel.dorso}
            umbral={UMBRAL_BASE + i * UMBRAL_PASO}
            fuerza={fuerza}
            sentido={i % 2 ? -1 : 1}
          />
        );
      })}
    </group>
  );
}

function Rueda({
  x,
  y,
  radio,
  lado,
  frente,
  dorso,
  umbral,
  fuerza,
  sentido,
}: {
  x: number;
  y: number;
  radio: number;
  lado: number;
  frente: ReturnType<typeof aTextura>;
  dorso: ReturnType<typeof aTextura>;
  umbral: number;
  fuerza: () => number;
  sentido: number;
}) {
  const giro = useRef<Group>(null);
  const brillo = useRef<MeshBasicMaterial>(null);
  const angulo = useRef(0);
  const mapa = texturaResplandor();
  const lado2 = radio * 2 * lado;

  useFrame(({ clock }, dt) => {
    const l = clamp01((fuerza() - umbral) / 0.12);
    angulo.current += dt * l * 9 * sentido;
    if (giro.current) giro.current.rotation.z = angulo.current;
    if (brillo.current) brillo.current.opacity = l * (0.75 + 0.25 * Math.sin(clock.elapsedTime * 22 + umbral * 40));
  });

  return (
    <group position={[x, y, 0.03]}>
      <group ref={giro}>
        <mesh>
          <planeGeometry args={[lado2, lado2]} />
          <meshBasicMaterial map={frente} alphaTest={0.5} />
        </mesh>
        <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.02]}>
          <planeGeometry args={[lado2, lado2]} />
          <meshBasicMaterial map={dorso} alphaTest={0.5} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[radio * 5, radio * 5]} />
        <meshBasicMaterial
          ref={brillo}
          map={mapa}
          color="#FFC04A"
          transparent
          opacity={0}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
