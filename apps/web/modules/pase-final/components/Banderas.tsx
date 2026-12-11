"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, PlaneGeometry, type BufferAttribute } from "three";
import { bandera } from "../papel";
import { aTextura } from "../texturas";

export interface BanderaPos {
  x: number;
  y: number;
  z: number;
  giro: number;
  escala: number;
  /** Largo del asta; 0 si la bandera sale de un balcón. */
  asta: number;
  /** Altura donde nace el asta (0 = el suelo; en un tejado, la altura del alero). */
  base: number;
}

const DIVISIONES = 12;

/** Banderas nacionales ondeando. Dos mallas compartidas con la onda en distinta fase. */
export function Banderas({ lista }: { lista: BanderaPos[] }) {
  const mapa = useMemo(() => aTextura(bandera()), []);
  const mallas = useMemo(
    () =>
      [0, 2.1].map((fase) => {
        const g = new PlaneGeometry(1.5, 1, DIVISIONES, 1);
        g.translate(0.75, 0, 0);
        return { g, base: Float32Array.from(g.attributes.position!.array), fase };
      }),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    for (const { g, base, fase } of mallas) {
      const pos = g.attributes.position as BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3]!;
        pos.setZ(i, Math.sin(x * 4.2 - t * 4 + fase) * 0.1 * (x / 1.5));
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    }
  });

  return (
    <group>
      {lista.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]} rotation={[0, b.giro, 0]}>
          {b.asta > 0 && (
            <mesh position={[0, b.base + b.asta / 2, 0]}>
              <cylinderGeometry args={[0.05, 0.07, b.asta, 8]} />
              <meshLambertMaterial color="#CFC3AA" />
            </mesh>
          )}
          <mesh geometry={mallas[i % 2]!.g} position={[0, b.y, 0]} scale={b.escala}>
            <meshLambertMaterial map={mapa} alphaTest={0.5} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
