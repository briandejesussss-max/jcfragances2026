import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { SiteFeedback, SiteFeedbackInput } from '../types';

export async function submitSiteFeedback(db: SupabaseClient, input: SiteFeedbackInput): Promise<string> {
  const { data, error } = await db.rpc('submit_site_feedback', {
    p_rating: input.rating,
    p_tags: input.tags,
    p_comment: input.comment,
    p_name: input.name,
    p_visitor: input.visitor,
    p_page: input.page,
  });
  if (error) throw new Error(error.message);
  return String(data ?? '');
}

type Row = { id: string; rating: number; tags: string[] | null; comment: string | null; author_name: string | null; page: string | null; updated_at: string };

export async function adminListSiteFeedback(db: SupabaseClient): Promise<SiteFeedback[]> {
  const { data, error } = await db
    .from('site_feedback')
    .select('id, rating, tags, comment, author_name, page, updated_at')
    .order('updated_at', { ascending: false })
    .limit(300);
  if (error) throw new Error(`No se pudieron cargar las opiniones de la página: ${error.message}`);
  return ((data ?? []) as Row[]).map((r) => ({
    id: r.id,
    rating: Number(r.rating),
    tags: r.tags ?? [],
    comment: r.comment ?? '',
    authorName: r.author_name ?? '',
    page: r.page ?? '',
    createdAt: r.updated_at,
  }));
}

export async function deleteSiteFeedback(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('site_feedback').delete().eq('id', id);
  if (error) throw new Error(`No se pudo borrar la opinión: ${error.message}`);
}
