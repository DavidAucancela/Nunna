"use client";

export function ErrorCarga({ onReintentar }: { onReintentar: () => void }) {
  return (
    <div role="alert" className="text-sm text-stone-400">
      No se pudieron cargar los datos.
      <button
        type="button"
        onClick={onReintentar}
        className="ml-3 min-h-11 rounded-full border border-borde-sutil px-4 text-texto-claro hover:border-acento-dorado"
      >
        Reintentar
      </button>
    </div>
  );
}
