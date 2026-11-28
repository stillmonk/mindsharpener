import type { ReactNode } from 'react';

/**
 * Piezas comunes de Ajustes, con el mismo lenguaje que el popup: tarjetas
 * translúcidas muy redondeadas, etiquetas en versalitas y píldoras.
 */

/** Tarjeta translúcida sobre el halo del fondo. */
export const card = 'rounded-3xl border border-white/[0.06] bg-white/[0.03]';

/** Fila o tarjeta elegible (modo, fricción…), con estado seleccionado en ámbar. */
export const choice = (selected: boolean) =>
  `text-left rounded-2xl border px-4 py-3.5 transition-colors disabled:cursor-not-allowed ${
    selected
      ? 'border-edge/50 bg-edge/[0.08]'
      : 'border-white/[0.06] bg-white/[0.03] hover:border-white/15 disabled:opacity-40'
  }`;

/** Píldora de pestaña (perfiles, redes sociales, días). */
export const pill = (active: boolean) =>
  `shrink-0 h-9 rounded-full border px-4 text-[13px] transition-colors flex items-center gap-2 ${
    active
      ? 'border-edge/50 bg-edge/10 text-edge'
      : 'border-white/[0.08] text-soft hover:text-paper hover:border-white/20'
  }`;

/** Enlace de texto discreto (Renombrar, Quitar…). */
export const textBtn =
  'text-xs text-muted hover:text-paper disabled:opacity-30 disabled:hover:text-muted disabled:cursor-not-allowed transition-colors';
export const dangerBtn =
  'text-xs text-muted hover:text-red-400 disabled:opacity-30 disabled:hover:text-muted disabled:cursor-not-allowed transition-colors';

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
        <h2 className="text-[26px] font-light tracking-tight">{title}</h2>
        {desc && <p className="text-[13px] leading-relaxed text-soft max-w-prose">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

/** Bloque dentro de una sección, con etiqueta en versalitas. */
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
        <h3 className="eyebrow text-muted">{title}</h3>
        {desc && <p className="text-[13px] leading-relaxed text-soft max-w-prose">{desc}</p>}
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
      <span className="text-sm">{label}</span>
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
        checked ? 'bg-edge' : 'bg-white/12'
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
      <span className="text-sm">{label}</span>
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
  'h-9 rounded-full bg-white/[0.06] border border-white/[0.06] px-3.5 text-sm text-paper outline-none hover:bg-white/10 focus:border-edge/60 disabled:opacity-50 [color-scheme:dark] tabular transition-colors';

/** Tarjeta con separadores para filas de Toggle/Select. */
export function Group({ children }: { children: ReactNode }) {
  return <div className={`${card} divide-y divide-white/[0.06] overflow-hidden`}>{children}</div>;
}

/** Aviso en ámbar (bloqueo activo, perfil en uso…). */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 text-[13px] leading-relaxed rounded-2xl bg-edge/[0.08] border border-edge/25 text-edge px-4 py-3">
      <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-edge" />
      <span>{children}</span>
    </p>
  );
}

export const inputClass =
  'bg-white/[0.04] border border-white/[0.08] rounded-2xl px-4 py-2.5 text-sm outline-none focus:border-edge/60 transition-colors';
export const primaryBtn =
  'shrink-0 rounded-full bg-paper text-ink font-semibold h-10 px-5 text-sm hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors';
export const ghostBtn =
  'shrink-0 rounded-full border border-white/10 h-10 px-4 text-sm text-soft hover:text-paper hover:border-white/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors';
