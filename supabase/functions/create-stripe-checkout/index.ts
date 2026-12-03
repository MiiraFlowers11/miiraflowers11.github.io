// deno-lint-ignore-file no-explicit-any
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { corsHeaders, env, json } from '../_shared/http.ts';
import { SUPPLEMENT_NAMES, computeTotals, loadSettings, sanitizeItem, validatePromo } from '../_shared/catalog.ts';

/**
 * Crée la session de paiement Stripe.
 *
 * 🔒 Tous les montants (bouquets, extras, livraison, express, remise) sont
 * RECALCULÉS ici à partir des tarifs en base. Les montants envoyés par le
 * navigateur sont ignorés : impossible de payer moins cher en modifiant la page.
 *
 * Actions :
 *  - { action: 'validate-promo', promoCode, subtotal } → vérifie un code promo
 *  - (défaut) → crée la session Stripe et enregistre la commande « pending »
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { admin: supabase } = env();
    const body = await req.json();
    const settings = await loadSettings(supabase);

    if (body?.action === 'validate-promo') {
      const { promo, error } = await validatePromo(supabase, body.promoCode, Number(body.subtotal) || 0);
      return json(promo ? { promo } : { promo: null, error: error ?? 'Code invalide' });
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeKey) throw new Error('STRIPE_SECRET_KEY not configured');
    const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' });

    if (!settings.shopOpen) return json({ error: settings.closedMessage || 'Boutique fermée' }, 400);

    const { cartItems, deliveryInfo, deliveryMethod, expressDelivery, promoCode, orderNumber, successUrl, cancelUrl } = body ?? {};

    if (!Array.isArray(cartItems) || cartItems.length === 0 || cartItems.length > 20) throw new Error('Panier invalide');
    if (!orderNumber || typeof orderNumber !== 'string' || orderNumber.length > 40) throw new Error('Numéro de commande invalide');
    const email = String(deliveryInfo?.email ?? '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Email invalide');

    // N'autorise les redirections que vers le site d'origine
    const origin = req.headers.get('origin') ?? '';
    const safeUrl = (u: unknown, fallback: string) => {
      try {
        const parsed = new URL(String(u));
        if (origin && parsed.origin !== origin) return fallback;
        return parsed.toString();
      } catch {
        return fallback;
      }
    };
    const success = safeUrl(successUrl, `${origin}/commande/confirmation`);
    const cancel = safeUrl(cancelUrl, `${origin}/commande`);

    const items = cartItems.map((it: any) => sanitizeItem(it, settings));
    const subtotalPreview = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const { promo } = await validatePromo(supabase, promoCode, subtotalPreview);
    const totals = computeTotals(items, settings, String(deliveryMethod), Boolean(expressDelivery), promo);

    // ---- Lignes Stripe ----
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((it) => ({
      price_data: {
        currency: 'eur',
        product_data: {
          name: it.bouquetSize === 1 ? '1 rose éternelle' : `Bouquet de ${it.bouquetSize} roses éternelles`,
          description: it.selectedSupplements.length
            ? `Extras : ${it.selectedSupplements.map((s) => SUPPLEMENT_NAMES[s] ?? s).join(', ')}`.slice(0, 450)
            : 'Bouquet personnalisé fait main',
        },
        unit_amount: Math.round(it.unitPrice * 100),
      },
      quantity: it.quantity,
    }));
    if (totals.deliveryFees > 0) {
      lineItems.push({
        price_data: {
          currency: 'eur',
          product_data: { name: `Livraison ${totals.methodLabel}`, description: `${String(deliveryInfo?.deliveryDate ?? 'Livraison estimée sous ~2 semaines').slice(0, 120)}` },
          unit_amount: Math.round(totals.deliveryFees * 100),
        },
        quantity: 1,
      });
    }
    if (totals.expressFee > 0) {
      lineItems.push({
        price_data: { currency: 'eur', product_data: { name: 'Confection express', description: 'Votre bouquet passe en priorité' }, unit_amount: Math.round(totals.expressFee * 100) },
        quantity: 1,
      });
    }

    // Remise : appliquée uniquement sur les articles (coupon montant fixe calculé ici)
    let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;
    if (promo && totals.discountAmount > 0) {
      const coupon = await stripe.coupons.create({
        amount_off: Math.round(totals.discountAmount * 100),
        currency: 'eur',
        duration: 'once',
        name: promo.code,
        max_redemptions: 1,
      });
      discounts = [{ coupon: coupon.id }];
    }

    const di = {
      firstName: String(deliveryInfo?.firstName ?? '').slice(0, 80),
      lastName: String(deliveryInfo?.lastName ?? '').slice(0, 80),
      email,
      phone: String(deliveryInfo?.phone ?? '').slice(0, 30),
      address: String(deliveryInfo?.address ?? '').slice(0, 200),
      postalCode: String(deliveryInfo?.postalCode ?? '').slice(0, 10),
      city: String(deliveryInfo?.city ?? '').slice(0, 80),
      relayPoint: String(deliveryInfo?.relayPoint ?? '').slice(0, 200),
      deliveryDate: String(deliveryInfo?.deliveryDate ?? '').slice(0, 80),
      deliveryDateISO: /^\d{4}-\d{2}-\d{2}$/.test(deliveryInfo?.deliveryDateISO) ? deliveryInfo.deliveryDateISO : null,
      deliveryTime: String(deliveryInfo?.deliveryTime ?? '').slice(0, 60),
      occasion: String(deliveryInfo?.occasion ?? '').slice(0, 120),
      instructions: String(deliveryInfo?.instructions ?? '').slice(0, 300),
      giftMessage: String(deliveryInfo?.giftMessage ?? '').slice(0, 200),
      recipientName: String(deliveryInfo?.recipientName ?? '').slice(0, 80),
    };

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      discounts,
      success_url: `${success}${success.includes('?') ? '&' : '?'}session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancel,
      customer_email: email,
      locale: 'fr',
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1h
      metadata: { orderNumber, customerName: `${di.firstName} ${di.lastName}`.slice(0, 200), deliveryDate: di.deliveryDate },
      payment_intent_data: {
        description: `Commande Mira Flowers ${orderNumber}`,
        metadata: { orderNumber, customerEmail: email },
      },
    });

    const fullOrderData = {
      orderNumber,
      cartItems: items,
      deliveryInfo: di,
      deliveryMethod: String(deliveryMethod),
      expressDelivery: totals.expressFee > 0,
      expressFee: totals.expressFee,
      paymentMethod: 'card',
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      deliveryFees: totals.deliveryFees,
      total: totals.total,
      promoApplied: promo ? { code: promo.code, type: promo.type, discount: promo.value } : null,
      createdAt: new Date().toISOString(),
    };

    const row: Record<string, unknown> = {
      session_id: session.id,
      order_number: orderNumber,
      order_data: fullOrderData,
      email_sent: false,
      stock_deducted: false,
      status: 'pending',
      total: totals.total,
      customer_email: email,
      delivery_date: di.deliveryDateISO,
    };
    let { error: dbError } = await supabase.from('orders').insert(row);
    if (dbError && /column/i.test(dbError.message)) {
      // Migration pas encore appliquée : on enregistre au format historique
      const { status: _s, total: _t, customer_email: _c, delivery_date: _d, ...legacy } = row;
      ({ error: dbError } = await supabase.from('orders').insert(legacy));
    }
    if (dbError) console.error('Supabase insert error:', dbError);

    return json({ sessionId: session.id, url: session.url, total: totals.total });
  } catch (error: any) {
    console.error('Checkout error:', error);
    return json({ error: error?.message ?? 'Erreur inconnue' }, 400);
  }
});
