"use client";

import { Suspense, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { AdditiveBlending, Color, type CanvasTexture, type Group, type Mesh, type MeshBasicMaterial } from "three";
import { aLado, giroHacia } from "@/lib/pase-final/camino";
import {
  D_APARECE,
  aparicion,
  clamp01,
  lateralFigura,
  protagonismo,
  suave,
  type ActorDesfile,
} from "@/lib/pase-final/escena";
import { camara, vaca } from "@/lib/pase-final/progreso";
import { texturaResplandor } from "../texturas";
import { Chispas, type ModoChispas } from "./Chispas";
import { RuedasCastillo } from "./RuedasCastillo";
import { Saltadores } from "./Saltadores";

export interface ArteFigura {
  frente: CanvasTexture;
  dorso: CanvasTexture;
  aspecto: number;
  /** Alto con el que se muestra (m). */
  alto: number;
}

/** Sale con un pequeño rebote, como un recorte de papel que se endereza. */
function rebote(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const t = clamp01(x);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** Caída con bote al tocar el suelo. */
function caida(x: number): number {
  const t = clamp01(x);
  if (t < 0.7) return (t / 0.7) ** 2;
  const u = (t - 0.7) / 0.3;
  return 1 - Math.sin(u * Math.PI) * 0.08;
}

function hash(texto: string): number {
  let h = 0;
  for (const ch of texto) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (Math.abs(h) % 1000) / 1000;
}

/** Recorte de papel con frente y dorso de cartón, apoyado en sus pies. */
export function PlanoPapel({ arte }: { arte: ArteFigura }) {
  const ancho = arte.alto * arte.aspecto;
  return (
    <group>
      <mesh position={[0, arte.alto / 2, 0]}>
        <planeGeometry args={[ancho, arte.alto]} />
        <meshBasicMaterial map={arte.frente} alphaTest={0.5} />
      </mesh>
      <mesh position={[0, arte.alto / 2, -0.01]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[ancho, arte.alto]} />
        <meshBasicMaterial map={arte.dorso} alphaTest={0.5} />
      </mesh>
    </group>
  );
}

const BLANCO = new Color("#FFFFFF");

/**
 * Halo del color del personaje detrás de la figura y un charco de luz a sus pies: el "foco"
 * que la destaca mientras baila delante. `fuerza` (0..1) se lee en cada cuadro.
 */
export function Halo({ ancho, alto, color, fuerza }: { ancho: number; alto: number; color: string; fuerza: () => number }) {
  const aura = useRef<MeshBasicMaterial>(null);
  const halo = useRef<MeshBasicMaterial>(null);
  const charco = useRef<MeshBasicMaterial>(null);
  const mapa = texturaResplandor();
  // Aclarado: con mezcla aditiva un color oscuro casi no brilla.
  const tinte = useMemo(() => new Color(color).lerp(BLANCO, 0.4), [color]);
  useFrame(({ clock }) => {
    const f = fuerza();
    const respira = 0.85 + 0.15 * Math.sin(clock.elapsedTime * 2.2);
    if (aura.current) aura.current.opacity = 0.75 * f;
    if (halo.current) halo.current.opacity = 0.9 * f * respira;
    if (charco.current) charco.current.opacity = 0.7 * f;
  });
  const r = Math.max(1.5, ancho * 1.1);
  const material = (ref: typeof aura, niebla: boolean) => (
    <meshBasicMaterial
      ref={ref}
      map={mapa}
      color={tinte}
      transparent
      opacity={0}
      blending={AdditiveBlending}
      depthWrite={false}
      fog={niebla}
      toneMapped={false}
    />
  );
  return (
    <>
      {/* Aura pegada al contorno (contraluz) y resplandor amplio detrás. */}
      <mesh position={[0, alto * 0.55, -0.2]}>
        <planeGeometry args={[ancho * 1.35 + 0.5, alto * 1.3]} />
        {material(aura, false)}
      </mesh>
      <mesh position={[0, alto * 0.62, -0.4]}>
        <planeGeometry args={[ancho * 2.4 + 2.4, alto * 2.1]} />
        {material(halo, false)}
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[r * 2, r * 2]} />
        {material(charco, true)}
      </mesh>
    </>
  );
}

/** El modelo 3D de la pieza, cuando exista: ocupa el lugar del recorte con la misma animación. */
// Los modelos llegan a escala real: 1 unidad = 1 m, pies en y = 0 (docs/PLAN-RECORRIDO-3D.md §3.2).
function Modelo({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const copia = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={copia} />;
}

function chispasDe(actor: ActorDesfile, arte: ArteFigura): { modo: ModoChispas; origenes: [number, number, number][] } | null {
  if (actor.tipo !== "elemento") return null;
  const w = arte.alto * arte.aspecto;
  if (actor.id === "chamiza") return { modo: "brasas", origenes: [[0, arte.alto * 0.55, 0.05]] };
  if (actor.id === "castillo")
    return {
      modo: "fuegos",
      origenes: [0.2, 0.5, 0.78].flatMap((v): [number, number, number][] => [
        [-w * 0.3, arte.alto * v, 0.1],
        [w * 0.3, arte.alto * v, 0.1],
      ]),
    };
  if (actor.id === "vaca-loca")
    return {
      modo: "bengala",
      origenes: [
        [-w * 0.35, arte.alto * 0.92, 0.1],
        [-w * 0.24, arte.alto * 0.93, 0.1],
      ],
    };
  return null;
}

interface Props {
  actor: ActorDesfile;
  arte: ArteFigura;
  reducido: boolean;
}

/**
 * Una figura del desfile. Todo depende de su distancia a la cámara (así el scroll hacia atrás
 * deshace la animación): aparece a lo lejos con su entrada propia (se levanta del suelo, gira,
 * cruza desde detrás de las casas o cae), sale al centro de la calle y baila mientras la cámara
 * la mira, y vuelve a su acera antes de que la cámara pase.
 */
export function Figura({ actor, arte, reducido }: Props) {
  const grupo = useRef<Group>(null);
  const pivote = useRef<Group>(null);
  const sombra = useRef<Mesh>(null);
  const fase = useMemo(() => hash(actor.id) * Math.PI * 2, [actor.id]);
  const chispas = useMemo(() => chispasDe(actor, arte), [actor, arte]);
  const intensidad = useRef(0);
  const foco = useRef(0);
  const baila = actor.tipo === "personaje" || actor.id === "banda" || actor.id === "prioste";

  useFrame(({ camera, clock }) => {
    const g = grupo.current;
    const pv = pivote.current;
    if (!g || !pv) return;
    const d = actor.s - camara.s;
    const visible = d < D_APARECE + 2 && d > -8;
    g.visible = visible;
    if (!visible) {
      intensidad.current = 0;
      foco.current = 0;
      if (actor.id === "vaca-loca") vaca.fuerza = 0;
      return;
    }
    const t = clock.elapsedTime;
    const a = aparicion(d);
    const c = protagonismo(d);
    const e = reducido ? suave(a) : rebote(a);

    let lateral = lateralFigura(actor, d);
    let y = 0;
    let inclinacion = 0;
    let giroExtra = 0;
    switch (actor.entrada) {
      case "brota":
        inclinacion = -(1 - e) * (Math.PI / 2);
        break;
      case "gira":
        giroExtra = (1 - e) * (Math.PI / 2);
        break;
      case "cruza":
        lateral += (1 - suave(a)) * 6.5;
        break;
      case "cae":
        y = (1 - (reducido ? suave(a) : caida(a))) * 6;
        break;
    }
    let balanceo = 0;
    if (!reducido) {
      if (actor.tipo === "elemento" && actor.id === "vaca-loca") {
        // La vaca loca corre de una acera a la otra.
        lateral -= c * (LATERAL_VACA + Math.sin(t * 1.5 + fase) * 3.2);
        balanceo = Math.sin(t * 9) * 0.05 * c;
      } else if (baila) {
        const ritmo = t * 3.3 + fase;
        y += Math.abs(Math.sin(ritmo)) * 0.16 * c;
        balanceo = Math.sin(ritmo) * 0.09 * c;
      }
    }
    const [px, pz] = aLado(actor.s, actor.lado * lateral);
    g.position.set(px, 0, pz);
    if (actor.tipo === "elemento" && actor.id === "vaca-loca") {
      // El público se aparta de su camino (ver Publico).
      vaca.x = px;
      vaca.z = pz;
      vaca.fuerza = c;
    }
    g.rotation.y = giroHacia(px, pz, camera.position.x, camera.position.z) + giroExtra * actor.lado;
    // Crece al salir a bailar: la figura llena el encuadre mientras la cámara la mira.
    const crece = 1 + (baila ? 0.28 : 0.1) * c;
    const llama = actor.tipo === "elemento" && actor.id === "chamiza" && !reducido;
    g.scale.set(crece, crece * (llama ? 1 + Math.sin(t * 9) * 0.035 + Math.sin(t * 13.7) * 0.025 : 1), crece);
    pv.position.y = y;
    pv.rotation.set(inclinacion, 0, balanceo);
    if (sombra.current) {
      const m = sombra.current.material as MeshBasicMaterial;
      m.opacity = 0.5 * a * (1 - Math.min(1, y / 6));
    }
    intensidad.current = reducido ? 0 : actor.tipo === "elemento" && actor.id === "chamiza" ? a : c;
    foco.current = c;
  });

  const ancho = arte.alto * arte.aspecto;
  return (
    <group ref={grupo} visible={false}>
      <mesh ref={sombra} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[Math.max(0.6, ancho * 0.42), 24]} />
        <meshBasicMaterial color="#1A0E08" transparent opacity={0} depthWrite={false} />
      </mesh>
      {actor.tipo === "personaje" && (
        <Halo ancho={ancho} alto={arte.alto} color={actor.personaje.color} fuerza={() => foco.current} />
      )}
      <group ref={pivote}>
        {actor.modelo ? (
          <Suspense fallback={<PlanoPapel arte={arte} />}>
            <Modelo url={actor.modelo} />
          </Suspense>
        ) : (
          <PlanoPapel arte={arte} />
        )}
        {actor.tipo === "elemento" && actor.id === "castillo" && !actor.modelo && (
          <RuedasCastillo arte={arte} fuerza={() => foco.current} />
        )}
        {chispas && <Chispas modo={chispas.modo} origenes={chispas.origenes} intensidad={() => intensidad.current} />}
      </group>
      {actor.tipo === "elemento" && actor.id === "chamiza" && (
        <Saltadores ancho={ancho} fuerza={() => intensidad.current} reducido={reducido} />
      )}
    </group>
  );
}

const LATERAL_VACA = 1.2;
