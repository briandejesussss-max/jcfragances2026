import { getCatalog } from '@/controllers/catalog.controller';
import { fragranceSlug } from '@/lib/utils/slug';
import { resolveCarousel } from '@/models/domain/home';
import { Catalog } from '@/views/store/catalog/Catalog';
import { AtelierHero, DecantGuide, TrustLine } from '@/views/store/home/AtelierHome';
import { BrandsCarousel } from '@/views/store/home/BrandsCarousel';
import { CuratedShelf } from '@/views/store/home/CuratedShelf';
import { CustomerReferences } from '@/views/store/home/CustomerReferences';
import { Hero } from '@/views/store/home/Hero';
import { InstagramGallery } from '@/views/store/home/InstagramGallery';
import { RecentlyViewed } from '@/views/store/home/RecentlyViewed';

// Página estática regenerada en segundo plano (ISR); el panel la invalida al guardar cambios.
export const revalidate = 600;

export default async function HomePage() {
  const { config, fragrances } = await getCatalog();
  const home = config.home;
  const { ids: carousel, newIds } = resolveCarousel(home, fragrances);

  // Fotos de Instagram con su perfume de referencia (si lo tienen)
  const byId = new Map(fragrances.map((f) => [f.id, f]));
  const gallery = (home?.instagram ?? []).map((p) => {
    const f = p.fragranceId ? byId.get(p.fragranceId) : undefined;
    return { image: p.image, link: p.link, caption: p.caption, fragrance: f ? { name: f.name, brand: f.brand, href: `/perfume/${fragranceSlug(f)}` } : undefined };
  });

  return (
    <div className="home-flow">
      {carousel.length ? <AtelierHero ids={carousel} newIds={newIds} /> : <Hero config={config} fragrances={fragrances} />}
      <TrustLine />
      <DecantGuide />
      <div className="hf-catalog">
        <Catalog />
      </div>
      <div className="hf-recent">
        <RecentlyViewed />
      </div>
      <div className="hf-curated">
        <CuratedShelf />
      </div>
      <div className="hf-brands">
        <BrandsCarousel />
      </div>
      <div className="hf-instagram">
        <CustomerReferences />
        <InstagramGallery photos={gallery} handle={config.instagram} url={config.instagramUrl ?? ''} moreUrl={home?.instagramMoreUrl} />
      </div>
    </div>
  );
}
