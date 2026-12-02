import { activeOffer, offerEndsLabel } from '@/models/domain/offers';
import type { Fragrance } from '@/models/types';
import { cn } from '@/lib/utils/cn';
import styles from './OfferBadge.module.css';

/**
 * Etiqueta de oferta: rojo, pequeña, con un punto que late despacio (sin parpadear el texto).
 * `withEnd` agrega "Termina hoy" / "Quedan N días" (ficha y portada).
 */
export function OfferBadge({ fragrance, withEnd = false, className }: { fragrance: Pick<Fragrance, 'offer'>; withEnd?: boolean; className?: string }) {
  const o = activeOffer(fragrance);
  if (!o) return null;
  const ends = withEnd ? offerEndsLabel(o) : '';
  return (
    <span className={cn(styles.badge, className)}>
      <i className={styles.dot} aria-hidden="true" />
      Oferta −{o.percent}%{ends && <span className={styles.ends}>· {ends}</span>}
    </span>
  );
}
