'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, MessageCircle, Sparkles, X } from 'lucide-react';
import { PLACEHOLDER_IMAGE } from '@/config/store';
import { cn } from '@/lib/utils/cn';
import { fragranceSlug } from '@/lib/utils/slug';
import { whatsappLink } from '@/lib/utils/whatsapp';
import { SmartImage } from '@/views/shared/SmartImage';
import { SizeButtons } from '../catalog/SizeButtons';
import { useStore } from '../state/StoreProvider';
import styles from './AssistantChat.module.css';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  cards?: string[];
  error?: boolean;
}

const STORAGE = 'jf26_asistente';
const GREETING: Msg = {
  role: 'assistant',
  text: '¡Hola! Soy el asistente de la tienda ✨ Te ayudo a elegir perfume, te explico cómo funcionan los decants o reviso tu pedido. ¿Qué buscas?',
};
const SUGGESTIONS = ['Algo fresco para el calor', 'Un perfume para una cita', '¿Qué es un decant?', 'Quiero rastrear mi pedido'];

/** Texto del asistente: **negritas** y rutas de la tienda (/perfume/…, /rastreo) como enlaces. */
function RichText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <p key={i} className={line.trim() ? undefined : 'h-2'}>
          {line.split(/(\*\*[^*]+\*\*|(?<![\w.])\/[a-z0-9][a-z0-9\-/#?=]*)/gi).map((part, j): ReactNode => {
            if (/^\*\*[^*]+\*\*$/.test(part)) return <b key={j}>{part.slice(2, -2)}</b>;
            if (/^\/[a-z0-9]/i.test(part)) {
              const href = part.replace(/[.,)]+$/, '');
              return (
                <Fragment key={j}>
                  <Link href={href} onClick={onNavigate} className="underline underline-offset-2">
                    {href}
                  </Link>
                  {part.slice(href.length)}
                </Fragment>
              );
            }
            return <Fragment key={j}>{part.replace(/^\s*[-•]\s/, '• ')}</Fragment>;
          })}
        </p>
      ))}
    </>
  );
}

function PerfumeCard({ id, onNavigate }: { id: string; onNavigate: () => void }) {
  const { byId } = useStore();
  const f = byId.get(id);
  if (!f) return null;
  const href = `/perfume/${fragranceSlug(f)}`;
  return (
    <div className={styles.card}>
      <Link href={href} onClick={onNavigate} className="flex items-center gap-3">
        <span className="relative size-14 shrink-0">
          <SmartImage src={f.image || PLACEHOLDER_IMAGE(f.name)} alt={`${f.brand} ${f.name}`} fill sizes="56px" className="object-contain" />
        </span>
        <span className="min-w-0">
          <span className="block text-[10px] uppercase tracking-[0.1em] text-drift">{f.brand}</span>
          <span className="block truncate text-sm font-semibold text-cream">{f.name}</span>
          <span className="text-[11px] text-sand underline underline-offset-2">Ver ficha</span>
        </span>
      </Link>
      <div className="mt-2.5">
        <SizeButtons fragrance={f} />
      </div>
    </div>
  );
}

/**
 * Asistente de IA de la tienda: burbuja abajo a la derecha que abre un chat de vidrio.
 * Recomienda perfumes del catálogo (con tarjetas para agregar a la bolsa), resuelve dudas y rastrea pedidos.
 * La conversación se guarda solo en esta pestaña (sessionStorage).
 */
export function AssistantChat() {
  const { config } = useStore();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Recupera la conversación de esta pestaña
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE) ?? 'null') as Msg[] | null;
      if (Array.isArray(saved) && saved.length) setMsgs(saved);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE, JSON.stringify(msgs.slice(-30)));
    } catch {}
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  async function send(text: string) {
    const q = text.trim().slice(0, 600);
    if (!q || busy) return;
    const next = [...msgs, { role: 'user' as const, text: q }];
    setMsgs(next);
    setInput('');
    setBusy(true);
    try {
      // Al asistente le llega el texto; las tarjetas mostradas se resumen para que sepa de qué habló
      const history = next
        .filter((m) => !m.error)
        .map((m) => ({ role: m.role, text: m.cards?.length ? `${m.text}\n(Mostré: ${m.cards.join(', ')})` : m.text }));
      const res = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
      });
      const data = (await res.json().catch(() => ({}))) as { text?: string; cards?: string[]; error?: string };
      if (!res.ok || !data.text) throw new Error(data.error || 'Se me trabó la respuesta. ¿Lo intentas de nuevo?');
      setMsgs((m) => [...m, { role: 'assistant', text: data.text!, cards: data.cards ?? [] }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', text: e instanceof Error ? e.message : 'Algo falló. Intenta de nuevo.', error: true }]);
    } finally {
      setBusy(false);
    }
  }

  const fresh = msgs.length === 1;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Cerrar asistente' : 'Abrir asistente de perfumes'}
        aria-expanded={open}
        className={cn(styles.fab, open && styles.fabOpen)}
      >
        {open ? <X className="size-5" /> : <Sparkles className="size-5" />}
        {!open && <span className={styles.fabLabel}>¿Te ayudo?</span>}
      </button>

      {open && (
        <section className={styles.panel} role="dialog" aria-label="Asistente de perfumes">
          <header className={styles.head}>
            <span className={styles.avatar}>
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-cream">Asistente {config.name}</p>
              <p className="text-[11px] text-drift">Recomendaciones con IA · puede equivocarse</p>
            </div>
            <button type="button" onClick={close} aria-label="Cerrar" className="rounded-full p-1.5 text-sand hover:bg-bark">
              <X className="size-4" />
            </button>
          </header>

          <div ref={listRef} className={styles.list} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === 'user' ? styles.rowUser : styles.rowBot}>
                <div className={cn(styles.bubble, m.role === 'user' ? styles.user : styles.bot, m.error && styles.error)}>
                  {m.role === 'assistant' ? <RichText text={m.text} onNavigate={close} /> : m.text}
                </div>
                {m.cards?.map((id) => (
                  <PerfumeCard key={id} id={id} onNavigate={close} />
                ))}
              </div>
            ))}
            {busy && (
              <div className={styles.rowBot}>
                <div className={cn(styles.bubble, styles.bot, styles.typing)} aria-label="Escribiendo">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}
            {fresh && (
              <div className={styles.chips}>
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-cork px-3 py-1.5 text-xs text-sand hover:text-cream">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              maxLength={600}
              placeholder="Escribe tu pregunta…"
              aria-label="Tu mensaje"
              className={styles.input}
              enterKeyHint="send"
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar" className={styles.send}>
              <ArrowUp className="size-4" />
            </button>
          </form>
          <a href={whatsappLink(config.whatsapp, 'Hola, tengo una pregunta')} target="_blank" rel="noopener noreferrer" className={styles.human}>
            <MessageCircle className="size-3.5" /> ¿Prefieres a una persona? Escríbenos por WhatsApp
          </a>
        </section>
      )}
    </>
  );
}
