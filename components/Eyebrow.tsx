/** Etiqueta en versalitas con un punto de color, encima de los títulos de la página de foco. */
export function Eyebrow({ color, children }: { color: 'edge' | 'calm'; children: React.ReactNode }) {
  return (
    <span
      className={`flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] ${
        color === 'edge' ? 'text-edge' : 'text-calm'
      }`}
    >
      <span className={`size-1.5 rounded-full ${color === 'edge' ? 'bg-edge' : 'bg-calm'}`} />
      {children}
    </span>
  );
}
