import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

/**
 * Authentification admin via Supabase Auth (email + mot de passe).
 * Plus aucun identifiant n'est stocké dans le code du site.
 *
 * La vraie protection est côté base de données (RLS) : seules les adresses
 * présentes dans la table `admins` peuvent lire les commandes ou modifier
 * le stock — voir supabase/migrations.
 *
 * En développement local uniquement, un « mode démo » permet d'explorer
 * l'admin avec des données fictives (retiré automatiquement du build de prod).
 */

const DEMO_KEY = 'mira_admin_demo';

export const DEMO_AVAILABLE = import.meta.env.DEV || import.meta.env.VITE_PREVIEW === '1';

export function isDemoMode(): boolean {
  if (!DEMO_AVAILABLE) return false;
  try {
    return sessionStorage.getItem(DEMO_KEY) === '1';
  } catch {
    return false;
  }
}

export function enterDemoMode() {
  if (!DEMO_AVAILABLE) return;
  sessionStorage.setItem(DEMO_KEY, '1');
}

export async function signInAdmin(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOutAdmin() {
  try {
    sessionStorage.removeItem(DEMO_KEY);
  } catch {
    /* ignore */
  }
  // Nettoie l'ancienne session localStorage (ancienne version du site)
  try {
    localStorage.removeItem('mira_admin_session');
  } catch {
    /* ignore */
  }
  await supabase.auth.signOut();
}

/** Vérifie côté base que l'utilisateur est bien dans la table `admins`. */
export async function checkIsAdmin(): Promise<'yes' | 'no' | 'unknown'> {
  try {
    const { data, error } = await supabase.rpc('is_admin');
    if (error) return 'unknown';
    return data ? 'yes' : 'no';
  } catch {
    return 'unknown';
  }
}

export type AdminSession =
  | { status: 'loading' }
  | { status: 'anon' }
  | { status: 'demo' }
  | { status: 'authed'; user: User; adminCheck: 'yes' | 'unknown' }
  | { status: 'forbidden'; user: User };

export function useAdminSession(): AdminSession {
  const [session, setSession] = useState<AdminSession>(() => (isDemoMode() ? { status: 'demo' } : { status: 'loading' }));

  useEffect(() => {
    if (isDemoMode()) return;
    let cancelled = false;

    const resolve = async (user: User | null) => {
      if (cancelled) return;
      if (!user) {
        setSession({ status: 'anon' });
        return;
      }
      const check = await checkIsAdmin();
      if (cancelled) return;
      if (check === 'no') setSession({ status: 'forbidden', user });
      else setSession({ status: 'authed', user, adminCheck: check });
    };

    supabase.auth.getSession().then(({ data }) => resolve(data.session?.user ?? null)).catch(() => resolve(null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      resolve(s?.user ?? null);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  return session;
}
