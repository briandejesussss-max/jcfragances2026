import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { CATALOG_TAG } from '@/controllers/catalog.controller';
import { createSupabasePublicClient } from '@/lib/supabase/server';

/**
 * La base de datos avisa aquí cada vez que cambia un perfume o la configuración.
 * Es pública pero inofensiva: solo refresca la tienda si el catálogo de verdad cambió
 * (compara la huella actual con la que tenía guardada la última vez).
 */

const fetchVersion = async () => {
  const { data, error } = await createSupabasePublicClient().rpc('catalog_version');
  if (error) throw error;
  return String(data ?? '');
};

// Huella que corresponde al catálogo guardado en caché (se borra junto con él).
const cachedVersion = unstable_cache(fetchVersion, ['catalog-version-v1'], { tags: [CATALOG_TAG] });

async function refresh() {
  try {
    const [now, cached] = await Promise.all([fetchVersion(), cachedVersion()]);
    if (now === cached) return Response.json({ refreshed: false });
    revalidateTag(CATALOG_TAG, { expire: 0 });
    revalidatePath('/', 'layout');
    return Response.json({ refreshed: true });
  } catch {
    return Response.json({ refreshed: false }, { status: 500 });
  }
}

export const POST = refresh;
export const GET = refresh;
export const dynamic = 'force-dynamic';
