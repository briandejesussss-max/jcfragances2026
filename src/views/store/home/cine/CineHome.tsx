'use client';

import { useEffect, useRef } from 'react';
import type { Fragrance, FragranceSummary } from '@/models/types';
import { useStore } from '../../state/StoreProvider';
import { CineBest } from './CineBest';
import { CineCloseup } from './CineCloseup';
import { CineConcentrations } from './CineConcentrations';
import { CineGrow } from './CineGrow';
import { CineHero } from './CineHero';
import { CineSmoke } from './CineSmoke';
import { CineSpotlight } from './CineSpotlight';
import s from './Cine.module.css';

/**
 * Portada "de película": portada a pantalla completa, y al bajar las secciones grandes, una por pantalla.
 * La portada se queda fija y la guía de concentraciones sube encima de ella.
 */
export function CineHome({ carouselIds, topIds, spotlight }: { carouselIds: string[]; topIds: string[]; spotlight: Fragrance | null }) {
  const { byId, fragrances } = useStore();
  const root = useRef<HTMLDivElement>(null);

  // Alto real del encabezado (cambia entre celular y computadora) para que las secciones fijas queden debajo de él
  useEffect(() => {
    const el = root.current;
    const header = document.querySelector('header');
    if (!el || !header) return;
    const set = () => el.style.setProperty('--hdr', `${Math.round(header.getBoundingClientRect().height)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  const live = fragrances.filter((f) => !f.comingSoon);
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((f): f is FragranceSummary => !!f && !f.comingSoon);

  // Portada: los del carrusel con foto de ambiente (si no hay, los más nuevos con foto)
  let hero = pick(carouselIds).filter((f) => f.bgImage);
  if (hero.length < 3) hero = [...hero, ...live.filter((f) => f.bgImage && !hero.includes(f))].slice(0, 6);

  // Más pedidos: los que más se han vendido y, si faltan, los destacados y los más nuevos
  const best: FragranceSummary[] = [];
  for (const f of [...pick(topIds), ...pick(carouselIds), ...live]) {
    if (best.length >= 10) break;
    if (f.image && !best.includes(f)) best.push(f);
  }

  // Tarjeta que crece: un perfume con foto de ambiente que no sea el primero de la portada
  const grow = hero[1] ?? hero[0];

  // Mosaico: hasta 18 frascos distintos
  const closeup = live.filter((f) => f.image).slice(0, 18);

  if (!hero.length) return null;

  return (
    <div ref={root} className={s.cine}>
      <div className={s.stack}>
        <div className={s.heroPin}>
          <CineHero list={hero} />
        </div>
        <CineConcentrations fragrances={live} />
      </div>
      <CineSmoke />
      {grow ? <CineGrow f={grow} /> : null}
      {spotlight ? <CineSpotlight f={spotlight} /> : null}
      <CineBest list={best} />
      <CineCloseup list={closeup} />
    </div>
  );
}
