import type { SupabaseClient } from "@supabase/supabase-js";
import type { TipoEvento } from "@/lib/metricas";

export interface Metrica {
  tipo: TipoEvento;
  slug: string;
  d7: number;
  d30: number;
  total: number;
}

export interface Resumen {
  usuarios: number;
  usuarios_7d: number;
  usuarios_30d: number;
  con_coleccion: number;
  guardados: number;
  guardados_30d: number;
  por_personaje: Record<string, number>;
  metricas_desde: string | null;
  metricas: Metrica[];
}

export interface UsuarioPanel {
  id: string;
  correo: string | null;
  nombre: string | null;
  proveedor: string;
  creado: string;
  ultimo_ingreso: string | null;
  personajes: { slug: string; fecha: string }[];
}

export interface PaginaUsuarios {
  total: number;
  usuarios: UsuarioPanel[];
}

/** Lo que se sabe al compilar (lo arma la página en el servidor). */
export interface InfoSistema {
  personajes: { slug: string; nombre: string }[];
  pases: number;
  recorridos: number;
  recorridosDemo: number;
  sitio: string;
  whatsapp: boolean;
  google: boolean;
  compilado: string;
}

export type Acceso = "admin" | "sin_permiso" | "sin_instalar" | "error";

export const USUARIOS_POR_PAGINA = 25;

/** PostgREST responde PGRST202 cuando la función no existe: falta aplicar panel-gestion.sql. */
export function accesoDesde(data: unknown, error: { code?: string } | null): Acceso {
  if (error) return error.code === "PGRST202" ? "sin_instalar" : "error";
  return data === true ? "admin" : "sin_permiso";
}

export async function leerAcceso(sb: SupabaseClient): Promise<Acceso> {
  const { data, error } = await sb.rpc("es_admin");
  return accesoDesde(data, error);
}

export async function leerResumen(sb: SupabaseClient): Promise<Resumen | null> {
  const { data, error } = await sb.rpc("admin_resumen");
  return error ? null : (data as Resumen);
}

export async function leerUsuarios(sb: SupabaseClient, buscar: string, pagina: number): Promise<PaginaUsuarios | null> {
  const { data, error } = await sb.rpc("admin_usuarios", {
    p_buscar: buscar,
    p_limite: USUARIOS_POR_PAGINA,
    p_desde: pagina * USUARIOS_POR_PAGINA,
  });
  return error ? null : (data as PaginaUsuarios);
}

/** Suma de un tipo de evento en todos los personajes. */
export function sumar(metricas: Metrica[], tipo: TipoEvento, periodo: "d7" | "d30" | "total"): number {
  return metricas.filter((m) => m.tipo === tipo).reduce((n, m) => n + m[periodo], 0);
}

export interface FilaPersonaje {
  slug: string;
  nombre: string;
  escaneos: number;
  vistas: number;
  guardados: number;
}

/** Una fila por personaje publicado (escaneos y vistas de 30 días, guardados de siempre), de más a menos guardado. */
export function filasPorPersonaje(personajes: InfoSistema["personajes"], r: Resumen): FilaPersonaje[] {
  const de = (tipo: TipoEvento, slug: string) => r.metricas.find((m) => m.tipo === tipo && m.slug === slug)?.d30 ?? 0;
  return personajes
    .map((p) => ({
      ...p,
      escaneos: de("escaneo_qr", p.slug),
      vistas: de("ficha_vista", p.slug),
      guardados: r.por_personaje[p.slug] ?? 0,
    }))
    .sort((a, b) => b.guardados - a.guardados || b.escaneos - a.escaneos);
}
