"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Object3D, PlaneGeometry, SRGBColorSpace, type InstancedMesh } from "three";
import { aLado, centro } from "@/lib/pase-final/camino";
import { PRIMERA_PARADA, TRAMO } from "@/lib/pase-final/escena";
import { camara, vaca } from "@/lib/pase-final/progreso";
import { hayPuesto, puestosDe } from "@/lib/pase-final/puestos";
import { ADULTOS_PERSONA, VARIANTES_PERSONA, azar, persona } from "../papel";

const ALTO_ADULTO = 1.68;
/** La gente se aparta de la vaca loca dentro de este radio (m) y hasta tanto (m). */
const RADIO_VACA = 5;
const APARTA_MAX = 2.2;

interface Persona {
  x: number;
  z: number;
  s: number;
  alto: number;
  fase: number;
  /** Salta más (los que tienen los brazos arriba). */
  euforia: number;
  /** Si cruza la calle de acera a acera: velocidad (m/s); 0 si se queda en su sitio. */
  cruza: number;
}

interface Props {
  plaza: number;
  reducido: boolean;
  /** Fracción del público que se dibuja (0..1), según la calidad del dispositivo. */
  fraccion: number;
  /** Si hay gente que cruza la calle. */
  cruzan: boolean;
}

/**
 * La gente en las aceras: siluetas de papel en dos filas y un corro alrededor de la plaza.
 * Una malla instanciada por variante (32 en total). Miran a la cámara —quien recorre el pase
 * es parte de la comparsa— y dan saltitos cuando está cerca.
 */
export function Publico({ plaza, reducido, fraccion, cruzan }: Props) {
  const variantes = useMemo(
    () =>
      Array.from({ length: VARIANTES_PERSONA }, (_, v) => {
        const rec = persona(v, 500 + v * 13);
        const mapa = new CanvasTexture(rec.frente);
        mapa.colorSpace = SRGBColorSpace;
        const geo = new PlaneGeometry(rec.aspecto, 1);
        geo.translate(0, 0.5, 0);
        return { mapa, geo, talla: rec.talla, euforia: rec.euforia };
      }),
    []
  );

  const grupos = useMemo(() => {
    const r = azar(9090);
    const puestos = puestosDe(plaza);
    const porVariante: Persona[][] = variantes.map(() => []);
    const agregar = (x: number, z: number, s: number, v: number) => {
      const variante = variantes[v];
      const fila = porVariante[v];
      if (!variante || !fila) return;
      fila.push({
        x,
        z,
        s,
        alto: ALTO_ADULTO * variante.talla * (0.93 + r() * 0.14),
        fase: r() * Math.PI * 2,
        euforia: variante.euforia,
        cruza: 0,
      });
    };
    for (const lado of [-1, 1] as const) {
      for (let s = 3; s < plaza - 8; s += 0.85 + r() * 0.6) {
        if (r() < 0.9 && !hayPuesto(puestos, s, lado)) {
          const [x, z] = aLado(s, lado * (4.75 + r() * 0.45));
          agregar(x, z, s, Math.floor(r() * VARIANTES_PERSONA));
        }
        if (r() < 0.8 && !hayPuesto(puestos, s, lado, 2.4)) {
          const [x, z] = aLado(s + 0.6, lado * (5.8 + r() * 0.7));
          // Atrás, solo adultos (los niños delante).
          agregar(x, z, s, ADULTOS_PERSONA[Math.floor(r() * ADULTOS_PERSONA.length)] ?? 0);
        }
        // Tercera fila, pegada a las casas: se ven asomar las cabezas.
        if (r() < 0.6 && !hayPuesto(puestos, s, lado, 2.8)) {
          const [x, z] = aLado(s + 0.3, lado * (6.85 + r() * 0.3));
          agregar(x, z, s, ADULTOS_PERSONA[Math.floor(r() * ADULTOS_PERSONA.length)] ?? 0);
        }
      }
    }
    // Quienes cruzan la calle de una acera a la otra, lejos de donde se detienen las figuras.
    for (let k = 0; k < 16; k++) {
      const s = 8 + r() * (plaza - 24);
      const m = (((s - PRIMERA_PARADA) % TRAMO) + TRAMO) % TRAMO;
      if (m < 5 || m > TRAMO - 5) continue;
      const v = Math.floor(r() * VARIANTES_PERSONA);
      agregar(0, 0, s, v);
      const ultimo = porVariante[v]?.at(-1);
      if (ultimo) ultimo.cruza = 0.45 + r() * 0.45;
    }
    // Corro en la plaza, abierto hacia la calle.
    const [px, pz] = centro(plaza + 10);
    for (let k = 0; k < 96; k++) {
      const ang = -Math.PI * 0.55 + ((k % 48) / 47) * Math.PI * 1.1 + (r() - 0.5) * 0.05;
      const radio = (k < 48 ? 12.5 : 16) + r() * 2.5;
      agregar(px + Math.sin(ang) * radio, pz - Math.cos(ang) * radio + 4, plaza + 10, Math.floor(r() * VARIANTES_PERSONA));
    }
    // Menos público en dispositivos modestos: `fase` es uniforme en [0, 2π), así que conserva una muestra pareja.
    return porVariante.map((fila) =>
      fila.filter((p) => (cruzan || p.cruza === 0) && p.fase / (Math.PI * 2) < fraccion)
    );
  }, [plaza, variantes, fraccion, cruzan]);

  return (
    <group>
      {variantes.map((v, i) => (
        <Fila key={i} geo={v.geo} mapa={v.mapa} personas={grupos[i] ?? []} reducido={reducido} />
      ))}
    </group>
  );
}

