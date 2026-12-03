// deno-lint-ignore-file no-explicit-any
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

export function env() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) throw new Error('Supabase not configured');
  return { url, serviceKey, admin: createClient(url, serviceKey) };
}

/** Vrai si l'appel vient du serveur lui-même (clé service_role). */
export function isServiceCall(req: Request, serviceKey: string) {
  return req.headers.get('Authorization') === `Bearer ${serviceKey}`;
}

/** Vrai si l'appel vient d'un administrateur connecté (table `admins`). */
export async function isAdminCall(req: Request, url: string, admin: any): Promise<boolean> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  if (!token) return false;
  const { data } = await admin.auth.getUser(token);
  const email = data?.user?.email?.toLowerCase();
  if (!email) return false;
  const { data: row } = await admin.from('admins').select('email').eq('email', email).maybeSingle();
  return Boolean(row);
}
