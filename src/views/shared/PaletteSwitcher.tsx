'use client';

import { useEffect, useRef, useState } from 'react';
import { Palette } from 'lucide-react';
import { DEFAULT_DESIGN, DESIGN_STORAGE_KEY, DESIGNS, PALETTES, PALETTE_STORAGE_KEY, designAttrs, type DesignKey, type PaletteKey } from '@/config/palettes';
import { cn } from '@/lib/utils/cn';

const save = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    // sin almacenamiento: dura solo esta visita
  }
};

function applyPalette(key: PaletteKey) {
  const html = document.documentElement;
  if (key === 'aurora') html.removeAttribute('data-palette');
  else html.setAttribute('data-palette', key);
  save(PALETTE_STORAGE_KEY, key);
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', PALETTES.find((p) => p.key === key)?.swatch ?? '#000000');
}

function applyDesign(key: DesignKey) {
  const html = document.documentElement;
  const a = designAttrs(key);
  if (a.design) html.setAttribute('data-design', a.design);
  else html.removeAttribute('data-design');
  html.toggleAttribute('data-cine', a.cine);
  save(DESIGN_STORAGE_KEY, key);
  // Noir usa sus propios colores; al salir de Noir vuelve la paleta guardada
  let saved = '';
  try {
    saved = localStorage.getItem(PALETTE_STORAGE_KEY) || '';
  } catch {}
  if (a.design === 'noir' || !saved || saved === 'aurora') html.removeAttribute('data-palette');
  else html.setAttribute('data-palette', saved);
}

/** Diseño (Película / Vidrio / Clásico / Noir) y colores de la tienda. Se recuerdan en este dispositivo. */
export function PaletteSwitcher({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<PaletteKey>('aurora');
  const [design, setDesign] = useState<DesignKey>(DEFAULT_DESIGN);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lee lo aplicado antes de hidratar
    setCurrent((html.getAttribute('data-palette') as PaletteKey) || 'aurora');
    const d = html.getAttribute('data-design');
    setDesign(html.hasAttribute('data-cine') ? 'pelicula' : d === 'vidrio' || d === 'noir' ? d : 'clasico');
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Cambiar diseño y colores"
        aria-expanded={open}
        className="rounded-full p-2 text-cream hover:bg-bark"
      >
        <Palette className="size-5" />
      </button>
      {open && (
        <div role="menu" className="palette-menu animate-fade-in absolute right-0 top-11 z-50 flex w-60 flex-col gap-1.5 rounded-2xl border border-cork bg-bark p-2.5">
          <p className="px-1 text-[11px] uppercase tracking-[0.1em] text-sand">Diseño</p>
          <div className="grid grid-cols-2 gap-1 rounded-2xl border border-cork p-1" role="radiogroup" aria-label="Diseño">
            {DESIGNS.map((d) => (
              <button
                key={d.key}
                type="button"
                role="radio"
                aria-checked={design === d.key}
                title={d.hint}
                onClick={() => {
                  applyDesign(d.key);
                  setDesign(d.key);
                }}
                className={cn('rounded-pill px-3 py-1.5 text-xs font-semibold', design === d.key ? 'bg-cream text-walnut' : 'text-sand hover:text-cream')}
              >
                {d.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 px-1 text-[11px] uppercase tracking-[0.1em] text-sand">Colores</p>
          {(design === 'noir' || design === 'pelicula') && <p className="px-1 text-[11px] text-drift">{design === 'noir' ? 'Noir' : 'Película'} usa sus propios colores: negro y las fotos.</p>}
          {design !== 'noir' && design !== 'pelicula' && PALETTES.map((p) => (
            <button
              key={p.key}
              type="button"
              role="menuitemradio"
              aria-checked={current === p.key}
              onClick={() => {
                applyPalette(p.key);
                setCurrent(p.key);
              }}
              className={cn(
                'flex items-center gap-2.5 rounded-pill border px-3 py-1.5 text-left text-[11px] uppercase tracking-[0.04em] text-cream',
                current === p.key ? 'border-cream' : 'border-cork',
              )}
            >
              <i className="inline-block size-4 rounded-full border border-cork" style={{ background: p.swatch }} />
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
