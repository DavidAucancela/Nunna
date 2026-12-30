"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { useColeccion, useEnColeccion } from "@/components/auth/ColeccionProvider";
import { hrefContacto } from "@/lib/contacto/whatsapp";
import { conMarcaQr, llegadaQrVigente, useLlegadaPorQr } from "@/lib/qr-origen";
import type { Origen } from "@/lib/origen-styles";
import { AuthOpciones } from "@/modules/auth/components/AuthOpciones";
import { CertificadoColeccion, type CertificadoLogro } from "./CertificadoColeccion";
import { DespertarAnimation } from "./DespertarAnimation";
import { EnBody } from "@/components/ui/EnBody";
import { EscanerQr, type QrPersonaje } from "./EscanerQr";
import type { PersonajeLite } from "../types";

/** Evento que emite el centinela al final de la ficha (la ficha es server; esto evita un contexto). */
const EVENTO_FIN_FICHA = "nunna:fin-ficha";

/**
 * Marca invisible justo antes del cross-sell: cuando entra en pantalla, la persona
 * ya recorrió la ficha → `GuardarPersonaje` decide si ofrece el modal. Avisa cada vez
 * que entra (no solo la primera): si la sesión aún no había resuelto, el siguiente
 * paso por el final vuelve a intentarlo; el descarte evita que se repita.
 */
export function CentinelaGuardar({ slug }: { slug: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          window.dispatchEvent(new CustomEvent(EVENTO_FIN_FICHA, { detail: slug }));
        }
      },
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [slug]);
  return <div ref={ref} aria-hidden="true" className="h-px" />;
}

const RANURA_ESCANEAR_ID = "nunna-ranura-escanear";

/** Esperas entre reintentos del guardado automático (fallo de red o JWT aún no válido tras el login). */
const REINTENTOS_MS = [1500, 4000];

/**
 * Lugar de la tarjeta "¿Tienes el imán?" dentro de la ficha (entre la anatomía y las
 * fotos del pase). `GuardarPersonaje` la pinta aquí por portal: el estado (sesión,
 * llegada por QR, escáner) sigue en un solo componente. Vacía, no ocupa espacio.
 */
export function RanuraEscanear({ className = "" }: { className?: string }) {
  return <div id={RANURA_ESCANEAR_ID} className={`empty:hidden ${className}`} />;
}

interface GuardarPersonajeProps {
  slug: string;
  nombre: string;
  origen: string | null;
  imagenPortada: string | null;
  accentColor: string;
  /** Catálogo mínimo para la animación de guardado (grid de la colección). */
  personajes: Pick<PersonajeLite, "slug" | "nombre" | "imagenPortada">[];
}

/**
 * Guardado opcional del personaje en la colección (docs/PLAN-QR-UNICO.md):
 *  - Sello "ya es parte de tu colección" + certificado, si está guardado.
 *  - Modal "Guarda a {nombre}" al terminar la ficha — solo si llegó por QR, sin sesión.
 *  - Auto-guardado si hay sesión + llegada por QR (escaneo con sesión, o vuelta del
 *    login: el redirect es la ficha con `?origen=qr`).
 */
