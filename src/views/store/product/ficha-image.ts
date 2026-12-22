'use client';

import { FAMILY_BY_KEY, familyScores, plain, type FamilyKey } from '@/models/domain/families';
import { inspirationRefs, inspirationTitle, similarityOf } from '@/models/domain/inspiration';
import { fragranceSlug } from '@/lib/utils/slug';
import { profileOf } from '@/models/domain/profile';
import { guessImage, pyramidFor } from '@/models/domain/pyramid';
import { sellableKeys, sizeLabel } from '@/models/domain/sizes';
import type { Fragrance, SizeConfig, StoreConfig } from '@/models/types';

/** Genera la ficha olfativa descargable (PNG 1080×1350) en un <canvas>, al estilo de una ficha de Fragrantica. */

const FONT = 'Inter, "Helvetica Neue", Arial, sans-serif';

async function blobImage(url: string): Promise<HTMLImageElement | null> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return null;
    const objUrl = URL.createObjectURL(await res.blob());
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(null);
      };
      img.src = objUrl;
    });
  } catch {
    return null;
  }
}

async function loadImage(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return null;
  if (src.startsWith('data:') || src.startsWith('blob:')) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  const direct = await blobImage(src);
  if (direct) return direct;
  // Respaldo con proxy de imágenes si el servidor externo bloquea CORS
  if (/^https?:\/\//i.test(src)) return blobImage(`https://wsrv.nl/?url=${encodeURIComponent(src.replace(/^https?:\/\//i, ''))}&output=png`);
  return null;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const w of String(text || '').split(/\s+/)) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}


/** Recorta el texto con "…" para que quepa en el ancho dado (medido con la fuente actual). */
function fitWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

