import { useEffect, useMemo, useRef, useState } from 'react';
import type { WxtStorageItem } from 'wxt/utils/storage';
import { settingsItem, withDefaults, type Settings } from './storage';
import { makeT, resolveLang, type ResolvedLang, type T } from './i18n';

/** Lee un valor del storage y se mantiene sincronizado con sus cambios. */
export function useStorageItem<V>(item: WxtStorageItem<V, any>): V | undefined {
  const [value, setValue] = useState<V>();
  useEffect(() => {
    item.getValue().then(setValue);
    return item.watch((next) => setValue(next));
  }, [item]);
  return value;
}

/**
 * Repinta cada `intervalMs` y devuelve la hora de este pintado, no la del último
 * tic: si no, una sesión recién empezada parecería del futuro y marcaría 25:01.
 */
export function useNow(intervalMs = 1000): number {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return Date.now();
}

export function useSettings(): Settings | undefined {
  const raw = useStorageItem(settingsItem);
  return useMemo(() => (raw === undefined ? undefined : withDefaults(raw)), [raw]);
}

export function useT(): { t: T; lang: ResolvedLang } {
  const settings = useSettings();
  const lang = resolveLang(settings?.language);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return useMemo(() => ({ t: makeT(lang), lang }), [lang]);
}

/** Tamaño de la ventana, al día si cambia. */
export function useViewport(): { width: number; height: number } {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const update = () => setSize(read());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return size;
}

/**
 * Lleva un número hasta su valor con una animación corta, empezando en `from`.
 * Los cambios pequeños (el segundero) y quien pide menos movimiento van directos.
 */
export function useEased(value: number, { from = 0, ms = 900, jump = 0.02 } = {}): number {
  const [shown, setShown] = useState(from);
  const current = useRef(from);
  const target = useRef(value);
  target.current = value;
  const running = useRef(false);

  useEffect(() => {
    const set = (v: number) => {
      current.current = v;
      setShown(v);
    };
    if (running.current) return; // la animación en marcha ya persigue el valor nuevo
    if (Math.abs(value - current.current) <= jump || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      set(value);
      return;
    }
    running.current = true;
    const start = current.current;
    const began = performance.now();
    const step = (time: number) => {
      const k = Math.min(1, Math.max(0, (time - began) / ms));
      set(start + (target.current - start) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
      else running.current = false;
    };
    requestAnimationFrame(step);
  }, [value, ms, jump]);

  return shown;
}
