import Anthropic from '@anthropic-ai/sdk';
import { NextResponse, type NextRequest } from 'next/server';
import { getCatalog } from '@/controllers/catalog.controller';
import { assistantConfigured, runAssistant, type ChatTurn } from '@/lib/services/assistant';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_TURNS = 16;
const MAX_CHARS = 600;
/** Límite por visitante: 20 mensajes cada 10 minutos (por instancia del servidor). */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

const fail = (message: string, status: number) => NextResponse.json({ error: message }, { status });

export async function POST(req: NextRequest) {
  if (!assistantConfigured()) return fail('El asistente todavía no está activado. Escríbenos por WhatsApp 💬', 503);

  // Solo desde la propia tienda
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== req.headers.get('host')) return fail('Origen no permitido', 403);

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'anon';
  if (limited(ip)) return fail('Vas muy rápido 😅 Espera unos minutos y vuelve a escribir.', 429);

  const body = (await req.json().catch(() => null)) as { messages?: unknown } | null;
  const raw = Array.isArray(body?.messages) ? body.messages : [];
  const history: ChatTurn[] = raw
    .filter((m): m is ChatTurn => !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim() !== '')
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, text: m.text.trim().slice(0, m.role === 'user' ? MAX_CHARS : 2000) }));
  // La conversación empieza y termina con el cliente
  while (history.length && history[0].role !== 'user') history.shift();
  if (!history.length || history[history.length - 1].role !== 'user') return fail('Escribe tu pregunta', 400);

  try {
    const reply = await runAssistant(await getCatalog(), history);
    return NextResponse.json(reply);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return fail('Hay muchas personas preguntando ahorita. Intenta en un momento.', 429);
    if (e instanceof Anthropic.AuthenticationError) {
      console.error('[asistente] clave inválida');
      return fail('El asistente no está disponible ahorita. Escríbenos por WhatsApp 💬', 503);
    }
    if (e instanceof Anthropic.APIError) console.error('[asistente]', e.status, e.message);
    else console.error('[asistente]', e instanceof Error ? e.message : e);
    return fail('Se me trabó la respuesta. ¿Lo intentas de nuevo?', 500);
  }
}