/** Usa la fuente más grande (de `max` a `min` px) con la que el texto cabe; si ni así, lo recorta con "…". */
function fitFont(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, weight: number, max: number, min: number) {
  let size = max;
  ctx.font = `${weight} ${size}px ${FONT}`;
  while (size > min && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${FONT}`;
  }
  return fitWidth(ctx, text, maxWidth);
}


export type FichaMode = 'oscura' | 'clara';

/** Colores de la ficha: versión oscura (fondo negro) y clara (fondo marfil) para estados en modo oscuro o modo día. */
const PALETTES = {
  oscura: { bg: '#070707', panel: 'rgba(242,235,221,0.05)', line: 'rgba(242,235,221,0.12)', chip: 'rgba(242,235,221,0.08)', ivory: '#f2ebdd', muted: '#a39a8a', gold: '#c9a45c', goldSoft: 'rgba(201,164,92,0.45)', shadow: 'rgba(0,0,0,0.7)', emoji: '#ffffff' },
  clara: { bg: '#f7f2e9', panel: 'rgba(27,23,18,0.05)', line: 'rgba(27,23,18,0.14)', chip: 'rgba(27,23,18,0.07)', ivory: '#1b1712', muted: '#6b6255', gold: '#97722c', goldSoft: 'rgba(151,114,44,0.4)', shadow: 'rgba(60,45,20,0.35)', emoji: '#1b1712' },
} as const;

let INK: (typeof PALETTES)[FichaMode] = PALETTES.oscura;

/** Nombre corto de cada familia, como los "acordes principales" de Fragrantica. */
const ACCORD: Record<FamilyKey, string> = {
  frescos: 'cítrico',
  aromaticos: 'aromático',
  dulces: 'dulce',
  amaderados: 'amaderado',
  especiados: 'especiado',
  ambarados: 'ambarado',
  oud: 'oud y cuero',
  florales: 'floral',
  frutales: 'afrutado',
  limpios: 'almizclado',
};

const GENDER: Record<string, string> = { masculino: 'PARA HOMBRE', hombre: 'PARA HOMBRE', femenino: 'PARA MUJER', mujer: 'PARA MUJER' };
const genderLine = (g: string | undefined) => GENDER[plain(g || '').trim()] ?? 'PARA HOMBRES Y MUJERES';

/** Fuente real que cargó la página (next/font le pone otro nombre); si no está, una de respaldo. */
function cssFont(name: string, fallback: string) {
  try {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  } catch {
    return fallback;
  }
}

/** Color dominante del frasco (los píxeles más saturados pesan más). */
function bottleTint(img: HTMLImageElement | null): [number, number, number] {
  if (!img) return [201, 164, 92];
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0, 24, 24);
    const d = x.getImageData(0, 0, 24, 24).data;
    let r = 0, g = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const mx = Math.max(d[i], d[i + 1], d[i + 2]);
      const mn = Math.min(d[i], d[i + 1], d[i + 2]);
      const k = (mx - mn) / 255 + 0.05;
      r += d[i] * k;
      g += d[i + 1] * k;
      b += d[i + 2] * k;
      w += k;
    }
    if (!w) return [201, 164, 92];
    const lift = (v: number) => Math.min(255, Math.round(v / w + 30));
    return [lift(r), lift(g), lift(b)];
  } catch {
    return [201, 164, 92];
  }
}

const luminance = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

/** Qué tanto va de día o de noche, leído de la ocasión y el clima que ya tiene el perfume. */
function dayShare(ocasion: string, clima: string) {
  const t = plain(`${ocasion} ${clima}`);
  let day = 1;
  let night = 1;
  for (const w of ['dia', 'diario', 'oficina', 'trabajo', 'playa', 'vacaciones', 'casual', 'gimnasio', 'verano', 'primavera']) if (t.includes(w)) day++;
  for (const w of ['noche', 'cita', 'evento', 'fiesta', 'gala', 'antro', 'invierno', 'otono']) if (t.includes(w)) night++;
  return Math.min(0.85, Math.max(0.15, day / (day + night)));
}

/** Qué tan bien va en cada estación (1 = ideal), leído del campo Clima. */
function seasonWeights(clima: string) {
  const t = plain(clima);
  const all = /todo el ano|todas/.test(t);
  return [
    { k: 'invierno', label: 'Invierno', icon: '❄️' },
    { k: 'primavera', label: 'Primavera', icon: '🌸' },
    { k: 'verano', label: 'Verano', icon: '☀️' },
    { k: 'otono', label: 'Otoño', icon: '🍂' },
  ].map((s) => ({ ...s, w: t.includes(s.k) ? 1 : all ? 0.8 : 0.28 }));
}

export async function renderFichaImage(f: Fragrance, config: StoreConfig, sizes: SizeConfig[], formatPrice: (n: number) => string, mode: FichaMode = 'oscura'): Promise<Blob> {
  INK = PALETTES[mode];
  const W = 1080;
  // Se dibuja en un lienzo alto y al final se recorta a lo que ocupó (mínimo 1080×1350, formato de Instagram)
  const H = 2600;
  const M = 60;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');

  const SERIF = cssFont('--font-serif', 'Georgia, serif');
  const SANS = cssFont('--font-noir', FONT);
  try {
    await Promise.all([document.fonts.load(`500 80px ${SERIF}`), document.fonts.load(`400 20px ${SANS}`), document.fonts.load(`500 20px ${SANS}`)]);
  } catch {
    /* sin fuentes web: se usan las de respaldo */
  }
  const sans = (w: number, px: number) => `${w} ${px}px ${SANS}`;
  const serif = (px: number) => `500 ${px}px ${SERIF}`;

  const prof = profileOf(f);
  const bottle = await loadImage(f.image);
  const [tr, tg, tb] = bottleTint(bottle);
  const tint = (a: number) => `rgba(${tr},${tg},${tb},${a})`;

  // Fondo negro con un halo del color del frasco
  ctx.fillStyle = INK.bg;
  ctx.fillRect(0, 0, W, H);
  const halo = ctx.createRadialGradient(260, 520, 10, 260, 520, 520);
  halo.addColorStop(0, tint(0.32));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Barra superior
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK.ivory;
  ctx.font = sans(500, 20);
  ctx.fillText((config.name || 'JS FRAGANCES').toUpperCase(), M, 72);
  ctx.textAlign = 'right';
  ctx.fillStyle = INK.muted;
  ctx.font = sans(400, 18);
  ctx.fillText('Ficha olfativa', W - M, 72);
  ctx.fillStyle = INK.line;
  ctx.fillRect(M, 92, W - 2 * M, 1);

  // Encabezado: CASA • PARA QUIÉN, nombre grande y concentración
  ctx.textAlign = 'center';
  ctx.fillStyle = INK.gold;
  ctx.font = sans(500, 21);
  ctx.fillText([f.brand?.trim().toUpperCase(), genderLine(f.gender)].filter(Boolean).join('  •  '), W / 2, 146);
  ctx.fillStyle = INK.ivory;
  let nameSize = 88;
  ctx.font = serif(nameSize);
  // Sin el tamaño que algunos traen en el nombre ("PISEGOKU -50 ml")
  const name = (f.name || 'Fragancia').replace(/\s*-?\s*\d+\s*ml$/i, '').trim();
  while (nameSize > 60 && ctx.measureText(name).width > W - 2 * M) ctx.font = serif((nameSize -= 2));
  const nameLines = ctx.measureText(name).width > W - 2 * M ? wrap(ctx, name, W - 2 * M).slice(0, 2) : [name];
  let y = 146 + nameSize + 6;
  nameLines.forEach((l, i) => {
    ctx.fillText(l, W / 2, y);
    if (i < nameLines.length - 1) y += nameSize * 0.98;
  });
  if (f.concentration) {
    y += 38;
    ctx.fillStyle = INK.muted;
    ctx.font = sans(400, 20);
    ctx.fillText(f.concentration, W / 2, y);
  }

  // Bloque principal: frasco a la izquierda, acordes a la derecha
  const top = y + 34;
  const boxW = 400;
  const boxH = 420;
  ctx.fillStyle = INK.panel;
  roundRect(ctx, M, top, boxW, boxH, 28);
  ctx.fill();
  if (bottle) {
    const r = Math.min((boxW - 60) / bottle.width, (boxH - 50) / bottle.height);
    const dw = bottle.width * r;
    const dh = bottle.height * r;
    ctx.save();
    ctx.shadowColor = INK.shadow;
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 16;
    ctx.drawImage(bottle, M + (boxW - dw) / 2, top + (boxH - dh) / 2, dw, dh);
    ctx.restore();
  }

  const rx = M + boxW + 44;
  const rw = W - M - rx;
  ctx.textAlign = 'left';
  ctx.fillStyle = INK.ivory;
  ctx.font = serif(30);
  ctx.fillText('Acordes principales', rx, top + 30);

  const scores = familyScores(f).slice(0, 5);
  const max = scores[0]?.n || 1;
  let by = top + 56;
  const barH = 42;
  if (!scores.length) {
    ctx.fillStyle = INK.muted;
    ctx.font = sans(400, 19);
    ctx.fillText('Acordes equilibrados de la casa', rx, by + 28);
  }
  scores.forEach((s, i) => {
    const fam = FAMILY_BY_KEY.get(s.key)!;
    const w = Math.max(rw * 0.38, rw * (s.n / max) * (1 - i * 0.07));
    const col = fam.colors[0];
    ctx.fillStyle = col;
    roundRect(ctx, rx, by, w, barH, 10);
    ctx.fill();
    ctx.fillStyle = luminance(col) > 0.6 ? '#1b1712' : '#ffffff';
    ctx.font = sans(500, 20);
    ctx.fillText(ACCORD[s.key], rx + 16, by + 28);
    by += barH + 10;
  });

  // Día / noche, debajo de los acordes
  const dn = dayShare(prof.ocasion, prof.clima);
  const dy = top + boxH - 50;
  ctx.fillStyle = INK.muted;
  ctx.font = sans(400, 18);
  ctx.fillText('☀️ Día', rx, dy);
  ctx.textAlign = 'right';
  ctx.fillText('Noche 🌙', rx + rw, dy);
  ctx.textAlign = 'left';
  ctx.save();
  roundRect(ctx, rx, dy + 14, rw, 16, 8);
  ctx.clip();
  ctx.fillStyle = '#e9c46a';
  ctx.fillRect(rx, dy + 14, rw * dn, 16);
  ctx.fillStyle = '#4a5a8c';
  ctx.fillRect(rx + rw * dn, dy + 14, rw * (1 - dn), 16);
  ctx.restore();

  // Fila de datos: calificación, longevidad, estela
  let sy = top + boxH + 26;
  const stats = [
    { icon: '★', v: `${prof.rating} / 5`, k: 'calificación', c: INK.gold },
    { icon: '⌛', v: prof.duracion, k: 'longevidad', c: INK.ivory },
    { icon: '〰', v: prof.estela, k: 'estela', c: INK.ivory },
  ];
  const sw = (W - 2 * M - 2 * 16) / 3;
  stats.forEach((st, i) => {
    const sx = M + i * (sw + 16);
    ctx.fillStyle = INK.panel;
    roundRect(ctx, sx, sy, sw, 92, 20);
    ctx.fill();
    ctx.fillStyle = st.c;
    ctx.font = sans(400, 30);
    ctx.fillText(st.icon, sx + 20, sy + 56);
    ctx.fillStyle = INK.ivory;
    ctx.fillText(fitFont(ctx, String(st.v || '—'), sw - 86, 500, 26, 16), sx + 66, sy + 46);
    ctx.fillStyle = INK.muted;
    ctx.font = sans(400, 16);
    ctx.fillText(st.k, sx + 66, sy + 72);
  });

  // Estaciones
  sy += 92 + 22;
  const seasons = seasonWeights(prof.clima);
  const cw = (W - 2 * M - 3 * 16) / 4;
  seasons.forEach((s, i) => {
    const sx = M + i * (cw + 16);
    ctx.fillStyle = s.w >= 0.8 ? INK.ivory : INK.muted;
    ctx.font = sans(400, 18);
    ctx.fillText(`${s.icon} ${s.label}`, sx, sy + 20);
    ctx.fillStyle = INK.line;
    roundRect(ctx, sx, sy + 32, cw, 10, 5);
    ctx.fill();
    ctx.fillStyle = s.w >= 0.8 ? INK.gold : INK.goldSoft;
    roundRect(ctx, sx, sy + 32, Math.max(14, cw * s.w), 10, 5);
    ctx.fill();
  });
  sy += 64;

  // Inspirado en (si aplica)
  const insp = f.inspiration?.name ? f.inspiration : undefined;
  if (insp) {
    const sim = similarityOf(insp.similarity);
    const refs = inspirationRefs(insp).slice(0, 3);
    const thumbs = await Promise.all(refs.map((r) => loadImage(r.image)));
    // Foto del perfume original grande, para que se reconozca de un vistazo
    const BOX = 130;
    const ROW = BOX + 20;
    ctx.fillStyle = INK.panel;
    roundRect(ctx, M, sy, W - 2 * M, ROW, 22);
    ctx.fill();
    let tx = M + 10;
    const box = refs.length > 1 ? 100 : BOX;
    thumbs.forEach((img) => {
      ctx.fillStyle = INK.chip;
      roundRect(ctx, tx, sy + (ROW - box) / 2, box, box, 18);
      ctx.fill();
      if (img) {
        const r = Math.min((box - 14) / img.width, (box - 14) / img.height);
        ctx.drawImage(img, tx + (box - img.width * r) / 2, sy + (ROW - box) / 2 + (box - img.height * r) / 2, img.width * r, img.height * r);
      }
      tx += box + 10;
    });
    const midY = sy + ROW / 2;
    ctx.fillStyle = INK.gold;
    ctx.font = sans(500, 19);
    const lead = refs.length > 1 ? 'Híbrido inspirado en' : 'Inspirado en';
    ctx.fillText(lead, tx + 10, midY - 22);
    ctx.fillStyle = INK.ivory;
    const t = refs.length > 1 ? inspirationTitle(insp) : [insp.brand, insp.name].filter(Boolean).join(' · ');
    ctx.font = sans(500, 30);
    ctx.fillText(fitWidth(ctx, t, W - M - tx - 30), tx + 10, midY + 12);
    ctx.fillStyle = INK.muted;
    ctx.font = sans(400, 17);
    ctx.fillText(`Parecido: ${sim.label}`, tx + 10, midY + 42);
    sy += ROW + 22;
  }

  // Notas: todas, en círculos, por pisos
  const pyramid = pyramidFor(f) ?? { top: [], mid: [], base: [] };
  const levels = [
    { label: 'Salida', sub: 'al aplicar', notes: pyramid.top },
    { label: 'Corazón', sub: 'a la hora', notes: pyramid.mid },
    { label: 'Fondo', sub: 'lo que queda', notes: pyramid.base },
  ].filter((l) => l.notes.length);
  ctx.fillStyle = INK.ivory;
  ctx.font = serif(30);
  ctx.fillText('Notas', M, sy + 26);
  sy += 44;
  const labW = 150;
  const areaW = W - 2 * M - labW;
  const gap = 14;
  const total = levels.reduce((n, l) => n + l.notes.length, 0);
  const d = total <= 12 ? 86 : total <= 24 ? 70 : 58;
  const per = Math.max(1, Math.floor((areaW + gap) / (d + gap)));
  const imgs = await Promise.all(levels.flatMap((l) => l.notes.map((n) => loadImage(n.img || guessImage(n.t)))));
  let k = 0;
  for (const lvl of levels) {
    ctx.textAlign = 'left';
    ctx.fillStyle = INK.ivory;
    ctx.font = serif(24);
    ctx.fillText(lvl.label, M, sy + d / 2 + 2);
    ctx.fillStyle = INK.muted;
    ctx.font = sans(400, 15);
    ctx.fillText(lvl.sub, M, sy + d / 2 + 24);
    lvl.notes.forEach((note, i) => {
      const col = i % per;
      const row = Math.floor(i / per);
      const cx = M + labW + col * (d + gap);
      const cy = sy + row * (d + 30);
      const img = imgs[k++];
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx + d / 2, cy + d / 2, d / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = INK.chip;
      ctx.fill();
      ctx.clip();
      if (img) {
        const sc = Math.max(d / img.width, d / img.height);
        ctx.drawImage(img, cx + (d - img.width * sc) / 2, cy + (d - img.height * sc) / 2, img.width * sc, img.height * sc);
      } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = INK.emoji;
        ctx.font = `${Math.round(d * 0.45)}px sans-serif`;
        ctx.fillText(note.e || '•', cx + d / 2, cy + d * 0.64);
      }
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = INK.ivory;
      ctx.font = sans(400, Math.max(12, Math.min(16, Math.round(d * 0.17))));
      ctx.fillText(fitWidth(ctx, note.t, d + gap - 4), cx + d / 2, cy + d + 20);
    });
    sy += Math.ceil(lvl.notes.length / per) * (d + 30) + 12;
  }
  if (!levels.length) {
    ctx.fillStyle = INK.muted;
    ctx.font = sans(400, 19);
    ctx.fillText('Acordes equilibrados de la casa', M, sy + 20);
    sy += 40;
  }
  const footY = Math.max(sy + 16, 1350 - 112);

  // Pie con precios y contacto
  ctx.fillStyle = INK.line;
  ctx.fillRect(M, footY, W - 2 * M, 1);
  const priceList = sellableKeys(sizes)
    .map((key) => {
      const p = f.prices?.[key];
      if (p && 'mode' in p && p.mode === 'oculto') return null;
      return p && Number(p.price) > 0 ? `${sizeLabel(sizes, key)} ${formatPrice(Number(p.price))}` : null;
    })
    .filter(Boolean)
    .slice(0, 4)
    .join('    ');
  ctx.textAlign = 'center';
  ctx.fillStyle = INK.gold;
  ctx.font = sans(500, 22);
  ctx.fillText(f.comingSoon ? 'Próximamente en catálogo' : priceList || 'Consulta precios por WhatsApp', W / 2, footY + 44);
  ctx.fillStyle = INK.muted;
  ctx.font = sans(400, 17);
  const contact = [config.whatsapp && `WhatsApp ${config.whatsapp}`, config.instagram && `IG ${config.instagram}`].filter(Boolean).join('    ');
  ctx.fillText(contact, W / 2, footY + 76);

  const out = document.createElement('canvas');
  out.width = W;
  out.height = footY + 112;
  out.getContext('2d')!.drawImage(cv, 0, 0);
  const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'));
  if (!blob) throw new Error('No se pudo exportar la imagen');
  return blob;
}

/** Comparte la ficha en móvil o la descarga en escritorio. */
export async function shareOrDownloadFicha(blob: Blob, f: Fragrance, mode: FichaMode = 'oscura'): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const fileName = `Ficha-${fragranceSlug(f) || 'perfume'}-${mode}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      await navigator.share({ files: [file], title: `${f.brand} - ${f.name}` });
      return 'shared';
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = fileName;
  a.href = url;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 1500);
  return 'downloaded';
}
