// deno-lint-ignore-file no-explicit-any
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { corsHeaders, env, json } from '../_shared/http.ts';
import { fulfillOrder } from '../_shared/fulfill.ts';

/**
 * Appelée par la page de confirmation après le paiement.
 * Vérifie le statut auprès de Stripe (jamais de confiance au navigateur),
 * puis traite la commande de façon idempotente (le webhook fait la même chose
 * si le client ferme la page avant).
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { url, serviceKey, admin } = env();
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeKey) throw new Error('STRIPE_SECRET_KEY not configured');
    const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' });

    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== 'string' || !sessionId.startsWith('cs_')) throw new Error('sessionId invalide');

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') return json({ status: session.payment_status });

    const { order } = await fulfillOrder(admin, sessionId, url, serviceKey);
    const od = order.order_data ?? {};

    // On ne renvoie que ce dont la page de remerciement a besoin
    return json({
      status: 'paid',
      orderData: {
        orderNumber: od.orderNumber,
        cartItems: od.cartItems,
        total: od.total,
        deliveryInfo: {
          firstName: od.deliveryInfo?.firstName,
          deliveryDate: od.deliveryInfo?.deliveryDate,
          deliveryTime: od.deliveryInfo?.deliveryTime,
        },
      },
    });
  } catch (error: any) {
    console.error('get-stripe-session error:', error);
    return json({ error: error?.message ?? 'Erreur' }, 400);
  }
});
