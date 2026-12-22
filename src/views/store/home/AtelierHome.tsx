'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SHIPPING } from '@/config/store';
import { fragranceSlug } from '@/lib/utils/slug';
import { inspirationRefs } from '@/models/domain/inspiration';
import { presentationLabel, reservedFor, sellableKeys, sizeState } from '@/models/domain/sizes';
import type { Fragrance, FragranceSummary } from '@/models/types';
import { SmartImage } from '@/views/shared/SmartImage';
import { OfferBadge } from '../catalog/OfferBadge';
import { useStore } from '../state/StoreProvider';
import { useTint } from '../state/useTint';

const DURATION = 6000;

/** Notas para los chips: las primeras del texto de notas. */
const notesOf = (text: string | undefined) =>
  (text ?? '')
    .split(/[,\n·]|\.\s/)
    .map((t) => t.replace(/\.$/, '').replace(/^[\s\-*•–—]+/, '').trim())
    .filter((t) => t && t.length < 26 && !/^(\p{Extended_Pictographic}|\s)*(notas?\s+de\s+)?(salida|coraz[oó]n|fondo|base|apertura)\b/iu.test(t) && !/:$/.test(t))
    .slice(0, 4);

/** "Creed · Aventus" → el nombre del perfume original (sin la casa) para la línea corta. */
const inspiredShort = (f: FragranceSummary) => {
  const r = f.inspiration ? inspirationRefs(f.inspiration)[0] : undefined;
  return r?.name ?? '';
};
const inspiredLong = (f: FragranceSummary) => {
  const r = f.inspiration ? inspirationRefs(f.inspiration)[0] : undefined;
  return r ? [r.name, r.brand].filter(Boolean).join(' · ') : '';
};

/** Alto del frasquito según el lugar de la presentación (más mililitros, más alto). */
const VIAL_H = [34, 42, 52, 58];

