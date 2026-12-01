'use client';

import { useEffect, useRef } from 'react';

/**
 * Número que cuenta desde 0 al aparecer en pantalla (inspirado en CountUp de React Bits).
 * Solo se anima en el diseño "Noir" y si no se pidió reducir movimiento; si no, muestra el número tal cual.
 */
export function CountUp({ value, decimals = 0, prefix = '', suffix = '' }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = `${prefix}${value.toFixed(decimals)}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.getAttribute('data-design') !== 'noir') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / 1400);
        const eased = 1 - (1 - k) ** 3;
        el.textContent = `${prefix}${(value * eased).toFixed(decimals)}${suffix}`;
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, decimals, prefix, suffix]);

  return <span ref={ref}>{text}</span>;
}
