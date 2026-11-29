'use client';

import { Check } from 'lucide-react';
import styles from './TruckButton.module.css';

export type TruckState = 'idle' | 'loading' | 'go' | 'done';

/**
 * Botón "Confirmar pedido" con camioncito: al tocarlo aparece una caja, llega el camión
 * en reversa y la carga; espera mientras se registra el pedido y, al confirmarse, se va
 * con las luces encendidas y el botón queda en "Pedido registrado ✓".
 * Con "reducir movimiento" solo cambia el texto.
 */
export function TruckButton({ state, disabled, label = 'Confirmar pedido' }: { state: TruckState; disabled?: boolean; label?: string }) {
  const busy = state !== 'idle';
  return (
    <button type="submit" disabled={disabled || busy} className={styles.button} data-state={state} aria-live="polite">
      <span className={styles.label}>{label}</span>
      <span className={styles.done}>
        <Check className="size-4" aria-hidden="true" /> Pedido registrado
      </span>
      <span className="sr-only">{state === 'loading' || state === 'go' ? 'Registrando tu pedido…' : ''}</span>

      <span className={styles.road} aria-hidden="true" />
      <span className={styles.box} aria-hidden="true" />
      <span className={styles.truck} aria-hidden="true">
        <span className={styles.lights} />
        <svg viewBox="0 0 64 30" width="64" height="30">
          {/* caja de carga */}
          <rect x="1" y="2" width="40" height="21" rx="3" fill="#fff" />
          <path d="M3 4.5h2M3 20.5h2" stroke="#d9d4ce" strokeWidth="1.2" />
          {/* cabina */}
          <path d="M42 8h10.5c1.2 0 2.2.6 2.8 1.6l4.2 6.8c.3.5.5 1.1.5 1.7V23H42z" className={styles.cab} />
          <path d="M45 10.5h6.6l3.4 5.6H45z" fill="#cfe3ff" opacity=".9" />
          {/* llantas */}
          <circle cx="12" cy="25" r="4" fill="#111" />
          <circle cx="12" cy="25" r="1.6" fill="#888" />
          <circle cx="50" cy="25" r="4" fill="#111" />
          <circle cx="50" cy="25" r="1.6" fill="#888" />
        </svg>
      </span>
    </button>
  );
}

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ¿La persona pidió reducir movimiento? (entonces la animación se salta) */
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
