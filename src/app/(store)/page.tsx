import { getCatalog, getFragranceById, getTopSellerIds } from '@/controllers/catalog.controller';
import { fragranceSlug } from '@/lib/utils/slug';
import { resolveCarousel } from '@/models/domain/home';
import { Catalog } from '@/views/store/catalog/Catalog';
import { BrandsCarousel } from '@/views/store/home/BrandsCarousel';
import { CuratedShelf } from '@/views/store/home/CuratedShelf';
import { BuildDecant } from '@/views/store/home/BuildDecant';
import { CineHome } from '@/views/store/home/cine/CineHome';
import { FeaturedCarousel } from '@/views/store/home/FeaturedCarousel';
import { GlassGreeting, HomeKpis } from '@/views/store/home/GlassHome';
import { GradientBand } from '@/views/store/home/GradientBand';
import { NoirStatement } from '@/views/store/home/NoirStatement';
import { FinderPromo } from '@/views/store/home/FinderPromo';
import { Hero } from '@/views/store/home/Hero';
import { InstagramGallery } from '@/views/store/home/InstagramGallery';
import { RecentlyViewed } from '@/views/store/home/RecentlyViewed';
import { SocialProof } from '@/views/store/home/SocialProof';

// Página estática regenerada en segundo plano (ISR); el panel la invalida al guardar cambios.
export const revalidate = 600;

export default async function HomePage() {
  const { config, fragrances } = await getCatalog();
  const home = config.home;
  const { ids: carousel, newIds } = resolveCarousel(home, fragrances);

  // Perfume destacado con sus notas: el primero del carrusel que tenga pirámide (se carga completo)
  const topIds = carousel.length ? await getTopSellerIds() : [];
  let spotlight = null;
  for (const id of carousel.slice(0, 4)) {
    const full = await getFragranceById(id);
    if (full?.pyramid && (full.pyramid.top?.length || full.pyramid.mid?.length)) {
      spotlight = full;
      break;
    }
  }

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
          {/* Tema "Película": portada de cine. Los demás temas usan su portada de siempre (el CSS muestra solo una). */}
          <div className="hf-cine">
            <CineHome carouselIds={carousel} topIds={topIds} spotlight={spotlight} />
          </div>
          <div className="hf-greeting">
            <GlassGreeting />
          </div>
          {/* En "Vidrio" el carrusel y las tarjetas de datos van lado a lado */}
          <div className="hf-hero vidrio-hero">
            <FeaturedCarousel ids={carousel} newIds={newIds} />
            <HomeKpis />
          </div>
          <div className="hf-statement">
            <NoirStatement />
          </div>
          <div className="hf-band">
            <GradientBand />
          </div>
          <div className="hf-build">
            <BuildDecant featuredId={carousel[0]} />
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
        <InstagramGallery photos={gallery} handle={config.instagram} url={config.instagramUrl ?? ''} moreUrl={home?.instagramMoreUrl} />
      </div>
    </div>
  );
}
