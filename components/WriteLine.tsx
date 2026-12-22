import { useLayoutEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { Pencil } from './Pencil';

const HEIGHT = 16;
const LENGTH = 118;
/** Hueco a cada lado del texto para el lápiz inclinado. */
const SIDE = 70;
const lettering = 'font-display font-light text-[23px] sm:text-[31px] leading-tight';

/** Lápiz inclinado, con la punta en el origen de su contenedor. */
function WritingPencil() {
  return (
    <Pencil
      length={LENGTH}
      height={HEIGHT}
      className="absolute drop-shadow-lg"
      style={{
        left: -LENGTH,
        top: -HEIGHT / 2,
        transform: 'rotate(128deg)',
        transformOrigin: `${LENGTH}px ${HEIGHT / 2}px`,
      }}
    />
  );
}

/** Línea para escribir a mano: el lápiz va detrás de lo que escribes. */
export function WriteLine({ value, placeholder, ...rest }: InputHTMLAttributes<HTMLInputElement> & { value: string }) {
  const box = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const [x, setX] = useState<number>();

  // Una copia invisible del texto dice dónde acaba; se vuelve a medir si cambia
  // de ancho, también cuando termina de cargar la letra.
  useLayoutEffect(() => {
    if (!box.current || !ghost.current) return;
    const place = () => {
      const width = box.current?.clientWidth ?? 0;
      const end = (width + (ghost.current?.offsetWidth ?? 0)) / 2 + 10;
      setX(Math.min(end, width - SIDE + 6));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box.current);
    ro.observe(ghost.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={box} className="relative w-full">
      <span ref={ghost} aria-hidden="true" className={`absolute left-0 top-0 invisible whitespace-pre ${lettering}`}>
        {value || placeholder}
      </span>
      <input
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        className={`w-full bg-transparent border-b border-soft/50 focus:border-paper py-1.5 text-center outline-none transition-colors ${lettering}`}
        // Hueco a los lados para que un texto largo no quede debajo del lápiz.
        style={{ paddingInline: SIDE }}
        {...rest}
      />
      {x !== undefined && (
        <span
          className="absolute left-0 bottom-3.5 size-0 pointer-events-none motion-safe:transition-transform"
          style={{ transform: `translateX(${x}px)` }}
        >
          <WritingPencil />
        </span>
      )}
    </div>
  );
}

/** Lo que ya está escrito, con el lápiz al final. Si es largo, solo el texto: el lápiz lo taparía. */
export function WrittenLine({ text }: { text: string }) {
  const long = text.length > 32;
  return (
    <p
      className={`w-full border-b border-soft/50 py-1.5 text-center [overflow-wrap:anywhere] ${
        long ? 'font-display font-light text-2xl leading-snug' : lettering
      }`}
    >
      {text}
      {!long && (
        <span className="relative inline-block size-0 pointer-events-none">
          <span className="absolute left-2 -top-1 size-0">
            <WritingPencil />
          </span>
        </span>
      )}
    </p>
  );
}
