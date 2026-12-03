// deno-lint-ignore-file no-explicit-any
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { corsHeaders, env, isAdminCall, isServiceCall, json } from '../_shared/http.ts';
import { fulfillOrder } from '../_shared/fulfill.ts';

/**
 * « Synchroniser » (bouton de l'admin, ou tâche planifiée) :
 *  1. Vérifie auprès de Stripe les commandes encore « en attente » des 3 derniers
 *     jours : si elles ont été payées, elles sont traitées (stock + emails).
 *  2. Renvoie les emails des commandes PAYÉES dont l'envoi avait échoué.
 *
 * Correctif : l'ancienne version envoyait « Merci pour votre commande » à des
 * clients qui n'avaient PAS payé (paniers abandonnés). Ce n'est plus possible.
 *
 * Réservé aux administrateurs connectés (ou à un appel serveur).
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { url, serviceKey, admin } = env();
    if (!isServiceCall(req, serviceKey) && !(await isAdminCall(req, url, admin))) return json({ error: 'Unauthorized' }, 401);

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    const stripe = stripeKey ? new Stripe(stripeKey, { apiVersion: '2024-06-20' }) : null;

    let recovered = 0;
    let emailsSent = 0;
    const errors: string[] = [];

    // 1) Paiements potentiellement non confirmés
    if (stripe) {
      const since = new Date(Date.now() - 3 * 86400000).toISOString();
      const { data: pending } = await admin
        .from('orders')
        .select('session_id')
        .eq('status', 'pending')
        .gte('created_at', since)
        .limit(100);
      for (const o of pending ?? []) {
        if (!o.session_id?.startsWith('cs_')) continue;
        try {
          const s = await stripe.checkout.sessions.retrieve(o.session_id);
          if (s.payment_status === 'paid') {
            await fulfillOrder(admin, o.session_id, url, serviceKey);
            recovered++;
          }
        } catch (e: any) {
          errors.push(`${o.session_id}: ${e.message}`);
        }
      }
    }

    // 2) Commandes payées sans email
    const { data: unsent } = await admin
      .from('orders')
      .select('session_id')
      .eq('email_sent', false)
      .in('status', ['paid', 'preparing', 'ready', 'shipped', 'delivered'])
      .limit(50);
    for (const o of unsent ?? []) {
      try {
        const { log } = await fulfillOrder(admin, o.session_id, url, serviceKey);
        if (log.includes('emails envoyés')) emailsSent++;
      } catch (e: any) {
        errors.push(`${o.session_id}: ${e.message}`);
      }
    }

    return json({ success: true, recovered, emailsSent, errors });
  } catch (err: any) {
    console.error('sync error:', err);
    return json({ success: false, error: err?.message }, 500);
  }
});
