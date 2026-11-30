import 'server-only';

/**
 * Avisos al dueño por Telegram (reseñas por aprobar y pedidos nuevos).
 * Necesita TELEGRAM_BOT_TOKEN (secreto) y TELEGRAM_CHAT_ID en Vercel.
 * Sin ellas no envía nada; nunca rompe la compra ni la reseña si Telegram falla.
 */
export type TelegramResult = 'sent' | 'not_configured' | 'failed';

/** Escapa texto para el modo HTML de Telegram. */
export const tg = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function sendTelegram(html: string, button?: { text: string; url: string }): Promise<TelegramResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatIds = (process.env.TELEGRAM_CHAT_ID ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!token || !chatIds.length) return 'not_configured';
  // Telegram solo acepta botones con https (en local se manda sin botón)
  const markup = button && button.url.startsWith('https://') ? { inline_keyboard: [[button]] } : undefined;
  let ok = true;
  await Promise.all(
    chatIds.map(async (chat_id) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id, text: html.slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true, reply_markup: markup }),
          cache: 'no-store',
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) {
          ok = false;
          // No se registra el token: solo el código y la descripción de Telegram
          const body = (await res.json().catch(() => null)) as { description?: string } | null;
          console.error('[telegram]', res.status, body?.description ?? '');
        }
      } catch (e) {
        ok = false;
        console.error('[telegram]', e instanceof Error ? e.name : 'error');
      }
    }),
  );
  return ok ? 'sent' : 'failed';
}
