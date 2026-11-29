import Link from 'next/link';
import { Droplets } from 'lucide-react';
import { FAMILIES, familiesOf, familyHref } from '@/models/domain/families';
import type { FragranceSummary } from '@/models/types';

/** "Explora por aroma": cada familia en su propio color de vidrio, con cuántos perfumes tiene. */
export function FamilyTiles({ fragrances }: { fragrances: FragranceSummary[] }) {
  const counts = new Map(FAMILIES.map((f) => [f.key, fragrances.filter((x) => familiesOf(x).includes(f.key)).length]));
  const list = FAMILIES.filter((f) => (counts.get(f.key) ?? 0) > 0);
  if (!list.length) return null;
  return (
    <section className="only-vidrio mx-auto max-w-[88rem] px-4 py-8">
      <h2 className="text-2xl">Explora por aroma</h2>
      <p className="mt-1 text-sm text-sand">Cada familia, su propio color de vidrio</p>
      <div className="family-tiles mt-4" data-no-swipe>
        {list.map((f) => (
          <Link key={f.key} href={familyHref(f.key)} className="family-tile">
            <span className="family-tile-top" style={{ background: `linear-gradient(160deg, ${f.colors[0]}99, ${f.colors[1]}55 60%, rgb(255 255 255 / 0.04))` }}>
              <Droplets className="size-4" />
              <span className="family-tile-count">
                {counts.get(f.key)} {counts.get(f.key) === 1 ? 'perfume' : 'perfumes'}
              </span>
            </span>
            <strong>{f.label}</strong>
            <span className="text-xs text-sand">{f.hint}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
