"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DoubleSide, Object3D, type InstancedMesh } from "three";
import { aLado } from "@/lib/pase-final/camino";
import { camara } from "@/lib/pase-final/progreso";

const N = 220;
const COLORES = ["#B8312F", "#C89B3C", "#F7D154", "#2F8F6B", "#7B3FA0", "#E7779A", "#2F5D8A", "#FFF6E0"];

interface Props {
  /** 0..1: cuánto confeti cae ahora (se lee en cada cuadro). */
  cantidad: () => number;
}

/** Papel picado que cae delante de la cámara; la cantidad sube con la banda y en la plaza. */
export function Confeti({ cantidad }: Props) {
  const ref = useRef<InstancedMesh>(null);
  const o = useMemo(() => new Object3D(), []);
  const p = useMemo(
    () =>
      Array.from({ length: N }, () => ({
        ds: 2 + Math.random() * 16,
        lat: (Math.random() - 0.5) * 10,
        y: Math.random() * 7,
        caida: 0.5 + Math.random() * 0.7,
        giro: Math.random() * 6,
        vel: 1 + Math.random() * 3,
        sBase: 0,
      })),
    []
  );

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const c = new Color();
    for (let i = 0; i < N; i++) m.setColorAt(i, c.set(COLORES[i % COLORES.length] ?? "#C89B3C"));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }, delta) => {
    const m = ref.current;
    if (!m) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const visibles = Math.round(N * cantidad());
    p.forEach((q, i) => {
      q.y -= q.caida * dt;
      // Al tocar el suelo, o si la cámara lo dejó atrás o retrocedió mucho, vuelve a caer delante.
      const delante = q.sBase + q.ds - camara.s;
      if (q.y < 0 || delante < -1 || delante > 24) {
        q.y = 5 + Math.random() * 3;
        q.sBase = camara.s;
        q.ds = 2 + Math.random() * 16;
        q.lat = (Math.random() - 0.5) * 10;
      }
      if (i >= visibles) {
        o.scale.setScalar(0);
      } else {
        const [x, z] = aLado(q.sBase + q.ds, q.lat + Math.sin(t * 1.3 + i) * 0.3);
        o.position.set(x, q.y, z);
        o.rotation.set(t * q.vel + q.giro, t * q.vel * 0.7, q.giro);
        o.scale.setScalar(1);
      }
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <planeGeometry args={[0.07, 0.05]} />
      <meshBasicMaterial side={DoubleSide} />
    </instancedMesh>
  );
}
