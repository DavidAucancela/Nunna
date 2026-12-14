"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, type Group } from "three";
import { azar, luna } from "../papel";
import { aTextura } from "../texturas";

const RADIO = 520;
const ESTRELLAS = 420;

/**
 * Estrellas y luna del atardecer. Van pegadas a la cámara (están "en el infinito"), así no se
 * acercan al caminar; las montañas las tapan porque escriben profundidad.
 */
export function Firmamento() {
  const grupo = useRef<Group>(null);
  const estrellas = useMemo(() => {
    const r = azar(5);
    const pos = new Float32Array(ESTRELLAS * 3);
    const col = new Float32Array(ESTRELLAS * 3);
    for (let i = 0; i < ESTRELLAS; i++) {
      // Más estrellas arriba, ninguna cerca del horizonte (ahí el cielo todavía arde).
      const elev = ((12 + Math.pow(r(), 0.7) * 70) * Math.PI) / 180;
      const az = r() * Math.PI * 2;
      pos[i * 3] = RADIO * Math.cos(elev) * Math.sin(az);
      pos[i * 3 + 1] = RADIO * Math.sin(elev);
      pos[i * 3 + 2] = -RADIO * Math.cos(elev) * Math.cos(az);
      const brillo = Math.min(1, (elev * 180) / Math.PI / 40) * (0.35 + r() * 0.65);
      col[i * 3] = brillo;
      col[i * 3 + 1] = brillo * 0.94;
      col[i * 3 + 2] = brillo * 0.82;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("color", new BufferAttribute(col, 3));
    return g;
  }, []);
  const mapaLuna = useMemo(() => aTextura(luna()), []);
  const posLuna = useMemo((): [number, number, number] => {
    const elev = (26 * Math.PI) / 180;
    const az = 0.32;
    return [RADIO * 0.9 * Math.cos(elev) * Math.sin(az), RADIO * 0.9 * Math.sin(elev), -RADIO * 0.9 * Math.cos(elev) * Math.cos(az)];
  }, []);

  useFrame(({ camera }) => {
    grupo.current?.position.copy(camera.position);
  });

  return (
    <group ref={grupo}>
      <points geometry={estrellas}>
        <pointsMaterial
          size={2.2}
          sizeAttenuation={false}
          vertexColors
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          fog={false}
          toneMapped={false}
        />
      </points>
      <sprite position={posLuna} scale={[24, 24, 1]}>
        <spriteMaterial map={mapaLuna} fog={false} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
}
