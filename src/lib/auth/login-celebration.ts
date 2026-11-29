import 'server-only';

import { cookies } from 'next/headers';
import type { User } from '@supabase/supabase-js';

/**
 * Aviso de "acabas de entrar" para la animación de verificación: una cookie que dura 2 minutos
 * con el nombre y el correo enmascarado. La tienda la lee una vez, muestra la animación y la borra.
 * No es de sesión ni de seguridad: solo decide si se muestra la animación.
 */
export const LOGIN_COOKIE = 'jf26_login';

const mask = (email: string) => {
  const [u, d] = email.split('@');
  if (!d) return '';
  return `${u.slice(0, 2)}${'•'.repeat(Math.max(1, Math.min(4, u.length - 2)))}@${d}`;
};

/** Cómo entró: p = contraseña, g = Google, l = enlace por correo */
export type LoginMethod = 'p' | 'g' | 'l';

/**
 * `profileName`: el nombre guardado en su perfil (tiene prioridad). Si no hay nombre,
 * la bienvenida dice solo "¡Hola de nuevo!" (no se usa el correo como nombre).
 */
export function loginCelebrationValue(user: Pick<User, 'email' | 'user_metadata'> | null | undefined, method: LoginMethod = 'p', profileName?: string | null): string {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const full = String(profileName || meta.name || meta.full_name || '').trim();
  const first = full.split(/\s+/)[0] ?? '';
  const name = (first ? first.charAt(0).toUpperCase() + first.slice(1) : '').slice(0, 24);
  return JSON.stringify({ n: name, e: mask(user?.email ?? ''), m: method });
}

export async function markJustLoggedIn(user: Pick<User, 'email' | 'user_metadata'> | null | undefined, method: LoginMethod = 'p', profileName?: string | null) {
  const jar = await cookies();
  jar.set(LOGIN_COOKIE, loginCelebrationValue(user, method, profileName), { path: '/', maxAge: 120, sameSite: 'lax' });
}
