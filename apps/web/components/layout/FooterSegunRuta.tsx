"use client";

import type { ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";

// Rutas sin pie de página. `/pases` es una ventana fija: el footer no tiene
// dónde vivir ahí (y al final del recorrido de un pase tampoco se quiere). El pase
// final termina en la plaza, con su propio cierre.
const SIN_FOOTER = new Set<string>(["/pases", "/mis-personajes/pase-final", "/gestion"]);

export function FooterSegunRuta({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Por secciones (celular) el pie es la última sección: este se oculta.
  return SIN_FOOTER.has(pathname) ? null : <div className="secciones:hidden">{children}</div>;
}
