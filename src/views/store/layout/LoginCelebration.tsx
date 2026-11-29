'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Heart, KeyRound, Mail, Package } from 'lucide-react';
import styles from './LoginCelebration.module.css';

const COOKIE = 'jf26_login';

function readAndClear(): { n: string; e: string; m: string } | null {
  try {
    const raw = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    if (!raw) return null;
    document.cookie = `${COOKIE}=; path=/; max-age=0; samesite=lax`;
    const v = JSON.parse(decodeURIComponent(raw.slice(COOKIE.length + 1)));
    return { n: String(v.n ?? ''), e: String(v.e ?? ''), m: String(v.m ?? 'p') };
  } catch {
    return null;
  }
}

/** Fases: 0 se escribe la contraseña · 1 los puntos se juntan y el candado se abre · 2 palomita · 3 bienvenida */
type Phase = 0 | 1 | 2 | 3;

/**
 * Al iniciar sesión (contraseña, Google o enlace): tarjeta de vidrio que "verifica" —
 * cuatro cuadros se llenan, se acomodan en cuadro, se unen con líneas, se vuelven una
 * palomita verde— y da la bienvenida con su nombre. Se ve una vez por inicio de sesión.
 */
export function LoginCelebration() {
  const [who, setWho] = useState<{ n: string; e: string; m: string } | null>(null);
  const [phase, setPhase] = useState<Phase>(0);
  // Al entrar, la tienda no se recarga: cambia de página. Por eso se revisa el aviso en cada cambio de página.
  const pathname = usePathname();

  useEffect(() => {
    const v = readAndClear();
    if (!v) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el aviso vive en una cookie del navegador
    setPhase(0);
    setWho(v);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase(3);
      return;
    }
    const t = [setTimeout(() => setPhase(1), 1100), setTimeout(() => setPhase(2), 1900), setTimeout(() => setPhase(3), 2600)];
    return () => t.forEach(clearTimeout);
  }, [pathname]);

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
            <KeyRound className="size-5" />
          </span>
          <p className={styles.title}>{phase >= 2 ? '¡Acceso concedido!' : who.m === 'g' ? 'Conectando con Google…' : who.m === 'l' ? 'Abriendo tu enlace…' : 'Verificando tu contraseña…'}</p>
          <p className={styles.sub}>{who.e || 'Tu cuenta'}</p>

          {/* Campo de contraseña: los puntos se escriben, se juntan al centro y aparece el candado que se abre */}
          <div className={styles.stage}>
            <span className={styles.field}>
              {Array.from({ length: 8 }, (_, i) => (
                <i key={i} className={styles.dot} style={{ ['--i' as string]: i }} />
              ))}
              <svg className={styles.padlock} viewBox="0 0 24 24" aria-hidden="true">
                <path className={styles.shackle} d="M8 11V8a4 4 0 0 1 8 0v3" />
                <rect x="5" y="11" width="14" height="10" rx="2.5" />
                <circle cx="12" cy="16" r="1.4" className={styles.keyhole} />
              </svg>
            </span>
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
