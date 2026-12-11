"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Object3D,
  type InstancedMesh,
  type PointsMaterial,
} from "three";
import { aLado, centro, giroHacia, giroHaciaLaCalle } from "@/lib/pase-final/camino";
import { ALTO_FAROL, ALTO_PENDON, ALTURA_LINTERNA, PROVINCIAS_PENDON, adoquin, azar, baranda, capilla, cordillera, fachada, farol, iglesia, pendon, tienda, toldoRayado, type Fachada } from "../papel";
import { aTextura, texturaResplandor } from "../texturas";
import { Balconeros } from "./Balconeros";
import { Banderas, type BanderaPos } from "./Banderas";
import { Puestos } from "./Puestos";

const textura = aTextura;

const ANCHO_SUELO = 90;
const ACERA_DESDE = 4.3;
const ACERA_ANCHO = 2.9;
const FACHADA_LATERAL = 7.6;
const SEGUNDA_FILA = 13;
const VARIANTES_CASA = 10;
const VARIANTES_TIENDA = 5;
const VARIANTES_CAPILLA = 1;

interface Props {
  /** Dónde termina la calle y empieza la plaza (m). */
  plaza: number;
}

/** La calle entera: suelo, aceras, casas a los dos lados, plaza con iglesia, cordillera y banderines. */
export function Calle({ plaza }: Props) {
  return (
    <group>
      <Suelo plaza={plaza} />
      <Aceras plaza={plaza} />
      <Casas plaza={plaza} />
      <Puestos plaza={plaza} />
      <Plaza plaza={plaza} />
      <Cordillera plaza={plaza} />
      <Banderines plaza={plaza} />
      <Faroles plaza={plaza} />
    </group>
  );
}

function Suelo({ plaza }: Props) {
  const largo = plaza + 320;
  const mapa = useMemo(() => textura(adoquin(), [ANCHO_SUELO / 2.4, largo / 2.4]), [largo]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -(largo / 2 - 40)]}>
      <planeGeometry args={[ANCHO_SUELO, largo]} />
      <meshLambertMaterial map={mapa} />
    </mesh>
  );
}

function Aceras({ plaza }: Props) {
  const ref = useRef<InstancedMesh>(null);
  const tramos = useMemo(() => {
    const lista: { x: number; z: number; giro: number }[] = [];
    for (let s = -30; s < plaza - 6; s += 4) {
      for (const lado of [-1, 1] as const) {
        const [x, z] = aLado(s + 2, lado * (ACERA_DESDE + ACERA_ANCHO / 2));
        const [ax, az] = centro(s);
        const [bx, bz] = centro(s + 4);
        lista.push({ x, z, giro: Math.atan2(bx - ax, bz - az) });
      }
    }
    return lista;
  }, [plaza]);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    tramos.forEach((t, i) => {
      o.position.set(t.x, 0.07, t.z);
      o.rotation.set(0, t.giro, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [tramos]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, tramos.length]}>
      <boxGeometry args={[ACERA_ANCHO, 0.14, 4.05]} />
      <meshLambertMaterial color="#7A6656" />
    </instancedMesh>
  );
}

