/** ¿El navegador puede dibujar WebGL? Sin él, el pase final se muestra como tira de tarjetas. */
export function hayWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
