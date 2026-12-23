import type { ReactNode } from 'react';
import { useEased } from '@/lib/hooks';
import { shavingPaths, wornLength, type ShavingOptions } from '@/lib/pencil';
import { PencilShape } from './Pencil';

const shadow = (y: number) => ({ filter: `drop-shadow(0 ${y}px ${y}px rgb(0 0 0 / 0.45))` });

/** Viruta en arco. Para usar dentro de un <svg>. */
export function Shaving(props: ShavingOptions) {
  return shavingPaths(props).map((p) => (
    <path key={p.fill} d={p.d} fill={p.fill} stroke={p.fill} strokeWidth={0.5} />
  ));
}

/**
 * El anillo: la viruta es el tiempo concentrado y el lápiz, el que queda.
 * Sin `pencil` solo hay viruta (objetivo del día, bloqueo terminado); con
 * `calm`, una línea fina, porque en los descansos no se afila nada.
 */
export function FocusDial({
  r,
  width,
  progress,
  waves = 50,
  pencil,
  calm = false,
  children,
}: {
  r: number;
  width: number;
  /** De 0 a 1. */
  progress: number;
  waves?: number;
  /**
   * Grosor del lápiz y sitio que tiene, desde la izquierda hasta el centro del anillo.
   * `left` es la parte que queda (de 0 a 1); si no se da, lo que falte de `progress`.
   */
  pencil?: { height: number; room: number; left?: number };
  calm?: boolean;
  children?: ReactNode;
}) {
  const size = 2 * r + width;
  const c = size / 2;
  // Al abrir, el lápiz se afila desde entero hasta donde toca.
  const p = useEased(Math.min(1, Math.max(0, progress)));
  const length = pencil ? wornLength(pencil.room, pencil.height * 2.2, pencil.left === undefined ? p : 1 - pencil.left) : 0;
  const around = 2 * Math.PI * r;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size, marginTop: pencil ? Math.max(0, (pencil.height - width) / 2) : 0 }}
    >
      <svg width={size} height={size} className="block overflow-visible" aria-hidden="true">
        <circle cx={c} cy={c} r={r} fill="none" stroke="#fff" strokeOpacity={0.13} strokeWidth={1.5} />
        {calm ? (
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke="var(--color-calm)"
            strokeWidth={3}
            strokeLinecap="round"
            strokeDasharray={`${around * p} ${around}`}
            transform={`rotate(-90 ${c} ${c})`}
          />
        ) : (
          <g style={shadow(width * 0.4)}>
            <Shaving cx={c} cy={c} r={r} width={width} progress={p} waves={waves} />
          </g>
        )}
        {pencil && (
          <g style={shadow(pencil.height * 0.3)}>
            <g transform={`translate(${c + pencil.height * 0.75 - length} ${c - r - pencil.height / 2})`}>
              <PencilShape length={length} height={pencil.height} />
            </g>
          </g>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Cuenta atrás con cifras de ancho fijo: la letra de los títulos no las trae. */
export function Digits({ value, className = '' }: { value: string; className?: string }) {
  return (
    <span className={`font-display leading-none whitespace-nowrap ${className}`} role="timer" aria-label={value}>
      {[...value].map((ch, i) => (
        <span key={i} aria-hidden="true" className={`inline-block text-center ${ch === ':' ? 'w-[0.25em]' : 'w-[0.515em]'}`}>
          {ch}
        </span>
      ))}
    </span>
  );
}
