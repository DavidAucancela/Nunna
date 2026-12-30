"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { crearLectorRueda, totalPasos, ubicarPaso } from "@/lib/secciones-movil";

export interface SeccionMovil {
  id: string;
  contenido: ReactNode;
  /** Pasos que trae por dentro (los lee con `useSeccionMovil`). Por defecto 1. */
  pasos?: number;
  /** Ocupa toda la pantalla y reserva ella misma el sitio de los puntos. */
  completa?: boolean;
  /** Ya funde sus pasos por su cuenta: aquí no se funde al pasar de uno a otro. */
  fundidoPropio?: boolean;
}

interface SeccionesMovilProps {
  secciones: SeccionMovil[];
  /** Pie de página: última sección en el celular (el del layout se oculta). */
  pie?: ReactNode;
  /** Color de los puntos (el dorado del sitio si falta). */
  color?: string;
  /** Acción siempre a mano, sobre los puntos (solo en el celular). */
  barra?: ReactNode;
  /** Al cambiar, la página vuelve a su primera sección (p. ej. otro paso de la compra). */
  clave?: string;
}

const Contexto = createContext<{ paso: number; activa: boolean } | null>(null);

/** Paso de la sección que contiene al componente; `null` cuando la página va con scroll normal. */
export function useSeccionMovil() {
  return useContext(Contexto);
}

const CONSULTA_MOVIL = "(max-width: 767px)";
const FUNDIDO_MS = 220;
/** Tiempo mínimo entre cambios: el gesto siguiente no pisa al fundido. */
const BLOQUEO_MS = 450;
/** Arrastre mínimo del dedo para cambiar de sección (px). */
const UMBRAL_DEDO = 40;
/** Unos píxeles de sobra no cuentan como contenido por leer (px). */
const MARGEN_BORDE = 8;
const CLAVE_HISTORIAL = "nunnaSeccion";

/**
 * En el celular la página no se desplaza: se ve una sección a la vez, en el mismo lugar, y cada gesto
 * (deslizar, rueda, teclas, puntos o flechas) funde a la siguiente — como los pasos de "Cómo funciona".
 * Si una sección no cabe se desplaza por dentro, y en su borde el gesto siguiente cambia de sección.
 *
 * Desde 768 px no hace nada: los `div` quedan sin estilos y la página se desplaza como siempre. El HTML
 * del servidor es ese mismo, con todo el contenido (SEO), y el modo se activa al montar.
 */
