// deno-lint-ignore-file no-explicit-any
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { env } from '../_shared/http.ts';
import { fulfillOrder } from '../_shared/fulfill.ts';

/**
 * Webhook Stripe — garantit que CHAQUE paiement est traité (stock + emails),
 * même si le client ferme son navigateur avant la page de confirmation.
 *
 * À configurer dans Stripe > Développeurs > Webhooks :
 *   URL : https://<projet>.supabase.co/functions/v1/stripe-webhook
 *   Événements : checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.expired
 * puis :  supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
 * Déployer avec --no-verify-jwt (Stripe n'envoie pas de jeton Supabase).
 */
const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (req) => {
  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!stripeKey || !webhookSecret) return new Response('Not configured', { status: 500 });

  const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' });
  const signature = req.headers.get('stripe-signature');
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature!, webhookSecret, undefined, cryptoProvider);
  } catch (err: any) {
    console.error('Signature invalide:', err?.message);
    return new Response('Invalid signature', { status: 400 });
  }

  try {
    const { url, serviceKey, admin } = env();
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.payment_status === 'paid') {
        const { log } = await fulfillOrder(admin, session.id, url, serviceKey);
        console.log(`[webhook] ${session.id}:`, log.join(', '));
      }
    } else if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      // Le panier reste visible dans « Paniers abandonnés » de l'admin
      await admin.from('orders').update({ status: 'pending' }).eq('session_id', session.id).eq('status', 'pending');
    }
    return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
  } catch (err: any) {
    console.error('[webhook] erreur:', err);
    // 500 → Stripe réessaiera automatiquement
    return new Response('Error', { status: 500 });
  }
});
