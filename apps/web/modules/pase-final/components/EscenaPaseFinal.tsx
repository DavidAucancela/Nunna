"use client";

import { perfilDelDispositivo, type PerfilCalidad } from "@/lib/pase-final/calidad";
import { useFpsEnDesarrollo } from "../useFps";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import type { Group, Texture } from "three";
import { aLado, giroHacia } from "@/lib/pase-final/camino";
import {
  clamp01,
  lineaDeTiempo,
  protagonismo,
  sPlaza,
  suave,
  type ActorDesfile,
  type PersonajeDesfile,
} from "@/lib/pase-final/escena";
import { camara } from "@/lib/pase-final/progreso";
import { ALTO_ELEMENTO, cielo, elemento, recortePapel, type Recorte } from "../papel";
import { aTextura } from "../texturas";
import { CamaraPase } from "./CamaraPase";
import { Calle } from "./Calle";
import { Confeti } from "./Confeti";
import { Figura, Halo, PlanoPapel, type ArteFigura } from "./Figura";
import { Firmamento } from "./Firmamento";
import { Publico } from "./Publico";

const ALTO_PERSONAJE = 2.15;
const NIEBLA = "#B0675C";

function arteDe(rec: Recorte, alto: number): ArteFigura {
  return { frente: aTextura(rec.frente), dorso: aTextura(rec.dorso), aspecto: rec.aspecto, alto };
}

interface Props {
  actores: ActorDesfile[];
  personajes: PersonajeDesfile[];
  reducido: boolean;
  /** Se llama cuando la escena pintó su primer cuadro (para disolver la cortina de carga). */
  alPintar?: (() => void) | undefined;
}

/** El pase final en 3D: la calle de papel, el público, el desfile y la cámara que lo recorre. */
export function EscenaPaseFinal({ actores, personajes, reducido, alPintar }: Props) {
  // Esta escena solo se monta en el cliente (import dinámico sin SSR), así que `window` existe.
  const perfil = useMemo(() => perfilDelDispositivo(), []);
  useFpsEnDesarrollo();
  return (
    <Canvas
      flat
      dpr={[1, perfil.dprMax]}
      camera={{ fov: 62, near: 0.1, far: 800, position: [0, 1.6, 0] }}
      gl={{ antialias: perfil.antialias, powerPreference: "high-performance" }}
    >
      <Suspense fallback={null}>
        <Contenido actores={actores} personajes={personajes} reducido={reducido} alPintar={alPintar} perfil={perfil} />
      </Suspense>
    </Canvas>
  );
}

function Contenido({ actores, personajes, reducido, alPintar, perfil }: Props & { perfil: PerfilCalidad }) {
  const nudos = useMemo(() => lineaDeTiempo(actores), [actores]);
  const plaza = sPlaza(actores);
  const fondo = useMemo(() => aTextura(cielo()), []);

  // Las figuras de los personajes salen de sus recortes con transparencia; se les pone el
  // borde de papel aquí, una sola vez.
  const imagenes = useTexture(personajes.map((p) => p.imagen)) as Texture[];
  const artePersonaje = useMemo(() => {
    const m = new Map<string, ArteFigura>();
    personajes.forEach((p, i) => {
      const img = imagenes[i]?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
      if (img) m.set(p.slug, arteDe(recortePapel(img), ALTO_PERSONAJE));
    });
    return m;
  }, [personajes, imagenes]);
  const arteElemento = useMemo(() => {
    const m = new Map<string, ArteFigura>();
    for (const a of actores) if (a.tipo === "elemento") m.set(a.id, arteDe(elemento(a.id), ALTO_ELEMENTO[a.id] ?? 2.2));
    return m;
  }, [actores]);

  const fiesta = useMemo(() => {
    const banda = actores.find((a) => a.id === "banda");
    const castillo = actores.find((a) => a.id === "castillo");
    return () => {
      const enBanda = banda ? protagonismo(banda.s - camara.s) : 0;
      const enCastillo = castillo ? protagonismo(castillo.s - camara.s) : 0;
      const enPlaza = suave((camara.s - (plaza - 12)) / 10);
      return clamp01(0.15 + 0.6 * Math.max(enBanda, enCastillo) + 0.85 * enPlaza);
    };
  }, [actores, plaza]);

  return (
    <>
      <primitive attach="background" object={fondo} />
      <fog attach="fog" args={[NIEBLA, 26, 165]} />
      <hemisphereLight args={["#FFE2BE", "#4A3A5A", 1.35]} />
      <directionalLight position={[-30, 40, 30]} intensity={1.1} color="#FFC58A" />

      <Firmamento />
      <CamaraPase actores={actores} nudos={nudos} reducido={reducido} />
      <Calle plaza={plaza} balconeros={perfil.balconeros} />
      <Publico plaza={plaza} reducido={reducido} fraccion={perfil.publico} cruzan={perfil.cruzan} />
      {actores.map((a) => {
        const arte = a.tipo === "personaje" ? artePersonaje.get(a.id) : arteElemento.get(a.id);
        return arte ? <Figura key={a.id} actor={a} arte={arte} reducido={reducido} /> : null;
      })}
      <ComparsaEnLaPlaza personajes={personajes} arte={artePersonaje} plaza={plaza} reducido={reducido} />
      {!reducido && <Confeti cantidad={fiesta} />}
      <PrimerCuadro alPintar={alPintar} />
    </>
  );
}

