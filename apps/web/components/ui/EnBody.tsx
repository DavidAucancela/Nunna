"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Pinta ventanas y avisos en `<body>`. Dentro de `SeccionesMovil` hace falta: la sección donde vive
 * el componente puede estar oculta (`display: none`) o bajo el header, y su ventana con ella.
 */
export function EnBody({ children }: { children: ReactNode }) {
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  return montado ? createPortal(children, document.body) : null;
}
