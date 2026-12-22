import type { ReactNode } from 'react';

/**
 * Piezas comunes de Ajustes. Una tarjeta por grupo de opciones, sin cajas
 * dentro de cajas; lo elegido se marca en claro (el amarillo es del lápiz).
 */

/** Tarjeta de un grupo de opciones. */
export const card = 'rounded-[18px] bg-white/[0.045]';

/** Fila o tarjeta elegible (modo, fricción…), con el estado elegido en claro. */
export const choice = (selected: boolean) =>
  `flex flex-col justify-start text-left rounded-2xl border px-4 py-3.5 transition-colors disabled:cursor-not-allowed ${
    selected
      ? 'border-paper/60 bg-white/12'
      : 'border-white/10 bg-white/[0.045] hover:border-white/25 disabled:opacity-40'
  }`;

/** Píldora de pestaña (perfiles, redes sociales, días). */
export const pill = (active: boolean) =>
  `shrink-0 h-9 rounded-full border px-4 text-[15px] transition-colors flex items-center gap-2 ${
    active
      ? 'border-paper/60 bg-white/12 text-paper'
      : 'border-white/12 text-soft hover:text-paper hover:border-white/30'
  }`;

/** Enlace de texto discreto (Renombrar, Quitar…). */
export const textBtn =
  'text-sm text-soft hover:text-paper disabled:opacity-30 disabled:hover:text-soft disabled:cursor-not-allowed transition-colors';
export const dangerBtn =
  'text-sm text-soft hover:text-red-300 disabled:opacity-30 disabled:hover:text-soft disabled:cursor-not-allowed transition-colors';

/** Sección principal, enlazada desde el índice lateral. */
export function Section({
  id,
  title,
  desc,
  children,
}: {
  id?: string;
  title: string;
  desc?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="flex flex-col gap-5 scroll-mt-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-display font-light text-[38px] leading-tight">{title}</h2>
        {desc && <p className="text-soft max-w-prose">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

/** Bloque dentro de una sección, con su subtítulo. */
export function SubSection({
  title,
  desc,
  children,
}: {
  title: string;
  desc?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">{title}</h3>
        {desc && <p className="text-soft max-w-prose">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-4 px-5 py-3.5 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <span>{label}</span>
      <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed ${
        checked ? 'bg-paper' : 'bg-white/20'
      }`}
    >
      <span
        className={`absolute top-1 size-4 rounded-full transition-[left,background-color] ${
          checked ? 'left-5 bg-ink' : 'left-1 bg-paper'
        }`}
      />
    </button>
  );
}

export function Select<V extends string | number>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (v: V) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center justify-between gap-4 px-5 py-3">
      <span>{label}</span>
      <select
        value={String(value)}
        disabled={disabled}
        onChange={(e) => {
          const opt = options.find((o) => String(o.value) === e.target.value);
          if (opt) onChange(opt.value);
        }}
        className={selectClass}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export const selectClass =
  'h-10 rounded-full bg-deep border border-white/12 px-3.5 text-[15px] text-paper outline-none hover:border-white/30 focus:border-paper/70 disabled:opacity-50 [color-scheme:dark] tabular transition-colors';

/** Tarjeta con separadores para filas de Toggle/Select. */
export function Group({ children }: { children: ReactNode }) {
  return <div className={`${card} divide-y divide-white/[0.06] overflow-hidden`}>{children}</div>;
}

/** Aviso (bloqueo activo, perfil en uso…). */
export function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-[14px] bg-light px-4 py-3 leading-snug">{children}</p>;
}

export const inputClass =
  'bg-white/[0.045] border border-white/12 rounded-2xl px-4 py-2 text-base outline-none focus:border-paper/70 transition-colors';
export const primaryBtn =
  'shrink-0 rounded-full bg-paper text-ink font-semibold h-10 px-5 text-[15px] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors';
export const ghostBtn =
  'shrink-0 rounded-full border border-white/20 h-10 px-4 text-[15px] text-paper hover:border-paper/70 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';
