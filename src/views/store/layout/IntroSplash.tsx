'use client';

import { useEffect, useState } from 'react';
import { SmartImage } from '@/views/shared/SmartImage';
import { useStore } from '../state/StoreProvider';

/** Se ejecuta antes de pintar: si ya se vio en esta visita (o se pidió reducir movimiento), la entrada no aparece. */
const SKIP_SCRIPT = `try{var s=!!sessionStorage.getItem('jf26_intro')||matchMedia('(prefers-reduced-motion: reduce)').matches;window.__jfIntroSkip=s;if(s)document.documentElement.classList.add('intro-skip');else sessionStorage.setItem('jf26_intro','1')}catch(e){window.__jfIntroSkip=true;document.documentElement.classList.add('intro-skip')}`;

const DURATION = 1900;

/**
 * Entrada a la tienda: fondo oscuro con el logo y el nombre; luego un círculo se abre desde
 * la esquina y descubre la página. Una vez por visita, menos de 2 segundos.
 * Todo es CSS: aunque falle JavaScript, se quita sola y nunca bloquea la tienda.
 */
export function IntroSplash() {
  const { config } = useStore();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      // Ya se vio: las siguientes páginas de esta visita aparecen sin esperar
      document.documentElement.classList.add('intro-skip');
      setGone(true);
    }, DURATION + 100);
    return () => clearTimeout(t);
  }, []);

  if (gone) return null;
  const initials =
    config.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || 'JS';

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div className="intro" aria-hidden="true">
        <div className="intro-mark">
          {config.logo ? (
            <SmartImage src={config.logo} alt="" width={84} height={84} priority className="intro-logo" />
          ) : (
            <span className="intro-logo intro-initials">{initials}</span>
          )}
          <span className="intro-name">{config.name}</span>
          <span className="intro-tag">{config.tagline}</span>
        </div>
      </div>
    </>
  );
}
