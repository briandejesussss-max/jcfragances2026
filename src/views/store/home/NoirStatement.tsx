'use client';

import { useEffect, useRef } from 'react';

const TEXT =
  'Cada decant sale del frasco original y va a un atomizador de vidrio. Lo pruebas de verdad, lo llevas contigo, y si te enamora, compras la botella.';

/**
 * Diseño "Noir": una frase que se enciende palabra por palabra al bajar por la página.
 * Las palabras ya están en su lugar (se pueden leer sin la animación); el scroll solo las ilumina.
 */
export function NoirStatement() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const p = ref.current;
    if (!p || document.documentElement.getAttribute('data-design') !== 'noir') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      p.classList.add('is-lit');
      return;
    }
    const words = [...p.querySelectorAll<HTMLElement>('span')];
    let raf = 0;
    const update = () => {
      const r = p.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      words.forEach((w, i) => w.classList.toggle('on', i / words.length < progress));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <section className="noir-statement only-noir" aria-label="Cómo funcionan los decants">
      <p ref={ref}>
        {TEXT.split(' ').map((w, i) => (
          <span key={i}>{w} </span>
        ))}
      </p>
    </section>
  );
}
