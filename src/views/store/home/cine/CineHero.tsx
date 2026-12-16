'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import { fragranceSlug } from '@/lib/utils/slug';
import { BOTTLE, sizeLabel, sizeState } from '@/models/domain/sizes';
import type { FragranceSummary } from '@/models/types';
import { useStore } from '../../state/StoreProvider';
import { useReducedMotion } from './hooks';
import s from './Cine.module.css';

/** Cuánto dura cada perfume en pantalla antes de pasar al siguiente (lo marca la barrita de la miniatura). */
const SLIDE_MS = 6500;

/**
 * Portada a pantalla completa: la foto de ambiente del perfume de fondo, el nombre en grande,
 * los tamaños y un solo botón para agregar. Cambia de perfume con una ráfaga de humo.
 * Las miniaturas (derecha en computadora, abajo en celular) cambian de perfume al tocarlas.
 */
export function CineHero({ list }: { list: FragranceSummary[] }) {
  const { sizes, price, addToCart } = useStore();
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  const [changes, setChanges] = useState(0);
  const [paused, setPaused] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<string | null>(null);
  const touchX = useRef<number | null>(null);

  const f = list[i % list.length];

  // Tamaños que se pueden pedir de este perfume (decants y botella)
  const options = useMemo(() => {
    if (!f) return [];
    return [...sizes.map((z) => z.key), BOTTLE]
      .map((key) => ({ key, st: sizeState(f, key, sizes) }))
      .filter(({ st }) => st.ok && !st.hidden && (st.price > 0 || st.onDemand));
  }, [f, sizes]);

  if (!f) return null;

  const firstReady = options.find((o) => !o.st.onDemand) ?? options[0];
  const selKey = picked[f.id] && options.some((o) => o.key === picked[f.id]) ? picked[f.id] : firstReady?.key;
  const sel = options.find((o) => o.key === selKey);

  const go = (n: number) => {
    const next = (n + list.length) % list.length;
    if (next === i % list.length) return;
    setI(next);
    setChanges((c) => c + 1);
  };

  const add = () => {
    if (!sel) return;
    if (addToCart(f.id, sel.key)) {
      setAdded(f.id + sel.key);
      setTimeout(() => setAdded(null), 1800);
    }
  };

  const eyebrow = [f.brand, f.concentration].filter(Boolean).join(' · ');
  const words = f.name.split(/\s+/).filter(Boolean);
  const href = `/perfume/${fragranceSlug(f)}`;

  return (
    <section
      className={s.hero}
      aria-roledescription="carrusel"
      aria-label="Perfumes destacados"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const x0 = touchX.current;
        touchX.current = null;
        const x1 = e.changedTouches[0]?.clientX;
        if (x0 == null || x1 == null || Math.abs(x1 - x0) < 50) return;
        go(i + (x1 < x0 ? 1 : -1));
      }}
    >
      {/* Fondos: el activo entra con un zoom lento; el cambio lo tapa el humo */}
      <div className={s.heroBgs} aria-hidden="true">
        {list.map((x, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={x.id}
            src={x.bgImage || x.image}
            alt=""
            className={k === i ? `${s.heroBg} ${s.heroBgOn}` : s.heroBg}
            loading={k === 0 ? 'eager' : 'lazy'}
            fetchPriority={k === 0 ? 'high' : 'auto'}
            decoding="async"
          />
        ))}
      </div>
      <div className={s.heroShade} aria-hidden="true" />

      {/* Ráfaga de humo en cada cambio de perfume (no en la primera carga) */}
      {changes > 0 && !reduced ? (
        <div key={changes} className={s.mist} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      ) : null}

      <div className={s.heroCopy} key={f.id} aria-live="polite">
        {eyebrow ? (
          <p className={s.heroEyebrow}>
            {eyebrow}
            {f.inspiration?.name ? <span> · Inspirado en {f.inspiration.name}</span> : null}
          </p>
        ) : null}
        <h1 className={s.heroTitle}>
          {words.map((w, k) => (
            <span key={k} className={s.word}>
              <span style={{ animationDelay: `${120 + k * 90}ms` }}>{w}</span>
            </span>
          ))}
        </h1>

        {options.length ? (
          <div className={s.heroSizes} role="radiogroup" aria-label="Tamaño">
            {options.map((o) => (
              <button
                key={o.key}
                type="button"
                role="radio"
                aria-checked={o.key === selKey}
                className={o.key === selKey ? `${s.sizePill} ${s.sizePillOn}` : s.sizePill}
                onClick={() => setPicked((p) => ({ ...p, [f.id]: o.key }))}
              >
                {sizeLabel(sizes, o.key)}
              </button>
            ))}
          </div>
        ) : null}

        <div className={s.heroActions}>
          {sel ? (
            <button type="button" className={s.addBtn} onClick={add}>
              <span>
                {added === f.id + sel.key ? 'Agregado' : `Agregar ${sizeLabel(sizes, sel.key).toLowerCase()}`}
                {sel.st.price > 0 ? <b> · {price(sel.st.price)}</b> : null}
                {sel.st.onDemand ? <em> · bajo pedido</em> : null}
              </span>
              <i>{added === f.id + sel.key ? <Check className="size-4" /> : <ArrowUpRight className="size-4" />}</i>
            </button>
          ) : (
            <span className={s.soldOut}>Agotado por ahora</span>
          )}
          <Link href={href} className={s.moreLink}>
            Ver perfume
          </Link>
        </div>
        <p className={s.heroTrust}>✓ Originales · Envíos a todo México con guía de rastreo</p>
      </div>

      {list.length > 1 ? (
        <div className={s.thumbs} role="tablist" aria-label="Elegir perfume">
          {list.map((x, k) => {
            const on = k === i;
            const from = sizes.map((z) => sizeState(x, z.key, sizes)).filter((st) => st.ok && st.price > 0 && !st.hidden);
            const min = from.length ? Math.min(...from.map((st) => st.price)) : 0;
            return (
              <button key={x.id} type="button" role="tab" aria-selected={on} aria-label={x.name} className={on ? `${s.thumb} ${s.thumbOn}` : s.thumb} onClick={() => go(k)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.image} alt="" loading="lazy" decoding="async" />
                <span className={s.thumbText}>
                  {x.name}
                  {min > 0 ? <small>Desde {price(min)}</small> : null}
                </span>
                {on ? (
                  <span
                    key={`bar-${i}-${changes}`}
                    className={s.thumbBar}
                    style={{ animationDuration: `${SLIDE_MS}ms`, animationPlayState: paused || reduced ? 'paused' : 'running' }}
                    onAnimationEnd={() => go(i + 1)}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <a href="#concentraciones" className={s.scrollHint} aria-label="Bajar">
        <span />
      </a>
    </section>
  );
}