export function SeccionesMovil({ secciones, pie, color = "#C89B3C", barra, clave }: SeccionesMovilProps) {
  const t = useTranslations("secciones");
  const reducido = useReducedMotion();
  const raizRef = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState(false);
  const [indiceGuardado, setIndice] = useState(0);
  const [oculta, setOculta] = useState(false);
  const [claveVista, setClaveVista] = useState(clave);
  if (clave !== claveVista) {
    setClaveVista(clave);
    setIndice(0);
    setOculta(false);
  }

  const todas = useMemo<SeccionMovil[]>(
    () => (activo && pie ? [...secciones, { id: "pie", contenido: pie }] : secciones),
    [activo, pie, secciones],
  );
  const pasos = useMemo(() => todas.map((s) => s.pasos ?? 1), [todas]);
  const total = totalPasos(pasos);
  const indice = Math.min(indiceGuardado, total - 1);
  const { seccion, paso } = ubicarPaso(pasos, indice);

  // Lo que leen los listeners nativos sin volver a suscribirse en cada paso.
  const estado = useRef({ indice, pasos, todas, reducido });
  estado.current = { indice, pasos, todas, reducido };
  const bloqueadoHasta = useRef(0);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const mq = window.matchMedia(CONSULTA_MOVIL);
    const actualizar = () => setActivo(mq.matches);
    // Al volver con "atrás" se retoma la sección donde estaba.
    const guardado: unknown = window.history.state?.[CLAVE_HISTORIAL];
    if (typeof guardado === "number") setIndice(guardado);
    actualizar();
    mq.addEventListener("change", actualizar);
    return () => mq.removeEventListener("change", actualizar);
  }, []);

  // Página fija mientras el modo está activo (estilos en globals.css).
  useEffect(() => {
    if (!activo) return;
    const html = document.documentElement;
    html.dataset.secciones = "";
    window.scrollTo(0, 0);
    return () => {
      delete html.dataset.secciones;
    };
  }, [activo]);

  // Un cambio a medio fundir no debe caer sobre la vista nueva.
  useEffect(() => () => clearTimeout(temporizador.current), [clave]);

  const irA = useCallback((destino: number) => {
    const { indice: actual, pasos: p, todas: s, reducido: sinFundido } = estado.current;
    const fin = Math.max(0, Math.min(totalPasos(p) - 1, destino));
    const ahora = performance.now();
    if (fin === actual || ahora < bloqueadoHasta.current) return;
    bloqueadoHasta.current = ahora + (sinFundido ? 200 : BLOQUEO_MS);
    const desde = ubicarPaso(p, actual).seccion;
    const hacia = ubicarPaso(p, fin).seccion;
    const cambiar = () => {
      setIndice(fin);
      setOculta(false);
      window.history.replaceState({ ...window.history.state, [CLAVE_HISTORIAL]: fin }, "");
    };
    if (sinFundido || (desde === hacia && s[desde]?.fundidoPropio)) {
      cambiar();
      return;
    }
    setOculta(true);
    temporizador.current = setTimeout(cambiar, FUNDIDO_MS);
  }, []);

  // Cada sección se abre desde arriba; el video del inicio se pausa si no se ve.
  useEffect(() => {
    if (!activo) return;
    const raiz = raizRef.current;
    const visible = raiz?.querySelector<HTMLElement>("[data-seccion-activa]");
    visible?.scrollTo(0, 0);
    raiz?.querySelectorAll("video").forEach((v) => {
      if (visible?.contains(v)) void v.play().catch(() => undefined);
      else v.pause();
    });
  }, [activo, clave, seccion, paso]);

  useEffect(() => {
    const raiz = raizRef.current;
    if (!activo || !raiz) return;

    const caja = () => raiz.querySelector<HTMLElement>("[data-seccion-activa]");
    const enBorde = (el: HTMLElement | null, dir: 1 | -1) =>
      !el ||
      (dir === 1 ? el.scrollTop + el.clientHeight >= el.scrollHeight - MARGEN_BORDE : el.scrollTop <= MARGEN_BORDE);
    const mover = (dir: 1 | -1) => irA(estado.current.indice + dir);

    // ── Dedo ──
    let toque: {
      x: number;
      y: number;
      abajo: boolean;
      arriba: boolean;
      eje: "x" | "y" | null;
      dir: 0 | 1 | -1;
    } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      const dedo = e.touches[0];
      if (e.touches.length !== 1 || !dedo) {
        toque = null;
        return;
      }
      const el = caja();
      toque = { x: dedo.clientX, y: dedo.clientY, abajo: enBorde(el, 1), arriba: enBorde(el, -1), eje: null, dir: 0 };
    };
    const onTouchMove = (e: TouchEvent) => {
      const dedo = e.touches[0];
      if (!toque || !dedo) return;
      const dx = dedo.clientX - toque.x;
      const dy = dedo.clientY - toque.y;
      if (!toque.eje) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
        toque.eje = Math.abs(dy) > Math.abs(dx) ? "y" : "x"; // en horizontal mandan la anatomía y los chips
      }
      if (toque.eje === "x") return;
      const dir = dy < 0 ? 1 : -1;
      if (!(dir === 1 ? toque.abajo : toque.arriba)) {
        toque.dir = 0;
        return;
      }
      toque.dir = Math.abs(dy) >= UMBRAL_DEDO ? dir : 0;
      // En la primera sección se deja el "tirar para recargar" del navegador.
      if (dir === -1 && estado.current.indice === 0) return;
      if (e.cancelable) e.preventDefault();
    };
    const onTouchEnd = () => {
      if (toque?.dir) mover(toque.dir);
      toque = null;
    };
    const onTouchCancel = () => {
      toque = null;
    };

    // ── Rueda / trackpad ──
    const rueda = crearLectorRueda();
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.deltaY === 0) return;
      // Hora en que ocurrió, no en que se atiende: si la página se traba, la inercia no parece un gesto nuevo.
      const ahora = e.timeStamp;
      if (!enBorde(caja(), e.deltaY > 0 ? 1 : -1)) {
        rueda.gastar(e.deltaY, ahora);
        return;
      }
      e.preventDefault();
      const dir = rueda.leer(e.deltaY, ahora);
      if (dir) mover(dir);
    };

    // ── Teclado ──
    const onKey = (e: KeyboardEvent) => {
      const destino = e.target as HTMLElement | null;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (destino?.closest("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector('[role="dialog"]')) return;
      const espacio = e.key === " " && !destino?.closest("button, a, [role='button']");
      if (e.key === "Home") return irA(0);
      if (e.key === "End") return irA(Number.MAX_SAFE_INTEGER);
      const dir =
        e.key === "ArrowDown" || e.key === "PageDown" || (espacio && !e.shiftKey)
          ? 1
          : e.key === "ArrowUp" || e.key === "PageUp" || (espacio && e.shiftKey)
            ? -1
            : 0;
      if (!dir) return;
      e.preventDefault();
      const el = caja();
      if (enBorde(el, dir)) mover(dir);
      else el?.scrollBy({ top: dir * el.clientHeight * 0.7, behavior: "smooth" });
    };

    raiz.addEventListener("touchstart", onTouchStart, { passive: true });
    raiz.addEventListener("touchmove", onTouchMove, { passive: false });
    raiz.addEventListener("touchend", onTouchEnd);
    raiz.addEventListener("touchcancel", onTouchCancel);
    raiz.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      raiz.removeEventListener("touchstart", onTouchStart);
      raiz.removeEventListener("touchmove", onTouchMove);
      raiz.removeEventListener("touchend", onTouchEnd);
      raiz.removeEventListener("touchcancel", onTouchCancel);
      raiz.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [activo, irA]);

  return (
    <div
      ref={raizRef}
      {...(activo ? { "data-lenis-prevent": "" } : {})}
      className={activo ? "fixed inset-x-0 top-0 z-10 h-[100dvh] overflow-hidden bg-fondo-oscuro" : undefined}
    >
      <div
        className={activo ? "h-full transition-opacity ease-in-out" : undefined}
        style={
          activo
            ? { opacity: oculta ? 0 : 1, transitionDuration: `${reducido ? 0 : oculta ? FUNDIDO_MS : 350}ms` }
            : undefined
        }
      >
        {todas.map((s, i) => {
          const visible = i === seccion;
          return (
            <div
              key={s.id}
              data-seccion={s.id}
              {...(activo && visible ? { "data-seccion-activa": "" } : {})}
              className={
                activo
                  ? `absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none] ${visible ? "" : "hidden"}`
                  : undefined
              }
            >
              <div
                className={
                  activo
                    ? `flex min-h-full flex-col justify-center pt-16 [&>*]:w-full ${s.completa ? "" : barra ? (total > 1 ? "pb-32" : "pb-20") : "pb-16"}`
                    : undefined
                }
              >
                <ProveedorSeccion activo={activo} paso={visible ? paso : 0} visible={visible}>
                  {s.contenido}
                </ProveedorSeccion>
              </div>
            </div>
          );
        })}
      </div>

      {activo && (barra || total > 1) && (
        <div className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-fondo-oscuro to-transparent pb-3 pt-4 ${
            barra ? "via-fondo-oscuro via-85%" : "via-fondo-oscuro/85"
          }`}>
          {barra && <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-2 px-4">{barra}</div>}
          {total > 1 && (
            <nav aria-label={t("nav")} className={barra ? "mt-1" : undefined}>
              {indice === 0 && !barra && (
                <p className="mb-1 text-center text-[10px] uppercase tracking-[0.25em] text-stone-400 motion-safe:animate-pulse">
                  {t("desliza")}
                </p>
              )}
              <div className="flex items-center justify-center">
                <Flecha
                  etiqueta={t("anterior")}
                  disabled={indice === 0}
                  onClick={() => irA(indice - 1)}
                  d="M5 15l7-7 7 7"
                />
                <ul className="flex items-center">
                  {Array.from({ length: total }, (_, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => irA(i)}
                        aria-label={t("ir_a", { n: i + 1, total })}
                        aria-current={i === indice ? "step" : undefined}
                        className="pointer-events-auto flex h-10 items-center px-[5px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-acento-dorado"
                      >
                        <span
                          className="block h-1.5 rounded-full transition-all duration-500"
                          style={{ width: i === indice ? 24 : 6, backgroundColor: i === indice ? color : "#78716c" }}
                        />
                      </button>
                    </li>
                  ))}
                </ul>
                <Flecha
                  etiqueta={t("siguiente")}
                  disabled={indice >= total - 1}
                  onClick={() => irA(indice + 1)}
                  d="M19 9l-7 7-7-7"
                />
              </div>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}

function ProveedorSeccion({
  activo,
  paso,
  visible,
  children,
}: {
  activo: boolean;
  paso: number;
  visible: boolean;
  children: ReactNode;
}) {
  const valor = useMemo(() => (activo ? { paso, activa: visible } : null), [activo, paso, visible]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

function Flecha({
  etiqueta,
  disabled,
  onClick,
  d,
}: {
  etiqueta: string;
  disabled: boolean;
  onClick: () => void;
  d: string;
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      disabled={disabled}
      onClick={onClick}
      className="pointer-events-auto flex h-10 w-11 items-center justify-center text-stone-300 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-acento-dorado disabled:opacity-20"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
      </svg>
    </button>
  );
}
