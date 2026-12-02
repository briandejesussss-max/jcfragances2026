'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CountUp } from '@/views/shared/CountUp';
import { ArrowRight, Droplets, Sparkles, Star, Truck } from 'lucide-react';
import { SHIPPING } from '@/config/store';
import { createdTimestamp } from '@/models/domain/catalog';
import { useStore } from '../state/StoreProvider';

/** Saludo según la hora de México (se calcula en el navegador para no desfasarse). */
export function GlassGreeting() {
  const { config } = useStore();
  const [hello, setHello] = useState('Hola');
  useEffect(() => {
    const h = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Mexico_City', hour: 'numeric', hour12: false }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la hora solo existe en el navegador
    setHello(h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches');
  }, []);
  return (
    <div className="only-vidrio mx-auto max-w-[88rem] px-4 pt-5">
      <h2 className="text-[clamp(1.6rem,4vw,2.1rem)] leading-tight">{hello} ✦</h2>
      <p className="mt-1 text-sm text-sand">{config.tagline ? `${config.tagline.charAt(0)}${config.tagline.slice(1).toLowerCase()}`.replace(/[.\s]+$/, '') : 'Decants de 3, 5 y 10 ml'} · decants de 3, 5 y 10 ml</p>
    </div>
  );
}

const DAY = 86_400_000;

/** Tarjetas de datos de la tienda, junto al carrusel (como el tablero de vidrio). Datos reales. */
export function HomeKpis() {
  const { reviewStats, fragrances, config, price } = useStore();
  const [now, setNow] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- "esta semana" depende de la fecha de hoy
    setNow(Date.now());
  }, []);
  const stats = Object.values(reviewStats);
  const reviews = stats.reduce((a, s) => a + s.reviews, 0);
  const avg = reviews ? stats.reduce((a, s) => a + s.average * s.reviews, 0) / reviews : 0;
  const available = fragrances.filter((f) => !f.comingSoon).length;
  const newThisWeek = now ? fragrances.filter((f) => now - createdTimestamp(f.id) <= 7 * DAY).length : 0;
  const freeFrom = Number(config.freeShippingFrom) || 0;

  return (
    <div className="only-vidrio noir-show">
      <div className="kpi-grid">
        {reviews > 0 ? (
          <a href="#catalogo" className="kpi-card">
            <span className="kpi-ico" style={{ background: 'rgb(255 190 80 / 0.25)' }}>
              <Star className="size-4" />
            </span>
            <span>
              <span className="kpi-label">Calificación de clientes</span>
              <strong className="kpi-value">
                <CountUp value={avg} decimals={1} suffix=" ★" />
              </strong>
              <span className="kpi-tag">
                {reviews} {reviews === 1 ? 'reseña real' : 'reseñas reales'}
              </span>
            </span>
          </a>
        ) : (
          <Link href="/ayuda" className="kpi-card">
            <span className="kpi-ico" style={{ background: 'rgb(255 190 80 / 0.25)' }}>
              <Star className="size-4" />
            </span>
            <span>
              <span className="kpi-label">Decants originales</span>
              <strong className="kpi-value">3 · 5 · 10 ml</strong>
              <span className="kpi-tag">Atomizadores de vidrio</span>
            </span>
          </Link>
        )}
        <Link href="/ayuda" className="kpi-card">
          <span className="kpi-ico" style={{ background: 'rgb(80 200 140 / 0.25)' }}>
            <Truck className="size-4" />
          </span>
          <span>
            <span className="kpi-label">Envío a todo México</span>
            <strong className="kpi-value">{price(SHIPPING.base)}</strong>
            <span className="kpi-tag">{freeFrom > 0 ? `gratis desde ${price(freeFrom)}` : 'con guía de rastreo'}</span>
          </span>
        </Link>
        <a href="#catalogo" className="kpi-card">
          <span className="kpi-ico" style={{ background: 'rgb(90 140 255 / 0.25)' }}>
            <Droplets className="size-4" />
          </span>
          <span>
            <span className="kpi-label">Perfumes disponibles</span>
            <strong className="kpi-value">
              <CountUp value={available} />
            </strong>
            <span className="kpi-tag kpi-tag-pink">{newThisWeek > 0 ? `${newThisWeek} ${newThisWeek === 1 ? 'nuevo' : 'nuevos'} esta semana` : 'Ver catálogo'}</span>
          </span>
        </a>
        <Link href="/encuentra-tu-perfume" className="kpi-card kpi-card-finder">
          <span className="kpi-ico" style={{ background: 'rgb(255 255 255 / 0.2)' }}>
            <Sparkles className="size-4" />
          </span>
          <span>
            <span className="kpi-label">¿No sabes cuál elegir?</span>
            <strong className="kpi-value kpi-value-sm">Encuentra tu perfume</strong>
            <span className="kpi-tag kpi-tag-light">
              6 preguntas · 1 minuto <ArrowRight className="inline size-3" />
            </span>
          </span>
        </Link>
      </div>
    </div>
  );
}