/** Presentaciones que se pueden agregar directo a la bolsa (con precio). */
function useOptions(f: FragranceSummary | undefined) {
  const { sizes, cart } = useStore();
  if (!f || f.comingSoon) return [];
  const reserved = reservedFor(cart, f as Fragrance, sizes);
  return sellableKeys(sizes)
    .map((key, n) => {
      const avail = sizeState(f as Fragrance, key, sizes);
      if (avail.hidden || !avail.ok) return null;
      const st = sizeState(f as Fragrance, key, sizes, reserved);
      if (st.noPrice) return null;
      const kind = sizes.find((s) => s.key === key)?.kind;
      return { key, n, st, bottle: kind !== 'decant', label: presentationLabel(sizes, f as Fragrance, key) };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
}

/** Frasquito dibujado: se llena con el color del perfume. */
export function Vial({ h, bottle = false }: { h: number; bottle?: boolean }) {
  return <span className={bottle ? 'at-vial at-vial-bottle' : 'at-vial'} style={{ height: h }} aria-hidden="true" />;
}

/**
 * Portada: el perfume nuevo en una ventana con su foto de ambiente, el nombre grande encima,
 * los tamaños como frasquitos y un solo botón para agregar. Pasa solo cada 6 s (se pausa al tocarlo
 * y con "reducir movimiento"); se desliza con el dedo y abajo están las miniaturas de los demás.
 */
export function AtelierHero({ ids, newIds = [] }: { ids: string[]; newIds?: string[] }) {
  const { byId, price, addToCart } = useStore();
  const list = ids.map((id) => byId.get(id)).filter((f): f is FragranceSummary => !!f);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  const startX = useRef<number | null>(null);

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
    const t = setTimeout(() => {
      setI((x) => (x + 1) % list.length);
      setPick(null);
    }, DURATION);
    return () => clearTimeout(t);
  }, [i, auto, list.length]);

  const idx = list.length ? i % list.length : 0;
  const f = list[idx];
  const tint = useTint(f?.image);
  const options = useOptions(f);
  if (!f) return null;

  const go = (k: number) => {
    setI((k + list.length) % list.length);
    setPick(null);
  };
  const chosen = options.find((o) => o.key === pick) ?? options.find((o) => !o.bottle && !o.st.onDemand) ?? options[0];
  const href = `/perfume/${fragranceSlug(f)}`;
  const isNew = newIds.includes(f.id);
  const short = inspiredShort(f);
  const notes = notesOf(f.notes);

  return (
    <section className="at-top" style={{ ['--tinte' as string]: tint }} aria-roledescription="carrusel" aria-label="Perfumes nuevos" data-no-swipe>
      <div
        className="at-ventana"
        onPointerDown={(e) => {
          startX.current = e.clientX;
          setPaused(true);
        }}
        onPointerUp={(e) => {
          const dx = e.clientX - (startX.current ?? e.clientX);
          if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
          startX.current = null;
          // Al soltar el dedo sigue pasando sola; con mouse solo se pausa mientras está encima
          if (e.pointerType !== 'mouse') setPaused(false);
        }}
        onPointerCancel={() => {
          startX.current = null;
          setPaused(false);
        }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
      >
        <Link key={f.id} href={href} className="at-foto" aria-label={`Ver ${f.brand} ${f.name}`} draggable={false}>
          {f.bgImage ? (
            <SmartImage src={f.bgImage} alt="" fill priority={idx === 0} sizes="(min-width: 900px) 50vw, 100vw" className="object-cover" />
          ) : (
            <span className="at-foto-frasco">
              <SmartImage src={f.image!} alt="" fill priority={idx === 0} sizes="(min-width: 900px) 40vw, 80vw" className="object-contain" />
            </span>
          )}
        </Link>
        <span className="at-halo" aria-hidden="true" />
        <span className="at-chip">{isNew ? 'Recién llegado' : 'Destacado'}</span>
        {list.length > 1 && (
          <div className="at-cuenta">
            {list.map((x, k) => (
              <button key={x.id} type="button" onClick={() => go(k)} aria-label={`Ver ${x.name}`} aria-current={k === idx}>
                <i className={k === idx ? (auto ? 'on run' : 'on') : k < idx ? 'done' : ''} style={{ animationDuration: `${DURATION}ms` }} key={`${idx}-${auto}`} />
              </button>
            ))}
          </div>
        )}
        <div className="at-titulo" key={`t-${f.id}`}>
          <p className="at-marca">
            {[f.brand, short && `inspirado en ${short}`].filter(Boolean).join(' · ')}
          </p>
          <p className="at-nombre">{f.name}</p>
        </div>
      </div>

      <div className="at-info">
        <div className="at-solo-pc" key={`i-${f.id}`}>
          <p className="at-etiqueta">{isNew ? 'Nuevo en la tienda' : 'Destacado'}</p>
          <h1 className="at-grande">{f.name}</h1>
          <p className="at-casa">{f.brand}</p>
          {notes.length > 0 && (
            <div className="at-notas">
              {notes.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          )}
          {inspiredLong(f) && (
            <p className="at-insp">
              Inspirado en <b>{inspiredLong(f)}</b>
            </p>
          )}
        </div>
        <h1 className="sr-only md:hidden">
          {f.brand} {f.name}
        </h1>
        <OfferBadge fragrance={f} withEnd className="mt-3" />

        {options.length > 0 ? (
          <>
            <div className="at-tamanos" role="radiogroup" aria-label="Presentación">
              {options.map((o) => (
                <button key={o.key} type="button" role="radio" aria-checked={chosen?.key === o.key} className="at-tam" onClick={() => setPick(o.key)}>
                  <span className="at-vw">
                    <Vial h={VIAL_H[Math.min(o.n, 3)]} bottle={o.bottle} />
                  </span>
                  <span className="at-ml">{o.label}</span>
                  <span className="at-pr">{price(o.st.price)}</span>
                  {o.st.onDemand && <span className="at-pedido">Bajo pedido</span>}
                </button>
              ))}
            </div>
            <div className="at-cta">
              {chosen && (
                <button type="button" className="at-add" onClick={() => addToCart(f.id, chosen.key)}>
                  <span>Agregar {chosen.label}</span>
                  <b>{price(chosen.st.price)}</b>
                </button>
              )}
              <Link href={href} className="at-ver">
                Ver perfume
              </Link>
            </div>
          </>
        ) : (
          <div className="at-cta">
            <Link href={href} className="at-add">
              <span>Ver perfume</span>
            </Link>
          </div>
        )}

        {list.length > 1 && (
          <div className="at-minis">
            {list.map((x, k) => (
              <button key={x.id} type="button" onClick={() => go(k)} className={k === idx ? 'at-mini on' : 'at-mini'} aria-label={`Ver ${x.name}`}>
                <SmartImage src={x.bgImage || x.image || ''} alt="" fill sizes="64px" className={x.bgImage ? 'object-cover' : 'object-contain p-1'} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Calificación, cuántos perfumes hay y costo de envío, en una línea. */
export function TrustLine() {
  const { reviewStats, fragrances, price } = useStore();
  const stats = Object.values(reviewStats);
  const reviews = stats.reduce((a, s) => a + s.reviews, 0);
  const avg = reviews ? stats.reduce((a, s) => a + s.average * s.reviews, 0) / reviews : 0;
  const available = fragrances.filter((f) => !f.comingSoon).length;
  return (
    <div className="at-confianza">
      {reviews > 0 ? (
        <div>
          <b>{avg.toFixed(1)} ★</b>
          {reviews} {reviews === 1 ? 'reseña real' : 'reseñas reales'}
        </div>
      ) : (
        <div>
          <b>3 · 5 · 10 ml</b>decants originales
        </div>
      )}
      <a href="#catalogo">
        <b>{available}</b>perfumes
      </a>
      <Link href="/ayuda">
        <b>{price(SHIPPING.base)}</b>envío a todo México
      </Link>
    </div>
  );
}

/** Qué es un decant y cuánto rinde cada tamaño. */
export function DecantGuide() {
  const { sizes } = useStore();
  const decants = sizes.filter((s) => s.kind === 'decant').slice(0, 3);
  const uses: Record<number, string> = { 0: 'unas 40 aplicaciones', 1: 'unas 70 aplicaciones', 2: 'unas 140 aplicaciones' };
  return (
    <section className="at-blk at-prueba-blk">
      <h2>Prueba antes de comprar la botella</h2>
      <p className="at-sub">Cada decant sale de la botella original, en atomizador de vidrio. Úsalo unos días y decide.</p>
      <div className="at-prueba">
        {decants.map((s, n) => (
          <div key={s.key} className="at-pv">
            <Vial h={[56, 74, 96][n]} />
            <span className="at-pv-ml">{s.label}</span>
            <span className="at-pv-d">{uses[n]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
