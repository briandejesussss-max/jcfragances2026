'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { fragranceSlug } from '@/lib/utils/slug';
import { minSizePrice, sizeState } from '@/models/domain/sizes';
import type { Fragrance } from '@/models/types';
import { buttonClass } from '@/views/shared/Button';
import { SmartImage } from '@/views/shared/SmartImage';
import { useAmbient } from '../state/Ambient';
import { useStore } from '../state/StoreProvider';
import styles from './FeaturedCarousel.module.css';

const DURATION = 4500;
const TINTS = ['var(--color-ember)', '#9b5dff', '#ff8a1e', '#3ec7ff', '#3ecf8e', '#ff4f9a'];

/** Notas para los chips: las primeras del texto de notas (con su emoji si lo trae). */
const notesOf = (text: string | undefined) =>
  (text ?? '')
    .split(/[,\n·]|\.\s/)
    .map((t) => t.replace(/\.$/, '').replace(/^[\s\-*•–—]+/, '').trim())
    // Sin títulos como "Notas de salida" / "Corazón:" ni renglones vacíos
    .filter((t) => t && t.length < 26 && !/^(\p{Extended_Pictographic}|\s)*(notas?\s+de\s+)?(salida|coraz[oó]n|fondo|base|apertura)\b/iu.test(t) && !/:$/.test(t))
    .slice(0, 4);

/**
 * Portada: carrusel de perfumes destacados (se eligen en Panel → Tienda → Portada).
 * Diseño "split hero" de cine: texto a la izquierda y, a la derecha, la foto de ambiente con
 * movimiento lento de cámara, luz, viñeta y grano, con el frasco en 3D y su reflejo.
 * Pasa solo cada 4.5 s con barritas tipo historias, se desliza con el dedo y se pausa al tocarlo.
 * Con "reducir movimiento" no avanza solo.
 */
