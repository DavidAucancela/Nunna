/**
 * Arte de papel dibujado en canvas, en el navegador: todo lo que la escena necesita y todavía no
 * tiene modelo 3D (fachadas, gente, adoquín, cielo, montañas y los elementos del pase). El
 * estilo imita las tarjetas: recortes de colores planos con un borde crema, como papel cortado
 * a tijera. Cuando llegue el arte modelado, cada pieza se reemplaza sin tocar la escena.
 *
 * Solo cliente (usa `document`). Determinista: mismas semillas → mismos dibujos.
 */

export const CREMA = "#FFF6E0";
export const CARTON = "#C9B48C";

export interface Recorte {
  frente: HTMLCanvasElement;
  dorso: HTMLCanvasElement;
  /** ancho / alto. */
  aspecto: number;
}

export function lienzo(ancho: number, alto: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(ancho));
  c.height = Math.max(1, Math.round(alto));
  return [c, c.getContext("2d")!];
}

/** PRNG determinista (mulberry32). */
export function azar(semilla: number): () => number {
  let a = semilla | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function elegir<T>(r: () => number, lista: readonly T[]): T {
  return lista[Math.floor(r() * lista.length) % lista.length] as T;
}

/** La silueta de `fuente` rellena de un color (sirve para el borde y para el dorso). */
function silueta(fuente: CanvasImageSource, w: number, h: number, color: string): HTMLCanvasElement {
  const [c, ctx] = lienzo(w, h);
  ctx.drawImage(fuente, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  return c;
}

let granoCache: HTMLCanvasElement | null = null;

/** Baldosa de 256 px con fibras y motas de papel, para repetir como patrón. */
function grano(): HTMLCanvasElement {
  if (granoCache) return granoCache;
  const T = 256;
  const [c, ctx] = lienzo(T, T);
  const r = azar(99);
  for (let i = 0; i < 2600; i++) {
    const claro = r() < 0.5;
    ctx.fillStyle = claro ? `rgba(255,250,235,${0.05 + r() * 0.07})` : `rgba(70,40,15,${0.05 + r() * 0.07})`;
    const tam = 0.8 + r() * 1.6;
    ctx.fillRect(r() * T, r() * T, tam, tam);
  }
  // Fibras: trazos cortos y finos en todas direcciones.
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 160; i++) {
    const x = r() * T;
    const y = r() * T;
    const ang = r() * Math.PI;
    const largo = 4 + r() * 10;
    ctx.strokeStyle = r() < 0.5 ? "rgba(255,248,230,0.10)" : "rgba(60,35,10,0.08)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(ang) * largo * 0.5 + (r() - 0.5) * 3, y + Math.sin(ang) * largo * 0.5, x + Math.cos(ang) * largo, y + Math.sin(ang) * largo);
    ctx.stroke();
  }
  granoCache = c;
  return c;
}

/**
 * Acabado de papel sobre lo ya dibujado (solo donde hay pintura): grano y fibras, y una luz
 * suave que viene de arriba (más claro arriba, un poco más oscuro abajo). Modifica el lienzo.
 */
export function texturaPapel(c: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  const luz = ctx.createLinearGradient(0, 0, 0, c.height);
  luz.addColorStop(0, "rgba(255,238,210,0.12)");
  luz.addColorStop(0.5, "rgba(0,0,0,0)");
  luz.addColorStop(1, "rgba(45,22,5,0.2)");
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, c.width, c.height);
  const patron = ctx.createPattern(grano(), "repeat");
  if (patron) {
    ctx.fillStyle = patron;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.restore();
  return c;
}

/**
 * Convierte una imagen con transparencia en un recorte de papel: la figura con un borde crema
 * alrededor (la silueta dilatada) y una sombra corta; el dorso es la misma silueta en cartón.
 * `borde` es una fracción del alto de la figura.
 */
export function recortePapel(
  fuente: CanvasImageSource & { width: number; height: number },
  { borde = 0.035, altoMax = 1024, color = CREMA }: { borde?: number; altoMax?: number; color?: string } = {}
): Recorte {
  const escala = Math.min(1, altoMax / fuente.height);
  const w = Math.round(fuente.width * escala);
  const h = Math.round(fuente.height * escala);
  const b = Math.max(3, Math.round(h * borde));
  // Grosor del cartón: el canto oscuro que asoma abajo a la derecha del borde.
  const g = Math.max(2, Math.round(b * 0.5));
  const W = w + b * 2 + g;
  const H = h + b * 2 + g;

  const sil = silueta(fuente, w, h, color);
  const canto = silueta(fuente, w, h, "#5E3F22");
  const [frente, ctx] = lienzo(W, H);
  // Borde: la silueta corrida en círculo alrededor de la figura; antes, el canto desplazado.
  const pasos = 20;
  for (const [capa, d] of [
    [canto, g],
    [sil, 0],
  ] as const) {
    for (let i = 0; i < pasos; i++) {
      const ang = (i / pasos) * Math.PI * 2;
      ctx.drawImage(capa, b + d + Math.cos(ang) * b, b + d + Math.sin(ang) * b);
    }
  }
  ctx.drawImage(sil, b, b);
  // Sombra corta del recorte sobre su propio borde (relieve de papel).
  ctx.save();
  ctx.shadowColor = "rgba(40,20,0,0.35)";
  ctx.shadowBlur = b * 0.6;
  ctx.shadowOffsetY = b * 0.25;
  ctx.drawImage(fuente, b, b, w, h);
  ctx.restore();

  texturaPapel(frente);
  const dorso = texturaPapel(silueta(frente, W, H, CARTON));
  return { frente, dorso, aspecto: W / H };
}

// ─────────────────────────────── Cielo, suelo, montañas ───────────────────────────────

/** Degradado del atardecer (se usa como fondo de pantalla: se estira al alto de la vista). */
export function cielo(): HTMLCanvasElement {
  const [c, ctx] = lienzo(4, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#1B2147");
  g.addColorStop(0.38, "#4A3266");
  g.addColorStop(0.62, "#9C4A62");
  g.addColorStop(0.8, "#E0834E");
  g.addColorStop(1, "#F2B565");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 512);
  return c;
}

/** Adoquín de papel (tileable, 1 baldosa = 2 m). */
export function adoquin(): HTMLCanvasElement {
  const T = 256;
  const [c, ctx] = lienzo(T, T);
  ctx.fillStyle = "#3A2E26";
  ctx.fillRect(0, 0, T, T);
  const r = azar(7);
  const filas = 8;
  const alto = T / filas;
  for (let f = 0; f < filas; f++) {
    const desfase = f % 2 === 0 ? 0 : alto * 0.75;
    for (let x = -alto * 1.5 + desfase; x < T + alto; x += alto * 1.5) {
      const tono = 70 + Math.floor(r() * 30);
      ctx.fillStyle = `rgb(${tono + 22},${tono + 8},${tono - 6})`;
      const ww = alto * 1.5 - 4;
      redondeado(ctx, x + 2, f * alto + 2, ww, alto - 4, 6);
      ctx.fill();
    }
  }
  return c;
}

/** Un punto suave (chispas, sombra bajo las figuras). */
export function punto(color = "#ffffff", duro = 0.15): HTMLCanvasElement {
  const [c, ctx] = lienzo(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color);
  g.addColorStop(duro, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * Cordillera de papel: una capa con picos. Con `nevado`, un pico central grande con nieve
 * (el Chimborazo al fondo de la calle).
 */
export function cordillera(semilla: number, color: string, nevado = false): HTMLCanvasElement {
  const W = 1024;
  const H = 256;
  const [c, ctx] = lienzo(W, H);
  const r = azar(semilla);
  const pts: [number, number][] = [[0, H]];
  if (nevado) {
    pts.push([0, H * 0.78], [W * 0.18, H * 0.62], [W * 0.32, H * 0.5], [W * 0.43, H * 0.16]);
    pts.push([W * 0.5, H * 0.06], [W * 0.56, H * 0.1], [W * 0.62, H * 0.2], [W * 0.78, H * 0.52], [W, H * 0.7]);
  } else {
    for (let x = 0; x <= W; x += W / 9) pts.push([x, H * (0.3 + r() * 0.45)]);
  }
  pts.push([W, H]);
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  if (nevado) {
    ctx.fillStyle = "#F4EEF2";
    ctx.beginPath();
    ctx.moveTo(W * 0.4, H * 0.24);
    ctx.lineTo(W * 0.43, H * 0.16);
    ctx.lineTo(W * 0.5, H * 0.06);
    ctx.lineTo(W * 0.56, H * 0.1);
    ctx.lineTo(W * 0.62, H * 0.2);
    ctx.lineTo(W * 0.66, H * 0.28);
    // Borde dentado de la nieve.
    for (let x = W * 0.66; x > W * 0.4; x -= W * 0.02) ctx.lineTo(x, H * (0.27 + ((x / 7) % 2 ? 0.03 : -0.01) + r() * 0.04));
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

// ─────────────────────────────── Fachadas ───────────────────────────────

const PARED = ["#EFE6D2", "#E9C98A", "#D98E4F", "#C65D3B", "#7FA6B8", "#9BB58A", "#F2D16B", "#E7B7A1", "#F4F0E6"];
const MARCO = ["#1F4D3F", "#034EA2", "#6B3A1E", "#7A2E2A", "#3D6B5A", "#034EA2"];
const TEJA = "#9E4A2C";
/** Píxeles por metro de las fachadas. */
const PX_M = 48;

export interface Fachada {
  lienzo: HTMLCanvasElement;
  ancho: number;
  alto: number;
  /** Color de la pared (para pintar las paredes laterales del volumen). */
  pared: string;
  /** Altura (m) del antepecho del 2.º piso, si tiene balcón. */
  piso2: number | null;
  /** Altura (m) donde nace el toldo, si lo tiene. */
  toldo: number | null;
  acento: string;
  tipo: "casa" | "tienda" | "capilla" | "iglesia";
}

function redondeado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Casa colonial-andina de 1 o 2 pisos, de papel, con borde crema y alero de teja. */
export function fachada(semilla: number): Fachada {
  const r = azar(semilla);
  const pisos = r() < 0.55 ? 2 : 1;
  const ancho = 5 + Math.floor(r() * 4);
  const alto = pisos === 2 ? 6.4 + r() * 1.2 : 4.2 + r() * 0.8;
  const W = ancho * PX_M;
  const techo = 0.9 * PX_M;
  const H = alto * PX_M + techo;
  const [c, ctx] = lienzo(W, H);
  const b = 5; // borde crema
  const pared = elegir(r, PARED);
  const marco = elegir(r, MARCO);

  // Silueta + borde.
  ctx.fillStyle = CREMA;
  ctx.fillRect(0, techo * 0.5, W, H - techo * 0.5);
  ctx.fillStyle = pared;
  ctx.fillRect(b, techo, W - b * 2, H - techo - b);

  // Zócalo.
  ctx.fillStyle = "rgba(60,30,20,0.28)";
  ctx.fillRect(b, H - b - 0.8 * PX_M, W - b * 2, 0.8 * PX_M);

  // Alero de teja con borde dentado.
  ctx.fillStyle = TEJA;
  ctx.beginPath();
  ctx.moveTo(0, techo * 0.55);
  ctx.lineTo(W, techo * 0.55);
  for (let x = W; x >= 0; x -= 12) ctx.lineTo(x, techo + (x / 12) % 2 * 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.15)";
  for (let x = 6; x < W; x += 12) ctx.fillRect(x, techo * 0.6, 3, techo * 0.35);
  // Friso tricolor de fiesta bajo el alero, en algunas casas.
  if (r() < 0.4) {
    ctx.fillStyle = AMARILLO_EC;
    ctx.fillRect(b, techo + 8, W - b * 2, 8);
    ctx.fillStyle = AZUL_EC;
    ctx.fillRect(b, techo + 16, W - b * 2, 4);
    ctx.fillStyle = ROJO_EC;
    ctx.fillRect(b, techo + 20, W - b * 2, 4);
  }

  const altoPiso = (alto - 0.4) / pisos;
  const anchoVano = 1.1 * PX_M;
  const vanos = Math.max(1, Math.floor(ancho / 2.2));
  const paso = W / vanos;

  let balconPx = 0;
  for (let p = 0; p < pisos; p++) {
    const yBase = H - b - p * altoPiso * PX_M; // borde inferior del piso
    for (let v = 0; v < vanos; v++) {
      const cx = paso * (v + 0.5);
      if (p === 0 && v === Math.floor(vanos / 2)) {
        // Puerta en arco.
        const pw = 1.4 * PX_M;
        const ph = 2.5 * PX_M;
        ctx.fillStyle = marco;
        redondeado(ctx, cx - pw / 2 - 5, yBase - ph - 5, pw + 10, ph + 5, pw / 2);
        ctx.fill();
        ctx.fillStyle = "#4A2E1C";
        redondeado(ctx, cx - pw / 2, yBase - ph, pw, ph, pw / 2 - 4);
        ctx.fill();
        ctx.fillStyle = "rgba(255,210,140,0.35)";
        ctx.fillRect(cx - 2, yBase - ph + pw / 2, 4, ph - pw / 2);
      } else {
        // Ventana con postigos y, en el 2.º piso, balcón de madera.
        const wy = yBase - altoPiso * PX_M * 0.72;
        const wh = 1.35 * PX_M;
        ctx.fillStyle = marco;
        ctx.fillRect(cx - anchoVano / 2 - 5, wy - 5, anchoVano + 10, wh + 10);
        const luz = r() < 0.5;
        ctx.fillStyle = luz ? "#F7C86A" : "#2A2430";
        ctx.fillRect(cx - anchoVano / 2, wy, anchoVano, wh);
        ctx.fillStyle = marco;
        ctx.fillRect(cx - 2, wy, 4, wh);
        ctx.fillRect(cx - anchoVano / 2, wy + wh / 2 - 2, anchoVano, 4);
        if (p === 1) {
          balconPx = wy + wh;
          ctx.fillStyle = "#5A3520";
          ctx.fillRect(cx - anchoVano / 2 - 10, wy + wh - 4, anchoVano + 20, 8);
          for (let x = cx - anchoVano / 2 - 8; x < cx + anchoVano / 2 + 10; x += 9) {
            ctx.fillRect(x, wy + wh * 0.55, 3, wh * 0.45);
          }
          ctx.fillRect(cx - anchoVano / 2 - 10, wy + wh * 0.52, anchoVano + 20, 4);
          // Macetas con flores.
          if (r() < 0.6) {
            for (const fx of [cx - anchoVano / 3, cx + anchoVano / 3]) {
              ctx.fillStyle = "#B8312F";
              ctx.beginPath();
              ctx.arc(fx, wy + wh * 0.5, 6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }
    if (p === 1) {
      // Cornisa entre pisos.
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(b, yBase - 6, W - b * 2, 6);
    }
  }
  return { lienzo: texturaPapel(c), ancho, alto: H / PX_M, pared, piso2: pisos === 2 ? (H - balconPx) / PX_M : null, toldo: null, acento: marco, tipo: "casa" };
}

/** Fachada de la iglesia que cierra la plaza (dos torres y cúpula). */
export function iglesia(): Fachada {
  const ancho = 20;
  const alto = 18;
  const W = ancho * 40;
  const H = alto * 40;
  const [c, ctx] = lienzo(W, H);
  const m = (x: number) => x * 40;
  const blanco = "#F3ECDD";
  ctx.fillStyle = CREMA;
  // Torres
  for (const x of [m(1), m(15)]) {
    ctx.fillRect(x - 6, m(4) - 6, m(4) + 12, H);
    ctx.beginPath();
    ctx.moveTo(x - 10, m(4));
    ctx.lineTo(x + m(2), m(0.6) - 10);
    ctx.lineTo(x + m(4) + 10, m(4));
    ctx.fill();
  }
  ctx.fillRect(m(5) - 6, m(8) - 6, m(10) + 12, H);
  ctx.beginPath();
  ctx.arc(m(10), m(8), m(3.4) + 6, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = blanco;
  for (const x of [m(1), m(15)]) {
    ctx.fillRect(x, m(4), m(4), H);
    ctx.fillStyle = "#2F5D8A";
    ctx.beginPath();
    ctx.moveTo(x - 4, m(4));
    ctx.lineTo(x + m(2), m(0.6));
    ctx.lineTo(x + m(4) + 4, m(4));
    ctx.fill();
    ctx.fillStyle = "#3A2E3A";
    redondeado(ctx, x + m(1.2), m(5.2), m(1.6), m(2.2), m(0.8));
    ctx.fill();
    ctx.fillStyle = "#C89B3C";
    ctx.beginPath();
    ctx.arc(x + m(2), m(6.6), m(0.45), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = blanco;
  }
  ctx.fillRect(m(5), m(8), m(10), H);
  ctx.fillStyle = "#2F5D8A";
  ctx.beginPath();
  ctx.arc(m(10), m(8), m(3.4), Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#C89B3C";
  ctx.fillRect(m(10) - 3, m(3.2), 6, m(1.6));
  ctx.fillRect(m(10) - m(0.5), m(3.6), m(1), 6);
  // Rosetón y portada.
  ctx.fillStyle = "#B8312F";
  ctx.beginPath();
  ctx.arc(m(10), m(10.2), m(1.1), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4A2E1C";
  redondeado(ctx, m(8.4), m(12.6), m(3.2), H - m(12.6), m(1.6));
  ctx.fill();
  return { lienzo: texturaPapel(c), ancho, alto, pared: "#F4F0E6", piso2: null, toldo: null, acento: "#2F5D8A", tipo: "iglesia" };
}

// ─────────────────────── Ecuador: bandera y pendones de provincia ───────────────────────

/** Colores de la bandera de Ecuador. */
export const AMARILLO_EC = "#FFD100";
export const AZUL_EC = "#034EA2";
export const ROJO_EC = "#EF3340";

/** La bandera nacional con su asta a la izquierda (2:3, franja amarilla doble). */
export function bandera(): HTMLCanvasElement {
  const [c, ctx] = lienzo(330, 200);
  const x0 = 12;
  const w = 330 - x0;
  ctx.fillStyle = AMARILLO_EC;
  ctx.fillRect(x0, 0, w, 100);
  ctx.fillStyle = AZUL_EC;
  ctx.fillRect(x0, 100, w, 50);
  ctx.fillStyle = ROJO_EC;
  ctx.fillRect(x0, 150, w, 50);
  // Escudo simplificado: óvalo con el Chimborazo, el sol y el río, y el cóndor arriba.
  const cx = x0 + w / 2;
  ctx.fillStyle = "#C89B3C";
  ctx.beginPath();
  ctx.ellipse(cx, 104, 34, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7FB8E0";
  ctx.beginPath();
  ctx.ellipse(cx, 104, 28, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F7D154";
  ctx.beginPath();
  ctx.arc(cx + 10, 86, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#8A7BA8";
  ctx.beginPath();
  ctx.moveTo(cx - 24, 118);
  ctx.lineTo(cx - 2, 82);
  ctx.lineTo(cx + 24, 118);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cx - 8, 98);
  ctx.lineTo(cx - 2, 82);
  ctx.lineTo(cx + 5, 96);
  ctx.fill();
  ctx.fillStyle = "#2F8F6B";
  ctx.fillRect(cx - 26, 118, 52, 10);
  ctx.fillStyle = "#3A2A1C";
  ctx.beginPath();
  ctx.moveTo(cx - 26, 54);
  ctx.quadraticCurveTo(cx - 12, 44, cx, 56);
  ctx.quadraticCurveTo(cx + 12, 44, cx + 26, 54);
  ctx.quadraticCurveTo(cx + 10, 58, cx, 66);
  ctx.quadraticCurveTo(cx - 10, 58, cx - 26, 54);
  ctx.fill();
  // Asta.
  ctx.fillStyle = "#6B4A2E";
  ctx.fillRect(0, 0, x0, 200);
  return c;
}

export interface Provincia {
  id: string;
  nombre: string;
  color: string;
}

/** Las provincias (y regiones) que ondean en los faroles, en el orden en que aparecen. */
export const PROVINCIAS_PENDON: readonly Provincia[] = [
  { id: "chimborazo", nombre: "CHIMBORAZO", color: "#2F5D8A" },
  { id: "imbabura", nombre: "IMBABURA", color: "#2F7A63" },
  { id: "cotopaxi", nombre: "COTOPAXI", color: "#7A2E2A" },
  { id: "tungurahua", nombre: "TUNGURAHUA", color: "#B8312F" },
  { id: "azuay", nombre: "AZUAY", color: "#6B3A6E" },
  { id: "pichincha", nombre: "PICHINCHA", color: "#3A4A7A" },
  { id: "guayas", nombre: "GUAYAS", color: "#C27A1E" },
  { id: "esmeraldas", nombre: "ESMERALDAS", color: "#0F6B5A" },
  { id: "galapagos", nombre: "GALÁPAGOS", color: "#1F6F8B" },
  { id: "amazonia", nombre: "AMAZONÍA", color: "#4C7A2A" },
];

/** Alto (m) de un pendón colgado del farol. */
export const ALTO_PENDON = 1.9;

function emblema(ctx: CanvasRenderingContext2D, id: string, cx: number, cy: number) {
  const montana = (x: number, y: number, ancho: number, alto: number, color: string, nieve: boolean) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - ancho / 2, y + alto / 2);
    ctx.lineTo(x, y - alto / 2);
    ctx.lineTo(x + ancho / 2, y + alto / 2);
    ctx.fill();
    if (nieve) {
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.moveTo(x - ancho * 0.17, y - alto * 0.12);
      ctx.lineTo(x, y - alto / 2);
      ctx.lineTo(x + ancho * 0.17, y - alto * 0.12);
      ctx.lineTo(x + ancho * 0.07, y - alto * 0.2);
      ctx.lineTo(x, y - alto * 0.1);
      ctx.lineTo(x - ancho * 0.07, y - alto * 0.2);
      ctx.fill();
    }
  };
  if (id === "chimborazo") {
    ctx.fillStyle = "#F7D154";
    ctx.beginPath();
    ctx.arc(cx + 28, cy - 22, 9, 0, Math.PI * 2);
    ctx.fill();
    montana(cx, cy + 6, 96, 78, "#5E4A78", true);
  } else if (id === "cotopaxi") {
    montana(cx, cy + 10, 90, 70, "#6B5A52", true);
    ctx.fillStyle = "rgba(120,120,120,0.8)";
    for (const [dx, dy, r] of [[2, -42, 9], [12, -52, 11], [-6, -62, 9]] as const) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === "imbabura") {
    montana(cx - 14, cy - 2, 70, 56, "#3F6E52", false);
    montana(cx + 22, cy + 8, 58, 40, "#4C8A66", false);
    ctx.fillStyle = "#4C9BD0";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 32, 44, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "tungurahua") {
    ctx.strokeStyle = "#C89B3C";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 16);
    ctx.quadraticCurveTo(cx - 44, cy - 40, cx - 26, cy - 58);
    ctx.moveTo(cx + 22, cy - 16);
    ctx.quadraticCurveTo(cx + 44, cy - 40, cx + 26, cy - 58);
    ctx.stroke();
    ctx.fillStyle = "#B8312F";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 32, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F7D154";
    ctx.beginPath();
    ctx.arc(cx - 13, cy - 4, 8, 0, Math.PI * 2);
    ctx.arc(cx + 13, cy - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#16110D";
    ctx.beginPath();
    ctx.arc(cx - 13, cy - 4, 3, 0, Math.PI * 2);
    ctx.arc(cx + 13, cy - 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 22, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F4F0E6";
    for (const dx of [-8, 0, 8]) ctx.fillRect(cx + dx - 2, cy + 15, 4, 6);
  } else if (id === "azuay") {
    ctx.fillStyle = "#E8D9A8";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, 56, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 12);
    ctx.quadraticCurveTo(cx - 28, cy - 34, cx, cy - 34);
    ctx.quadraticCurveTo(cx + 28, cy - 34, cx + 28, cy + 12);
    ctx.fill();
    ctx.fillStyle = "#1F1A16";
    ctx.fillRect(cx - 28, cy - 2, 56, 9);
    ctx.strokeStyle = "#C9B67E";
    ctx.lineWidth = 2;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + k * 8, cy - 30);
      ctx.lineTo(cx + k * 8, cy - 4);
      ctx.stroke();
    }
  } else if (id === "pichincha") {
    ctx.fillStyle = "#B8AD96";
    ctx.fillRect(cx - 40, cy - 6, 80, 46);
    for (const x of [cx - 34, cx + 14]) {
      ctx.fillRect(x, cy - 46, 20, 44);
      ctx.fillStyle = "#6E7A8A";
      ctx.beginPath();
      ctx.moveTo(x - 3, cy - 46);
      ctx.lineTo(x + 10, cy - 70);
      ctx.lineTo(x + 23, cy - 46);
      ctx.fill();
      ctx.fillStyle = "#B8AD96";
    }
    ctx.fillStyle = "#6E7A8A";
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 14, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#4A2E1C";
    redondeado(ctx, cx - 8, cy + 14, 16, 26, 8);
    ctx.fill();
  } else if (id === "guayas") {
    ctx.fillStyle = "#4C8A2A";
    ctx.beginPath();
    ctx.ellipse(cx + 30, cy - 34, 22, 8, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#E2A92B";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, 24, 46, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#B87A14";
    ctx.lineWidth = 3;
    for (const k of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(cx + k * 0.3, cy + 4, 24 - Math.abs(k), 46, 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (id === "esmeraldas") {
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = k % 2 ? "#8A5A2B" : "#B0763A";
      ctx.fillRect(cx - 44 + k * 13, cy - 30 + k * 4, 11, 62 - k * 8);
    }
    ctx.strokeStyle = "#3A2418";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 44);
    ctx.lineTo(cx - 6, cy - 20);
    ctx.moveTo(cx + 34, cy - 44);
    ctx.lineTo(cx + 6, cy - 14);
    ctx.stroke();
    ctx.fillStyle = "#F7D154";
    ctx.beginPath();
    ctx.arc(cx - 34, cy - 44, 5, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy - 44, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "galapagos") {
    ctx.fillStyle = "#6B7A3A";
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy + 4, 46, 32, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 50, cy + 4, 92, 8);
    ctx.strokeStyle = "#3F4A22";
    ctx.lineWidth = 3;
    for (const dx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 4, cy + 4);
      ctx.lineTo(cx + dx, cy - 26);
      ctx.stroke();
    }
    ctx.fillStyle = "#8A9A4A";
    ctx.beginPath();
    ctx.ellipse(cx + 54, cy - 12, 12, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + 38, cy - 8, 14, 18);
    ctx.fillStyle = "#8A9A4A";
    ctx.fillRect(cx - 36, cy + 10, 12, 18);
    ctx.fillRect(cx + 12, cy + 10, 12, 18);
  } else {
    // Amazonía: corona de plumas de colores.
    const colores = ["#B8312F", "#F7D154", "#2F5D8A", "#2F8F6B", "#E2762B"];
    for (let k = 0; k < 11; k++) {
      const ang = Math.PI * (1.08 + (k / 10) * 0.84);
      ctx.strokeStyle = colores[k % colores.length]!;
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 14, cy + 22 + Math.sin(ang) * 14);
      ctx.lineTo(cx + Math.cos(ang) * 58, cy + 22 + Math.sin(ang) * 58);
      ctx.stroke();
    }
    ctx.fillStyle = "#8A5A2B";
    ctx.fillRect(cx - 24, cy + 18, 48, 14);
    ctx.fillStyle = "#F7D154";
    for (let k = 0; k < 4; k++) ctx.fillRect(cx - 20 + k * 12, cy + 22, 6, 6);
  }
}

/** Pendón vertical de una provincia: franja tricolor, emblema y nombre. */
export function pendon(prov: Provincia): Recorte {
  const [c, ctx] = lienzo(170, 400);
  ctx.fillStyle = "#5A3A22";
  redondeado(ctx, 0, 0, 170, 14, 6);
  ctx.fill();
  ctx.fillStyle = prov.color;
  ctx.beginPath();
  ctx.moveTo(8, 14);
  ctx.lineTo(162, 14);
  ctx.lineTo(162, 392);
  ctx.lineTo(85, 340);
  ctx.lineTo(8, 392);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = AMARILLO_EC;
  ctx.fillRect(8, 30, 154, 12);
  ctx.fillStyle = AZUL_EC;
  ctx.fillRect(8, 42, 154, 6);
  ctx.fillStyle = ROJO_EC;
  ctx.fillRect(8, 48, 154, 6);
  ctx.fillStyle = "#F4E3B5";
  ctx.beginPath();
  ctx.arc(85, 150, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#C89B3C";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(85, 150, 62, 0, Math.PI * 2);
  ctx.clip();
  emblema(ctx, prov.id, 85, 152);
  ctx.restore();
  let tam = 26;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  do {
    ctx.font = `bold ${tam}px Georgia, serif`;
    tam--;
  } while (ctx.measureText(prov.nombre).width > 136 && tam > 10);
  ctx.fillStyle = "#FFF6DC";
  ctx.fillText(prov.nombre, 85, 258);
  ctx.fillStyle = "#C89B3C";
  ctx.fillRect(30, 280, 110, 3);
  for (const x of [58, 85, 112]) {
    ctx.beginPath();
    ctx.moveTo(x, 292);
    ctx.lineTo(x + 7, 300);
    ctx.lineTo(x, 308);
    ctx.lineTo(x - 7, 300);
    ctx.fill();
  }
  return recortePapel(c, { borde: 0.03 });
}

// ─────────────────────── Tiendas, capillas y puestos ───────────────────────

const ROTULOS = ["TIENDA", "ABARROTES", "PANADERÍA", "BOTICA", "FRUTERÍA", "MERCADITO", "LICORERÍA", "DULCES"];
const ACENTOS = ["#B8312F", "#034EA2", "#2F8F6B", "#C2338B", "#E2762B", "#034EA2"];

/** Tienda de barrio: vano grande con repisas y mostrador, rótulo y, si hay 2.º piso, balcón. */
export function tienda(semilla: number): Fachada {
  const r = azar(semilla);
  const pisos = r() < 0.4 ? 2 : 1;
  const ancho = 6 + Math.floor(r() * 3);
  const alto = pisos === 2 ? 6.4 : 4.6;
  const W = ancho * PX_M;
  const techo = 0.9 * PX_M;
  const H = alto * PX_M + techo;
  const [c, ctx] = lienzo(W, H);
  const b = 5;
  const pared = elegir(r, PARED);
  const marco = elegir(r, MARCO);
  const acento = elegir(r, ACENTOS);

  ctx.fillStyle = CREMA;
  ctx.fillRect(0, techo * 0.5, W, H - techo * 0.5);
  ctx.fillStyle = pared;
  ctx.fillRect(b, techo, W - b * 2, H - techo - b);
  ctx.fillStyle = TEJA;
  ctx.beginPath();
  ctx.moveTo(0, techo * 0.55);
  ctx.lineTo(W, techo * 0.55);
  for (let x = W; x >= 0; x -= 12) ctx.lineTo(x, techo + ((x / 12) % 2) * 6);
  ctx.closePath();
  ctx.fill();

  const base = H - b;
  const vw = W * 0.74;
  const vh = 2.7 * PX_M;
  const vx = (W - vw) / 2;
  const vy = base - vh;
  // Vano con luz cálida.
  ctx.fillStyle = marco;
  ctx.fillRect(vx - 8, vy - 8, vw + 16, vh + 8);
  ctx.fillStyle = "#2A1A12";
  ctx.fillRect(vx, vy, vw, vh);
  const luz = ctx.createLinearGradient(0, vy, 0, base);
  luz.addColorStop(0, "rgba(255,200,110,0.55)");
  luz.addColorStop(1, "rgba(255,170,80,0.15)");
  ctx.fillStyle = luz;
  ctx.fillRect(vx, vy, vw, vh);
  // Repisas con mercadería.
  for (let k = 0; k < 3; k++) {
    const y = vy + vh * 0.16 + k * vh * 0.24;
    for (let x = vx + 14; x < vx + vw - 28; x += 16 + r() * 8) {
      ctx.fillStyle = elegir(r, VIVOS);
      const h = 14 + r() * 8;
      ctx.fillRect(x, y + 22 - h, 10 + r() * 6, h);
    }
    ctx.fillStyle = "#6B3A1E";
    ctx.fillRect(vx + 6, y + 22, vw - 12, 5);
  }
  // Mostrador.
  ctx.fillStyle = "#8A5A2B";
  ctx.fillRect(vx - 4, base - 0.85 * PX_M, vw + 8, 0.85 * PX_M);
  ctx.fillStyle = "#C9A25A";
  ctx.fillRect(vx - 4, base - 0.85 * PX_M, vw + 8, 6);
  // Rótulo.
  const rotulo = elegir(r, ROTULOS);
  const ry = vy - 0.72 * PX_M;
  ctx.fillStyle = acento;
  redondeado(ctx, vx - 8, ry, vw + 16, 0.58 * PX_M, 8);
  ctx.fill();
  ctx.strokeStyle = "#F4E3B5";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#FFF6DC";
  ctx.font = `bold ${Math.round(0.36 * PX_M)}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(rotulo, W / 2, ry + 0.3 * PX_M);

  let piso2: number | null = null;
  if (pisos === 2) {
    const vanos = Math.max(2, Math.floor(ancho / 2.2));
    const paso = W / vanos;
    const wh = 1.35 * PX_M;
    const wy = ry - wh - 0.55 * PX_M;
    for (let v = 0; v < vanos; v++) {
      const cx = paso * (v + 0.5);
      ctx.fillStyle = marco;
      ctx.fillRect(cx - 0.55 * PX_M - 5, wy - 5, 1.1 * PX_M + 10, wh + 10);
      ctx.fillStyle = r() < 0.5 ? "#F7C86A" : "#2A2430";
      ctx.fillRect(cx - 0.55 * PX_M, wy, 1.1 * PX_M, wh);
      ctx.fillStyle = marco;
      ctx.fillRect(cx - 2, wy, 4, wh);
    }
    piso2 = (H - (wy + wh)) / PX_M;
  }
  return { lienzo: texturaPapel(c), ancho, alto: H / PX_M, pared, piso2, toldo: (H - vy) / PX_M, acento, tipo: "tienda" };
}

/** Capilla de pueblo: frontón, espadaña con campana y cruz, rosetón y portada en arco. */
export function capilla(): Fachada {
  const ancho = 9;
  const W = ancho * PX_M;
  const H = 12 * PX_M;
  const [c, ctx] = lienzo(W, H);
  const pared = "#F2EBDD";
  const cx = W / 2;
  const base = H - 5;
  const cuerpo = new Path2D();
  cuerpo.moveTo(24, base);
  cuerpo.lineTo(24, 262);
  cuerpo.lineTo(cx, 178);
  cuerpo.lineTo(W - 24, 262);
  cuerpo.lineTo(W - 24, base);
  cuerpo.closePath();
  const espadana = new Path2D();
  espadana.moveTo(cx - 62, 200);
  espadana.lineTo(cx - 62, 74);
  espadana.lineTo(cx, 28);
  espadana.lineTo(cx + 62, 74);
  espadana.lineTo(cx + 62, 200);
  espadana.closePath();
  ctx.lineJoin = "round";
  ctx.strokeStyle = CREMA;
  ctx.fillStyle = CREMA;
  ctx.lineWidth = 14;
  for (const p of [cuerpo, espadana]) {
    ctx.stroke(p);
    ctx.fill(p);
  }
  ctx.fillStyle = pared;
  ctx.fill(cuerpo);
  ctx.fill(espadana);
  // Pilastras y zócalo.
  ctx.fillStyle = "#CFC3AA";
  ctx.fillRect(24, 262, 22, base - 262);
  ctx.fillRect(W - 46, 262, 22, base - 262);
  ctx.fillStyle = "rgba(60,30,20,0.25)";
  ctx.fillRect(24, base - 0.8 * PX_M, W - 48, 0.8 * PX_M);
  // Aleros de teja siguiendo el frontón y la espadaña.
  ctx.strokeStyle = TEJA;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(18, 266);
  ctx.lineTo(cx, 182);
  ctx.lineTo(W - 18, 266);
  ctx.moveTo(cx - 68, 78);
  ctx.lineTo(cx, 30);
  ctx.lineTo(cx + 68, 78);
  ctx.stroke();
  // Campana bajo su arco.
  ctx.fillStyle = "#2A1A12";
  ctx.beginPath();
  ctx.moveTo(cx - 26, 170);
  ctx.lineTo(cx - 26, 112);
  ctx.arc(cx, 112, 26, Math.PI, 0);
  ctx.lineTo(cx + 26, 170);
  ctx.fill();
  ctx.fillStyle = "#D9A441";
  ctx.beginPath();
  ctx.moveTo(cx - 15, 156);
  ctx.quadraticCurveTo(cx - 14, 120, cx, 118);
  ctx.quadraticCurveTo(cx + 14, 120, cx + 15, 156);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, 160, 4, 0, Math.PI * 2);
  ctx.fill();
  // Cruz.
  ctx.fillStyle = "#C89B3C";
  ctx.fillRect(cx - 3, 2, 6, 30);
  ctx.fillRect(cx - 12, 10, 24, 6);
  // Rosetón.
  ctx.fillStyle = "#6B3A1E";
  ctx.beginPath();
  ctx.arc(cx, 244, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F7C86A";
  ctx.beginPath();
  ctx.arc(cx, 244, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6B3A1E";
  ctx.fillRect(cx - 2, 224, 4, 40);
  ctx.fillRect(cx - 20, 242, 40, 4);
  // Portada en arco con puerta.
  const pw = 124;
  const ph = 210;
  ctx.fillStyle = "#8A6A32";
  redondeado(ctx, cx - pw / 2 - 8, base - ph - 8, pw + 16, ph + 8, pw / 2);
  ctx.fill();
  ctx.fillStyle = "#4A2E1C";
  redondeado(ctx, cx - pw / 2, base - ph, pw, ph, pw / 2 - 4);
  ctx.fill();
  ctx.fillStyle = "rgba(255,210,140,0.3)";
  ctx.fillRect(cx - 2, base - ph + pw / 2, 4, ph - pw / 2);
  ctx.fillStyle = "#C89B3C";
  for (const dy of [0.45, 0.6, 0.75]) {
    ctx.beginPath();
    ctx.arc(cx - 16, base - ph * (1 - dy), 3, 0, Math.PI * 2);
    ctx.arc(cx + 16, base - ph * (1 - dy), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ventanas laterales en arco, iluminadas.
  for (const x of [cx - 150, cx + 150]) {
    ctx.fillStyle = "#8A6A32";
    redondeado(ctx, x - 24, 340, 48, 96, 24);
    ctx.fill();
    ctx.fillStyle = "#F7C86A";
    redondeado(ctx, x - 18, 346, 36, 86, 18);
    ctx.fill();
    ctx.fillStyle = "#8A6A32";
    ctx.fillRect(x - 2, 346, 4, 86);
  }
  // Gradas.
  ctx.fillStyle = "#B8AD96";
  ctx.fillRect(cx - 100, base - 14, 200, 14);
  return { lienzo: texturaPapel(c), ancho, alto: H / PX_M, pared, piso2: null, toldo: null, acento: "#C89B3C", tipo: "capilla" };
}

export type TipoPuesto = "canelazo" | "borrachitos" | "colada" | "hornado" | "helados" | "morocho" | "cuy";
export const TIPOS_PUESTO: readonly TipoPuesto[] = ["canelazo", "borrachitos", "helados", "colada", "cuy", "hornado", "morocho"];
/** Alto (m) de un puesto callejero. */
export const ALTO_PUESTO = 2.7;

/** Puesto callejero de papel: carreta con sombrilla, vendedora y la mercadería del oficio. */
export function puesto(tipo: TipoPuesto): Recorte {
  const [c, ctx] = lienzo(280, 380);
  const r = azar(tipo.length * 31 + tipo.charCodeAt(0));
  const rojo = { canelazo: "#034EA2", borrachitos: "#7B3FA0", colada: "#5B2A6E", hornado: "#B8312F", helados: "#2F8F6B", morocho: "#E2762B", cuy: "#8A5A2B" }[tipo];
  const letrero = { canelazo: "CANELAZO", borrachitos: "BORRACHITOS", colada: "COLADA MORADA", hornado: "HORNADO", helados: "HELADOS DE PAILA", morocho: "MOROCHO", cuy: "CUY ASADO" }[tipo];
  // Mástil y sombrilla a rayas con flecos.
  ctx.fillStyle = "#6B4A2E";
  ctx.fillRect(136, 40, 8, 270);
  for (let k = 0; k < 8; k++) {
    ctx.fillStyle = k % 2 ? "#F4E3B5" : rojo;
    ctx.beginPath();
    ctx.moveTo(140, 30);
    ctx.lineTo(10 + k * 37.1, 98);
    ctx.lineTo(10 + (k + 1) * 37.1, 98);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10 + (k + 0.5) * 37.1, 98, 18.5, 0, Math.PI);
    ctx.fill();
  }
  // Letrero colgante.
  ctx.fillStyle = "#3A2418";
  redondeado(ctx, 36, 128, 208, 38, 8);
  ctx.fill();
  ctx.strokeStyle = "#C89B3C";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#F7D154";
  ctx.font = `bold ${tipo === "helados" ? 17 : tipo === "colada" || tipo === "borrachitos" ? 21 : 25}px Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letrero, 140, 148);
  // Vendedora detrás del mostrador.
  const piel = elegir(r, PIEL);
  ctx.fillStyle = "#F2F0E8";
  ctx.fillRect(98, 176, 54, 56);
  ctx.fillStyle = elegir(r, VIVOS);
  ctx.fillRect(98, 176, 54, 12);
  ctx.fillStyle = piel;
  ctx.beginPath();
  ctx.arc(125, 168, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#16110D";
  ctx.beginPath();
  ctx.ellipse(125, 160, 17, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2A221C";
  ctx.beginPath();
  ctx.ellipse(125, 152, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(110, 132, 30, 20);
  // Mercadería.
  if (tipo === "canelazo") {
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    for (const dx of [-12, 6, 22]) {
      ctx.beginPath();
      ctx.moveTo(70 + dx, 196);
      ctx.quadraticCurveTo(58 + dx, 178, 72 + dx, 164);
      ctx.stroke();
    }
    ctx.fillStyle = "#B9B9B2";
    redondeado(ctx, 46, 196, 60, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#8F8F88";
    ctx.fillRect(44, 192, 64, 7);
    ctx.fillStyle = "#555";
    ctx.fillRect(104, 202, 12, 5);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = elegir(r, VIVOS);
      ctx.fillRect(176 + (i % 3) * 18, 198 - Math.floor(i / 3) * 14, 14, 14);
    }
    ctx.fillStyle = "#E8D9A8";
    ctx.fillRect(210, 190, 10, 28);
  } else if (tipo === "borrachitos") {
    ctx.fillStyle = "rgba(210,235,245,0.55)";
    ctx.fillRect(40, 176, 200, 42);
    ctx.strokeStyle = "#8A8A8A";
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 176, 200, 42);
    for (let fila = 0; fila < 3; fila++) {
      for (let k = 0; k < 11; k++) {
        ctx.fillStyle = elegir(r, ["#B8312F", "#2F8F6B", "#F7D154", "#7B3FA0", "#E7779A", "#2F5D8A"]);
        ctx.beginPath();
        ctx.arc(52 + k * 17.5, 186 + fila * 11, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillRect(50 + k * 17.5, 183 + fila * 11, 2, 2);
      }
    }
  } else if (tipo === "colada") {
    ctx.fillStyle = "#5B2A6E";
    redondeado(ctx, 40, 168, 50, 50, 10);
    ctx.fill();
    ctx.strokeStyle = "#5B2A6E";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(94, 192, 12, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.fillStyle = "#F4E3B5";
    ctx.fillRect(46, 164, 38, 8);
    for (const x of [172, 204, 236]) {
      ctx.fillStyle = "#C98A3C";
      ctx.beginPath();
      ctx.ellipse(x, 202, 12, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, 180, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#B8312F";
      ctx.fillRect(x - 3, 196, 6, 6);
      ctx.fillStyle = "#F4F0E6";
      ctx.fillRect(x - 9, 204, 18, 3);
    }
  } else if (tipo === "helados") {
    // Paila de cobre sobre hielo, con los helados de colores y conos.
    ctx.fillStyle = "#D9EEF5";
    ctx.beginPath();
    ctx.ellipse(110, 214, 86, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#B8672E";
    ctx.beginPath();
    ctx.ellipse(110, 200, 78, 22, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = "#E0884A";
    ctx.beginPath();
    ctx.ellipse(110, 198, 78, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [x, col] of [[78, "#E7779A"], [110, "#F4E3B5"], [142, "#7B3FA0"]] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, 194, 15, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const x of [212, 236]) {
      ctx.fillStyle = "#D9A441";
      ctx.beginPath();
      ctx.moveTo(x - 9, 190);
      ctx.lineTo(x + 9, 190);
      ctx.lineTo(x, 216);
      ctx.fill();
      ctx.fillStyle = x === 212 ? "#E7779A" : "#2F8F6B";
      ctx.beginPath();
      ctx.arc(x, 184, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tipo === "morocho") {
    // Olla de morocho caliente, vasos y empanadas de viento.
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.moveTo(70, 196);
    ctx.quadraticCurveTo(58, 178, 72, 164);
    ctx.stroke();
    ctx.fillStyle = "#C9C9C0";
    redondeado(ctx, 40, 196, 62, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#F4E3B5";
    ctx.fillRect(116, 198, 14, 20);
    ctx.fillRect(134, 198, 14, 20);
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = "#E5B866";
      ctx.beginPath();
      ctx.ellipse(176 + k * 17, 206 - (k % 2) * 8, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F4F0E6";
      ctx.fillRect(168 + k * 17, 202 - (k % 2) * 8, 16, 3);
    }
  } else if (tipo === "cuy") {
    // Cuyes asados en palo sobre las brasas.
    ctx.fillStyle = "#3A2A1C";
    ctx.fillRect(40, 206, 200, 10);
    ctx.fillStyle = "#E2762B";
    for (let x = 48; x < 232; x += 16) ctx.fillRect(x, 208, 10, 7);
    ctx.strokeStyle = "#5A3520";
    ctx.lineWidth = 4;
    for (const x of [78, 150, 222]) {
      ctx.fillStyle = "#B5651D";
      ctx.beginPath();
      ctx.ellipse(x, 188, 24, 12, 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8A4A18";
      ctx.beginPath();
      ctx.arc(x - 24, 184, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 20, 196);
      ctx.lineTo(x - 26, 206);
      ctx.moveTo(x + 18, 196);
      ctx.lineTo(x + 24, 206);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 40, 186);
      ctx.lineTo(x + 40, 190);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "#D9C9A0";
    ctx.beginPath();
    ctx.ellipse(140, 214, 108, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#B5651D";
    ctx.beginPath();
    ctx.ellipse(150, 196, 74, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#D9832E";
    ctx.beginPath();
    ctx.ellipse(150, 188, 62, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#B5651D";
    ctx.beginPath();
    ctx.arc(78, 192, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(70, 176);
    ctx.lineTo(80, 160);
    ctx.lineTo(88, 178);
    ctx.fill();
    ctx.fillStyle = "#E7A79A";
    ctx.beginPath();
    ctx.ellipse(62, 198, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#16110D";
    ctx.beginPath();
    ctx.arc(80, 188, 3, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "#F4F0E6" : "#E8B731";
      ctx.beginPath();
      ctx.arc(220 + (i % 3) * 12, 200 + Math.floor(i / 3) * 10, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Mostrador de madera sobre dos ruedas.
  ctx.fillStyle = "#8A5A2B";
  ctx.fillRect(28, 218, 224, 92);
  ctx.fillStyle = "#C9A25A";
  ctx.fillRect(22, 212, 236, 10);
  ctx.strokeStyle = "#5A3520";
  ctx.lineWidth = 3;
  for (const x of [84, 140, 196]) {
    ctx.beginPath();
    ctx.moveTo(x, 224);
    ctx.lineTo(x, 308);
    ctx.stroke();
  }
  ctx.fillStyle = rojo;
  ctx.fillRect(28, 270, 224, 14);
  for (const x of [72, 208]) {
    ctx.fillStyle = "#2A1A12";
    ctx.beginPath();
    ctx.arc(x, 334, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#C9A25A";
    ctx.beginPath();
    ctx.arc(x, 334, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#C9A25A";
    ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, 334);
      ctx.lineTo(x + Math.cos(a) * 32, 334 + Math.sin(a) * 32);
      ctx.stroke();
    }
  }
  return recortePapel(c, { borde: 0.03 });
}

/** Franjas del toldo de las tiendas (se repite a lo ancho). */
export function toldoRayado(color: string): HTMLCanvasElement {
  const [c, ctx] = lienzo(64, 32);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = "#F4E3B5";
  ctx.fillRect(32, 0, 32, 32);
  return c;
}

/** Barandas de balcón: balaustres de madera sobre fondo transparente. */
export function baranda(): HTMLCanvasElement {
  const [c, ctx] = lienzo(64, 48);
  ctx.fillStyle = "#5A3520";
  ctx.fillRect(0, 0, 64, 7);
  ctx.fillRect(0, 41, 64, 7);
  for (let x = 4; x < 64; x += 16) ctx.fillRect(x, 7, 7, 34);
  return c;
}

// ─────────────────────────────── Gente ───────────────────────────────
//
// El público sale de un generador: cada persona combina oficio, ropa, sombrero, peinado,
// postura y accesorio con una paleta de fiesta andina. Todas se dibujan con las mismas
// formas planas de papel que los personajes, así que se leen como una sola comparsa.

const PIEL = ["#8D5A3B", "#A86B45", "#6E4429", "#B57A52", "#C08A62"];
const VIVOS = ["#B8312F", "#C2338B", "#E8B731", "#2F8F6B", "#2F5D8A", "#7B3FA0", "#E7779A", "#E2762B", "#1F8A9A", "#6A8F2F"];
const OSCUROS = ["#1F4D7A", "#3E2F5C", "#0F5A4A", "#5A2A22", "#1C1C24", "#3A2E3A"];
const CLAROS = ["#F2F0E8", "#EDE6D6", "#F4E3B5", "#D8E4EA"];
const PAÑOS = ["#2A221C", "#4A4038", "#6B5B4A", "#8A8070"];

type Sombrero = "paño" | "blanco" | "fedora" | "gorra" | "panama" | "pañuelo" | null;
type Brazos = "abajo" | "arriba" | "uno";
type Accesorio = "globo" | "banderin" | "canasto" | null;

interface Persona {
  /** alto relativo (1 = adulto). */
  talla: number;
  sombrero: Sombrero;
  colorSombrero: string;
  cintaSombrero: string;
  cuerpo: string;
  borde: string;
  falda: string | null;
  banda: string;
  pantalon: string;
  chal: string | null;
  poncho: string | null;
  brazos: Brazos;
  trenza: boolean;
  wawa: boolean;
  collar: boolean;
  accesorio: Accesorio;
  colorAccesorio: string;
  piel: string;
}

function generarPersonas(n: number): Persona[] {
  const r = azar(4242);
  const lista: Persona[] = [];
  for (let i = 0; i < n; i++) {
    const tipo = i % 8;
    const nino = tipo === 3 || tipo === 6;
    const mujer = tipo === 0 || tipo === 3 || tipo === 4 || tipo === 7;
    const vivo = elegir(r, VIVOS);
    const otro = elegir(r, VIVOS.filter((c) => c !== vivo));
    const oscuro = elegir(r, OSCUROS);
    const claro = elegir(r, CLAROS);
    const p: Persona = {
      talla: nino ? 0.58 + r() * 0.1 : 0.92 + r() * 0.1,
      sombrero: null,
      colorSombrero: elegir(r, PAÑOS),
      cintaSombrero: otro,
      cuerpo: mujer ? claro : vivo,
      borde: otro,
      falda: null,
      banda: elegir(r, VIVOS),
      pantalon: oscuro,
      chal: null,
      poncho: null,
      brazos: "abajo",
      trenza: false,
      wawa: false,
      collar: false,
      accesorio: null,
      colorAccesorio: elegir(r, VIVOS),
      piel: elegir(r, PIEL),
    };
    if (mujer) {
      p.falda = nino ? vivo : oscuro;
      p.trenza = r() < 0.8;
      p.collar = !nino && r() < 0.65;
      p.chal = tipo === 3 ? null : otro;
      p.sombrero = nino ? null : r() < 0.7 ? "paño" : r() < 0.5 ? "blanco" : "pañuelo";
      if (tipo === 4) p.wawa = true;
      if (tipo === 7) p.accesorio = r() < 0.6 ? "canasto" : null;
      if (tipo === 3) {
        p.cuerpo = vivo;
        p.brazos = "arriba";
        p.accesorio = "globo";
      }
    } else if (tipo === 1) {
      // Hombre con poncho.
      p.poncho = r() < 0.6 ? ROJO_EC : vivo;
      p.cuerpo = claro;
      p.pantalon = "#EDE6D6";
      p.sombrero = r() < 0.5 ? "paño" : "fedora";
      if (r() < 0.4) {
        p.brazos = "uno";
        p.accesorio = "banderin";
      }
      p.colorSombrero = r() < 0.5 ? elegir(r, PAÑOS) : "#7A5A3A";
    } else if (tipo === 2) {
      // Joven con los brazos arriba.
      p.sombrero = r() < 0.6 ? "gorra" : null;
      p.brazos = r() < 0.7 ? "arriba" : "uno";
      p.accesorio = p.brazos === "uno" ? "banderin" : null;
    } else if (tipo === 5) {
      p.sombrero = r() < 0.5 ? "panama" : "blanco";
      p.cuerpo = r() < 0.5 ? claro : vivo;
      p.brazos = r() < 0.4 ? "uno" : "abajo";
      p.accesorio = p.brazos === "uno" ? "banderin" : null;
    } else {
      // Niño.
      p.sombrero = r() < 0.4 ? "gorra" : null;
      p.brazos = "arriba";
      p.accesorio = r() < 0.55 ? "banderin" : r() < 0.5 ? "globo" : null;
    }
    lista.push(p);
  }
  return lista;
}

const PERSONAS: Persona[] = generarPersonas(32);

export const VARIANTES_PERSONA = PERSONAS.length;

/** Variantes adultas con los brazos en alto: las que saltan alrededor de la chamiza. */
export const ENTUSIASTAS_PERSONA = PERSONAS.flatMap((p, i) => (p.talla > 0.85 && p.brazos !== "abajo" ? [i] : []));

/** Índices de las variantes adultas (para la fila de atrás). */
export const ADULTOS_PERSONA = PERSONAS.flatMap((p, i) => (p.talla > 0.85 ? [i] : []));

/** Silueta de papel de una persona del público. */
export function persona(variante: number, semilla: number): Recorte & { talla: number; euforia: number } {
  const p = PERSONAS[variante % PERSONAS.length]!;
  const r = azar(semilla);
  const W = 200;
  const H = 400;
  const [c, ctx] = lienzo(W, H);
  const cx = W / 2;
  const cabezaY = 100;
  const piel = p.piel;
  const suelo = 385;

  // Accesorio que va detrás.
  if (p.accesorio === "globo") {
    ctx.strokeStyle = "#3A2E1C";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + 62, 62);
    ctx.lineTo(cx + 70, 22);
    ctx.stroke();
    ctx.fillStyle = p.colorAccesorio;
    ctx.beginPath();
    ctx.ellipse(cx + 72, 14, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Piernas / falda
  if (p.falda) {
    ctx.fillStyle = p.falda;
    ctx.beginPath();
    ctx.moveTo(cx - 32, 220);
    ctx.lineTo(cx + 32, 220);
    ctx.lineTo(cx + 54, 350);
    ctx.lineTo(cx - 54, 350);
    ctx.fill();
    // Dos cintas de bordado y el ribete dorado.
    ctx.fillStyle = p.banda;
    ctx.fillRect(cx - 49, 320, 98, 7);
    ctx.fillStyle = "#EDE6D6";
    ctx.fillRect(cx - 51, 336, 102, 4);
    ctx.fillStyle = "#C89B3C";
    ctx.fillRect(cx - 53, 346, 106, 4);
    ctx.fillStyle = piel;
    ctx.fillRect(cx - 22, 350, 12, 26);
    ctx.fillRect(cx + 10, 350, 12, 26);
  } else {
    ctx.fillStyle = p.pantalon;
    ctx.fillRect(cx - 28, 225, 24, 150);
    ctx.fillRect(cx + 4, 225, 24, 150);
  }
  ctx.fillStyle = "#1E1812";
  ctx.fillRect(cx - 30, suelo - 12, 28, 12);
  ctx.fillRect(cx + 2, suelo - 12, 28, 12);

  // Brazos
  const manga = p.poncho ?? p.cuerpo;
  const brazo = (lado: -1 | 1, arriba: boolean) => {
    ctx.fillStyle = manga;
    ctx.beginPath();
    if (arriba) {
      ctx.moveTo(cx + lado * 30, 140);
      ctx.lineTo(cx + lado * 64, 60);
      ctx.lineTo(cx + lado * 50, 52);
      ctx.lineTo(cx + lado * 18, 138);
    } else {
      ctx.moveTo(cx + lado * 30, 136);
      ctx.lineTo(cx + lado * 50, 136);
      ctx.lineTo(cx + lado * 48, 228);
      ctx.lineTo(cx + lado * 30, 228);
    }
    ctx.fill();
    ctx.fillStyle = piel;
    ctx.beginPath();
    if (arriba) ctx.arc(cx + lado * 58, 50, 9, 0, Math.PI * 2);
    else ctx.arc(cx + lado * 40, 234, 9, 0, Math.PI * 2);
    ctx.fill();
  };
  brazo(-1, p.brazos === "arriba");
  brazo(1, p.brazos !== "abajo");
  if (p.accesorio === "banderin") {
    ctx.strokeStyle = "#5A4630";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + 58, 50);
    ctx.lineTo(cx + 58, -4);
    ctx.stroke();
    ctx.fillStyle = AMARILLO_EC;
    ctx.fillRect(cx + 58, -2, 32, 10);
    ctx.fillStyle = AZUL_EC;
    ctx.fillRect(cx + 58, 8, 32, 5);
    ctx.fillStyle = ROJO_EC;
    ctx.fillRect(cx + 58, 13, 32, 5);
  }

  // Torso
  ctx.fillStyle = p.cuerpo;
  ctx.beginPath();
  ctx.moveTo(cx - 30, 128);
  ctx.lineTo(cx + 30, 128);
  ctx.lineTo(cx + 38, 232);
  ctx.lineTo(cx - 38, 232);
  ctx.fill();
  if (p.falda && p.cuerpo === CLAROS.find((x) => x === p.cuerpo)) {
    // Blusa bordada: cuello y puños.
    ctx.fillStyle = p.borde;
    ctx.fillRect(cx - 30, 128, 60, 7);
    ctx.fillRect(cx - 50, 222, 20, 6);
    ctx.fillRect(cx + 30, 222, 20, 6);
  }
  if (p.poncho) {
    ctx.fillStyle = p.poncho;
    ctx.beginPath();
    ctx.moveTo(cx - 28, 124);
    ctx.lineTo(cx + 28, 124);
    ctx.lineTo(cx + 58, 214);
    ctx.lineTo(cx - 58, 214);
    ctx.fill();
    ctx.fillStyle = "#1F4D3F";
    ctx.fillRect(cx - 55, 196, 110, 6);
    ctx.fillStyle = "#EDE6D6";
    ctx.fillRect(cx - 57, 206, 114, 4);
    // Flecos.
    ctx.fillStyle = p.poncho;
    for (let x = -56; x <= 52; x += 8) ctx.fillRect(cx + x, 214, 4, 10);
  }
  if (p.chal) {
    ctx.fillStyle = p.chal;
    ctx.beginPath();
    ctx.moveTo(cx - 36, 124);
    ctx.lineTo(cx + 36, 124);
    ctx.lineTo(cx + 28, 186);
    ctx.lineTo(cx, 208);
    ctx.lineTo(cx - 28, 186);
    ctx.fill();
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(cx - 4, 190, 8, 8);
  }
  if (p.wawa) {
    ctx.fillStyle = "#E8B731";
    ctx.beginPath();
    ctx.ellipse(cx + 32, 160, 22, 34, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#B8312F";
    ctx.fillRect(cx + 12, 150, 40, 6);
    ctx.fillStyle = piel;
    ctx.beginPath();
    ctx.arc(cx + 40, 120, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.collar) {
    // Walka: collar de cuentas doradas de la mujer indígena.
    ctx.fillStyle = "#E3B23C";
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (0.12 + (k / 8) * 0.76);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 26, 124 + Math.sin(a) * 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (p.accesorio === "canasto") {
    ctx.fillStyle = "#A9783C";
    redondeado(ctx, cx - 44, 214, 88, 36, 8);
    ctx.fill();
    ctx.fillStyle = "#6B4A22";
    ctx.fillRect(cx - 44, 226, 88, 4);
    for (const [dx, col] of [[-26, "#E8B731"], [-6, "#B8312F"], [14, "#2F8F6B"], [30, "#E2762B"]] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx + dx, 212, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cuello, cabeza, pelo, rostro mínimo
  ctx.fillStyle = piel;
  ctx.fillRect(cx - 8, 110, 16, 22);
  ctx.beginPath();
  ctx.ellipse(cx, cabezaY, 23, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#16110D";
  ctx.beginPath();
  ctx.ellipse(cx, cabezaY - 11, 24, 19, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  if (p.trenza) {
    ctx.fillRect(cx + 15, cabezaY - 6, 9, 84);
    ctx.fillStyle = p.borde;
    ctx.fillRect(cx + 14, cabezaY + 74, 11, 6);
  }
  ctx.fillStyle = "#16110D";
  ctx.beginPath();
  ctx.arc(cx - 8, cabezaY + 4, 2.4, 0, Math.PI * 2);
  ctx.arc(cx + 8, cabezaY + 4, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(190,70,60,0.45)";
  ctx.beginPath();
  ctx.arc(cx - 13, cabezaY + 12, 4.5, 0, Math.PI * 2);
  ctx.arc(cx + 13, cabezaY + 12, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Sombrero
  const ala = (ancho: number, y: number, alto: number) => {
    ctx.beginPath();
    ctx.ellipse(cx, y, ancho, alto, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  if (p.sombrero === "paño") {
    ctx.fillStyle = p.colorSombrero;
    ala(44, cabezaY - 20, 8);
    redondeado(ctx, cx - 23, cabezaY - 54, 46, 36, 12);
    ctx.fill();
    ctx.fillStyle = p.cintaSombrero;
    ctx.fillRect(cx - 23, cabezaY - 28, 46, 6);
  } else if (p.sombrero === "blanco" || p.sombrero === "panama") {
    ctx.fillStyle = p.sombrero === "blanco" ? "#F4F0E6" : "#E8D9A8";
    ala(46, cabezaY - 20, 9);
    redondeado(ctx, cx - 22, cabezaY - 50, 44, 34, 10);
    ctx.fill();
    ctx.fillStyle = p.sombrero === "blanco" ? "#1F1A16" : "#2A221C";
    ctx.fillRect(cx - 22, cabezaY - 26, 44, 6);
  } else if (p.sombrero === "fedora") {
    ctx.fillStyle = p.colorSombrero;
    ala(40, cabezaY - 20, 7);
    ctx.beginPath();
    ctx.moveTo(cx - 22, cabezaY - 20);
    ctx.lineTo(cx - 18, cabezaY - 48);
    ctx.lineTo(cx + 18, cabezaY - 48);
    ctx.lineTo(cx + 22, cabezaY - 20);
    ctx.fill();
    ctx.fillStyle = "#1F1A16";
    ctx.fillRect(cx - 22, cabezaY - 30, 44, 6);
  } else if (p.sombrero === "gorra") {
    ctx.fillStyle = p.colorAccesorio;
    ctx.beginPath();
    ctx.ellipse(cx, cabezaY - 20, 24, 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 4, cabezaY - 22, 36, 6);
  } else if (p.sombrero === "pañuelo") {
    ctx.fillStyle = p.borde;
    ctx.beginPath();
    ctx.ellipse(cx, cabezaY - 14, 25, 20, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 25, cabezaY - 16, 50, 6);
    ctx.beginPath();
    ctx.moveTo(cx + 22, cabezaY - 14);
    ctx.lineTo(cx + 40, cabezaY - 4);
    ctx.lineTo(cx + 24, cabezaY + 2);
    ctx.fill();
  }
  void r;

  const rec = recortePapel(c, { borde: 0.025 });
  return { ...rec, talla: p.talla, euforia: p.brazos === "abajo" ? 0.45 : 1 };
}

// ─────────────────────────────── Elementos del pase ───────────────────────────────

/** Alto (m) con el que se muestra cada elemento. */
export const ALTO_ELEMENTO: Record<string, number> = {
  chamiza: 3.6,
  banda: 2.2,
  prioste: 2.0,
  castillo: 7.5,
  "vaca-loca": 2.3,
};

function musico(ctx: CanvasRenderingContext2D, x: number, base: number, ropa: string, instrumento: "trompeta" | "bombo" | "platillos" | "tuba", r: () => number) {
  const piel = elegir(r, PIEL);
  ctx.fillStyle = "#EDE6D6";
  ctx.fillRect(x - 16, base - 120, 14, 120);
  ctx.fillRect(x + 2, base - 120, 14, 120);
  ctx.fillStyle = ropa;
  ctx.beginPath();
  ctx.moveTo(x - 22, base - 210);
  ctx.lineTo(x + 22, base - 210);
  ctx.lineTo(x + 28, base - 115);
  ctx.lineTo(x - 28, base - 115);
  ctx.fill();
  ctx.fillStyle = piel;
  ctx.beginPath();
  ctx.ellipse(x, base - 232, 16, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2A221C";
  ctx.beginPath();
  ctx.ellipse(x, base - 246, 28, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  redondeado(ctx, x - 16, base - 270, 32, 24, 8);
  ctx.fill();
  ctx.fillStyle = "#D9B44A";
  ctx.strokeStyle = "#D9B44A";
  if (instrumento === "trompeta") {
    ctx.fillRect(x, base - 232, 46, 6);
    ctx.beginPath();
    ctx.moveTo(x + 44, base - 229);
    ctx.lineTo(x + 62, base - 242);
    ctx.lineTo(x + 62, base - 216);
    ctx.fill();
  } else if (instrumento === "bombo") {
    ctx.fillStyle = "#B8312F";
    ctx.beginPath();
    ctx.ellipse(x, base - 160, 34, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F4F0E6";
    ctx.beginPath();
    ctx.ellipse(x, base - 160, 26, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (instrumento === "tuba") {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(x, base - 170, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 10, base - 196);
    ctx.lineTo(x + 30, base - 262);
    ctx.lineTo(x + 52, base - 262);
    ctx.lineTo(x + 34, base - 196);
    ctx.fill();
  } else {
    for (const dx of [-30, 30]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, base - 180, 8, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Elementos del pase dibujados como recortes. Son provisionales hasta tener ilustración o modelo
 * propio — se reconocen por la forma y el color, no por el detalle.
 */
export function elemento(id: string): Recorte {
  const r = azar(id.length * 97 + id.charCodeAt(0));
  if (id === "banda") {
    const [c, ctx] = lienzo(720, 300);
    const ropas = ["#7A2E2A", "#1F4D3F", "#7A2E2A", "#1F4D3F", "#7A2E2A"];
    const inst = ["trompeta", "tuba", "bombo", "platillos", "trompeta"] as const;
    ropas.forEach((ropa, i) => musico(ctx, 80 + i * 140, 296, ropa, inst[i] ?? "trompeta", r));
    return recortePapel(c, { borde: 0.03 });
  }
  if (id === "chamiza") {
    const [c, ctx] = lienzo(360, 360);
    const cx = 180;
    const base = 332;
    // Piedras que rodean la hoguera.
    for (let i = 0; i < 9; i++) {
      const x = 36 + i * 36;
      ctx.fillStyle = "#6E6A62";
      ctx.beginPath();
      ctx.ellipse(x, base + 8, 23, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8F8A7E";
      ctx.beginPath();
      ctx.ellipse(x - 5, base + 3, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // La chamiza: ramas secas amontonadas.
    const ramas = ["#5A3A22", "#7A5530", "#A9783C", "#C9A25A"];
    ctx.lineCap = "round";
    for (let i = 0; i < 52; i++) {
      const x0 = cx + (r() - 0.5) * 170;
      const ang = (r() - 0.5) * 2.1;
      const largo = 70 + r() * 110;
      ctx.strokeStyle = elegir(r, ramas);
      ctx.lineWidth = 5 + r() * 5;
      ctx.beginPath();
      ctx.moveTo(x0, base);
      ctx.lineTo(x0 + Math.sin(ang) * largo, base - Math.cos(ang) * largo * 0.85);
      ctx.stroke();
    }
    // Llamas: lenguas de cinco capas, de la roja a la blanca.
    const lengua = (x: number, ancho: number, alto: number, inc: number) => {
      ctx.beginPath();
      ctx.moveTo(x - ancho, base - 30);
      ctx.quadraticCurveTo(x - ancho * 0.95, base - 30 - alto * 0.55, x + inc, base - 30 - alto);
      ctx.quadraticCurveTo(x + ancho * 0.9, base - 30 - alto * 0.5, x + ancho, base - 30);
      ctx.closePath();
      ctx.fill();
    };
    const capas: [string, number][] = [
      ["#B8281F", 1],
      ["#E8601C", 0.82],
      ["#F59E2E", 0.62],
      ["#F8D55A", 0.42],
      ["#FFF1B0", 0.22],
    ];
    for (const [color, k] of capas) {
      ctx.fillStyle = color;
      lengua(cx - 72 * k, 52 * k, (165 + r() * 20) * k, -16 * k);
      lengua(cx + 72 * k, 52 * k, (150 + r() * 20) * k, 18 * k);
      lengua(cx - 28 * k, 60 * k, (235 + r() * 15) * k, 10 * k);
      lengua(cx + 30 * k, 58 * k, (215 + r() * 15) * k, -12 * k);
      lengua(cx, 72 * k, 275 * k, 0);
    }
    // Ramas por delante de la base de la llama.
    for (let i = 0; i < 9; i++) {
      const x0 = cx + (r() - 0.5) * 190;
      ctx.strokeStyle = elegir(r, ramas);
      ctx.lineWidth = 6 + r() * 4;
      ctx.beginPath();
      ctx.moveTo(x0, base + 2);
      ctx.lineTo(x0 + (r() - 0.5) * 60, base - 40 - r() * 20);
      ctx.stroke();
    }
    return recortePapel(c, { borde: 0.03 });
  }
  if (id === "prioste") {
    const [c, ctx] = lienzo(260, 380);
    const piel = "#A86B45";
    ctx.fillStyle = "#2A2A35";
    ctx.fillRect(100, 230, 26, 140);
    ctx.fillRect(134, 230, 26, 140);
    ctx.fillStyle = "#F4F0E6";
    ctx.beginPath();
    ctx.moveTo(92, 110);
    ctx.lineTo(168, 110);
    ctx.lineTo(176, 236);
    ctx.lineTo(84, 236);
    ctx.fill();
    // Banda cruzada de prioste
    ctx.fillStyle = "#C89B3C";
    ctx.beginPath();
    ctx.moveTo(92, 112);
    ctx.lineTo(108, 112);
    ctx.lineTo(176, 220);
    ctx.lineTo(170, 236);
    ctx.fill();
    ctx.fillStyle = "#B8312F";
    ctx.beginPath();
    ctx.arc(150, 196, 12, 0, Math.PI * 2);
    ctx.fill();
    // Brazos sosteniendo la canasta en alto
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(70, 60, 22, 70);
    ctx.fillRect(168, 60, 22, 70);
    ctx.fillStyle = "#8A5A2B";
    ctx.beginPath();
    ctx.moveTo(40, 40);
    ctx.lineTo(220, 40);
    ctx.lineTo(196, 80);
    ctx.lineTo(64, 80);
    ctx.fill();
    // Frutas y pan en la canasta
    const frutas = ["#E74C3C", "#F7D154", "#F08C2E", "#7FB33F", "#C2338B", "#E74C3C"];
    frutas.forEach((f, i) => {
      ctx.fillStyle = f;
      ctx.beginPath();
      ctx.arc(64 + i * 27, 36 - (i % 2) * 8, 15, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = piel;
    ctx.beginPath();
    ctx.ellipse(130, 92, 20, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#16110D";
    ctx.beginPath();
    ctx.ellipse(130, 80, 21, 13, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    return recortePapel(c, { borde: 0.03 });
  }
  if (id === "castillo") {
    const [c, ctx] = lienzo(300, 900);
    const poste = (x: number, yb: number, yt: number, grueso = 10) => {
      ctx.lineCap = "butt";
      ctx.strokeStyle = "#C9A25A";
      ctx.lineWidth = grueso;
      ctx.beginPath();
      ctx.moveTo(x, yb);
      ctx.lineTo(x, yt);
      ctx.stroke();
      ctx.strokeStyle = "#7A5A28";
      ctx.lineWidth = 3;
      for (let y = yb; y > yt; y -= 34) {
        ctx.beginPath();
        ctx.moveTo(x - grueso / 2, y);
        ctx.lineTo(x + grueso / 2, y);
        ctx.stroke();
      }
    };
    const colores = ["#B8312F", "#F7D154", "#2F8F6B", "#C2338B", "#2F5D8A"];
    // Zapata del castillo.
    ctx.fillStyle = "#5A3A22";
    ctx.fillRect(28, 880, 244, 16);
    ctx.fillStyle = "#6E6A62";
    for (const x of [48, 96, 150, 204, 252]) {
      ctx.beginPath();
      ctx.ellipse(x, 892, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const t of CUERPOS_CASTILLO) {
      // Entramado de carrizo en X.
      ctx.strokeStyle = "#A9783C";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(t.x0, t.yb);
      ctx.lineTo(t.x1, t.yt);
      ctx.moveTo(t.x1, t.yb);
      ctx.lineTo(t.x0, t.yt);
      ctx.stroke();
      // Hueco oscuro donde gira la rueda.
      const rueda = RUEDAS_CASTILLO[CUERPOS_CASTILLO.indexOf(t)]!;
      ctx.fillStyle = "#3A2A1C";
      ctx.beginPath();
      ctx.arc(rueda.x, rueda.y, rueda.r + 7, 0, Math.PI * 2);
      ctx.fill();
      // Postes y vigas.
      poste(t.x0, t.yb, t.yt);
      poste(t.x1, t.yb, t.yt);
      ctx.fillStyle = "#8A6A32";
      ctx.fillRect(t.x0 - 10, t.yt - 6, t.x1 - t.x0 + 20, 12);
      ctx.fillRect(t.x0 - 6, t.yb - 6, t.x1 - t.x0 + 12, 10);
      // Papel picado colgando de la viga.
      const n = Math.max(5, Math.round((t.x1 - t.x0) / 18));
      const ancho = (t.x1 - t.x0) / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = colores[i % colores.length]!;
        ctx.beginPath();
        ctx.moveTo(t.x0 + i * ancho, t.yt + 6);
        ctx.lineTo(t.x0 + (i + 1) * ancho, t.yt + 6);
        ctx.lineTo(t.x0 + (i + 0.5) * ancho, t.yt + 6 + ancho * 1.4);
        ctx.fill();
      }
    }
    // Remate: mástil, bandera y estrella.
    ctx.strokeStyle = "#7A5A28";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(150, 108);
    ctx.lineTo(150, 22);
    ctx.stroke();
    ctx.fillStyle = "#B8312F";
    ctx.beginPath();
    ctx.moveTo(150, 24);
    ctx.lineTo(214, 40);
    ctx.lineTo(150, 62);
    ctx.fill();
    ctx.fillStyle = "#F7D154";
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const ang = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      ctx.lineTo(150 + Math.cos(ang) * (k % 2 ? 9 : 20), 18 + Math.sin(ang) * (k % 2 ? 9 : 20));
    }
    ctx.fill();
    return recortePapel(c, { borde: 0.012 });
  }
  // vaca-loca: toro de carrizo forrado de tela, con cohetes en el lomo, que lleva uno corriendo.
  const [c, ctx] = lienzo(480, 340);
  ctx.lineCap = "round";
  // Piernas del que la lleva, a la carrera.
  ctx.strokeStyle = "#2E3A55";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(225, 228);
  ctx.lineTo(190, 318);
  ctx.moveTo(258, 228);
  ctx.lineTo(308, 304);
  ctx.stroke();
  ctx.fillStyle = "#1E1812";
  ctx.beginPath();
  ctx.ellipse(184, 326, 22, 9, -0.2, 0, Math.PI * 2);
  ctx.ellipse(318, 310, 22, 9, 0.35, 0, Math.PI * 2);
  ctx.fill();
  // Cohetes atados al lomo.
  ctx.fillStyle = "#8A6A32";
  ctx.fillRect(200, 108, 100, 12);
  for (const x of [214, 240, 266, 290]) {
    ctx.fillStyle = "#C23A2B";
    ctx.fillRect(x - 6, 62, 12, 50);
    ctx.fillStyle = "#F7D154";
    ctx.fillRect(x - 6, 84, 12, 6);
    ctx.beginPath();
    ctx.moveTo(x - 6, 62);
    ctx.lineTo(x, 46);
    ctx.lineTo(x + 6, 62);
    ctx.fill();
  }
  // Cuerpo forrado de tela.
  ctx.fillStyle = "#A23224";
  redondeado(ctx, 110, 118, 290, 118, 40);
  ctx.fill();
  ctx.fillStyle = "#E8B731";
  ctx.fillRect(116, 208, 278, 9);
  ctx.fillStyle = "#EDE6D6";
  ctx.fillRect(116, 220, 278, 4);
  const flores: [number, number, string][] = [
    [170, 166, "#F7D154"],
    [236, 182, "#EDE6D6"],
    [300, 160, "#F7D154"],
  ];
  for (const [fx, fy, col] of flores) {
    ctx.fillStyle = col;
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(ang) * 11, fy + Math.sin(ang) * 11, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#2F8F6B";
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // La grupa sin tela: se ve el armazón de carrizo.
  ctx.clearRect(340, 108, 90, 140);
  ctx.strokeStyle = "#C9A25A";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(336, 124);
  ctx.quadraticCurveTo(380, 112, 410, 150);
  ctx.moveTo(336, 232);
  ctx.lineTo(408, 232);
  for (const x of [348, 370, 392, 408]) {
    ctx.moveTo(x, 130 + (x - 336) * 0.2);
    ctx.lineTo(x, 232);
  }
  ctx.stroke();
  // Cola de soga con su mechón.
  ctx.strokeStyle = "#2A1A10";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(408, 160);
  ctx.quadraticCurveTo(452, 150, 444, 206);
  ctx.stroke();
  ctx.fillStyle = "#2A1A10";
  ctx.beginPath();
  ctx.ellipse(444, 214, 10, 18, 0.1, 0, Math.PI * 2);
  ctx.fill();
  // Cabeza oscura, hocico, ojo bravo y cuernos.
  ctx.fillStyle = "#EADFC4";
  ctx.beginPath();
  ctx.moveTo(70, 104);
  ctx.quadraticCurveTo(34, 60, 70, 30);
  ctx.lineTo(82, 36);
  ctx.quadraticCurveTo(62, 66, 90, 104);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(108, 104);
  ctx.quadraticCurveTo(144, 60, 120, 26);
  ctx.lineTo(132, 24);
  ctx.quadraticCurveTo(164, 66, 128, 106);
  ctx.fill();
  ctx.fillStyle = "#3A2418";
  redondeado(ctx, 40, 100, 100, 80, 30);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(58, 112, 14, 8, -0.5, 0, Math.PI * 2);
  ctx.ellipse(122, 108, 14, 8, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#E7A79A";
  redondeado(ctx, 30, 150, 58, 38, 16);
  ctx.fill();
  ctx.fillStyle = "#7A3A30";
  ctx.beginPath();
  ctx.arc(46, 170, 4, 0, Math.PI * 2);
  ctx.arc(66, 172, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#F4F0E6";
  ctx.beginPath();
  ctx.arc(86, 128, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#16110D";
  ctx.beginPath();
  ctx.arc(88, 129, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#16110D";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(70, 114);
  ctx.lineTo(98, 122);
  ctx.stroke();
  // Pañuelo al cuello.
  ctx.fillStyle = "#E8B731";
  ctx.fillRect(126, 112, 18, 70);
  // Bengalas en las puntas de los cuernos.
  ctx.fillStyle = "#F7D154";
  for (const [x, y] of [
    [74, 24] as const,
    [126, 20] as const,
  ]) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2;
      ctx.lineTo(x + Math.cos(ang) * (k % 2 ? 7 : 18), y + Math.sin(ang) * (k % 2 ? 7 : 18));
    }
    ctx.fill();
    ctx.fillStyle = "#C0392B";
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#F7D154";
  }
  // Faldón con flecos.
  ctx.fillStyle = "#E8B731";
  ctx.beginPath();
  ctx.moveTo(120, 234);
  ctx.lineTo(392, 234);
  for (let x = 392; x > 124; x -= 24) {
    ctx.lineTo(x - 12, 266);
    ctx.lineTo(x - 24, 238);
  }
  ctx.fill();
  ctx.fillStyle = "#B8312F";
  for (let x = 380; x > 130; x -= 48) ctx.fillRect(x - 6, 238, 12, 22);
  return recortePapel(c, { borde: 0.03 });
}

/** Cuerpos del castillo de carrizo, de abajo arriba (coordenadas del lienzo de 300×900). */
export const CUERPOS_CASTILLO = [
  { x0: 44, x1: 256, yb: 880, yt: 650 },
  { x0: 66, x1: 234, yb: 650, yt: 440 },
  { x0: 88, x1: 212, yb: 440, yt: 262 },
  { x0: 106, x1: 194, yb: 262, yt: 116 },
] as const;

/** Rueda de fuego de cada cuerpo: centro y radio en el lienzo del castillo. */
export const RUEDAS_CASTILLO = CUERPOS_CASTILLO.map((t) => ({
  x: (t.x0 + t.x1) / 2,
  y: (t.yb + t.yt) / 2 + 8,
  r: Math.min((t.x1 - t.x0) * 0.34, (t.yb - t.yt) * 0.34),
}));

/** Medidas del recorte (borde incluido) de una imagen sin reducir: para colocar cosas encima. */
export function geometriaRecorte(w: number, h: number, borde: number) {
  const b = Math.max(3, Math.round(h * borde));
  const g = Math.max(2, Math.round(b * 0.5));
  return { b, W: w + b * 2 + g, H: h + b * 2 + g };
}

/** La rueda de papel que gira en cada cuerpo del castillo: aspas de colores. */
export function rueda(): Recorte {
  const [c, ctx] = lienzo(220, 220);
  const colores = ["#B8312F", "#F7D154", "#2F8F6B", "#2F5D8A"];
  const n = 16;
  for (let k = 0; k < n; k++) {
    ctx.fillStyle = colores[k % colores.length]!;
    ctx.beginPath();
    ctx.moveTo(110, 110);
    ctx.arc(110, 110, 98, (k / n) * Math.PI * 2, ((k + 0.82) / n) * Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#5A3A22";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(110, 110, 98, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#F7D154";
  ctx.beginPath();
  ctx.arc(110, 110, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#B8312F";
  ctx.beginPath();
  ctx.arc(110, 110, 10, 0, Math.PI * 2);
  ctx.fill();
  return recortePapel(c, { borde: 0.03 });
}

// ─────────────────────────────── Luces ───────────────────────────────

let resplandorCache: HTMLCanvasElement | null = null;

/** Mancha de luz radial (blanca, se tiñe con el color del material). Para halos y faroles. */
export function resplandor(): HTMLCanvasElement {
  if (resplandorCache) return resplandorCache;
  const T = 128;
  const [c, ctx] = lienzo(T, T);
  const g = ctx.createRadialGradient(T / 2, T / 2, 0, T / 2, T / 2, T / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.6, "rgba(255,255,255,0.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, T, T);
  resplandorCache = c;
  return c;
}

/** Alto del farol (m) y altura de su linterna. */
export const ALTO_FAROL = 3.7;
export const ALTURA_LINTERNA = 3.25;

/** Farol colonial de hierro en su poste, con la linterna encendida. */
export function farol(): Recorte {
  const M = 64; // px por metro
  const W = 0.9 * M;
  const H = ALTO_FAROL * M;
  const [c, ctx] = lienzo(W, H);
  const hierro = "#1E1A1F";
  const cx = W / 2;
  // Base y poste
  ctx.fillStyle = hierro;
  ctx.fillRect(cx - 0.16 * M, H - 0.28 * M, 0.32 * M, 0.28 * M);
  ctx.fillRect(cx - 0.11 * M, H - 0.42 * M, 0.22 * M, 0.16 * M);
  ctx.fillRect(cx - 0.045 * M, 0.85 * M, 0.09 * M, H - 1.2 * M);
  // Anillos del poste
  for (const y of [1.3, 2.1]) ctx.fillRect(cx - 0.08 * M, H - y * M, 0.16 * M, 0.07 * M);
  // Linterna: techo, vidrio encendido y remate
  const ly = H - ALTURA_LINTERNA * M;
  ctx.beginPath();
  ctx.moveTo(cx - 0.3 * M, ly - 0.22 * M);
  ctx.lineTo(cx, ly - 0.48 * M);
  ctx.lineTo(cx + 0.3 * M, ly - 0.22 * M);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 0.03 * M, ly - 0.6 * M, 0.06 * M, 0.14 * M);
  ctx.beginPath();
  ctx.moveTo(cx - 0.26 * M, ly - 0.22 * M);
  ctx.lineTo(cx + 0.26 * M, ly - 0.22 * M);
  ctx.lineTo(cx + 0.18 * M, ly + 0.36 * M);
  ctx.lineTo(cx - 0.18 * M, ly + 0.36 * M);
  ctx.closePath();
  const vidrio = ctx.createRadialGradient(cx, ly + 0.05 * M, 2, cx, ly + 0.05 * M, 0.3 * M);
  vidrio.addColorStop(0, "#FFF6D0");
  vidrio.addColorStop(1, "#F2A93B");
  ctx.fillStyle = vidrio;
  ctx.fill();
  ctx.strokeStyle = hierro;
  ctx.lineWidth = 0.035 * M;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, ly - 0.22 * M);
  ctx.lineTo(cx, ly + 0.36 * M);
  ctx.stroke();
  ctx.fillStyle = hierro;
  ctx.fillRect(cx - 0.21 * M, ly + 0.36 * M, 0.42 * M, 0.06 * M);
  ctx.fillRect(cx - 0.05 * M, ly + 0.42 * M, 0.1 * M, 0.45 * M);
  return recortePapel(c, { borde: 0.012 });
}

/** Luna creciente de papel. */
export function luna(): HTMLCanvasElement {
  const T = 128;
  const [c, ctx] = lienzo(T, T);
  ctx.fillStyle = "#FFF3D6";
  ctx.beginPath();
  ctx.arc(T / 2, T / 2, T * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(T / 2 + T * 0.17, T / 2 - T * 0.08, T * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  return texturaPapel(c);
}
