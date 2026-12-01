import { getCatalog } from '@/controllers/catalog.controller';
import { fragranceSlug } from '@/lib/utils/slug';
import { heroStyleOf, resolveCarousel, resolveOccasions } from '@/models/domain/home';
import { Catalog } from '@/views/store/catalog/Catalog';
import { BrandsCarousel } from '@/views/store/home/BrandsCarousel';
import { BuildDecant } from '@/views/store/home/BuildDecant';
import { CuratedShelf } from '@/views/store/home/CuratedShelf';
import { FeaturedCarousel } from '@/views/store/home/FeaturedCarousel';
import { FamilyTiles } from '@/views/store/home/FamilyTiles';
import { FinderPromo } from '@/views/store/home/FinderPromo';
import { GlassGreeting, HomeKpis } from '@/views/store/home/GlassHome';
import { GradientBand } from '@/views/store/home/GradientBand';
import { Hero } from '@/views/store/home/Hero';
import { InstagramGallery } from '@/views/store/home/InstagramGallery';
import { Occasions } from '@/views/store/home/Occasions';
import { RecentlyViewed } from '@/views/store/home/RecentlyViewed';
import { SocialProof } from '@/views/store/home/SocialProof';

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

  // En "Vidrio" las secciones se reacomodan con CSS (order): familias y ocasiones juntas y el catálogo más arriba.
  // En "Clásico" se ven en este mismo orden de siempre.
  return (
    <div className="home-flow">
      {carousel.length ? (
        <>
          <div className="hf-greeting">
            <GlassGreeting />
          </div>
          {/* En "Vidrio" el carrusel y las tarjetas de datos van lado a lado */}
          <div className="hf-hero vidrio-hero">
            <FeaturedCarousel ids={carousel} newIds={newIds} variant={heroStyleOf(home)} />
            <HomeKpis />
          </div>
          <div className="hf-families">
            <FamilyTiles fragrances={fragrances} />
          </div>
          <div className="hf-band">
            <GradientBand />
          </div>
          <div className="hf-build">
            <BuildDecant featuredId={carousel[0]} />
          </div>
          <div className="hf-occasions">
            <Occasions items={resolveOccasions(home, fragrances)} />
          </div>
        </>
      ) : (
        <Hero config={config} fragrances={fragrances} />
      )}
      <div className="not-vidrio">
        <SocialProof />
        <FinderPromo />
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
      <div className="hf-catalog">
        <Catalog />
      </div>
      <div className="hf-instagram">
        <InstagramGallery photos={gallery} handle={config.instagram} url={config.instagramUrl ?? ''} />
      </div>
    </div>
  );
}