export function FeaturedCarousel({ ids, newIds = [] }: { ids: string[]; newIds?: string[] }) {
  const { byId, sizes, price, addToCart } = useStore();
  const list = ids.map((id) => byId.get(id)).filter((f): f is NonNullable<typeof f> => !!f);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  const touchX = useRef<number | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => setReduced(mq.matches);
    const onVis = () => setHidden(document.hidden);
    onMq();
    mq.addEventListener('change', onMq);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      mq.removeEventListener('change', onMq);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const auto = !paused && !reduced && !hidden && list.length > 1;
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setI((x) => (x + 1) % list.length), DURATION);
    return () => clearTimeout(t);
  }, [i, auto, list.length]);

  // "Vidrio": el fondo de la página es la foto de ambiente del perfume que se está mostrando
  useAmbient(list.length ? list[i % list.length].bgImage : undefined, list.length ? list[i % list.length].image : undefined, true);

  if (!list.length) return null;
  const idx = i % list.length;
  const f = list[idx] as Fragrance;
  const decants = sizes.filter((s) => s.kind === 'decant');
  const from = minSizePrice(decants, f);
  const firstOk = decants.find((s) => sizeState(f, s.key, sizes).ok && !sizeState(f, s.key, sizes).onDemand) ?? decants.find((s) => sizeState(f, s.key, sizes).ok);
  const go = (d: number) => setI((x) => (x + d + list.length) % list.length);

  const bg = f.bgImage || f.image;
  const notes = notesOf(f.notes);

  // 3D: el frasco sigue al mouse (solo con mouse; en celular se balancea solo con CSS)
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || reduced) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty('--ry', `${(x * 26).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-y * 16).toFixed(2)}deg`);
      el.style.setProperty('--mx', `${(x * 100 + 50).toFixed(1)}%`);
      el.style.setProperty('--my', `${(y * 100 + 50).toFixed(1)}%`);
    });
  };
  const onLeave = (e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    cancelAnimationFrame(raf.current);
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--mx', '50%');
    el.style.setProperty('--my', '40%');
  };

  return (
    <section
      className={`${styles.hero} relative mx-auto max-w-6xl px-4 pb-4 pt-4 sm:pt-6`}
      aria-roledescription="carrusel"
      aria-label="Perfumes destacados"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touchX.current ?? e.changedTouches[0].clientX);
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
        setPaused(false);
      }}
      data-no-swipe
    >
      {/* Barritas: una por perfume; la actual se va llenando */}
      {list.length > 1 && (
        <div className="mb-3 flex gap-1.5">
          {list.map((x, k) => (
            <button key={x.id} type="button" onClick={() => setI(k)} className="h-1 flex-1 overflow-hidden rounded-full bg-cream/15" aria-label={`Ver ${x.brand} ${x.name}`} aria-current={k === idx}>
              <span
                key={`${idx}-${auto}`}
                className={`${styles.bar} ${k === idx && auto ? styles.barActive : ''}`}
                style={{ width: k <= idx ? '100%' : '0%', animationDuration: `${DURATION}ms` }}
              />
            </button>
          ))}
        </div>
      )}

      <div key={f.id} className={`${styles.slide} glass-panel`} style={{ ['--tint' as string]: TINTS[idx % TINTS.length] }} aria-live={auto ? 'off' : 'polite'}>
        {/* Lado izquierdo: el texto entra línea por línea */}
        <div className={`${styles.text} relative z-10 order-2 sm:order-1`}>
          <p className={`${styles.line} text-[11px] uppercase tracking-[0.2em] text-ember`} style={{ ['--d' as string]: '0ms' }}>
            {newIds.includes(f.id) ? '✦ Nuevo en la tienda' : '✦ Destacado'} · {idx + 1}/{list.length}
          </p>
          <p className={`${styles.line} mt-3 text-xs uppercase tracking-[0.14em] text-sand`} style={{ ['--d' as string]: '80ms' }}>
            {f.brand}
          </p>
          <h1 className={`${styles.title} text-[clamp(2.2rem,8vw,4.4rem)] leading-[0.92]`}>
            <span className={styles.titleIn}>{f.name}</span>
          </h1>
          {notes.length > 0 && (
            <div className={`${styles.line} mt-4 flex flex-wrap gap-1.5`} style={{ ['--d' as string]: '260ms' }}>
              {notes.map((n) => (
                <span key={n} className="rounded-pill border border-cream/15 bg-walnut/50 px-2.5 py-1 text-[11px] text-sand">
                  {n}
                </span>
              ))}
            </div>
          )}
          {from > 0 && (
            <p className={`${styles.line} mt-4 text-sm text-sand`} style={{ ['--d' as string]: '340ms' }}>
              Decants desde <strong className="font-mono text-2xl text-cream">{price(from)}</strong>
            </p>
          )}
          <div className={`${styles.line} mt-5 flex flex-wrap gap-2`} style={{ ['--d' as string]: '420ms' }}>
            {firstOk && (
              <button type="button" onClick={() => addToCart(f.id, firstOk.key)} className={buttonClass('primary', 'md')}>
                <ShoppingBag className="size-4" /> Agregar {firstOk.label}
              </button>
            )}
            <Link href={`/perfume/${fragranceSlug(f)}`} className={buttonClass('ghost', 'md')}>
              Ver más
            </Link>
          </div>
        </div>

        {/* Lado derecho: escenario de cine con el frasco en 3D */}
        <Link
          href={`/perfume/${fragranceSlug(f)}`}
          className={`${styles.stage} order-1 sm:order-2`}
          tabIndex={-1}
          aria-hidden="true"
          onPointerMove={onMove}
          onPointerLeave={onLeave}
        >
          {bg && (
            <span className={`${styles.scene} ${f.bgImage ? '' : styles.sceneBlur}`}>
              <SmartImage src={bg} alt="" fill priority={idx === 0} sizes="(max-width: 640px) 100vw, 55vw" className="object-cover" />
            </span>
          )}
          <span className={styles.beam} />
          <span className={styles.vignette} />
          <span className={styles.grain} />
          <span className={styles.floor} />
          <span className={styles.rig}>
            <span className={styles.bottle}>
              <SmartImage src={f.image!} alt="" fill priority={idx === 0} sizes="(max-width: 640px) 70vw, 30vw" className="object-contain" />
            </span>
            <span className={styles.reflection}>
              <SmartImage src={f.image!} alt="" fill sizes="(max-width: 640px) 70vw, 30vw" className="object-contain" />
            </span>
          </span>
          <span className={styles.counter}>
            <b>{String(idx + 1).padStart(2, '0')}</b> / {String(list.length).padStart(2, '0')}
          </span>
        </Link>
      </div>
      {list.length > 1 && <p className="mt-2 text-center text-[11px] text-drift">Desliza para ver más perfumes</p>}
      {/* Carga de antemano las fotos del siguiente perfume para que entre sin huecos */}
      {list.length > 1 && (
        <span className="pointer-events-none absolute size-px overflow-hidden opacity-0" aria-hidden="true">
          {[list[(idx + 1) % list.length]].map((n) => (
            <Fragment key={n.id}>
              {n.image && <SmartImage src={n.image} alt="" width={64} height={64} sizes="(max-width: 640px) 70vw, 30vw" loading="eager" />}
              {n.bgImage && <SmartImage src={n.bgImage} alt="" width={64} height={64} sizes="(max-width: 640px) 100vw, 55vw" loading="eager" />}
            </Fragment>
          ))}
        </span>
      )}
    </section>
  );
}
