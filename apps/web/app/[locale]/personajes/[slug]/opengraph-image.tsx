import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

import { getPersonaje, getPersonajes } from "@/lib/data";

// Preview al compartir la ficha (WhatsApp, redes): el frente de la tarjeta del imán
// —su ilustración en collage— junto al nombre y la leyenda, con los colores de la
// tarjeta impresa. Se genera en el build (una por personaje e idioma) — sigue SSG.

export const alt = "Nunna — personaje de las fiestas populares del Ecuador";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FONDO = "#37220A";
const DORADO = "#F4CB1B";
const FILETE = "#E0B919";
const PLACA = "#FFF9E6";

export async function generateStaticParams() {
  const personajes = await getPersonajes({});
  return personajes.map((p) => ({ slug: p.slug }));
}

/** PNG de `public/` como data URI (satori no lee rutas del sitio ni WebP) + sus dimensiones. */
async function pngDataUri(ruta: string): Promise<{ uri: string; ancho: number; alto: number }> {
  const buf = await readFile(path.join(process.cwd(), "public", ruta));
  return {
    uri: `data:image/png;base64,${buf.toString("base64")}`,
    // Cabecera IHDR del PNG: ancho y alto, 4 bytes cada uno (big-endian).
    ancho: buf.readUInt32BE(16),
    alto: buf.readUInt32BE(20),
  };
}

// Recuadro del arte dentro de la imagen para compartir.
const CAJA_W = 380;
const CAJA_H = 470;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const personaje = await getPersonaje(slug);
  const tarjeta = personaje?.tarjeta;
  const arte = tarjeta ? await pngDataUri(tarjeta.ilustracion) : null;
  // Arte `llena`: cubre el recuadro alineado ARRIBA (satori no soporta `object-position`): con las
  // figuras verticales de la Serie II se recortan los pies, no la cabeza.
  const cubre = arte ? Math.max(CAJA_W / arte.ancho, CAJA_H / arte.alto) : 1;
  const cubreW = arte ? Math.round(arte.ancho * cubre) : CAJA_W;
  const cubreH = arte ? Math.round(arte.alto * cubre) : CAJA_H;
  const nombre = personaje?.nombre ?? "Nunna";
  // Nombre secundario: el impreso en la tarjeta si difiere (Diablo Huma), si no el kichwa.
  const secundario =
    tarjeta && tarjeta.nombre.toLowerCase() !== nombre.toLowerCase()
      ? tarjeta.nombre
      : personaje?.nombreKichwa && personaje.nombreKichwa !== nombre
        ? personaje.nombreKichwa
        : null;
  const leyenda = personaje?.narrativa?.leyenda ?? "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: FONDO,
          padding: 18,
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            border: `12px solid ${DORADO}`,
            padding: 14,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              border: `3px solid ${FILETE}`,
              padding: "0 56px 0 40px",
              gap: 56,
            }}
          >
            {arte && (
              <div
                style={{
                  position: "relative",
                  width: CAJA_W,
                  height: CAJA_H,
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  overflow: "hidden",
                  borderRadius: tarjeta?.llena ? 10 : 0,
                }}
              >
                {tarjeta?.llena ? (
                  // eslint-disable-next-line @next/next/no-img-element -- satori no usa next/image
                  <img
                    src={arte.uri}
                    alt=""
                    width={cubreW}
                    height={cubreH}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: Math.round((CAJA_W - cubreW) / 2),
                      width: cubreW,
                      height: cubreH,
                    }}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- satori no usa next/image
                  <img
                    src={arte.uri}
                    alt=""
                    width={CAJA_W}
                    height={CAJA_H}
                    style={{ objectFit: "contain", width: CAJA_W, height: CAJA_H }}
                  />
                )}
              </div>
            )}
            <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 24, letterSpacing: 6, color: DORADO, textTransform: "uppercase" }}>
                Nunna · Fiestas del Ecuador
              </div>
              <div
                style={{
                  marginTop: 18,
                  fontSize: nombre.length > 12 ? 76 : 96,
                  fontWeight: 700,
                  lineHeight: 1,
                  color: PLACA,
                }}
              >
                {nombre}
              </div>
              {secundario && (
                <div
                  style={{
                    marginTop: 14,
                    fontSize: 36,
                    fontWeight: 700,
                    // Los colores de la placa están pensados sobre crema: sobre el café se pierden.
                    color: DORADO,
                  }}
                >
                  {secundario}
                </div>
              )}
              {leyenda && (
                <div style={{ marginTop: 30, fontSize: 32, lineHeight: 1.3, color: PLACA, opacity: 0.85 }}>
                  {`“${leyenda}”`}
                </div>
              )}
              <div style={{ marginTop: 36, fontSize: 26, fontWeight: 700, color: DORADO }}>
                NUNNA-ECU.COM
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