function PrimerCuadro({ alPintar }: { alPintar?: (() => void) | undefined }) {
  const avisado = useRef(false);
  useFrame(() => {
    if (avisado.current) return;
    avisado.current = true;
    alPintar?.();
  });
  return null;
}

/**
 * El gran final: los 6 personajes se reúnen en la plaza, en arco, y se levantan uno tras otro
 * mientras la cámara entra; ahí bailan todos juntos.
 */
function ComparsaEnLaPlaza({
  personajes,
  arte,
  plaza,
  reducido,
}: {
  personajes: PersonajeDesfile[];
  arte: Map<string, ArteFigura>;
  plaza: number;
  reducido: boolean;
}) {
  const n = personajes.length;
  // Hasta 7 caben en un arco; con la colección completa (12) se ponen en dos filas, alternando
  // adelante y atrás, para que ninguno tape a otro ni se salga de la calle.
  const filas = n > 7 ? 2 : 1;
  // Con dos filas las figuras se achican para que las de atrás se vean en los huecos de las de adelante.
  const escala = filas === 2 ? 0.8 : 1;
  const columnas = Math.ceil(n / filas);
  const medio = (columnas - 1) / 2;
  // Las figuras se levantan una tras otra a lo largo de ~12 m de cámara, sean 6 o 12.
  const pasoEntrada = n > 1 ? 12 / (n - 1) : 0;
  return (
    <group>
      {personajes.map((p, k) => {
        const a = arte.get(p.slug);
        if (!a) return null;
        const col = Math.floor(k / filas);
        const fila = k % filas;
        const lateral = (col - medio) * 1.9 + (fila === 1 ? 0.95 : 0);
        const s = plaza + 7.5 - Math.abs(col - medio) * 0.8 + fila * 2.2;
        return (
          <EnLaPlaza
            key={p.slug}
            arte={a}
            color={p.color}
            s={s}
            lateral={lateral}
            desde={plaza - 16 + k * pasoEntrada}
            fase={k * 0.9}
            escala={escala}
            reducido={reducido}
          />
        );
      })}
    </group>
  );
}

function EnLaPlaza({
  arte,
  color,
  s,
  lateral,
  desde,
  fase,
  escala,
  reducido,
}: {
  arte: ArteFigura;
  color: string;
  s: number;
  lateral: number;
  /** A partir de qué posición de la cámara se levanta. */
  desde: number;
  fase: number;
  /** 1 = tamaño normal; menos con la colección completa (dos filas). */
  escala: number;
  reducido: boolean;
}) {
  const grupo = useRef<Group>(null);
  const pivote = useRef<Group>(null);
  const [x, z] = useMemo(() => aLado(s, lateral), [s, lateral]);
  const levantado = useRef(0);

  useEffect(() => {
    if (grupo.current) grupo.current.position.set(x, 0, z);
  }, [x, z]);

  useFrame(({ camera, clock }) => {
    const g = grupo.current;
    const pv = pivote.current;
    if (!g || !pv) return;
    const a = clamp01((camara.s - desde) / 3);
    levantado.current = suave(a) * 0.7;
    g.visible = a > 0;
    if (!g.visible) return;
    const e = suave(a);
    g.rotation.y = giroHacia(x, z, camera.position.x, camera.position.z);
    g.scale.setScalar(1.12 * escala);
    pv.rotation.set(-(1 - e) * (Math.PI / 2), 0, reducido ? 0 : Math.sin(clock.elapsedTime * 3.3 + fase) * 0.08 * e);
    pv.position.y = reducido ? 0 : Math.abs(Math.sin(clock.elapsedTime * 3.3 + fase)) * 0.14 * e;
  });

  return (
    <group ref={grupo} visible={false}>
      <Halo ancho={arte.alto * arte.aspecto} alto={arte.alto} color={color} fuerza={() => levantado.current} />
      <group ref={pivote}>
        <PlanoPapel arte={arte} />
      </group>
    </group>
  );
}
