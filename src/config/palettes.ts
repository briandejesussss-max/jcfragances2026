/**
 * Paletas de color de la tienda.
 * "Vidrio" es la predeterminada: paneles de vidrio sobre la foto de ambiente del perfume.
 * "Degradado" (aurora) es la que no pone atributo en <html>; las demás ponen html[data-palette].
 */
export const PALETTES = [
  { key: 'vidrio', label: 'Vidrio', swatch: '#140e0a' },
  { key: 'aurora', label: 'Degradado', swatch: '#07060b' },
  { key: 'oled', label: 'OLED negro', swatch: '#000000' },
  { key: 'medianoche', label: 'Azul medianoche', swatch: '#0a1128' },
  { key: 'blanco', label: 'Blanco', swatch: '#f6f4ef' },
  { key: 'grafito', label: 'Grafito', swatch: '#121316' },
  { key: 'cafe', label: 'Café', swatch: '#382416' },
] as const;

export type PaletteKey = (typeof PALETTES)[number]['key'];

export const DEFAULT_PALETTE: PaletteKey = 'vidrio';

export const PALETTE_STORAGE_KEY = 'jf26_palette';

/** Se ejecuta antes de pintar para aplicar la paleta guardada (o la predeterminada) sin parpadeo. */
export const PALETTE_BOOT_SCRIPT = `try{var p=localStorage.getItem('${PALETTE_STORAGE_KEY}')||'${DEFAULT_PALETTE}';if(p!=='aurora')document.documentElement.setAttribute('data-palette',p)}catch(e){document.documentElement.setAttribute('data-palette','${DEFAULT_PALETTE}')}`;
