'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquareHeart, Star, X } from 'lucide-react';
import { submitSiteFeedbackAction } from '@/controllers/site-feedback.controller';
import { visitorId } from '@/lib/analytics/track';
import { cn } from '@/lib/utils/cn';
import { SITE_FEEDBACK_COMMENT_MAX, SITE_FEEDBACK_TAGS, SITE_FEEDBACK_WORDS } from '@/models/domain/site-feedback';
import { Alert } from '@/views/shared/Alert';
import { Button } from '@/views/shared/Button';
import { Input, Label, Textarea } from '@/views/shared/Field';
import { useStore } from '../state/StoreProvider';
import styles from './SiteFeedback.module.css';

/** Evento para abrir el formulario desde cualquier lado (menú, pie de página). */
export const OPEN_SITE_FEEDBACK = 'jsf:open-feedback';
export const openSiteFeedback = () => window.dispatchEvent(new Event(OPEN_SITE_FEEDBACK));

const SENT_KEY = 'jsf-feedback-sent';
const DISMISSED_KEY = 'jsf-feedback-dismissed';
const DISMISS_DAYS = 3;
const SHOW_AFTER_MS = 12_000;
const SHOW_AFTER_SCROLL = 500;

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
};

/**
 * "¿Qué te parece la página?": un botón flotante que aparece tras unos segundos o al bajar un poco,
 * y abre un formulario corto (estrellas, respuestas rápidas y comentario). Solo lo ve el panel.
 */
export function SiteFeedback() {
  const path = usePathname() ?? '/';
  const [pill, setPill] = useState(false);
  const [open, setOpen] = useState(false);

  // Mostrar el botón: si no la ha enviado y no lo cerró en los últimos días
  useEffect(() => {
    if (read(SENT_KEY)) return;
    const dismissed = Number(read(DISMISSED_KEY));
    if (dismissed && Date.now() - dismissed < DISMISS_DAYS * 864e5) return;
    let done = false;
    const show = () => {
      if (done) return;
      done = true;
      setPill(true);
      cleanup();
    };
    const onScroll = () => window.scrollY > SHOW_AFTER_SCROLL && show();
    const t = window.setTimeout(show, SHOW_AFTER_MS);
    window.addEventListener('scroll', onScroll, { passive: true });
    const cleanup = () => {
      window.clearTimeout(t);
      window.removeEventListener('scroll', onScroll);
    };
    return cleanup;
  }, []);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_SITE_FEEDBACK, onOpen);
    return () => window.removeEventListener(OPEN_SITE_FEEDBACK, onOpen);
  }, []);

  const dismiss = () => {
    write(DISMISSED_KEY, String(Date.now()));
    setPill(false);
  };

  return (
    <>
      {pill && !open && (
        <div className={cn(styles.pill, 'bg-cream text-walnut')} role="complementary" aria-label="Opina sobre la página">
          <button type="button" onClick={() => setOpen(true)} className={styles.pillMain}>
            <span className={styles.pillStar} aria-hidden="true">
              <Star className="size-3.5 fill-current" />
            </span>
            ¿Qué te parece la página?
          </button>
          <button type="button" onClick={dismiss} className={styles.pillClose} aria-label="Cerrar">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      {open && (
        <FeedbackSheet
          page={path}
          onClose={() => setOpen(false)}
          onSent={() => {
            write(SENT_KEY, String(Date.now()));
            setPill(false);
          }}
        />
      )}
    </>
  );
}

function FeedbackSheet({ page, onClose, onSent }: { page: string; onClose: () => void; onSent: () => void }) {
  const { config } = useStore();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const firstStar = useRef<HTMLButtonElement>(null);
  const shown = hover || rating;

  const close = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    firstStar.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [close]);

  const toggle = (t: string) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError('Elige de 1 a 5 estrellas.');
    setError(null);
    start(async () => {
      const res = await submitSiteFeedbackAction({ rating, tags, comment, name, page, visitor: visitorId() });
      if (!res.ok) return setError(res.error);
      setSent(true);
      onSent();
    });
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="site-feedback-title">
      <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={close} />
      <div className={cn(styles.sheet, 'relative w-full max-w-md overflow-y-auto rounded-t-3xl border border-cork bg-walnut p-5 sm:rounded-3xl')}>
        <button type="button" onClick={close} className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-sand hover:bg-bark hover:text-cream" aria-label="Cerrar">
          <X className="size-4" />
        </button>

        {sent ? (
          <div className="py-6 text-center">
            <MessageSquareHeart className="mx-auto size-10 text-ember" />
            <p id="site-feedback-title" className="mt-3 text-lg font-medium">¡Gracias por tu opinión!</p>
            <p className="mt-1 text-sm text-sand">La leemos todas y nos ayuda a mejorar {config.name}.</p>
            <Button variant="cream" className="mt-5" onClick={close}>
              Seguir viendo perfumes
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="pr-8">
              <p id="site-feedback-title" className="text-lg font-medium">¿Qué te parece {config.name}?</p>
              <p className="mt-0.5 text-sm text-sand">Tu opinión nos ayuda a mejorar. Toma menos de un minuto.</p>
            </div>

            <fieldset>
              <legend className="sr-only">Tu calificación</legend>
              <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    ref={n === 1 ? firstStar : undefined}
                    type="button"
                    aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
                    aria-pressed={rating === n}
                    onMouseEnter={() => setHover(n)}
                    onClick={() => setRating(n)}
                    className="grid size-11 place-items-center rounded-full transition active:scale-90 hover:bg-bark"
                  >
                    <Star className={cn('size-7 transition-colors', n <= shown ? 'fill-ember text-ember' : 'text-cork')} />
                  </button>
                ))}
              </div>
              <p className="mt-1 h-4 text-xs text-sand" aria-live="polite">
                {SITE_FEEDBACK_WORDS[shown]}
              </p>
            </fieldset>

            <fieldset>
              <legend className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-sand">¿Qué opinas? (elige las que quieras)</legend>
              <div className="flex flex-wrap gap-1.5">
                {SITE_FEEDBACK_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tags.includes(t)}
                    onClick={() => toggle(t)}
                    className={cn('rounded-pill border px-3 py-1.5 text-xs transition', tags.includes(t) ? 'border-cream bg-cream text-walnut' : 'border-cork text-sand hover:text-cream')}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="block">
              <Label>Cuéntanos más (opcional)</Label>
              <Textarea value={comment} maxLength={SITE_FEEDBACK_COMMENT_MAX} rows={3} onChange={(e) => setComment(e.target.value)} placeholder="¿Qué te gustó? ¿Qué mejorarías?" />
            </label>

            <label className="block">
              <Label>Tu nombre (opcional)</Label>
              <Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Ej. Miguel" autoComplete="given-name" />
            </label>

            {error && <Alert>{error}</Alert>}
            <Button type="submit" variant="cream" disabled={pending} className="w-full">
              {pending ? 'Enviando…' : 'Enviar opinión'}
            </Button>
            <p className="text-center text-[11px] text-drift">Solo la ve la tienda; no se publica.</p>
          </form>
        )}
      </div>
    </div>
  );
}
