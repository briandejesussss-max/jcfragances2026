'use client';

import Link from 'next/link';
import { fragranceSlug } from '@/lib/utils/slug';
import type { FragranceSummary } from '@/models/types';
import s from './Cine.module.css';

const TINTS = ['#d9ecdf', '#ece6db', '#2a1f3d', '#dbe7f5', '#f3dccb', '#1d2752', '#e7e1d6', '#e9d9c6', '#14141a', '#f1e3ea', '#dfe8e2', '#3a2a1e'];

/**
 * "Frascos de cerca": columnas de frascos que suben y bajan sin parar (en sentidos opuestos) junto a un texto.
 * Cada frasco lleva a su ficha. Con "reducir movimiento" las columnas se quedan quietas.
 */
export function CineCloseup({ list }: { list: FragranceSummary[] }) {
  if (list.length < 6) return null;
  const cols = [0, 1, 2].map((c) => list.filter((_, k) => k % 3 === c));
  const tile = (f: FragranceSummary, k: number, dup: boolean) => (
    <Link
      key={`${dup ? 'b' : 'a'}-${f.id}`}
      href={`/perfume/${fragranceSlug(f)}`}
      className={s.tile}
      style={{ background: TINTS[(k * 5 + f.name.length) % TINTS.length] }}
      aria-hidden={dup || undefined}
      tabIndex={dup ? -1 : undefined}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={f.image} alt={dup ? '' : f.name} loading="lazy" decoding="async" />
      <span className={s.tileName}>{f.name}</span>
    </Link>
  );
  return (
    <section className={s.close}>
      <div className={s.closeGrid}>
        <div className={s.closeCols}>
          {cols.map((col, c) => (
            <div key={c} className={s.closeCol}>
              <div className={c === 1 ? `${s.closeTrack} ${s.closeDown}` : s.closeTrack} style={{ ['--dur' as string]: `${34 + c * 7}s` }}>
                {col.map((f, k) => tile(f, k + c, false))}
                {col.map((f, k) => tile(f, k + c, true))}
              </div>
            </div>
          ))}
        </div>
        <div className={s.closeText}>
          <p className={s.eyebrowLight}>Galería</p>
          <h2 className={s.h2}>
            Frascos
            <br />
            de cerca.
          </h2>
          <p>Árabes, de nicho y de diseñador. Todos originales y decantados en atomizador de vidrio para que lleguen como deben.</p>
          <a href="#catalogo" className={s.outlineBtn}>
            Ver el catálogo completo →
          </a>
        </div>
      </div>
    </section>
  );
}
