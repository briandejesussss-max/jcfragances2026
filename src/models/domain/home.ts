import { createdTimestamp } from './catalog';
import type { FragranceSummary, HeroStyle, HomeConfig, HomeOccasion, InstagramPhoto } from '../types';

/** Portada: valores predeterminados y reglas. */

export const MAX_CAROUSEL = 6;
/** Perfumes nuevos que entran solos al carrusel (los más recientes primero). */
export const MAX_AUTO_NEW = 3;
/** Tope total del carrusel: por defecto, mínimo y máximo que se puede elegir en el panel. */
export const DEFAULT_CAROUSEL_MAX = 6;
export const CAROUSEL_MAX_RANGE = [3, 10] as const;
/** Tipos de presentación de la portada. */
export const HERO_STYLES: Array<{ key: HeroStyle; label: string; hint: string }> = [
  { key: 'split', label: 'Split hero', hint: 'Texto a la izquierda y la escena del perfume a la derecha' },
  { key: 'cine', label: 'Cinematic hero', hint: 'La escena ocupa todo el ancho y el texto va encima, como portada de película' },
];
export const heroStyleOf = (home: HomeConfig | undefined): HeroStyle => (home?.heroStyle === 'cine' ? 'cine' : 'split');

export const carouselMaxOf = (home: HomeConfig | undefined) =>
  Math.min(CAROUSEL_MAX_RANGE[1], Math.max(CAROUSEL_MAX_RANGE[0], Math.round(Number(home?.carouselMax) || DEFAULT_CAROUSEL_MAX)));
export const DEFAULT_NEW_DAYS = 30;
const DAY_MS = 86_400_000;
export const MAX_INSTAGRAM = 12;
export const CAPTION_MAX = 80;

/** Las 4 ocasiones de "Un perfume para cada momento" y las palabras con que se eligen solas. */
export const DEFAULT_OCCASIONS: Array<{ title: string; words: RegExp }> = [
  { title: 'Para una cita', words: /cita|rom[aá]nt|seduc|noche rom/i },
  { title: 'Para la oficina', words: /oficina|trabajo|formal|negocio/i },
  { title: 'Para salir de noche', words: /noche|fiesta|antro|evento|salir/i },
  { title: 'Para diario', words: /diario|casual|d[ií]a|todo uso|vers[aá]til/i },
];

/**
 * Ocasiones listas para mostrar: usa el perfume elegido en el panel o, si no hay,
 * uno cuya "ocasión" coincida; sin repetir perfumes y solo con foto.
 */
export function resolveOccasions(home: HomeConfig | undefined, fragrances: FragranceSummary[]): Array<{ title: string; fragrance: FragranceSummary }> {
  const withImg = fragrances.filter((f) => f.image && !f.comingSoon);
  const byId = new Map(withImg.map((f) => [f.id, f]));
  const used = new Set<string>();
  const saved = home?.occasions ?? [];
  return DEFAULT_OCCASIONS.map((d, i) => {
    const title = saved[i]?.title?.trim() || d.title;
    let f = saved[i]?.fragranceId ? byId.get(saved[i].fragranceId!) : undefined;
    if (!f || used.has(f.id)) f = withImg.find((x) => !used.has(x.id) && d.words.test(x.profile?.ocasion ?? ''));
    if (!f) f = withImg.find((x) => !used.has(x.id));
    if (f) used.add(f.id);
    return f ? { title, fragrance: f } : null;
  }).filter((x): x is { title: string; fragrance: FragranceSummary } => !!x);
}

/**
 * Perfumes recién agregados (según su fecha de alta), del más nuevo al más viejo.
 * Solo los que tienen foto y no están en "próximamente".
 */
export function newArrivals(home: HomeConfig | undefined, fragrances: FragranceSummary[], now: number): string[] {
  if (home?.autoNew === false) return [];
  const days = Number(home?.newDays) > 0 ? Number(home?.newDays) : DEFAULT_NEW_DAYS;
  return fragrances
    .filter((f) => f.image && !f.comingSoon && createdTimestamp(f.id) > 0 && now - createdTimestamp(f.id) <= days * DAY_MS)
    .sort((a, b) => createdTimestamp(b.id) - createdTimestamp(a.id))
    .slice(0, Math.min(MAX_AUTO_NEW, carouselMaxOf(home)))
    .map((f) => f.id);
}

/**
 * Perfumes del carrusel: primero los recién agregados (solos), luego los elegidos en el panel.
 * Si no hay ninguno de los dos, el anterior "perfume de portada" y los más nuevos del catálogo.
 */
export function resolveCarousel(home: HomeConfig | undefined, fragrances: FragranceSummary[], now = Date.now()): { ids: string[]; newIds: string[] } {
  const ok = new Map(fragrances.filter((f) => f.image && !f.comingSoon).map((f) => [f.id, f]));
  const newIds = newArrivals(home, fragrances, now);
  const chosen = (home?.carouselIds ?? []).filter((id) => ok.has(id));
  // Los nuevos van primero y empujan fuera a los últimos elegidos: nunca pasa del tope
  if (newIds.length || chosen.length) return { ids: [...new Set([...newIds, ...chosen])].slice(0, carouselMaxOf(home)), newIds };
  const newest = [...ok.values()].sort((a, b) => createdTimestamp(b.id) - createdTimestamp(a.id)).map((f) => f.id);
  return { ids: [...new Set([home?.featuredId, ...newest].filter((id): id is string => !!id && ok.has(id)))].slice(0, Math.min(5, carouselMaxOf(home))), newIds: [] };
}

/** Limpia lo que llega del panel. */
export function sanitizeHome(input: HomeConfig | undefined, validIds: Set<string>): HomeConfig {
  const featuredId = input?.featuredId && validIds.has(input.featuredId) ? input.featuredId : undefined;
  const occasions: HomeOccasion[] = DEFAULT_OCCASIONS.map((d, i) => {
    const o = input?.occasions?.[i];
    const id = o?.fragranceId && validIds.has(o.fragranceId) ? o.fragranceId : undefined;
    return { title: String(o?.title ?? '').trim().slice(0, 40) || d.title, ...(id ? { fragranceId: id } : {}) };
  });
  const instagram: InstagramPhoto[] = (input?.instagram ?? [])
    .map((p) => {
      const image = String(p?.image ?? '').trim();
      const link = String(p?.link ?? '').trim();
      const caption = String(p?.caption ?? '').trim().slice(0, CAPTION_MAX);
      const fragranceId = p?.fragranceId && validIds.has(p.fragranceId) ? p.fragranceId : undefined;
      return { image, ...(/^https:\/\//i.test(link) ? { link } : {}), ...(caption ? { caption } : {}), ...(fragranceId ? { fragranceId } : {}) };
    })
    .filter((p) => /^https:\/\//i.test(p.image))
    .slice(0, MAX_INSTAGRAM);
  const carouselIds = [...new Set((input?.carouselIds ?? []).filter((id) => validIds.has(id)))].slice(0, MAX_CAROUSEL);
  const newDays = Math.min(365, Math.max(1, Math.round(Number(input?.newDays) || DEFAULT_NEW_DAYS)));
  return { carouselIds, ...(featuredId ? { featuredId } : {}), occasions, instagram, autoNew: input?.autoNew !== false, newDays, carouselMax: carouselMaxOf(input), heroStyle: heroStyleOf(input) };
}
