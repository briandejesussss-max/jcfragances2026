'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { fragranceSlug } from '@/lib/utils/slug';
import type { FragranceSummary } from '@/models/types';
import { useStickyProgress } from './hooks';
import s from './Cine.module.css';

/**
 * "Primero pruébalo": las palabras se abren a los lados y la tarjeta del centro crece hasta llenar la pantalla
 * mientras se baja. Al final aparece la invitación a pedir un decant.
 */
export function CineGrow({ f }: { f: FragranceSummary }) {
  const ref = useRef<HTMLElement>(null);
  useStickyProgress(ref);
  return (
    <section ref={ref} className={s.grow} aria-label="Primero pruébalo">
      <div className={s.sticky}>
        <div className={s.growWords} aria-hidden="true">
          <span className={s.growLeft}>Primero</span>
          <span className={s.growRight}>pruébalo</span>
        </div>
        <div className={s.growCard}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.bgImage || f.image} alt="" loading="lazy" decoding="async" />
          <div className={s.growCaption}>
            <p className={s.eyebrowLight}>Decants originales</p>
            <h2 className={s.h2}>
              Úsalo unos días.
              <br />
              Luego decide.
            </h2>
            <p>Decants de 3, 5 y 10 ml en atomizador de vidrio, para que conozcas el perfume antes de comprar la botella.</p>
            <Link href={`/perfume/${fragranceSlug(f)}`} className={s.lightBtn}>
              Empezar con {f.name}
              <i>
                <ArrowUpRight className="size-4" />
              </i>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
