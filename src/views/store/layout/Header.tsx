'use client';

import { SmartImage } from '@/views/shared/SmartImage';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, ShoppingBag } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { PaletteSwitcher } from '@/views/shared/PaletteSwitcher';
import { AccountButton } from './AccountButton';
import { openSearch } from './QuickSearch';
import { useStore } from '../state/StoreProvider';
import styles from './Header.module.css';

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'JS';

const PILLS = [
  ['/', 'Inicio'],
  ['/#catalogo', 'Catálogo'],
  ['/encuentra-tu-perfume', 'Encuentra tu perfume'],
  ['/familia/frescos', 'Familias'],
  ['/ayuda', 'Ayuda'],
] as const;
const isOn = (path: string, href: string) => (href === '/' ? path === '/' : href === '/#catalogo' ? path.startsWith('/perfume') : path.startsWith(href.replace(/\/[^/]*$/, '') || href));

export function Header() {
  const { config, cart, setCartOpen, setMenuOpen } = useStore();
  const path = usePathname() ?? '/';
  const count = cart.reduce((a, l) => a + l.qty, 0);

  return (
    <header className={cn(styles.bar, 'aurora-header glass-header sticky top-0 z-40')}>
      <div className="glass-header-row mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menú" className="rounded-full p-2 text-cream hover:bg-bark">
          <Menu className="size-5" />
        </button>

        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          {config.logo ? (
            <SmartImage src={config.logo} alt={config.name} width={36} height={36} className="size-9 rounded-full object-cover" />
          ) : (
            <span className="grid size-9 place-items-center rounded-full border border-cork text-xs font-medium">{initials(config.name)}</span>
          )}
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium uppercase tracking-[0.06em]">{config.name}</span>
            <span className="hidden truncate text-[11px] uppercase tracking-[0.1em] text-sand sm:block">{config.tagline}</span>
          </span>
        </Link>

        {/* "Vidrio" en computadora: menú en píldoras al centro (el CSS lo oculta en otras paletas) */}
        <nav className="glass-pills" aria-label="Secciones">
          {PILLS.map(([href, label]) => (
            <Link key={href} href={href} className={cn('glass-pill', isOn(path, href) && 'is-on')}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Buscar perfume"
            className="hidden items-center gap-2 rounded-pill border border-cork px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.06em] text-sand hover:text-cream md:flex"
          >
            <Search className="size-4" />
            Buscar
            <kbd className="ml-1 rounded border border-cork px-1 font-mono text-[10px] normal-case text-drift">/</kbd>
          </button>
          <PaletteSwitcher />
          {/* En celular, Cuenta y Bolsa viven en la barra de pestañas de abajo */}
          <span className="hidden md:contents">
            <AccountButton />
          </span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Abrir bolsa (${count} productos)`}
            className="relative hidden items-center gap-2 rounded-pill bg-bark px-3.5 py-2 md:flex text-[11px] font-medium uppercase tracking-[0.06em] hover:bg-cork"
          >
            <ShoppingBag className="size-4" />
            <span className="hidden sm:inline">Bolsa</span>
            <span className={cn(styles.count, 'grid place-items-center rounded-full bg-ember px-1 text-[11px] font-semibold text-walnut')}>{count}</span>
          </button>
        </div>
      </div>
      {/* Celular y tableta: barra de búsqueda siempre visible bajo el encabezado */}
      <div className="mx-auto max-w-6xl px-4 pb-3 md:hidden">
        <button
          type="button"
          onClick={openSearch}
          className="glass-search flex w-full items-center gap-3 rounded-pill border border-cork bg-bark/70 px-4 py-2.5 text-left text-[15px] text-drift active:bg-bark"
        >
          <Search className="size-[18px] shrink-0 text-sand" aria-hidden="true" />
          <span className="truncate">Buscar perfume, marca o nota…</span>
        </button>
      </div>
    </header>
  );
}
