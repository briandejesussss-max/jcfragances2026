/**
 * Diseño y colores de la tienda (se eligen en el botón de paleta y se recuerdan en el dispositivo).
 * - Diseño: "Vidrio" (predeterminado: paneles de vidrio sobre la foto del perfume) o "Clásico" (el anterior).
 *   Se marca en <html data-design="vidrio">.
 * - "Noir": negro de lujo con sus propios colores (html[data-design="noir"]); ignora la paleta elegida.
 * - Colores: funcionan en Vidrio y Clásico. "Degradado" no pone atributo; los demás ponen html[data-palette].
 */
export const PALETTES = [
  { key: 'aurora', label: 'Degradado', swatch: '#07060b' },
  { key: 'oled', label: 'OLED negro', swatch: '#000000' },
  { key: 'medianoche', label: 'Azul medianoche', swatch: '#0a1128' },
  { key: 'blanco', label: 'Blanco', swatch: '#f6f4ef' },
  { key: 'grafito', label: 'Grafito', swatch: '#121316' },
  { key: 'cafe', label: 'Café', swatch: '#382416' },
  { key: 'sangre', label: 'Rojo sangre', swatch: '#8a0b17' },
  { key: 'naranja', label: 'Naranja medio', swatch: '#e8731c' },
] as const;

export type PaletteKey = (typeof PALETTES)[number]['key'];

export const DESIGNS = [
  { key: 'pelicula', label: 'Película', hint: 'Portada de cine a pantalla completa, con animaciones y fondo negro' },
  { key: 'vidrio', label: 'Vidrio', hint: 'Paneles de vidrio sobre la foto del perfume' },
  { key: 'clasico', label: 'Clásico', hint: 'El diseño anterior' },
  { key: 'noir', label: 'Noir', hint: 'Negro de lujo: las fotos ponen el color' },
] as const;

export type DesignKey = (typeof DESIGNS)[number]['key'];

export const DEFAULT_DESIGN: DesignKey = 'pelicula';

/** "Película" usa la base negra de Noir y agrega la portada de cine (atributo data-cine en <html>). */
export const designAttrs = (d: string): { design: 'vidrio' | 'noir' | null; cine: boolean } =>
  d === 'pelicula' ? { design: 'noir', cine: true } : { design: d === 'vidrio' || d === 'noir' ? d : null, cine: false };

export const PALETTE_STORAGE_KEY = 'jf26_palette';
/** v2: al llegar Película como predeterminado, se olvida el tema elegido antes para que todos empiecen en Película. */
export const DESIGN_STORAGE_KEY = 'jf26_design_v2';

/**
 * Colores sólidos de cada paleta (los del diseño clásico). Con el diseño Vidrio los colores de la
 * pantalla son translúcidos, así que la ficha descargable usa estos.
 */
export const PALETTE_SOLID: Record<PaletteKey, { bg: string; bg2: string; bark: string; cork: string; sand: string; cream: string; ember: string }> = {
  aurora: { bg: '#07060b', bg2: '#100e18', bark: '#1a1726', cork: '#2e2942', sand: '#b9b3cf', cream: '#f4f2fb', ember: '#ff5ea8' },
  oled: { bg: '#000000', bg2: '#0a0a0a', bark: '#121212', cork: '#2a2a2a', sand: '#b0b0b0', cream: '#f5f5f5', ember: '#ff6a1a' },
  medianoche: { bg: '#0a1128', bg2: '#0e1733', bark: '#16213f', cork: '#2a3a63', sand: '#a9b6d6', cream: '#e8eefc', ember: '#6ea8ff' },
  blanco: { bg: '#f6f4ef', bg2: '#efece5', bark: '#e9e5dc', cork: '#cfc9bc', sand: '#5c564b', cream: '#17140f', ember: '#c2410c' },
  grafito: { bg: '#121316', bg2: '#181a1f', bark: '#202228', cork: '#33363f', sand: '#a6abb7', cream: '#eceef2', ember: '#e0a82e' },
  cafe: { bg: '#100904', bg2: '#1a0f08', bark: '#382416', cork: '#40372e', sand: '#c8b8a2', cream: '#ffedd7', ember: '#dc5000' },
  sangre: { bg: '#0f0405', bg2: '#1a0709', bark: '#2c0b10', cork: '#4d1a20', sand: '#d9b8bc', cream: '#fdf0f1', ember: '#e3192f' },
  naranja: { bg: '#130a03', bg2: '#1e1006', bark: '#331a0a', cork: '#56321b', sand: '#e6c8ae', cream: '#fff4ea', ember: '#ff8a26' },
};

/** Se ejecuta antes de pintar para aplicar diseño y colores guardados sin parpadeo. */
export const PALETTE_BOOT_SCRIPT = `(function(){var h=document.documentElement,d='${DEFAULT_DESIGN}',p='';try{d=localStorage.getItem('${DESIGN_STORAGE_KEY}')||d;p=localStorage.getItem('${PALETTE_STORAGE_KEY}')||''}catch(e){}if(d==='pelicula'){h.setAttribute('data-cine','');d='noir'}if(d==='vidrio'||d==='noir')h.setAttribute('data-design',d);if(d!=='noir'&&p&&p!=='aurora'&&p!=='vidrio')h.setAttribute('data-palette',p)})()`;
