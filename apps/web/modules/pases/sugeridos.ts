import type { PaseListItem } from "@seres-del-pase/types";

/** Orden de un pase contado desde `hoy`: lo que ya pasó este año va al final. Sin fecha, último. */
export function diasHasta(pase: Pick<PaseListItem, "mes" | "dia">, hoy: Date): number {
  if (pase.mes == null) return Number.MAX_SAFE_INTEGER;
  const ahora = (hoy.getMonth() + 1) * 31 + hoy.getDate();
  // Sin día (solo el mes) cuenta hasta fin de mes, como en `proximoPase`.
  const suyo = pase.mes * 31 + (pase.dia ?? 31);
  return suyo >= ahora ? suyo - ahora : suyo - ahora + 12 * 31;
}
