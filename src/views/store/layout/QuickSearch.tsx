'use client';

import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createdTimestamp } from '@/models/domain/catalog';
import { inspirationRefs } from '@/models/domain/inspiration';
import { minSizePrice } from '@/models/domain/sizes';
import { fragranceSlug } from '@/lib/utils/slug';
import type { FragranceSummary } from '@/models/types';
import { SmartImage } from '@/views/shared/SmartImage';
import { useStore } from '../state/StoreProvider';

const OPEN_EVENT = 'jsf:open-search';

/** Abre el buscador desde cualquier botón de la tienda. */
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** Minúsculas y sin acentos: "limon" encuentra "Limón". */
const fold = (s: string | undefined) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const haystack = (f: FragranceSummary) =>
  fold([f.name, f.brand, f.notes, ...(f.inspiration ? inspirationRefs(f.inspiration).flatMap((r) => [r.name, r.brand]) : [])].join(' '));

/** Puntaje: primero los que empiezan con lo escrito en el nombre, luego nombre, casa, inspiración y notas. */
function score(f: FragranceSummary, words: string[]): number {
  const name = fold(f.name);
  const brand = fold(f.brand);
  let s = 0;
  for (const w of words) {
    if (name.startsWith(w)) s += 8;
    else if (name.includes(w)) s += 5;
    else if (brand.includes(w)) s += 3;
    else s += 1;
  }
  return s;
}

/** Buscador rápido a pantalla completa: se abre desde el encabezado o la portada y muestra resultados al escribir. */
export function QuickSearch() {
  const { fragrances, sizes, price } = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    // El foco al abrir hace que el teclado del celular aparezca de inmediato
    input.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const index = useMemo(() => fragrances.map((f) => ({ f, text: haystack(f) })), [fragrances]);

  const results = useMemo(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    if (!words.length) {
      return [...fragrances].sort((a, b) => createdTimestamp(b.id) - createdTimestamp(a.id)).slice(0, 8);
    }
    return index
      .filter(({ text }) => words.every((w) => text.includes(w)))
      .map(({ f }) => ({ f, s: score(f, words) }))
      .sort((a, b) => b.s - a.s || (a.f.name ?? '').localeCompare(b.f.name ?? '', 'es'))
      .slice(0, 40)
      .map(({ f }) => f);
  }, [q, index, fragrances]);

  if (!open) return null;
  const close = () => setOpen(false);
  const hasQuery = q.trim().length > 0;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Buscar perfume">
      <button type="button" aria-label="Cerrar buscador" className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
      <div className="animate-fade-in absolute inset-x-0 top-0 mx-auto flex max-h-[100dvh] w-full max-w-2xl flex-col border-b border-dashed border-cork bg-walnut pt-[env(safe-area-inset-top,0px)] sm:top-6 sm:max-h-[calc(100dvh-3rem)] sm:rounded-3xl sm:border [backdrop-filter:blur(28px)_saturate(1.4)] [-webkit-backdrop-filter:blur(28px)_saturate(1.4)]">
        <div className="flex items-center gap-2 p-3">
          <label className="relative flex-1">
            <span className="sr-only">Buscar perfume</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-drift" aria-hidden="true" />
            <input
              ref={input}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nombre, marca, nota o inspiración…"
              className="w-full rounded-pill border border-cork bg-bark py-3 pl-12 pr-4 text-base text-cream placeholder:text-drift focus:border-ember focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
            />
          </label>
          <button type="button" onClick={close} className="rounded-pill px-3 py-3 text-sm text-sand hover:text-cream" aria-label="Cerrar">
            <span className="hidden sm:inline">Cerrar</span>
            <X className="size-5 sm:hidden" />
          </button>
        </div>

        <p className="px-5 pb-2 text-[11px] uppercase tracking-[0.14em] text-drift" aria-live="polite">
          {hasQuery ? `${results.length === 40 ? '40+' : results.length} resultado${results.length === 1 ? '' : 's'}` : 'Lo más nuevo'}
        </p>

        <ul className="flex-1 overflow-y-auto overscroll-contain px-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
          {results.map((f) => {
            const from = minSizePrice(sizes, f);
            const bottle = f.prices?.bottle?.price ?? 0;
            const insp = f.inspiration ? inspirationRefs(f.inspiration).map((r) => r.name).join(' + ') : '';
            return (
              <li key={f.id}>
                <Link href={`/perfume/${fragranceSlug(f)}`} onClick={close} className="flex items-center gap-3 rounded-2xl p-2.5 hover:bg-bark active:bg-bark">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-bark">
                    {f.image && <SmartImage src={f.image} alt="" fill sizes="56px" className="object-contain p-1" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] uppercase tracking-[0.12em] text-sand">{f.brand}</span>
                    <span className="block truncate text-base text-cream">{f.name}</span>
                    {insp && <span className="block truncate text-xs text-drift">Inspirado en {insp}</span>}
                  </span>
                  <span className="shrink-0 text-right text-xs text-sand">
                    {from > 0 ? (
                      <>
                        desde
                        <span className="block font-mono text-sm text-cream">{price(from)}</span>
                      </>
                    ) : bottle > 0 ? (
                      <>
                        botella
                        <span className="block font-mono text-sm text-cream">{price(bottle)}</span>
                      </>
                    ) : null}
                  </span>
                </Link>
              </li>
            );
          })}
          {hasQuery && results.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-sand">
              No encontramos &ldquo;{q.trim()}&rdquo;. Prueba con otra palabra, como una nota (vainilla, limón) o una marca.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
