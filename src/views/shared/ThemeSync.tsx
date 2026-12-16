'use client';

import { useLayoutEffect } from 'react';
import { DEFAULT_DESIGN, DESIGN_STORAGE_KEY, PALETTE_STORAGE_KEY, designAttrs } from '@/config/palettes';

/**
 * Vuelve a poner en <html> el diseño, los colores y "entrada ya vista" justo después de que
 * React arranca. Si React tiene que redibujar la página completa (pasa en producción con un
 * aviso de hidratación), borra los atributos que puso el script de arranque; esto los repone
 * antes de pintar, así el cliente nunca ve el diseño equivocado.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    const h = document.documentElement;
    let d: string = DEFAULT_DESIGN;
    let p = '';
    try {
      d = localStorage.getItem(DESIGN_STORAGE_KEY) || d;
      p = localStorage.getItem(PALETTE_STORAGE_KEY) || '';
    } catch {
      // sin almacenamiento: se usa lo predeterminado
    }
    const a = designAttrs(d);
    if (a.design) h.setAttribute('data-design', a.design);
    else h.removeAttribute('data-design');
    h.toggleAttribute('data-cine', a.cine);
    // Noir (y Película) tienen sus propios colores: no usan la paleta elegida
    if (a.design !== 'noir' && p && p !== 'aurora' && p !== 'vidrio') h.setAttribute('data-palette', p);
    else h.removeAttribute('data-palette');
    if ((window as unknown as { __jfIntroSkip?: boolean }).__jfIntroSkip) h.classList.add('intro-skip');
  }, []);
  return null;
}
