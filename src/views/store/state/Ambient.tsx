'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';

/**
 * Fondo ambiental del diseño "Vidrio": la foto de ambiente del perfume que se está viendo,
 * detrás de los paneles de vidrio.
 * - Una página pide su foto con useAmbient(foto). Si el perfume no tiene foto de ambiente,
 *   se usa su propio frasco muy difuminado ("abstracto"): nunca la foto de otro perfume.
 * - Sin petición (ayuda, cuenta, rastreo…) se usa un fondo abstracto que no muestra ningún frasco.
 * Solo se ve con el diseño Vidrio (el CSS lo oculta en el clásico).
 */

interface AmbientRequest {
  src: string;
  /** Muy difuminado: solo colores, sin que se reconozca el frasco */
  abstract?: boolean;
  /** Algo difuminado: la foto se reconoce pero queda como luz (portada, donde el frasco ya está en la tarjeta) */
  soft?: boolean;
}

const AmbientContext = createContext<(r: AmbientRequest | null) => void>(() => {});

export function AmbientProvider({ defaultSrc, children }: { defaultSrc?: string; children: ReactNode }) {
  const [request, setRequest] = useState<AmbientRequest | null>(null);
  const current: AmbientRequest = request ?? { src: defaultSrc ?? '', abstract: true };
  return (
    <AmbientContext.Provider value={setRequest}>
      <AmbientBackdrop request={current} />
      {children}
    </AmbientContext.Provider>
  );
}

/**
 * La página actual pide su fondo (se quita sola al salir).
 * `photo` = foto de ambiente; `fallback` = frasco del mismo perfume si no tiene foto.
 */
export function useAmbient(photo: string | undefined | null, fallback?: string | null, soft = false) {
  const set = useContext(AmbientContext);
  const src = photo || fallback || '';
  const abstract = !photo;
  useEffect(() => {
    if (!src) return;
    set({ src, abstract, soft });
    return () => set(null);
  }, [src, abstract, soft, set]);
}

/** Igual que useAmbient, para usarlo desde una página de servidor. */
export function AmbientImage({ src, fallback }: { src?: string; fallback?: string }) {
  useAmbient(src, fallback);
  return null;
}

/** Dos capas: la nueva aparece encima de la anterior con un fundido. */
function AmbientBackdrop({ request }: { request: AmbientRequest }) {
  const keyOf = (r: AmbientRequest) => `${r.src}|${r.abstract ? 1 : 0}|${r.soft ? 1 : 0}`;
  const key = keyOf(request);
  const [layers, setLayers] = useState<AmbientRequest[]>(request.src ? [request] : []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- encadena el fondo nuevo sobre el anterior
    if (request.src) setLayers((prev) => (prev.length && keyOf(prev[prev.length - 1]) === key ? prev : [...prev.slice(-1), request]));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` resume el pedido
  }, [key]);

  return (
    <div className="ambient" aria-hidden="true">
      {layers.map((l, i) => (
        <Image
          key={keyOf(l)}
          src={l.src}
          alt=""
          fill
          sizes={l.abstract ? '40vw' : '100vw'}
          priority={i === 0}
          className={`ambient-img${l.abstract ? ' ambient-abstract' : l.soft ? ' ambient-soft' : ''}${i === layers.length - 1 ? ' ambient-in' : ''}`}
        />
      ))}
      <span className="ambient-shade" />
    </div>
  );
}