function Fila({ geo, mapa, personas, reducido }: { geo: PlaneGeometry; mapa: CanvasTexture; personas: Persona[]; reducido: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  const o = useMemo(() => new Object3D(), []);

  useFrame(({ camera, clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = clock.elapsedTime;
    personas.forEach((p, i) => {
      const dist = Math.abs(p.s - camara.s);
      const cerca = dist < 30;
      // Se entusiasman cuando la cámara pasa a su lado: saltan más y se bambolean.
      const reaccion = 1 - Math.min(1, dist / 14);
      const brinco = 1 + 2.2 * reaccion * reaccion;
      const salto = !reducido && cerca ? Math.abs(Math.sin(t * 4.2 + p.fase)) * 0.09 * p.euforia * brinco : 0;
      let x = p.x;
      let z = p.z;
      let visible = 1;
      let paso = 0;
      if (p.cruza > 0 && !reducido) {
        // Camina de una acera a la otra y vuelve.
        const u = (t * p.cruza) / 10.6 + p.fase / 6.2832;
        const f = u % 2;
        const lateral = -5.3 + 10.6 * (f < 1 ? f : 2 - f);
        [x, z] = aLado(p.s, lateral);
        paso = Math.abs(Math.sin(t * 6.5 + p.fase)) * 0.06;
        // No se cruza con la cámara.
        const delante = p.s - camara.s;
        if (delante < 3 && delante > -2 && Math.abs(lateral) < 2.2) visible = 0;
      }
      // Se aparta de la vaca loca cuando viene corriendo: más cerca, más se echa atrás (y se asusta saltando).
      let susto = 0;
      if (vaca.fuerza > 0.02 && !reducido) {
        const vx = x - vaca.x;
        const vz = z - vaca.z;
        const dv = Math.hypot(vx, vz);
        if (dv < RADIO_VACA) {
          const k = (1 - dv / RADIO_VACA) ** 1.5 * vaca.fuerza;
          const norma = dv > 0.01 ? 1 / dv : 0;
          x += vx * norma * k * APARTA_MAX;
          z += vz * norma * k * APARTA_MAX;
          susto = k;
        }
      }
      o.position.set(x, salto + paso + susto * Math.abs(Math.sin(t * 9 + p.fase)) * 0.14, z);
      o.rotation.set(0, Math.atan2(camera.position.x - x, camera.position.z - z), cerca && !reducido ? Math.sin(t * 3.1 + p.fase) * 0.05 * p.euforia * (0.4 + reaccion) : 0);
      o.scale.setScalar(p.alto * visible);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[geo, undefined, personas.length]} frustumCulled={false}>
      <meshBasicMaterial map={mapa} alphaTest={0.5} />
    </instancedMesh>
  );
}
