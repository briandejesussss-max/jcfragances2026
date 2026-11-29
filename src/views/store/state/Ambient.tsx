'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';

/**
 * Fondo ambiental de la estética "Vidrio": la foto de ambiente del perfume que se está viendo,
 * detrás de los paneles de vidrio. Cada página puede pedir la suya con useAmbient(); si no,
 * se usa la del perfume destacado. Solo se ve con la paleta Vidrio (el CSS la oculta en las demás).
 */

const AmbientContext = createContext<(src: string | null) => void>(() => {});

export function AmbientProvider({ defaultSrc, children }: { defaultSrc?: string; children: ReactNode }) {
  const [override, setOverride] = useState<string | null>(null);
  return (
    <AmbientContext.Provider value={setOverride}>
      <AmbientBackdrop src={override || defaultSrc || ''} />
      {children}
    </AmbientContext.Provider>
  );
}

/** La página actual pide su foto de ambiente (se quita sola al salir). */
export function useAmbient(src: string | undefined | null) {
  const set = useContext(AmbientContext);
  useEffect(() => {
    if (!src) return;
    set(src);
    return () => set(null);
  }, [src, set]);
}

/** Igual que useAmbient, para usarlo desde una página de servidor. */
export function AmbientImage({ src }: { src?: string }) {
  useAmbient(src);
  return null;
}

/** Dos capas: la nueva aparece encima de la anterior con un fundido. */
function AmbientBackdrop({ src }: { src: string }) {
  const [layers, setLayers] = useState<string[]>(src ? [src] : []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- encadena la foto nueva sobre la anterior
    if (src) setLayers((prev) => (prev[prev.length - 1] === src ? prev : [...prev.slice(-1), src]));
  }, [src]);

  return (
    <div className="ambient" aria-hidden="true">
      {layers.map((s, i) => (
        <Image key={s} src={s} alt="" fill sizes="100vw" priority={i === 0} className={i === layers.length - 1 ? 'ambient-img ambient-in' : 'ambient-img'} />
      ))}
      <span className="ambient-shade" />
    </div>
  );
}
