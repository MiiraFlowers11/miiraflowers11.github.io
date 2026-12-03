// Traitement d'une commande payée — appelé par le webhook Stripe, par la page
// de confirmation et par la synchronisation admin. Idempotent : chaque étape
// est « réservée » de façon atomique en base, donc jamais exécutée deux fois
// même si plusieurs appels arrivent en même temps.

// deno-lint-ignore-file no-explicit-any

export async function fulfillOrder(supabase: any, sessionId: string, supabaseUrl: string, serviceKey: string) {
  const log: string[] = [];

  // 1) Passer la commande en « payée » (uniquement si encore en attente)
  await supabase
    .from('orders')
    .update({ status: 'paid', paid_at: new Date().toISOString() })
    .eq('session_id', sessionId)
    .eq('status', 'pending');

  const { data: order, error } = await supabase.from('orders').select('*').eq('session_id', sessionId).maybeSingle();
  if (error || !order) throw new Error('Commande introuvable');

  // 2) Déduction du stock — réservation atomique du drapeau stock_deducted
  const { data: claimedStock } = await supabase
    .from('orders')
    .update({ stock_deducted: true })
    .eq('session_id', sessionId)
    .eq('stock_deducted', false)
    .select('session_id');
  if (claimedStock && claimedStock.length > 0) {
    const counts = countStockUsage(order.order_data?.cartItems ?? []);
    for (const [id, qty] of Object.entries(counts)) {
      const { error: rpcError } = await supabase.rpc('decrement_stock', { p_id: id, p_qty: qty });
      if (rpcError) {
        // Repli si la fonction SQL n'existe pas encore
        const { data: item } = await supabase.from('stock_items').select('quantity,status').eq('id', id).maybeSingle();
        if (item) {
          const q = Math.max(0, (item.quantity ?? 0) - qty);
          await supabase.from('stock_items').update({ quantity: q, status: q <= 0 ? 'out-of-stock' : item.status }).eq('id', id);
        }
      }
    }
    log.push('stock déduit');

    // Compteur d'utilisation du code promo
    const code = order.order_data?.promoApplied?.code;
    if (code) {
      const { error: pErr } = await supabase.rpc('increment_promo_use', { p_code: code });
      if (pErr) log.push('compteur promo non mis à jour');
    }
  }

  // 3) Emails — réservation atomique de email_sent (annulée si l'envoi échoue)
  const { data: claimedEmail } = await supabase
    .from('orders')
    .update({ email_sent: true })
    .eq('session_id', sessionId)
    .eq('email_sent', false)
    .select('session_id');
  if (claimedEmail && claimedEmail.length > 0) {
    const res = await fetch(`${supabaseUrl}/functions/v1/send-order-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify(order.order_data),
    });
    if (!res.ok) {
      await supabase.from('orders').update({ email_sent: false }).eq('session_id', sessionId);
      log.push(`email en échec (${res.status})`);
    } else log.push('emails envoyés');
  }

  const { data: fresh } = await supabase.from('orders').select('*').eq('session_id', sessionId).maybeSingle();
  return { order: fresh ?? order, log };
}

/** Nombre d'unités à retirer du stock par identifiant d'article. */
export function countStockUsage(cartItems: any[]): Record<string, number> {
  const RIBBON: Record<string, string> = {
    '#E8204A': 'ruban-rouge', '#FF80AA': 'ruban-rose', '#FFD700': 'ruban-or',
    '#FFFFFF': 'ruban-blanc', '#2C2C2C': 'ruban-noir', '#00CFFF': 'ruban-bleu',
  };
  const counts: Record<string, number> = {};
  const add = (id: string | null | undefined, n: number) => {
    if (id) counts[id] = (counts[id] ?? 0) + n;
  };
  for (const it of cartItems) {
    const q = Number(it.quantity) || 1;
    for (const c of it.flowerColors ?? []) add(c, q);
    add(it.selectedLeaf, q);
    for (const s of it.selectedSupplements ?? []) add(s, q);
    if ((it.selectedSupplements ?? []).includes('perso-ruban')) add(RIBBON[String(it.ribbonColor).toUpperCase()], q);
    if ((it.selectedSupplements ?? []).includes('noeud-ruban')) add(RIBBON[String(it.ribbonBowColor).toUpperCase()], q);
  }
  return counts;
}
