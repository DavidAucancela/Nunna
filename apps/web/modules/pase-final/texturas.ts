import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { resplandor } from "./papel";

/** Lienzo de papel → textura de three.js (sRGB, con filtrado anisótropo). */
export function aTextura(c: HTMLCanvasElement, repetir?: [number, number]): CanvasTexture {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repetir) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(repetir[0], repetir[1]);
  }
  return t;
}

let resplandorCache: CanvasTexture | null = null;

/** La mancha de luz radial, compartida por halos, faroles y charcos de luz. */
export function texturaResplandor(): CanvasTexture {
  resplandorCache ??= aTextura(resplandor());
  return resplandorCache;
}
