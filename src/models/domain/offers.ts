import type { Fragrance, Offer } from '../types';

/**
 * Ofertas por perfume: un % de descuento con fecha de fin opcional.
 * La misma regla está en la base de datos (función public.fragrance_price), que es la que cobra:
 * - activa si el % está entre 1 y 90 y la fecha de fin no ha pasado (hora de la Ciudad de México);
 * - aplica a los decants, o también a la botella si `scope` es 'all';
 * - el precio se redondea al peso.
 */

export const OFFER_MAX = 90;

/** Fecha de hoy (AAAA-MM-DD) en la Ciudad de México. */
export function todayMx(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function activeOffer(f: Pick<Fragrance, 'offer'> | undefined, today = todayMx()): Offer | null {
  const o = f?.offer;
  const pct = Math.round(Number(o?.percent));
  if (!o || !(pct >= 1 && pct <= OFFER_MAX)) return null;
  if (o.endsAt && o.endsAt < today) return null;
  return { ...o, percent: pct };
}

export const offerAppliesTo = (o: Offer, key: string) => o.scope === 'all' || key !== 'bottle';

export const offerPrice = (price: number, percent: number) => Math.round((price * (100 - percent)) / 100);

/** "Termina hoy", "Termina mañana", "Quedan 3 días" o "" si no tiene fecha. */
export function offerEndsLabel(o: Offer, today = todayMx()): string {
  if (!o.endsAt) return '';
  const days = Math.round((Date.parse(o.endsAt) - Date.parse(today)) / 86_400_000);
  if (days <= 0) return 'Termina hoy';
  if (days === 1) return 'Termina mañana';
  return `Quedan ${days} días`;
}

/** Limpia lo que llega del panel. */
export function sanitizeOffer(input: Partial<Offer> | undefined | null): Offer | undefined {
  const pct = Math.round(Number(input?.percent));
  if (!(pct >= 1 && pct <= OFFER_MAX)) return undefined;
  const endsAt = /^\d{4}-\d{2}-\d{2}$/.test(String(input?.endsAt ?? '')) ? String(input!.endsAt) : undefined;
  return { percent: pct, ...(endsAt ? { endsAt } : {}), scope: input?.scope === 'all' ? 'all' : 'decants' };
}
