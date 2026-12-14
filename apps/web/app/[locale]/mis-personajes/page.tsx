import type { Metadata } from "next";
import { setRequestLocale, getTranslations } from "next-intl/server";

import { ColeccionClient } from "@/modules/coleccion/components/ColeccionClient";
import { getPersonajesLite } from "@/modules/coleccion/personajes-lite";

interface ColeccionPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ColeccionPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "coleccion" });
  return {
    title: t("titulo"),
    description: t("subtitulo"),
  };
}

export default async function ColeccionPage({ params }: ColeccionPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const personajes = await getPersonajesLite();

  return <ColeccionClient personajes={personajes} />;
}