/** Un edificio con volumen: fachada de papel, paredes laterales, alero, balcón o toldo. */
function FachadaPapel({ f, mapa, x, z, giro, tinte = "#ffffff", escala = 1, profundidad = 6 }: {
  f: Fachada;
  mapa: CanvasTexture;
  x: number;
  z: number;
  giro: number;
  tinte?: string;
  escala?: number;
  profundidad?: number;
}) {
  const lateral = useMemo(() => new Color(f.pared).multiplyScalar(0.62), [f.pared]);
  const ancho = f.ancho;
  const conAlero = f.tipo === "casa" || f.tipo === "tienda";
  const anchoBalcon = ancho * 0.82;
  const barandal = useMemo(
    () => (f.piso2 !== null ? aTextura(baranda(), [Math.max(2, Math.round(anchoBalcon / 0.9)), 1]) : null),
    [f.piso2, anchoBalcon]
  );
  const anchoToldo = ancho * 0.8;
  const toldo = useMemo(
    () => (f.toldo !== null ? aTextura(toldoRayado(f.acento), [Math.round(anchoToldo * 1.2), 1]) : null),
    [f.toldo, f.acento, anchoToldo]
  );
  return (
    <group position={[x, 0, z]} rotation={[0, giro, 0]} scale={escala}>
      <mesh position={[0, f.alto / 2, 0]}>
        <planeGeometry args={[ancho, f.alto]} />
        <meshLambertMaterial map={mapa} color={tinte} alphaTest={0.5} side={DoubleSide} />
      </mesh>
      {/* Paredes laterales: se ven donde un edificio sobresale de su vecino. */}
      {[-1, 1].map((lado) => (
        <mesh key={lado} position={[(lado * (ancho - 0.1)) / 2, f.alto * 0.45, -profundidad / 2]} rotation={[0, (lado * Math.PI) / 2, 0]}>
          <planeGeometry args={[profundidad, f.alto * 0.9]} />
          <meshLambertMaterial color={lateral} side={DoubleSide} />
        </mesh>
      ))}
      {conAlero && (
        <mesh position={[0, f.alto - 0.5, 0.55]} rotation={[0.17, 0, 0]}>
          <boxGeometry args={[ancho + 0.5, 0.14, 1.2]} />
          <meshLambertMaterial color="#9E4A2C" />
        </mesh>
      )}
      {f.piso2 !== null && barandal && (
        <group position={[0, f.piso2, 0]}>
          <mesh position={[0, -0.05, 0.4]}>
            <boxGeometry args={[anchoBalcon, 0.1, 0.8]} />
            <meshLambertMaterial color="#5A3520" />
          </mesh>
          <mesh position={[0, 0.3, 0.78]}>
            <planeGeometry args={[anchoBalcon, 0.6]} />
            <meshLambertMaterial map={barandal} alphaTest={0.5} side={DoubleSide} />
          </mesh>
          {[-1, 1].map((lado) => (
            <mesh key={lado} position={[(lado * anchoBalcon) / 2, 0.3, 0.4]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.8, 0.6]} />
              <meshLambertMaterial map={barandal} alphaTest={0.5} side={DoubleSide} />
            </mesh>
          ))}
        </group>
      )}
      {f.toldo !== null && toldo && (
        <mesh position={[0, f.toldo - 0.235, 0.71]} rotation={[-Math.PI / 2 + 0.32, 0, 0]}>
          <planeGeometry args={[anchoToldo, 1.5]} />
          <meshLambertMaterial map={toldo} side={DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function Casas({ plaza }: Props) {
  const variantes = useMemo(() => {
    const lista: { f: Fachada; mapa: CanvasTexture }[] = [];
    for (let i = 0; i < VARIANTES_CASA; i++) lista.push({ f: fachada(1000 + i * 37), mapa: null as never });
    for (let i = 0; i < VARIANTES_TIENDA; i++) lista.push({ f: tienda(2000 + i * 53), mapa: null as never });
    for (let i = 0; i < VARIANTES_CAPILLA; i++) lista.push({ f: capilla(), mapa: null as never });
    return lista.map((v) => ({ f: v.f, mapa: textura(v.f.lienzo) }));
  }, []);
  const casas = useMemo(() => {
    const r = azar(4242);
    const lista: { v: number; x: number; z: number; giro: number; fila: 1 | 2; prof: number }[] = [];
    const banderas: BanderaPos[] = [];
    const balconeros: { x: number; y: number; z: number; giro: number; v: number }[] = [];
    for (const lado of [-1, 1] as const) {
      for (const fila of [1, 2] as const) {
        let s = fila === 1 ? -24 : -20;
        let ultimaCapilla = -99;
        while (s < plaza - (fila === 1 ? 8 : 2)) {
          // Casas casi siempre; de vez en cuando una tienda, y una capilla cada tanto.
          const dado = r();
          let v: number;
          if (dado < 0.22) v = VARIANTES_CASA + Math.floor(r() * VARIANTES_TIENDA);
          else if (dado < 0.3 && s - ultimaCapilla > 50) {
            v = VARIANTES_CASA + VARIANTES_TIENDA;
            ultimaCapilla = s;
          } else v = Math.floor(r() * VARIANTES_CASA);
          const ancho = variantes[v]!.f.ancho * (fila === 2 ? 1.35 : 1);
          const medio = s + ancho / 2;
          // Primera fila: algunos edificios se echan hacia atrás, así asoman las paredes laterales.
          const lateral = fila === 1 ? FACHADA_LATERAL + (r() < 0.5 ? 0 : 0.5 + r() * 1.5) : SEGUNDA_FILA + r() * 2;
          const [x, z] = aLado(medio, lado * lateral);
          const giro = giroHaciaLaCalle(medio, lado);
          lista.push({ v, x, z, giro, fila, prof: 5 + r() * 3 });
          // Una bandera nacional saliendo del balcón o de la ventana, en muchas casas.
          const f = variantes[v]!.f;
          if (fila === 1 && f.tipo !== "capilla" && r() < 0.7) {
            const dx = (r() - 0.5) * ancho * 0.5;
            const dz = f.piso2 !== null ? 0.95 : 0.35;
            banderas.push({
              x: x + dx * Math.cos(giro) + dz * Math.sin(giro),
              y: (f.piso2 ?? 3.1) + 0.7,
              z: z - dx * Math.sin(giro) + dz * Math.cos(giro),
              giro,
              escala: 0.8,
              asta: 0,
              base: 0,
            });
          }
          // Otra en el tejado, en asta, y gente asomada a los balcones.
          if (fila === 1 && f.tipo !== "capilla" && r() < 0.35) {
            const dx = (r() - 0.5) * ancho * 0.6;
            banderas.push({
              x: x + dx * Math.cos(giro) + 0.3 * Math.sin(giro),
              y: f.alto + 1.55,
              z: z - dx * Math.sin(giro) + 0.3 * Math.cos(giro),
              giro,
              escala: 0.9,
              asta: 2.4,
              base: f.alto - 0.4,
            });
          }
          if (fila === 1 && f.piso2 !== null && r() < 0.6) {
            const dx = (r() - 0.5) * ancho * 0.5;
            balconeros.push({
              x: x + dx * Math.cos(giro) + 0.5 * Math.sin(giro),
              y: f.piso2,
              z: z - dx * Math.sin(giro) + 0.5 * Math.cos(giro),
              giro,
              v: Math.floor(r() * 1000),
            });
          }
          s += ancho + (fila === 1 ? 0.15 : 1.5 + r() * 3);
        }
      }
    }
    return { lista, banderas, balconeros };
  }, [plaza, variantes]);

  return (
    <group>
      <Banderas lista={casas.banderas} />
      <Balconeros lista={casas.balconeros} />
      {casas.lista.map((c, i) => (
        <FachadaPapel
          key={i}
          f={variantes[c.v]!.f}
          mapa={variantes[c.v]!.mapa}
          x={c.x}
          z={c.z}
          giro={c.giro}
          // La segunda fila, más alta y en sombra: da la profundidad de un diorama por capas.
          tinte={c.fila === 2 ? "#8E7A86" : "#ffffff"}
          escala={c.fila === 2 ? 1.35 : 1}
          profundidad={c.prof}
        />
      ))}
    </group>
  );
}

function Plaza({ plaza }: Props) {
  const templo = useMemo(() => {
    const f = iglesia();
    return { f, mapa: textura(f.lienzo) };
  }, []);
  const laterales = useMemo(
    () =>
      [0, 1, 2, 3].map((i) => {
        const f = fachada(9000 + i * 11);
        return { f, mapa: textura(f.lienzo) };
      }),
    []
  );
  const [cx, cz] = centro(plaza + 24);
  const [vx, vz] = centro(plaza);
  const astas = useMemo<BanderaPos[]>(
    () =>
      [-1, 1].map((lado) => {
        const [x, z] = aLado(plaza + 5, lado * 7);
        return { x, z, giro: giroHaciaLaCalle(plaza + 5, 1), escala: 2.2, asta: 9, base: 0, y: 7.6 };
      }),
    [plaza]
  );
  return (
    <group>
      <Banderas lista={astas} />
      <FachadaPapel f={templo.f} mapa={templo.mapa} x={cx} z={cz} giro={giroHacia(cx, cz, vx, vz)} />
      {laterales.map((l, i) => {
        const lado = i % 2 === 0 ? 1 : -1;
        const s = plaza + 4 + Math.floor(i / 2) * 9;
        const [x, z] = aLado(s, lado * 15);
        return <FachadaPapel key={i} f={l.f} mapa={l.mapa} x={x} z={z} giro={giroHaciaLaCalle(s, lado)} />;
      })}
    </group>
  );
}

/** Tres capas de cordillera al fondo; la última, el Chimborazo nevado. Sin niebla: son el telón. */
function Cordillera({ plaza }: Props) {
  const capas = useMemo(
    () => [
      { s: plaza + 230, ancho: 460, alto: 120, mapa: textura(cordillera(3, "#5E4A78", true)) },
      { s: plaza + 170, ancho: 400, alto: 62, mapa: textura(cordillera(11, "#4A3560")) },
      { s: plaza + 120, ancho: 340, alto: 38, mapa: textura(cordillera(29, "#3A2848")) },
    ],
    [plaza]
  );
  return (
    <group>
      {capas.map((c, i) => {
        const [x, z] = centro(plaza + 20);
        return (
          <mesh key={i} position={[x, c.alto / 2 - 2, z - (c.s - plaza - 20)]}>
            <planeGeometry args={[c.ancho, c.alto]} />
            <meshBasicMaterial map={c.mapa} transparent fog={false} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
}

// Banderines de fiesta con los colores de la bandera: amarillo, azul y rojo.
const COLORES_BANDERIN = ["#FFD100", "#034EA2", "#EF3340", "#FFD100", "#F4F0E6"];
const BANDERINES_POR_CUERDA = 18;

/** Cuerdas de banderines de papel cruzando la calle; se mecen con el viento. */
function Banderines({ plaza }: Props) {
  const ref = useRef<InstancedMesh>(null);
  const { cuerdas, lineas } = useMemo(() => {
    const cuerdas: { ax: number; az: number; bx: number; bz: number; giro: number }[] = [];
    for (let s = 6; s < plaza - 6; s += 12) {
      const [ax, az] = aLado(s, -FACHADA_LATERAL);
      const [bx, bz] = aLado(s, FACHADA_LATERAL);
      cuerdas.push({ ax, az, bx, bz, giro: Math.atan2(bx - ax, bz - az) - Math.PI / 2 });
    }
    // Una línea por tramo de cuerda (LineSegments: pares de puntos).
    const pts: number[] = [];
    for (const c of cuerdas) {
      const N = 16;
      for (let k = 0; k < N; k++) {
        for (const u of [k / N, (k + 1) / N]) {
          pts.push(c.ax + (c.bx - c.ax) * u, alturaCuerda(u), c.az + (c.bz - c.az) * u);
        }
      }
    }
    const lineas = new BufferGeometry();
    lineas.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
    return { cuerdas, lineas };
  }, [plaza]);

  const triangulo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-0.24, 0, 0, 0.24, 0, 0, 0, -0.46, 0]), 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const total = cuerdas.length * BANDERINES_POR_CUERDA;
  const o = useMemo(() => new Object3D(), []);

  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const r = azar(77);
    const color = new Color();
    for (let i = 0; i < total; i++) m.setColorAt(i, color.set(COLORES_BANDERIN[(i + (r() < 0.12 ? 1 : 0)) % COLORES_BANDERIN.length] ?? "#FFD100"));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [total]);

  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = clock.elapsedTime;
    let i = 0;
    for (const c of cuerdas) {
      for (let k = 0; k < BANDERINES_POR_CUERDA; k++, i++) {
        const u = (k + 0.5) / BANDERINES_POR_CUERDA;
        o.position.set(c.ax + (c.bx - c.ax) * u, alturaCuerda(u), c.az + (c.bz - c.az) * u);
        o.rotation.set(Math.sin(t * 2.6 + i * 0.9) * 0.35, c.giro, 0, "YXZ");
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <lineSegments geometry={lineas}>
        <lineBasicMaterial color="#2A1E18" />
      </lineSegments>
      <instancedMesh ref={ref} args={[triangulo, undefined, total]} frustumCulled={false}>
        <meshBasicMaterial side={DoubleSide} />
      </instancedMesh>
    </group>
  );
}

/** Altura de la cuerda (catenaria aproximada): 5,6 m en los extremos, 4,7 m al medio. */
function alturaCuerda(u: number): number {
  return 5.6 - 0.9 * (1 - (2 * u - 1) ** 2);
}

const FAROL_CADA = 12;
const FAROL_LATERAL = 4.75;

/**
 * Faroles coloniales a lo largo de la calle, alternando de acera, con la linterna encendida: un
 * resplandor en la linterna y un charco de luz cálida en el suelo. Miran hacia donde viene la
 * cámara (de frente al caminar, como recortes de un teatrino).
 */
/** Pendones de las provincias colgados de los faroles: cada uno con su emblema y el nombre. */
function Pendones({ plaza }: Props) {
  const arte = useMemo(
    () =>
      PROVINCIAS_PENDON.map((p) => {
        const rec = pendon(p);
        return { frente: textura(rec.frente), dorso: textura(rec.dorso), aspecto: rec.aspecto };
      }),
    []
  );
  const lista = useMemo(() => {
    const l: { x: number; z: number; giro: number; k: number }[] = [];
    let k = 0;
    for (let s = 6; s < plaza - 8; s += FAROL_CADA, k++) {
      const lado = k % 2 === 0 ? 1 : -1;
      const [x, z] = aLado(s, lado * (FAROL_LATERAL - 0.45));
      l.push({ x, z, giro: giroHaciaLaCalle(s, lado), k });
    }
    return l;
  }, [plaza]);
  const ancho = (a: number) => ALTO_PENDON * a;
  return (
    <group>
      {lista.map((p) => {
        const a = arte[p.k % arte.length]!;
        return (
          <group key={p.k} position={[p.x, ALTO_PENDON / 2 + 1.1, p.z]} rotation={[0, p.giro, 0]}>
            <mesh>
              <planeGeometry args={[ancho(a.aspecto), ALTO_PENDON]} />
              <meshBasicMaterial map={a.frente} alphaTest={0.5} />
            </mesh>
            <mesh position={[0, 0, -0.01]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[ancho(a.aspecto), ALTO_PENDON]} />
              <meshBasicMaterial map={a.dorso} alphaTest={0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Faroles({ plaza }: Props) {
  const postes = useRef<InstancedMesh>(null);
  const charcos = useRef<InstancedMesh>(null);
  const brillo = useRef<PointsMaterial>(null);
  const rec = useMemo(() => farol(), []);
  const mapa = useMemo(() => textura(rec.frente), [rec]);
  const resplandor = texturaResplandor();
  const lista = useMemo(() => {
    const l: { x: number; z: number; giro: number; charco: [number, number] }[] = [];
    let k = 0;
    for (let s = 6; s < plaza - 8; s += FAROL_CADA, k++) {
      const lado = k % 2 === 0 ? 1 : -1;
      const [x, z] = aLado(s, lado * FAROL_LATERAL);
      const [ax, az] = centro(s);
      const [bx, bz] = centro(s + 1);
      // El charco de luz, un poco hacia la calzada.
      l.push({ x, z, giro: Math.atan2(-(bx - ax), -(bz - az)), charco: aLado(s, lado * (FAROL_LATERAL - 0.5)) });
    }
    return l;
  }, [plaza]);
  const geoBrillo = useMemo(() => {
    const pos = new Float32Array(lista.length * 3);
    lista.forEach((f, i) => {
      // Un poco por delante del recorte, para que el papel no lo tape.
      pos[i * 3] = f.x + Math.sin(f.giro) * 0.25;
      pos[i * 3 + 1] = ALTURA_LINTERNA + 0.05;
      pos[i * 3 + 2] = f.z + Math.cos(f.giro) * 0.25;
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    return g;
  }, [lista]);

  useEffect(() => {
    const o = new Object3D();
    lista.forEach((f, i) => {
      o.position.set(f.x, ALTO_FAROL / 2, f.z);
      o.rotation.set(0, f.giro, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      postes.current?.setMatrixAt(i, o.matrix);
      o.position.set(f.charco[0], 0.16, f.charco[1]);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.updateMatrix();
      charcos.current?.setMatrixAt(i, o.matrix);
    });
    if (postes.current) postes.current.instanceMatrix.needsUpdate = true;
    if (charcos.current) charcos.current.instanceMatrix.needsUpdate = true;
  }, [lista]);

  useFrame(({ clock }) => {
    // Un parpadeo leve, como de llama.
    const t = clock.elapsedTime;
    if (brillo.current) brillo.current.opacity = 0.82 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 13.1) * 0.03;
  });

  const ancho = ALTO_FAROL * rec.aspecto;
  return (
    <group>
      <instancedMesh ref={postes} args={[undefined, undefined, lista.length]}>
        <planeGeometry args={[ancho, ALTO_FAROL]} />
        <meshBasicMaterial map={mapa} alphaTest={0.5} side={DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={charcos} args={[undefined, undefined, lista.length]}>
        <planeGeometry args={[4.6, 4.6]} />
        <meshBasicMaterial
          map={resplandor}
          color="#FF9440"
          transparent
          opacity={0.32}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>
      <points geometry={geoBrillo}>
        <pointsMaterial
          ref={brillo}
          map={resplandor}
          size={2.4}
          sizeAttenuation
          color="#FFB45A"
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          fog={false}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
