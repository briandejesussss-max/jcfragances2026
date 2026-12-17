'use client';

import { useEffect, useState } from 'react';

const GOLD = '#c9a45c';
const cache = new Map<string, string>();

/** Lleva un color a uno luminoso y no chillón (para brillos sobre negro). */
function lift(r: number, g: number, b: number) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const d = max - min;
  let h = 0;
  if (d) {
    const [R, G, B] = [r / 255, g / 255, b / 255];
    h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = Math.min(max ? d / max : 0, 0.75);
  const v = Math.max(max, 0.78);
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [a, bb, cc] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const hex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${hex(a)}${hex(bb)}${hex(cc)}`;
}

/** Color dominante de la foto del frasco (los píxeles con color, sin el fondo transparente). */
function sample(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = c.height = 24;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve(GOLD);
        ctx.drawImage(img, 0, 0, 24, 24);
        const d = ctx.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, w = 0;
        for (let k = 0; k < d.length; k += 4) {
          if (d[k + 3] < 200) continue;
          const mx = Math.max(d[k], d[k + 1], d[k + 2]);
          const sat = mx ? (mx - Math.min(d[k], d[k + 1], d[k + 2])) / mx : 0;
          const wt = 0.15 + sat * sat * 4; // los píxeles con color pesan más que el vidrio gris
          r += d[k] * wt;
          g += d[k + 1] * wt;
          b += d[k + 2] * wt;
          w += wt;
        }
        resolve(w ? lift(r / w, g / w, b / w) : GOLD);
      } catch {
        resolve(GOLD);
      }
    };
    img.onerror = () => resolve(GOLD);
    img.src = src;
  });
}

/** Color del perfume para su halo y sus frasquitos (dorado mientras se calcula o si falla). */
export function useTint(src: string | undefined) {
  const [tint, setTint] = useState(() => (src && cache.get(src)) || GOLD);
  useEffect(() => {
    if (!src) return;
    const hit = cache.get(src);
    if (hit) {
      setTint(hit); // eslint-disable-line react-hooks/set-state-in-effect -- color ya calculado
      return;
    }
    let live = true;
    sample(src).then((c) => {
      cache.set(src, c);
      if (live) setTint(c);
    });
    return () => {
      live = false;
    };
  }, [src]);
  return tint;
}
