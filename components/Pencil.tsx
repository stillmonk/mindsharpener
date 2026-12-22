import type { CSSProperties } from 'react';

const WOOD = ['#f3dcb4', '#e0b982', '#b07f49'];

/** Degradados del lápiz. Van una sola vez por página (ver main.tsx). */
export function PencilDefs() {
  const stops: [string, [number, string][]][] = [
    ['pencil-0', [[0, '#e9ad24'], [0.55, '#ffdc78'], [1, '#fbc83f']]],
    ['pencil-1', [[0, '#f7bd2a'], [1, '#e3a013']]],
    ['pencil-2', [[0, '#bd7f0b'], [1, '#855404']]],
    ['pencil-eraser', [[0, '#e0606c'], [0.25, '#f58f96'], [0.7, '#d94f5e'], [1, '#96303f']]],
  ];
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        {stops.map(([id, list]) => (
          <linearGradient key={id} id={id} x2="0" y2="1">
            {list.map(([offset, color]) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

/** Lápiz tumbado con la punta a la derecha, desde el origen. Para usar dentro de un <svg>. */
export function PencilShape({ length, height: h }: { length: number; height: number }) {
  const cone = h * 1.6;
  const cap = h * 0.42;
  const b = Math.max(cap + h * 0.08, length - cone); // donde acaba la laca
  const tip = b + cone;
  const mid = h / 2;
  const y = [0, 0.27 * h, 0.73 * h, h];
  const g = b + cone * 0.72; // donde empieza la mina
  const edge = (yy: number) => mid + (yy - mid) * 0.28;
  return (
    <>
      {WOOD.map((fill, i) => (
        <path key={fill} fill={fill} d={`M${b - 1} ${y[i]}L${tip} ${mid}L${b - 1} ${y[i + 1]}z`} />
      ))}
      <path fill="#7d8b85" d={`M${g} ${edge(0)}L${tip} ${mid}L${g} ${edge(h)}Q${g + h * 0.07} ${mid} ${g} ${edge(0)}z`} />
      <path fill="#4b5954" d={`M${g} ${mid}L${tip} ${mid}L${g} ${edge(h)}z`} />
      {[0.3, 0.62, 0.3].map((bulge, i) => {
        const nudge = i === 0 ? h * 0.04 : i === 2 ? -h * 0.04 : 0;
        return (
          <path
            key={i}
            fill={`url(#pencil-${i})`}
            d={`M${cap} ${y[i]}H${b}Q${b + h * bulge} ${(y[i]! + y[i + 1]!) / 2 + nudge} ${b} ${y[i + 1]}H${cap}z`}
          />
        );
      })}
      <path
        fill="url(#pencil-eraser)"
        d={`M${cap} 0H${h * 0.24}Q0 0 0 ${h * 0.24}V${h * 0.76}Q0 ${h} ${h * 0.24} ${h}H${cap}z`}
      />
      <rect fill="#1c2b25" x={cap} width={h * 0.09} height={h} />
    </>
  );
}

/** Lápiz suelto, decorativo: lo que cuenta va siempre también en texto. */
export function Pencil({
  length,
  height,
  className = '',
  style,
}: {
  length: number;
  height: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={length}
      height={height}
      className={`block overflow-visible max-w-none ${className}`}
      style={style}
      aria-hidden="true"
    >
      <PencilShape length={length} height={height} />
    </svg>
  );
}
