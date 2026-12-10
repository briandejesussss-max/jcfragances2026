'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { requireAdminAction } from '@/lib/auth/session';
import { siteUrl } from '@/lib/services/email';
import { sendTelegram, tg } from '@/lib/services/telegram';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SITE_FEEDBACK_COMMENT_MAX, SITE_FEEDBACK_TAGS, siteFeedbackErrorMessage } from '@/models/domain/site-feedback';
import { deleteSiteFeedback, submitSiteFeedback } from '@/models/repositories/site-feedback.repository';
import type { ActionResult, SiteFeedbackInput } from '@/models/types';
import { runAction, UserError } from './action-result';

const ADMIN_PATH = '/admin/resenas';

/** Opinión sobre la página: cualquiera puede dejarla, con o sin cuenta. Avisa por Telegram. */
export async function submitSiteFeedbackAction(input: SiteFeedbackInput): Promise<ActionResult> {
  return runAction(async () => {
    const rating = Math.round(Number(input.rating));
    if (!(rating >= 1 && rating <= 5)) throw new UserError('Elige de 1 a 5 estrellas.');
    const comment = String(input.comment ?? '').trim();
    if (comment.length > SITE_FEEDBACK_COMMENT_MAX) throw new UserError(`El comentario puede tener hasta ${SITE_FEEDBACK_COMMENT_MAX} caracteres.`);
    const allowed = new Set<string>(SITE_FEEDBACK_TAGS);
    const tags = (Array.isArray(input.tags) ? input.tags : []).map(String).filter((t) => allowed.has(t)).slice(0, 6);
    const name = String(input.name ?? '').trim().slice(0, 40);
    const page = String(input.page ?? '').slice(0, 200);
    const db = await createSupabaseServerClient();
    try {
      await submitSiteFeedback(db, { rating, tags, comment, name, page, visitor: input.visitor ? String(input.visitor).slice(0, 64) : null });
    } catch (e) {
      throw new UserError(siteFeedbackErrorMessage(e instanceof Error ? e.message : ''));
    }
    after(async () => {
      await sendTelegram(
        [
          '💬 <b>Opinión sobre la página</b>',
          `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}  por ${tg(name || 'Anónimo')}`,
          tags.length ? tg(tags.join(' · ')) : '',
          comment ? `“${tg(comment.slice(0, 600))}”` : '<i>Sin comentario</i>',
          page ? `<i>Desde ${tg(page)}</i>` : '',
        ].filter(Boolean).join('\n'),
        { text: 'Ver en el panel', url: `${siteUrl()}${ADMIN_PATH}` },
      );
    });
    revalidatePath(ADMIN_PATH);
    return undefined;
  });
}

export async function deleteSiteFeedbackAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const db = await requireAdminAction();
    await deleteSiteFeedback(db, id);
    revalidatePath(ADMIN_PATH);
    return undefined;
  });
}
