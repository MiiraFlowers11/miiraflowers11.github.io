// deno-lint-ignore-file no-explicit-any
import { corsHeaders, env, isAdminCall, isServiceCall, json } from '../_shared/http.ts';
import { countStockUsage } from '../_shared/fulfill.ts';

/**
 * Déduction manuelle de stock pour une liste d'articles.
 * (La déduction automatique se fait désormais dans _shared/fulfill.ts.)
 *
 * Correctifs :
 *  - l'ancienne version cherchait des colonnes inexistantes (type='rose', item_id)
 *    et coupait les identifiants à tiret (« mini-noeud-perle » → « mini ») :
 *    le stock n'était en pratique jamais déduit ;
 *  - la fonction était appelable par n'importe qui → réservée au serveur / admin.
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { url, serviceKey, admin } = env();
    if (!isServiceCall(req, serviceKey) && !(await isAdminCall(req, url, admin))) return json({ error: 'Unauthorized' }, 401);

    const { cartItems, orderNumber } = await req.json();
    if (!Array.isArray(cartItems) || !orderNumber) throw new Error('cartItems (array) and orderNumber are required');

    const counts = countStockUsage(cartItems);
    const deductions: { item: string; quantityDeducted: number }[] = [];
    const errors: string[] = [];
    for (const [id, qty] of Object.entries(counts)) {
      const { error } = await admin.rpc('decrement_stock', { p_id: id, p_qty: qty });
      if (error) errors.push(`${id}: ${error.message}`);
      else deductions.push({ item: id, quantityDeducted: qty });
    }
    return json({ success: errors.length === 0, orderNumber, deductions, errors }, errors.length ? 207 : 200);
  } catch (error: any) {
    return json({ success: false, error: error?.message }, 400);
  }
});
