import { revalidatePath, revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/controllers/catalog.controller';
import { createSupabasePublicClient } from '@/lib/supabase/server';

/**
 * La base de datos avisa aquí cada vez que cambia un perfume o la configuración.
 * Es pública pero inofensiva: la base de datos solo dice "sí" cuando el catálogo cambió
 * desde la última vez que se refrescó la tienda (compara huellas y la anota).
 */
async function refresh() {
  try {
    const { data, error } = await createSupabasePublicClient().rpc('claim_catalog_refresh');
    if (error) throw error;
    if (!data) return Response.json({ refreshed: false });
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
