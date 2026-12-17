import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, IBM_Plex_Mono, Inter, Jost, Outfit } from 'next/font/google';
import { PALETTE_BOOT_SCRIPT } from '@/config/palettes';
import { ThemeSync } from '@/views/shared/ThemeSync';
import './globals.css';
import './aurora.css';
import './vidrio.css';
import './app-feel.css';
import './noir.css';
import './atelier.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
/** Títulos de la estética "Degradado". */
const outfit = Outfit({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });

/** Diseño "Noir": títulos en mayúsculas espaciadas y letra tipo máquina en botones y datos (sin precarga: solo se bajan si se usan). */
const jost = Jost({ subsets: ['latin'], weight: ['300', '400', '500'], variable: '--font-noir', display: 'swap' });
/** Letra de perfumería para nombres, títulos y precios. */
const bodoni = Bodoni_Moda({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-serif', display: 'swap' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-noir-mono', display: 'swap', preload: false });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://jcfragances2026.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'JS FRAGANCES — Scent Vault & Sillage Studio', template: '%s | JS FRAGANCES' },
  description: 'Catálogo exclusivo de decants, curaduría de perfumes de autor y envíos a todo México.',
  openGraph: { type: 'website', locale: 'es_MX', siteName: 'JS FRAGANCES' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // El teclado del celular reduce el área visible (los campos de abajo no quedan tapados)
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el script de abajo puede poner data-palette antes de hidratar
    <html lang="es-MX" className={`${inter.variable} ${outfit.variable} ${jost.variable} ${plexMono.variable} ${bodoni.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT_SCRIPT }} />
      </head>
      <body>
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
