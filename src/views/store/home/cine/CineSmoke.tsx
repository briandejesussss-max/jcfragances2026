'use client';

import { useRef } from 'react';
import { useStickyProgress } from './hooks';
import s from './Cine.module.css';

const LINE_1 = 'Llega antes que tú.';
const LINE_2 = 'Se queda después.';

/**
 * Frase de marca sobre humo: al bajar, el humo crece y se abre mientras las palabras se encienden una por una.
 * Todo lo mueve la variable --p (avance del scroll) en CSS.
 */
export function CineSmoke() {
  const ref = useRef<HTMLElement>(null);
  useStickyProgress(ref);
  const words = [...LINE_1.split(' ').map((w) => ({ w, line: 1 })), ...LINE_2.split(' ').map((w) => ({ w, line: 2 }))];
  const n = words.length;
  return (
    <section ref={ref} className={s.smoke} aria-label={`${LINE_1} ${LINE_2}`}>
      <div className={s.sticky}>
        <div className={s.smokeClouds} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <i key={k} />
          ))}
        </div>
        <div className={s.smokeCopy}>
          <p className={s.smokeLine} aria-hidden="true">
            {words.map(({ w, line }, k) => (
              <span key={k} className={line === 2 ? s.smokeDim : undefined} style={{ ['--i' as string]: k, ['--n' as string]: n }}>
                {w}{' '}
                {k === LINE_1.split(' ').length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
          <p className={s.smokeSub}>Perfumes árabes, de nicho y de diseñador en decants de 3, 5 y 10 ml.</p>
        </div>
      </div>
    </section>
  );
}
