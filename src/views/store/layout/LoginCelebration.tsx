'use client';

import { useEffect, useState } from 'react';
import { Check, Heart, Mail, Package } from 'lucide-react';
import styles from './LoginCelebration.module.css';

const COOKIE = 'jf26_login';

function readAndClear(): { n: string; e: string } | null {
  try {
    const raw = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    if (!raw) return null;
    document.cookie = `${COOKIE}=; path=/; max-age=0; samesite=lax`;
    const v = JSON.parse(decodeURIComponent(raw.slice(COOKIE.length + 1)));
    return { n: String(v.n ?? ''), e: String(v.e ?? '') };
  } catch {
    return null;
  }
}

/** Fases: 0 cuadros llenándose · 1 se acomodan y se unen · 2 palomita · 3 bienvenida */
type Phase = 0 | 1 | 2 | 3;

/**
 * Al iniciar sesión (contraseña, Google o enlace): tarjeta de vidrio que "verifica" —
 * cuatro cuadros se llenan, se acomodan en cuadro, se unen con líneas, se vuelven una
 * palomita verde— y da la bienvenida con su nombre. Se ve una vez por inicio de sesión.
 */
export function LoginCelebration() {
  const [who, setWho] = useState<{ n: string; e: string } | null>(null);
  const [phase, setPhase] = useState<Phase>(0);

  useEffect(() => {
    const v = readAndClear();
    if (!v) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el aviso vive en una cookie del navegador
    setWho(v);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase(3);
      return;
    }
    const t = [setTimeout(() => setPhase(1), 1100), setTimeout(() => setPhase(2), 1900), setTimeout(() => setPhase(3), 2600)];
    return () => t.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (phase !== 3) return;
    const t = setTimeout(() => setWho(null), 9000);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setWho(null);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [phase]);

  if (!who) return null;
  const close = () => setWho(null);

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Sesión iniciada" onClick={phase === 3 ? close : undefined}>
      <div className={styles.card} data-phase={phase} onClick={(e) => e.stopPropagation()}>
        {/* Verificando */}
        <div className={styles.verify} aria-hidden={phase === 3}>
          <span className={styles.lock}>
            <Mail className="size-5" />
          </span>
          <p className={styles.title}>{phase < 2 ? 'Verificando tu acceso…' : '¡Listo!'}</p>
          <p className={styles.sub}>{who.e || 'Tu cuenta'}</p>

          <div className={styles.tiles}>
            <svg className={styles.lines} viewBox="0 0 100 100" aria-hidden="true">
              <path d="M25 25 L75 75 M75 25 L25 75" />
            </svg>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={styles.tile} style={{ ['--i' as string]: i }}>
                <i />
              </span>
            ))}
            <span className={styles.check}>
              <Check className="size-8" strokeWidth={3} />
            </span>
          </div>
        </div>

        {/* Bienvenida */}
        <div className={styles.welcome} aria-hidden={phase !== 3}>
          <span className={styles.badge}>
            <Check className="size-6" strokeWidth={3} />
          </span>
          <p className={styles.title}>¡Hola de nuevo{who.n ? `, ${who.n}` : ''}!</p>
          <p className={styles.sub}>Ya entraste a tu cuenta. Bienvenido de vuelta.</p>
          <ul className={styles.rows}>
            <li>
              <Mail className="size-4" />
              <span>
                <b>Sesión iniciada</b>
                <small>{who.e}</small>
              </span>
              <Check className={styles.ok} />
            </li>
            <li>
              <Package className="size-4" />
              <span>
                <b>Tus pedidos y favoritos</b>
                <small>Rastreo, reseñas y tu dirección guardada</small>
              </span>
              <Check className={styles.ok} />
            </li>
          </ul>
          <button type="button" onClick={close} className={styles.cta}>
            Continuar →
          </button>
          <p className={styles.hint}>
            <Heart className="inline size-3" /> Gracias por comprar en JS Fragances
          </p>
        </div>
      </div>
    </div>
  );
}
