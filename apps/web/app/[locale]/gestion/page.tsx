import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { WHATSAPP_CONTACTO } from "@/lib/contacto/whatsapp";
import { getPases, getPersonajes, getRecorridos } from "@/lib/data";
import { SITE_URL } from "@/lib/site-url";
import { PanelGestion } from "@/modules/gestion/components/PanelGestion";

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = {
  title: "Gestión | Nunna",
  robots: { index: false, follow: false },
};

/**
 * Panel del autor (solo en español). El HTML no lleva datos de nadie: usuarios y métricas llegan por RPC
 * de Supabase, que comprueba en el servidor que la cuenta sea administradora.
 */
export default async function GestionPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [personajes, pases, recorridos] = await Promise.all([getPersonajes({}), getPases({}), getRecorridos()]);

  return (
    <PanelGestion
      info={{
        personajes: personajes.map((p) => ({ slug: p.slug, nombre: p.nombre })),
        pases: pases.length,
        recorridos: recorridos.pases.length,
        recorridosDemo: recorridos.pases.filter((r) => r.esDemo).length,
        sitio: SITE_URL,
        whatsapp: Boolean(WHATSAPP_CONTACTO),
        google: process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1",
        compilado: new Date().toISOString(),
      }}
    />
  );
}
