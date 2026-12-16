'use client';

import Link from 'next/link';
import { fragranceSlug } from '@/lib/utils/slug';
import { sizeState } from '@/models/domain/sizes';
import type { FragranceSummary } from '@/models/types';
import { useStore } from '../../state/StoreProvider';
import s from './Cine.module.css';

/**
 * "Los que más se piden": fila de frascos sobre negro que desfila sola (se detiene al pasar el mouse)
 * con un reflector que la recorre. Con "reducir movimiento" se queda quieta y se desliza con el dedo.
 */
export function CineBest({ list }: { list: FragranceSummary[] }) {
  const { sizes, price } = useStore();
  if (list.length < 3) return null;
  const card = (f: FragranceSummary, k: number, dup: boolean) => {
    const ps = sizes.map((z) => sizeState(f, z.key, sizes)).filter((st) => st.ok && !st.hidden && st.price > 0);
    const min = ps.length ? Math.min(...ps.map((st) => st.price)) : 0;
    return (
      <Link key={`${dup ? 'b' : 'a'}-${f.id}`} href={`/perfume/${fragranceSlug(f)}`} className={s.bestCard} aria-hidden={dup || undefined} tabIndex={dup ? -1 : undefined}>
        <span className={s.bestRank}>{String(k + 1).padStart(2, '0')}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.image} alt={dup ? '' : f.name} loading="lazy" decoding="async" />
        <span className={s.bestName}>{f.name}</span>
        <span className={s.bestBrand}>{f.brand}</span>
        <span className={s.bestFoot}>
          <b>{min > 0 ? `Desde ${price(min)}` : 'Ver opciones'}</b>
          <span>Ver</span>
        </span>
      </Link>
    );
  };
  return (
    <section className={s.best}>
      <div className={s.inner}>
        <p className={s.eyebrowLight}>Top de la tienda</p>
        <h2 className={s.h2}>
          Los que más
          <br />
          se piden.
        </h2>
      </div>
      <div className={s.bestViewport}>
        <div className={s.bestSweep} aria-hidden="true" />
        <div className={s.bestTrack} style={{ ['--dur' as string]: `${list.length * 5}s` }}>
          {list.map((f, k) => card(f, k, false))}
          {list.map((f, k) => card(f, k, true))}
        </div>
      </div>
    </section>
  );
}
