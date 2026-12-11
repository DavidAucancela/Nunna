import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getPersonajesLite } from "@/modules/coleccion/personajes-lite";
import { PaseFinalCliente } from "@/modules/pase-final/components/PaseFinalCliente";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pase_final" });
  return {
    title: t("titulo"),
    description: t("intro"),
    // Premio personal de la colección: sin valor para buscadores.
    robots: { index: false, follow: false },
  };
}

/** El pase final: premio de la colección completa (se entra desde la plaza de /mis-personajes). */
export default async function PaseFinalPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const personajes = await getPersonajesLite();
  return <PaseFinalCliente personajes={personajes} />;
}
