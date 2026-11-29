'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CircleHelp, Droplets, Heart, House, LayoutGrid, PackageSearch, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

const ITEMS = [
  { href: '/', label: 'Inicio', icon: House, match: (p: string) => p === '/' },
  { href: '/#catalogo', label: 'Catálogo', icon: LayoutGrid, match: (p: string) => p.startsWith('/perfume') },
  { href: '/encuentra-tu-perfume', label: 'Encuentra tu perfume', icon: Sparkles, match: (p: string) => p.startsWith('/encuentra') },
  { href: '/familia/frescos', label: 'Familias de aromas', icon: Droplets, match: (p: string) => p.startsWith('/familia') },
  { href: '/#para-ti', label: 'Favoritos', icon: Heart, match: () => false },
  { href: '/rastreo', label: 'Rastrear pedido', icon: PackageSearch, match: (p: string) => p.startsWith('/rastreo') },
  { href: '/ayuda', label: 'Ayuda', icon: CircleHelp, match: (p: string) => p.startsWith('/ayuda') },
];

/** "Vidrio" en computadora: barra de íconos vertical flotando a la izquierda (el CSS la oculta en otras paletas y en celular). */
export function GlassDock() {
  const path = usePathname() ?? '/';
  return (
    <nav className="glass-dock" aria-label="Accesos rápidos">
      {ITEMS.map(({ href, label, icon: Icon, match }) => (
        <Link key={href} href={href} className={cn('glass-dock-item', match(path) && 'is-on')} aria-label={label} aria-current={match(path) ? 'page' : undefined}>
          <Icon className="size-[18px]" />
          <span className="glass-dock-tip">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
