'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { fragranceSlug } from '@/lib/utils/slug';
import { BOTTLE, sizeLabel, sizeState } from '@/models/domain/sizes';
import type { Fragrance, PyramidNote } from '@/models/types';
import { useStore } from '../../state/StoreProvider';
import { useInView, usePassProgress } from './hooks';
import s from './Cine.module.css';

/** Primer pedazo de un texto del perfil ("7 a 9 horas, ..." → "7 a 9 horas"). */
const first = (t: string | undefined) => (t ?? '').split(/[,.;·\n]/)[0]?.trim() ?? '';

/**
 * Perfume destacado en grande: el frasco flota y sus notas (salida, corazón y fondo) aparecen señalándolo.
 * Usa el primer perfume del carrusel que tenga pirámide.
 */
export function CineSpotlight({ f }: { f: Fragrance }) {
  const { sizes, price, addToCart } = useStore();
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, 0.3);
  usePassProgress(ref);
  const [added, setAdded] = useState(false);

  const notes: { label: string; n: PyramidNote }[] = [
    { label: 'Salida', n: f.pyramid?.top?.[0] },
    { label: 'Corazón', n: f.pyramid?.mid?.[0] },
    { label: 'Fondo', n: f.pyramid?.base?.[0] },
  ].filter((x): x is { label: string; n: PyramidNote } => !!x.n);

  const opts = [...sizes.map((z) => z.key), BOTTLE].map((key) => ({ key, st: sizeState(f, key, sizes) })).filter(({ st }) => st.ok && !st.hidden && st.price > 0);
  const buy = opts.find((o) => !o.st.onDemand) ?? opts[0];

  const meta = [
    { k: 'Duración', v: first(f.profile?.duracion) },
    { k: 'Estela', v: first(f.profile?.estela) },
    { k: 'Ideal para', v: first(f.profile?.ocasion) || first(f.profile?.clima) },
  ].filter((m) => m.v && m.v.length <= 22);

  return (
    <section ref={ref} className={seen ? `${s.spot} ${s.in}` : s.spot}>
      <div className={s.spotGrid}>
        <div className={s.spotCopy}>
          <p className={s.eyebrowDark}>{[f.brand, f.concentration, f.inspiration?.name ? `Similar a ${f.inspiration.name}` : ''].filter(Boolean).join(' · ')}</p>
          <h2 className={s.h2}>
            Lo notan cuando
            <br />
            ya te fuiste.
          </h2>
          <p className={s.spotName}>{f.name}</p>
          {meta.length ? (
            <dl className={s.spotMeta}>
              {meta.map((m) => (
                <div key={m.k}>
                  <dt>{m.k}</dt>
                  <dd>{m.v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div className={s.spotActions}>
            {buy ? (
              <button
                type="button"
                className={s.darkBtn}
                onClick={() => {
                  if (addToCart(f.id, buy.key)) {
                    setAdded(true);
                    setTimeout(() => setAdded(false), 1800);
                  }
                }}
              >
                {added ? 'Agregado' : `Agregar ${sizeLabel(sizes, buy.key).toLowerCase()}`} · <b>{price(buy.st.price)}</b>
                <i>{added ? <Check className="size-4" /> : <ArrowUpRight className="size-4" />}</i>
              </button>
            ) : null}
            <Link href={`/perfume/${fragranceSlug(f)}`} className={s.textLink}>
              Ver la ficha completa →
            </Link>
          </div>
        </div>

        <div className={s.spotStage}>
          <div className={s.spotGlow} aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.image} alt={`${f.brand} ${f.name}`} className={s.spotBottle} loading="lazy" decoding="async" />
          {notes.map(({ label, n }, k) => (
            <div key={label} className={`${s.note} ${s[`note${k}` as 'note0']}`} style={{ ['--d' as string]: `${400 + k * 220}ms` }}>
              <span className={s.noteLine} aria-hidden="true" />
              <span className={s.notePill}>
                {n.img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.img} alt="" loading="lazy" />
                ) : (
                  <span className={s.noteEmoji}>{n.e}</span>
                )}
                <span>
                  <small>{label}</small>
                  {n.t}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