export function GuardarPersonaje({
  slug,
  nombre,
  origen,
  imagenPortada,
  accentColor,
  personajes,
}: GuardarPersonajeProps) {
  const t = useTranslations("guardar");
  const { authActiva, ready, session, coleccion, guardarPersonaje } = useColeccion();
  const enColeccion = useEnColeccion(slug);
  const { porQr, descartada, descartar, recien, marcarEscaneo } = useLlegadaPorQr(slug);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [celebrando, setCelebrando] = useState(false);
  // Animación de apertura al escanear sin sesión: el personaje "despierta" y enseguida
  // se ofrece guardarlo (sin esperar a que recorra toda la ficha).
  const [abriendo, setAbriendo] = useState(false);
  const aperturaRef = useRef(false);
  const [certificado, setCertificado] = useState<CertificadoLogro | null>(null);
  const autoGuardadoRef = useRef(false);
  const [escaneando, setEscaneando] = useState(false);
  const [ranura, setRanura] = useState<HTMLElement | null>(null);

  useEffect(() => setRanura(document.getElementById(RANURA_ESCANEAR_ID)), []);

  const puedeGuardar = authActiva && porQr && !enColeccion;
  // Llegó sin el QR (desde la web, o la marca ya venció): puede escanear la tarjeta aquí mismo.
  const puedeEscanear = authActiva && ready && !porQr && !enColeccion;
  // Tarjeta antes de "En el pase": escanear (si hay cuentas) + "Escríbenos". Quien llegó por QR ya tiene el imán.
  const mostrarTarjeta = ready && !porQr && !enColeccion;

  const cerrarEscaner = useCallback(() => setEscaneando(false), []);

  const onQrDetectado = useCallback(
    (qr: QrPersonaje) => {
      setEscaneando(false);
      if (qr.slug !== slug) {
        // Tarjeta de otro personaje: se abre su ficha como si se hubiera escaneado desde la cámara.
        window.location.assign(conMarcaQr(qr.pathname));
        return;
      }
      marcarEscaneo();
      // Con sesión el auto-guardado se encarga; sin sesión, mismo camino que un escaneo nuevo.
      if (!session) setAbriendo(true);
    },
    [slug, session, marcarEscaneo],
  );

  // Guardado con reintentos + aviso visible si al final falla. Es el momento de más valor del
  // embudo (la persona acaba de crear su cuenta): un fallo silencioso la deja sin su personaje.
  const [guardando, setGuardando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [avisoFallo, setAvisoFallo] = useState(false);
  const montadoRef = useRef(true);
  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  const guardarConAviso = useCallback(async () => {
    setFallo(false);
    setAvisoFallo(false);
    setGuardando(true);
    let status = await guardarPersonaje(slug);
    for (const espera of REINTENTOS_MS) {
      // "error" = red/RPC; "not_authenticated" = JWT recién emitido que aún no valida tras el login.
      if (status !== "error" && status !== "not_authenticated") break;
      await new Promise((r) => setTimeout(r, espera));
      if (!montadoRef.current) return;
      status = await guardarPersonaje(slug);
    }
    if (!montadoRef.current) return;
    setGuardando(false);
    if (status === "ok") {
      setModalAbierto(false);
      setCelebrando(true);
    } else if (status !== "already_yours") {
      setFallo(true);
      setAvisoFallo(true);
    }
  }, [slug, guardarPersonaje]);

  // Auto-guardado: sesión + llegada por QR vigente + aún no está en la colección.
  useEffect(() => {
    if (autoGuardadoRef.current || !ready || !session || !porQr || coleccion.has(slug)) return;
    if (!llegadaQrVigente(slug)) return;
    autoGuardadoRef.current = true;
    void guardarConAviso();
  }, [ready, session, porQr, coleccion, slug, guardarConAviso]);

  // Escaneo recién llegado, sin sesión: animación de apertura → invitación a guardar.
  useEffect(() => {
    if (aperturaRef.current || !recien || !puedeGuardar || !ready || session || descartada) return;
    aperturaRef.current = true;
    setAbriendo(true);
  }, [recien, puedeGuardar, ready, session, descartada]);

  // Al llegar al final de la ficha: ofrecer el modal (solo sin sesión; con sesión se auto-guarda).
  useEffect(() => {
    const onFin = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== slug) return;
      if (puedeGuardar && ready && !session && !descartada) setModalAbierto(true);
    };
    window.addEventListener(EVENTO_FIN_FICHA, onFin);
    return () => window.removeEventListener(EVENTO_FIN_FICHA, onFin);
  }, [slug, puedeGuardar, ready, session, descartada]);

  const cerrarModal = useCallback(() => {
    setModalAbierto(false);
    descartar();
  }, [descartar]);

  const abrirCertificado = () =>
    setCertificado({
      tipo: "personaje",
      ...(origen ? { origen: origen as Origen } : {}),
      titulo: nombre,
      descripcion: t("certificado_descripcion", { nombre }),
      personajes: [{ nombre, imagenPortada }],
    });

  return (
    <>
      {/* ── Sello / acceso discreto, junto a compartir y el contador ── */}
      {enColeccion ? (
        <div
          className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-3 text-sm"
          style={{ borderColor: `${accentColor}40`, backgroundColor: `${accentColor}10` }}
        >
          <span className="font-medium text-texto-claro">
            <span className="mr-1.5" style={{ color: accentColor }} aria-hidden="true">
              ✦
            </span>
            {t("sello", { nombre })}
          </span>
          <span className="flex gap-3">
            <button
              type="button"
              onClick={abrirCertificado}
              className="underline underline-offset-2 transition-colors hover:text-acento-dorado"
              style={{ color: accentColor }}
            >
              {t("ver_certificado")}
            </button>
            <Link
              href="/mis-personajes"
              className="text-stone-400 underline underline-offset-2 transition-colors hover:text-acento-dorado"
            >
              {t("ver_coleccion")}
            </Link>
          </span>
        </div>
      ) : fallo && session ? (
        // El aviso de abajo se cerró (o la persona siguió leyendo): queda este acceso para reintentar.
        <button
          type="button"
          onClick={() => void guardarConAviso()}
          disabled={guardando}
          className="mt-4 text-sm underline underline-offset-2 transition-colors hover:text-acento-dorado disabled:opacity-60"
          style={{ color: accentColor }}
        >
          {guardando ? t("guardando") : t("guardar_enlace", { nombre })}
        </button>
      ) : puedeGuardar && ready && !session && descartada ? (
        <button
          type="button"
          onClick={() => setModalAbierto(true)}
          className="mt-4 text-sm underline underline-offset-2 transition-colors hover:text-acento-dorado"
          style={{ color: accentColor }}
        >
          {t("guardar_enlace", { nombre })}
        </button>
      ) : null}

      {mostrarTarjeta &&
        ranura &&
        createPortal(
          <div
            className="rounded-2xl border px-5 py-6 secciones:px-4 secciones:py-3 sm:px-6"
            style={{ borderColor: `${accentColor}40`, backgroundColor: `${accentColor}0D` }}
          >
            {puedeEscanear && (
              <div className="flex flex-col items-center gap-4 text-center secciones:flex-row secciones:gap-3 secciones:text-left sm:flex-row sm:gap-5 sm:text-left">
                <span
                  className="flex h-12 w-12 flex-none items-center justify-center rounded-full secciones:hidden"
                  style={{ color: accentColor, backgroundColor: `${accentColor}1A` }}
                  aria-hidden="true"
                >
                  <IconoQr />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-lg font-bold text-texto-claro secciones:text-base secciones:leading-snug">
                    {t("escanear_titulo", { nombre })}
                  </span>
                  <span className="mt-1 block text-sm text-stone-400 secciones:hidden">{t("escanear_texto")}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setEscaneando(true)}
                  className="w-full flex-none rounded-full px-5 py-2.5 text-sm font-semibold text-fondo-oscuro transition-transform hover:scale-[1.02] secciones:w-auto sm:w-auto"
                  style={{ backgroundColor: accentColor }}
                >
                  {t("escanear_boton")}
                </button>
              </div>
            )}
            {/* Quien aún no tiene el imán: invitación a escribir (lleva a /contacto con el personaje marcado). */}
            <p
              className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-stone-400 sm:justify-start sm:text-left ${
                puedeEscanear ? "mt-5 border-t pt-4 secciones:mt-3 secciones:pt-2.5" : ""
              }`}
              style={puedeEscanear ? { borderColor: `${accentColor}26` } : undefined}
            >
              {t("escribenos_titulo", { nombre })}
              <Link
                href={hrefContacto(slug)}
                className="font-semibold underline underline-offset-4 transition-colors hover:text-acento-dorado"
                style={{ color: accentColor }}
              >
                {t("escribenos_enlace")} →
              </Link>
            </p>
          </div>,
          ranura,
        )}

      {escaneando && <EscanerQr open onClose={cerrarEscaner} onDetectado={onQrDetectado} />}

      {/* En <body>: en el celular esta sección se oculta al pasar a otra y se llevaría sus ventanas. */}
      <EnBody>
      {/* Aviso fijo: al volver del login la persona está arriba de la ficha y no vería el sello. */}
      <AnimatePresence>
        {avisoFallo && !enColeccion && (
          <motion.div
            role="alert"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            className="fixed inset-x-4 bottom-4 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-acento-rojo/40 bg-stone-950/95 px-4 py-3 text-sm text-texto-claro shadow-2xl backdrop-blur"
          >
            <span className="min-w-0 flex-1">{t("error_guardar", { nombre })}</span>
            <button
              type="button"
              onClick={() => void guardarConAviso()}
              disabled={guardando}
              className="flex-none rounded-full px-4 py-2 text-xs font-semibold text-fondo-oscuro disabled:opacity-60"
              style={{ backgroundColor: accentColor }}
            >
              {guardando ? t("guardando") : t("reintentar")}
            </button>
            <button
              type="button"
              onClick={() => setAvisoFallo(false)}
              aria-label={t("cerrar")}
              className="flex-none p-1 text-stone-400 transition-colors hover:text-texto-claro"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {modalAbierto && (
          <InvitacionGuardarModal
            nombre={nombre}
            imagenPortada={imagenPortada}
            accentColor={accentColor}
            // Ruta real localizada (usePathname de next-intl devuelve la plantilla interna).
            redirectPath={conMarcaQr(window.location.pathname)}
            onClose={cerrarModal}
          />
        )}
      </AnimatePresence>

      {abriendo && (
        <DespertarAnimation
          personajes={personajes}
          unlockedSlugs={[...coleccion, slug]}
          nombreNuevo={nombre}
          onDone={() => {
            setAbriendo(false);
            setModalAbierto(true);
          }}
        />
      )}

      {celebrando && (
        <DespertarAnimation
          personajes={personajes}
          unlockedSlugs={[...coleccion]}
          nombreNuevo={nombre}
          onDone={() => setCelebrando(false)}
        />
      )}

      {certificado && <CertificadoColeccion logro={certificado} onClose={() => setCertificado(null)} />}
      </EnBody>
    </>
  );
}

// ── Modal de invitación ───────────────────────────────────────────────────────

function useModalA11y(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !ref.current) return;
      const focusables = ref.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onClose]);
  return ref;
}

function InvitacionGuardarModal({
  nombre,
  imagenPortada,
  accentColor,
  redirectPath,
  onClose,
}: {
  nombre: string;
  imagenPortada: string | null;
  accentColor: string;
  redirectPath: string;
  onClose: () => void;
}) {
  const t = useTranslations("guardar");
  const reduced = useReducedMotion();
  const ref = useModalA11y(onClose);

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-fondo-oscuro/85 backdrop-blur-sm sm:items-center sm:px-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guardar-titulo"
        tabIndex={-1}
        initial={{ y: reduced ? 0 : 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduced ? 0 : 40, opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.35, ease: "easeOut" }}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-borde-sutil bg-stone-950 px-6 pb-8 pt-6 shadow-2xl outline-none sm:max-w-md sm:rounded-3xl"
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-stone-700 sm:hidden" aria-hidden="true" />

        <div className="flex items-center gap-4">
          {imagenPortada && (
            <div
              className="relative h-16 w-16 flex-none overflow-hidden rounded-full border-2"
              style={{ borderColor: accentColor }}
            >
              <Image src={imagenPortada} alt="" fill sizes="64px" className="object-cover object-top" />
            </div>
          )}
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: accentColor }}>
              {t("eyebrow")}
            </p>
            <h2 id="guardar-titulo" className="mt-1 font-serif text-2xl font-bold leading-tight text-texto-claro">
              {t("titulo", { nombre })}
            </h2>
          </div>
        </div>

        <ul className="mt-5 space-y-2.5 text-sm text-stone-300">
          {(["beneficio_coleccion", "beneficio_certificado", "beneficio_sello"] as const).map((k) => (
            <li key={k} className="flex gap-2.5">
              <span style={{ color: accentColor }} aria-hidden="true">
                ✦
              </span>
              {t(k, { nombre })}
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <AuthOpciones redirectPath={redirectPath} idPrefix="guardar" correoPlegado />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full py-3 text-sm text-stone-400 underline-offset-2 transition-colors hover:text-texto-claro hover:underline"
        >
          {t("omitir_leer")}
        </button>
      </motion.div>
    </motion.div>
  );
}

function IconoQr() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path strokeLinecap="round" d="M14 14h3v3M21 14v.01M14 21h3M21 17v4h-1" />
      <path strokeLinecap="round" d="M6 6.5v.01M17.5 6.5v.01M6 17.5v.01" />
    </svg>
  );
}
