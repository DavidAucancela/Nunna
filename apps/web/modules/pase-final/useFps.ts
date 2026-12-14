import { useEffect } from "react";

/**
 * Solo en desarrollo y con `?fps=1`: un contador de cuadros por segundo en la esquina, para medir el pase en un
 * dispositivo real o emulado sin instalar nada.
 */
export function useFpsEnDesarrollo() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (new URLSearchParams(window.location.search).get("fps") !== "1") return;
    const caja = document.createElement("div");
    caja.style.cssText =
      "position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 8px;border-radius:6px;background:rgba(0,0,0,.7);color:#7CFC9A;font:12px monospace;pointer-events:none";
    document.body.appendChild(caja);
    let cuadros = 0;
    let desde = performance.now();
    let id = 0;
    const tick = (ahora: number) => {
      cuadros++;
      if (ahora - desde >= 500) {
        caja.textContent = `${Math.round((cuadros * 1000) / (ahora - desde))} fps`;
        cuadros = 0;
        desde = ahora;
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      caja.remove();
    };
  }, []);
}
