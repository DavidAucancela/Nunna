import { supabase } from "@/lib/supabase/client";

/** Eventos que cuenta el panel /gestion. Deben coincidir con `registrar_evento` (supabase/panel-gestion.sql). */
export const TIPOS_EVENTO = ["escaneo_qr", "ficha_vista", "compra_abierta", "pedido_whatsapp"] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

/**
 * Suma 1 al contador anónimo del día (sin usuario, IP ni identificador). Cuenta una vez por pestaña y
 * personaje, para que recargar o volver del login no infle la cifra. Solo en producción; nunca lanza.
 */
export function registrarEvento(tipo: TipoEvento, slug = ""): void {
  if (!supabase || process.env.NODE_ENV !== "production") return;
  try {
    const clave = `nunna:evento:${tipo}:${slug}`;
    if (window.sessionStorage.getItem(clave)) return;
    window.sessionStorage.setItem(clave, "1");
  } catch {
    /* sin sessionStorage: se cuenta igual */
  }
  // El builder de Supabase no envía nada hasta que se le hace `then`.
  void supabase.rpc("registrar_evento", { p_tipo: tipo, p_slug: slug }).then(
    () => undefined,
    () => undefined,
  );
}
