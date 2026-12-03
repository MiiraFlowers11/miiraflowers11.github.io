// deno-lint-ignore-file no-explicit-any
import { corsHeaders, env, isAdminCall, isServiceCall, json } from '../_shared/http.ts';

/** Marque une commande comme « email envoyé ». Réservé au serveur / admin. */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { url, serviceKey, admin } = env();
    if (!isServiceCall(req, serviceKey) && !(await isAdminCall(req, url, admin))) return json({ error: 'Unauthorized' }, 401);
    const { sessionId } = await req.json();
    if (!sessionId) throw new Error('sessionId is required');
    const { error } = await admin.from('orders').update({ email_sent: true }).eq('session_id', sessionId);
    if (error) throw new Error(`DB error: ${error.message}`);
    return json({ success: true });
  } catch (error: any) {
    return json({ success: false, error: error?.message }, 400);
  }
});
