'use client';

import { useEffect, useRef, useState } from 'react';
import type { FragranceSummary } from '@/models/types';
import { useInView, useReducedMotion } from './hooks';
import s from './Cine.module.css';

interface Kind {
  key: string;
  title: string;
  lo: number;
  hi: number;
  hours: string;
  text: string;
  match: RegExp;
}

const KINDS: Kind[] = [
  { key: 'extrait', title: 'Extrait de Parfum', lo: 20, hi: 30, hours: '10–12 h', text: 'La más concentrada. Profunda y cercana, te acompaña toda la noche.', match: /extrait|elixir|pure|attar|^\s*parfum\s*$/i },
  { key: 'edp', title: 'Eau de Parfum', lo: 15, hi: 20, hours: '7–9 h', text: 'El equilibrio ideal para el día a día, la oficina y las salidas.', match: /eau de parfum|edp/i },
  { key: 'edt', title: 'Eau de Toilette', lo: 5, hi: 15, hours: '4–6 h', text: 'Fresca y ligera. Perfecta para el calor y para retocar.', match: /toilette|edt/i },
  { key: 'edc', title: 'Eau de Cologne', lo: 2, hi: 5, hours: '≈ 2 h', text: 'Un golpe refrescante para después de bañarte.', match: /cologne|colonia|edc/i },
];

/** Número que sube de 0 a `to` cuando la tarjeta entra en pantalla. */
function CountUp({ to, run, delay }: { to: number; run: boolean; delay: number }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run || reduced) return;
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1100));
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to, delay, reduced]);
  return <>{reduced ? to : n}</>;
}

/** "¿Cuánto dura cada perfume?": tarjetas con el % de esencia de cada concentración, con fotos de perfumes de la tienda. */
export function CineConcentrations({ fragrances }: { fragrances: FragranceSummary[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, 0.2);

  // Para cada tipo: cuántos hay en la tienda y la foto de ambiente de uno de ellos
  const used = new Set<string>();
  const cards = KINDS.map((k) => {
    const mine = fragrances.filter((f) => !f.comingSoon && k.match.test(f.concentration ?? ''));
    const pic = mine.find((f) => f.bgImage && !used.has(f.id)) ?? fragrances.find((f) => f.bgImage && !used.has(f.id));
    if (pic) used.add(pic.id);
    return { ...k, count: mine.length, img: pic?.bgImage };
  });

  return (
    <section id="concentraciones" className={s.conc}>
      <div className={s.inner}>
        <div className={s.concHead}>
          <div>
            <p className={s.eyebrowDark}>Guía rápida</p>
            <h2 className={s.h2}>
              ¿Cuánto dura
              <br />
              cada perfume?
            </h2>
          </div>
          <p className={s.lead}>Mientras más esencia, más horas en la piel. Así sabes qué estás eligiendo antes de pedir tu decant.</p>
        </div>
        <div ref={ref} className={seen ? `${s.concCards} ${s.in}` : s.concCards}>
          {cards.map((c, k) => (
            <a key={c.key} href="#catalogo" className={s.concCard} style={{ ['--d' as string]: `${k * 110}ms` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.img ? <img src={c.img} alt="" loading="lazy" decoding="async" /> : null}
              <span className={s.concPct}>
                {c.lo}–<CountUp to={c.hi} run={seen} delay={k * 110} />
                <sup>%</sup>
              </span>
              <span className={s.concTitle}>{c.title}</span>
              <span className={s.concText}>{c.text}</span>
              <span className={s.concFoot}>
                <span>Duración</span>
                <b>{c.hours}</b>
              </span>
              {c.count > 0 ? <span className={s.concCount}>{c.count} en tienda</span> : null}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
