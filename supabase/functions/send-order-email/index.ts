import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const ADMIN_EMAIL = 'miiraflowers@gmail.com';
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') || 'Mira Flowers <commandes@miraflowers.fr>';

const COLOR_NAMES: Record<string, string> = {
  'rose': 'Rose', 'rouge': 'Rouge', 'bleu': 'Bleu', 'blanc': 'Blanc',
  'violet': 'Violet', 'orange': 'Orange', 'jaune': 'Jaune', 'vert': 'Vert',
  'peche': 'Pêche', 'bordeaux': 'Bordeaux', 'lavande': 'Lavande', 'corail': 'Corail',
};

const COLOR_HEX: Record<string, string> = {
  'rose': '#F4A0B0', 'rouge': '#9E1A2E', 'bleu': '#4169E1', 'blanc': '#EEEEEE',
  'violet': '#9B59B6', 'orange': '#FF8C00', 'jaune': '#FFD700', 'vert': '#2ECC71',
  'peche': '#FFCBA4', 'bordeaux': '#800020', 'lavande': '#E6E6FA', 'corail': '#FF6B6B',
};

const LEAF_NAMES: Record<string, string> = {
  'blanc-simple': 'Blanc simple', 'blanc-dore': 'Blanc bordure dorée', 'noir-simple': 'Noir simple',
  'noir-dore': 'Noir bordure dorée', 'blanc-bordure-blanc': 'Blanc bordure blanc',
  'noir-bordure-noir': 'Noir bordure noir', 'rose-bordure-rose': 'Rose bordure rose',
  'rose-bordure-dore': 'Rose bordure dorée', 'rose-mate': 'Rose mat', 'noir-mate': 'Noir mat', 'blanc-mate': 'Blanc mat',
};

const SUPPLEMENT_NAMES: Record<string, string> = {
  'initial': 'Initiale personnalisée', 'paillette': 'Paillettes blanches',
  'mini-noeud-perle': 'Mini nœud en perle', 'broche-diamant': 'Broches en diamant (tout le bouquet)',
  'collerette': 'Collerette de perles', 'perso-ruban': 'Banderole personnalisée',
  'broche-birthday': 'Broche Happy Birthday', 'feuillage': 'Feuillage naturel',
  'broche-perle': 'Broches en perle (tout le bouquet)', 'papillon': 'Papillon doré', 'led': 'LED', 'emballage-cadeau': 'Emballage cadeau',
  'noeud-ruban': 'Nœud papillon en ruban', 'peluche-incruste': 'Peluche incrustée',
  'grand-noeud-perle': 'Grand nœud en perle', 'couronne': 'Couronne de perles',
  'mini-peluche': 'Mini peluche',
};

const PLACEABLE_SUPPLEMENTS = new Set([
  'mini-noeud-perle', 'broche-birthday', 'feuillage',
  'papillon', 'noeud-ruban',
  'grand-noeud-perle', 'couronne', 'mini-peluche',
]);

function getRibbonColorName(hex: string): string {
  const map: Record<string, string> = {
    '#E8204A': 'Rouge', '#FF80AA': 'Rose', '#FFD700': 'Or',
    '#FFFFFF': 'Blanc', '#2C2C2C': 'Noir', '#00CFFF': 'Bleu',
  };
  return map[hex] || hex;
}

function buildFlowerColorDetail(flowerColors: (string | null)[]): string {
  const colorToNumbers: Record<string, number[]> = {};
  flowerColors.forEach((color, index) => {
    if (!color) return;
    if (!colorToNumbers[color]) colorToNumbers[color] = [];
    colorToNumbers[color].push(index + 1);
  });

  if (Object.keys(colorToNumbers).length === 0) {
    return '<tr><td style="padding:6px 0;font-size:14px;color:#9ca3af;">Aucune fleur configurée</td></tr>';
  }

  return Object.entries(colorToNumbers).map(([colorId, numbers]) => {
    const colorName = COLOR_NAMES[colorId] || colorId;
    const hex = COLOR_HEX[colorId] || '#F4A0B0';
    const numbersText = numbers.join(', ');
    return `
      <tr>
        <td style="padding:7px 0;vertical-align:top;">
          <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td style="vertical-align:middle;padding-right:10px;">
                <div style="width:18px;height:18px;background:${hex};border:2px solid rgba(0,0,0,0.15);border-radius:50%;display:inline-block;"></div>
              </td>
              <td style="vertical-align:middle;">
                <span style="font-size:14px;font-weight:700;color:#374151;">${colorName}</span>
                <span style="font-size:13px;color:#6b7280;margin-left:6px;">(${numbers.length} fleur${numbers.length > 1 ? 's' : ''})</span>
                <br/>
                <span style="font-size:13px;color:#9ca3af;">N° ${numbersText}</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>`;
  }).join('');
}

function buildExtrasDetail(item: any): string {
  const selectedSupplements: string[] = item.selectedSupplements || [];
  const selectedLetter: string = item.selectedLetter || '';
  const ribbonText: string = item.ribbonText || '';
  const ribbonColor: string = item.ribbonColor || '#E8204A';
  const supplementPlacements: Record<string, number[]> = item.supplementPlacements || {};

  if (selectedSupplements.length === 0) {
    return '<tr><td style="padding:6px 0;font-size:14px;color:#9ca3af;">Aucun extra</td></tr>';
  }

  return selectedSupplements.map(id => {
    const name = SUPPLEMENT_NAMES[id] || id;
    const isPlaceable = PLACEABLE_SUPPLEMENTS.has(id);
    const placements: number[] = supplementPlacements[id] || [];

    let detail = '';
    if (id === 'initial' && selectedLetter) {
      detail = ` → lettre <strong style="color:#D4949C;font-size:16px;">${selectedLetter}</strong>`;
    }
    if (id === 'perso-ruban' && ribbonText) {
      detail = ` → "${ribbonText}" (${getRibbonColorName(ribbonColor)})`;
    }
    if (id === 'noeud-ruban') {
      detail = ` → ${getRibbonColorName(item.ribbonBowColor || '#E8204A')}`;
    }
    if (id === 'collerette') {
      detail = ` → <strong>${item.colleretteColor === '#1A1A1A' ? 'noire' : 'blanche'}</strong>`;
    }
    if (id === 'broche-diamant' || id === 'broche-perle') {
      detail = ' → <strong>sur toutes les roses</strong>';
    }

    let placementInfo = '';
    if (isPlaceable) {
      if (placements.length > 0) {
        const flowerNumbers = placements.map((idx: number) => idx + 1).sort((a: number, b: number) => a - b).join(', ');
        placementInfo = `
          <br/>
          <span style="font-size:12px;color:#9ca3af;margin-left:16px;">
            📍 Placé sur fleur${placements.length > 1 ? 's' : ''} N° <strong style="color:#D4949C;">${flowerNumbers}</strong>
          </span>`;
      } else {
        placementInfo = `
          <br/>
          <span style="font-size:12px;color:#f59e0b;margin-left:16px;">
            ⚠️ Position non spécifiée
          </span>`;
      }
    }

    return `
      <tr>
        <td style="padding:6px 0;font-size:14px;color:#374151;">
          ✦ ${name}${detail}${placementInfo}
        </td>
      </tr>`;
  }).join('');
}

// ─── Email ADMIN ──────────────────────────────────────────────────────────────
const generateAdminEmailHTML = (orderData: any): string => {
  const { orderNumber, cartItems, deliveryInfo, total, subtotal, discountAmount, deliveryFees, expressDelivery, expressFee } = orderData;
  const di = deliveryInfo || {};

  let bouquetsHTML = '';
  for (const item of (cartItems || [])) {
    const selectedLeaf: string = item.selectedLeaf || 'blanc-simple';
    const bouquetSize: number = item.bouquetSize || 1;
    const flowerColors: (string | null)[] = item.flowerColors || [];

    const flowerColorRows = buildFlowerColorDetail(flowerColors);
    const extrasRows = buildExtrasDetail(item);

    bouquetsHTML += `
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#fff;border:1px solid #f3e8e8;border-radius:12px;margin-bottom:20px;">
        <tr>
          <td style="padding:24px;">
            <p style="margin:0 0 20px 0;color:#D4949C;font-size:17px;font-weight:bold;">
              🌹 Bouquet de ${bouquetSize} rose${bouquetSize > 1 ? 's' : ''} — ${(item.unitPrice || 0)}€
            </p>
            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#FFF5F5;border-radius:10px;border:1.5px solid #F4C2C2;margin-bottom:16px;">
              <tr>
                <td style="padding:16px;">
                  <p style="margin:0 0 12px 0;font-size:11px;font-weight:bold;color:#D4949C;text-transform:uppercase;letter-spacing:1px;">🌸 Couleurs des fleurs par numéro</p>
                  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
                    ${flowerColorRows}
                  </table>
                </td>
              </tr>
            </table>
            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f9fafb;border-radius:10px;margin-bottom:16px;">
              <tr>
                <td style="padding:14px;">
                  <p style="margin:0 0 4px 0;font-size:11px;color:#9ca3af;font-weight:bold;text-transform:uppercase;">📦 Emballage</p>
                  <p style="margin:0;font-size:15px;color:#374151;font-weight:600;">${LEAF_NAMES[selectedLeaf] || selectedLeaf}</p>
                </td>
              </tr>
            </table>
            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#fffbf0;border-radius:10px;border:1.5px solid #fde68a;">
              <tr>
                <td style="padding:16px;">
                  <p style="margin:0 0 12px 0;font-size:11px;font-weight:bold;color:#d97706;text-transform:uppercase;letter-spacing:1px;">✨ Extras sélectionnés</p>
                  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
                    ${extrasRows}
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>`;
  }

  const sub = subtotal ?? total ?? 0;
  const disc = discountAmount ?? 0;
  const fees = deliveryFees ?? 0;
  const expFee = expressFee ?? 0;
  const tot = total ?? (sub - disc + fees + expFee);

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:#f3f4f6;">
  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f3f4f6;">
    <tr>
      <td align="center" style="padding:24px 16px;">
        <table cellpadding="0" cellspacing="0" border="0" width="640" style="border-collapse:collapse;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">
          <tr>
            <td style="background:linear-gradient(135deg,#D4949C 0%,#C48494 100%);padding:32px 24px;text-align:center;">
              <p style="margin:0 0 8px 0;font-size:32px;">🌹</p>
              <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:800;font-family:Georgia,serif;">Nouvelle Commande #${orderNumber}</h1>
              <p style="margin:8px 0 0 0;color:rgba(255,255,255,0.7);font-size:13px;">${new Date().toLocaleDateString('fr-FR', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
              ${expressDelivery ? '<p style="margin:8px 0 0 0;background:rgba(255,255,255,0.2);border-radius:8px;padding:6px 12px;display:inline-block;color:#fff;font-size:13px;font-weight:bold;">⚡ COMMANDE EXPRESS</p>' : ''}
            </td>
          </tr>

          <!-- ══════════ BLOC DATE PRIORITAIRE ══════════ -->
          <tr>
            <td style="padding:0;">
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#dc2626;">
                <tr>
                  <td style="padding:20px 28px;text-align:center;">
                    <p style="margin:0;font-size:11px;font-weight:900;color:rgba(255,255,255,0.8);text-transform:uppercase;letter-spacing:2px;">📅 LIVRAISON ESTIMÉE (indicative)</p>
                    <p style="margin:8px 0 4px 0;font-size:34px;font-weight:900;color:#ffffff;letter-spacing:1px;">${di.deliveryDate || 'Non spécifié'}</p>
                    ${di.deliveryTime ? `<p style="margin:0;font-size:18px;font-weight:700;color:rgba(255,255,255,0.9);">${di.deliveryTime}</p>` : ''}
                    ${expressDelivery ? '<p style="margin:8px 0 0 0;background:rgba(255,255,255,0.2);border-radius:6px;padding:4px 12px;display:inline-block;font-size:13px;font-weight:800;color:#fff;">⚡ CONFECTION EXPRESS</p>' : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- ══════════════════════════════════════════ -->

          <tr>
            <td style="padding:28px 24px;">
              <p style="margin:0 0 20px 0;color:#111827;font-size:18px;font-weight:bold;">🛒 Articles commandés</p>
              ${bouquetsHTML}
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 28px 24px;">
              <p style="margin:0 0 16px 0;color:#111827;font-size:18px;font-weight:bold;">🚚 Informations de livraison</p>
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f9fafb;border-radius:8px;margin-bottom:10px;">
                <tr>
                  <td style="padding:14px;">
                    <p style="margin:0 0 4px 0;font-size:11px;color:#9ca3af;font-weight:bold;text-transform:uppercase;">Client</p>
                    <p style="margin:0;font-size:15px;color:#111827;font-weight:600;">${di.firstName || ''} ${di.lastName || ''}</p>
                    <p style="margin:4px 0 0 0;font-size:13px;color:#6b7280;"><a href="mailto:${di.email || ''}" style="color:#6b7280;">${di.email || ''}</a></p>
                    <p style="margin:4px 0 0 0;font-size:13px;color:#6b7280;">${di.address || ''}, ${di.postalCode || ''} ${di.city || ''}</p>
                    ${di.phone ? `<p style="margin:4px 0 0 0;font-size:13px;color:#6b7280;">📞 ${di.phone}</p>` : ''}
                  </td>
                </tr>
              </table>
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;">
                <tr>
                  <td style="padding:14px;">
                    <p style="margin:0 0 4px 0;font-size:11px;color:#16a34a;font-weight:bold;text-transform:uppercase;">📅 Livraison estimée</p>
                    <p style="margin:0;font-size:16px;color:#111827;font-weight:bold;">${di.deliveryDate || 'Non spécifié'}</p>
                    <p style="margin:2px 0 0 0;font-size:14px;color:#16a34a;font-weight:600;">${di.deliveryTime || ''}</p>
                    ${expressDelivery ? '<p style="margin:6px 0 0 0;font-size:13px;color:#d97706;font-weight:bold;">⚡ Confection express activée</p>' : ''}
                    ${di.occasion ? `<p style="margin:8px 0 0 0;font-size:13px;color:#be185d;font-weight:600;">🎂 Occasion : ${di.occasion}</p>` : ''}
                    ${di.giftMessage ? `<p style="margin:8px 0 0 0;font-size:13px;color:#6b7280;">💌 Carte : « ${di.giftMessage} »</p>` : ''}
                    ${di.instructions ? `<p style="margin:8px 0 0 0;font-size:13px;color:#6b7280;font-style:italic;">📝 ${di.instructions}</p>` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 24px 28px 24px;">
              <p style="margin:0 0 16px 0;color:#111827;font-size:18px;font-weight:bold;">💳 Récapitulatif financier</p>
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f9fafb;border-radius:10px;">
                <tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;color:#6b7280;">Sous-total</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#111827;text-align:right;">${sub.toFixed(2)} €</td>
                </tr>
                ${disc > 0 ? `<tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;color:#16a34a;">Réduction</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#16a34a;text-align:right;">-${disc.toFixed(2)} €</td>
                </tr>` : ''}
                <tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;color:#6b7280;">Livraison</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#111827;text-align:right;">${fees === 0 ? 'Gratuit' : fees.toFixed(2) + ' €'}</td>
                </tr>
                ${expFee > 0 ? `<tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;color:#d97706;">⚡ Confection express</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #f3f4f6;font-size:14px;font-weight:600;color:#d97706;text-align:right;">+${expFee.toFixed(2)} €</td>
                </tr>` : ''}
                <tr>
                  <td style="padding:14px 16px;font-size:17px;font-weight:bold;color:#111827;">Total payé</td>
                  <td style="padding:14px 16px;font-size:22px;font-weight:800;color:#D4949C;text-align:right;">${tot.toFixed(2)} €</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 24px;background:#111827;text-align:center;">
              <p style="margin:0;color:#D4949C;font-size:16px;font-family:Georgia,serif;font-style:italic;">Mira Flowers 🌹</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

// ─── Email CLIENT ─────────────────────────────────────────────────────────────
const generateClientEmailHTML = (orderData: any): string => {
  const { orderNumber, cartItems, deliveryInfo, total, subtotal, discountAmount, deliveryFees, expressDelivery, expressFee } = orderData;
  const di = deliveryInfo || {};
  const sub = subtotal ?? total ?? 0;
  const disc = discountAmount ?? 0;
  const fees = deliveryFees ?? 0;
  const expFee = expressFee ?? 0;
  const tot = total ?? (sub - disc + fees + expFee);

  let itemsHTML = '';
  for (const item of (cartItems || [])) {
    const bouquetSize: number = item.bouquetSize || 1;
    const selectedSupplements: string[] = item.selectedSupplements || [];
    const flowerColors: (string | null)[] = item.flowerColors || [];
    const colorCount: Record<string, number> = {};
    for (const c of flowerColors) { if (c) colorCount[c] = (colorCount[c] || 0) + 1; }
    const colorsText = Object.entries(colorCount).map(([id, count]) => `${COLOR_NAMES[id] || id} x${count}`).join(', ');
    const suppsText = selectedSupplements.length > 0
      ? selectedSupplements.map(id => SUPPLEMENT_NAMES[id] || id).join(', ')
      : 'Aucun supplément';
    itemsHTML += `
      <tr>
        <td style="padding:14px 16px;border-bottom:1px solid #f3f4f6;">
          <p style="margin:0;font-size:15px;font-weight:600;color:#111827;">Bouquet ${bouquetSize} rose${bouquetSize > 1 ? 's' : ''}</p>
          <p style="margin:4px 0 0 0;font-size:13px;color:#6b7280;">Couleurs : ${colorsText || 'Non spécifié'}</p>
          <p style="margin:2px 0 0 0;font-size:13px;color:#6b7280;">Extras : ${suppsText}</p>
        </td>
        <td style="padding:14px 16px;border-bottom:1px solid #f3f4f6;text-align:right;vertical-align:top;">
          <span style="font-size:15px;font-weight:700;color:#D4949C;">${((item.unitPrice || 0) * (item.quantity || 1)).toFixed(2)} €</span>
        </td>
      </tr>`;
  }

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;background:#f9fafb;">
  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f9fafb;">
    <tr>
      <td align="center" style="padding:24px 16px;">
        <table cellpadding="0" cellspacing="0" border="0" width="600" style="border-collapse:collapse;">
          <tr>
            <td style="background:linear-gradient(135deg,#D4949C 0%,#C48494 100%);border-radius:16px 16px 0 0;padding:40px 32px;text-align:center;">
              <p style="margin:0 0 12px 0;font-size:48px;">🌸</p>
              <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:800;font-family:Georgia,serif;">Merci pour votre commande !</h1>
              <p style="margin:10px 0 0 0;color:rgba(255,255,255,0.9);font-size:16px;">Bonjour <strong>${di.firstName || ''}</strong>, votre bouquet est entre de bonnes mains 💗</p>
              ${expressDelivery ? '<p style="margin:12px 0 0 0;background:rgba(255,255,255,0.25);border-radius:20px;padding:6px 16px;display:inline-block;color:#fff;font-size:13px;font-weight:700;">⚡ Confection express — Prêt en 2 jours min.</p>' : ''}
            </td>
          </tr>
          <tr>
            <td style="background:#fff8f8;border-left:1px solid #f3e8e8;border-right:1px solid #f3e8e8;padding:20px 32px;text-align:center;">
              <p style="margin:0;font-size:13px;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Numéro de commande</p>
              <p style="margin:6px 0 0 0;font-size:28px;font-weight:800;color:#D4949C;font-family:monospace;letter-spacing:2px;">#${orderNumber}</p>
            </td>
          </tr>

          <!-- ══════════ BLOC DATE LIVRAISON MISE EN AVANT ══════════ -->
          <tr>
            <td style="padding:0;">
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:linear-gradient(135deg,#16a34a 0%,#15803d 100%);">
                <tr>
                  <td style="padding:24px 32px;text-align:center;">
                    <p style="margin:0;font-size:11px;font-weight:900;color:rgba(255,255,255,0.8);text-transform:uppercase;letter-spacing:2px;">📅 Livraison estimée (date indicative)</p>
                    <p style="margin:10px 0 6px 0;font-size:36px;font-weight:900;color:#ffffff;letter-spacing:1px;">${di.deliveryDate || 'Non spécifié'}</p>
                    ${di.deliveryTime ? `<p style="margin:0;font-size:20px;font-weight:700;color:rgba(255,255,255,0.95);">${di.deliveryTime}</p>` : ''}
                    <p style="margin:10px 0 0 0;font-size:12px;color:rgba(255,255,255,0.9);">Tout est fait main : merci d’être indulgent, la confection peut parfois prendre quelques jours de plus.</p>
                    ${expressDelivery ? '<p style="margin:10px 0 0 0;background:rgba(255,255,255,0.2);border-radius:20px;padding:5px 14px;display:inline-block;font-size:13px;font-weight:800;color:#fff;">⚡ Traitement en priorité absolue</p>' : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- ══════════════════════════════════════════════════════ -->

          <tr>
            <td style="background:#ffffff;padding:32px;border:1px solid #f3f4f6;">
              <p style="margin:0 0 16px 0;font-size:17px;font-weight:bold;color:#111827;">🛒 Votre commande</p>
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin-bottom:24px;">
                <tbody>${itemsHTML}</tbody>
              </table>
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f9fafb;border-radius:10px;margin-bottom:28px;">
                <tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#6b7280;">Sous-total</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;font-weight:600;text-align:right;">${sub.toFixed(2)} €</td>
                </tr>
                ${disc > 0 ? `<tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#16a34a;">Réduction</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;font-weight:600;color:#16a34a;text-align:right;">-${disc.toFixed(2)} €</td>
                </tr>` : ''}
                <tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#6b7280;">Frais de livraison</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;font-weight:600;text-align:right;">${fees === 0 ? 'Gratuit' : fees.toFixed(2) + ' €'}</td>
                </tr>
                ${expFee > 0 ? `<tr>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;color:#d97706;">⚡ Confection express</td>
                  <td style="padding:10px 16px;border-bottom:1px solid #e5e7eb;font-size:14px;font-weight:600;color:#d97706;text-align:right;">+${expFee.toFixed(2)} €</td>
                </tr>` : ''}
                <tr>
                  <td style="padding:14px 16px;font-size:17px;font-weight:bold;color:#111827;">Total payé</td>
                  <td style="padding:14px 16px;font-size:22px;font-weight:800;color:#D4949C;text-align:right;">${tot.toFixed(2)} €</td>
                </tr>
              </table>
              <p style="margin:0 0 16px 0;font-size:17px;font-weight:bold;color:#111827;">🚚 Adresse de livraison</p>
              <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#f9fafb;border-radius:10px;margin-bottom:28px;">
                <tr>
                  <td style="padding:16px;">
                    <p style="margin:0;font-size:14px;color:#111827;font-weight:600;">${di.firstName || ''} ${di.lastName || ''}</p>
                    <p style="margin:4px 0 0 0;font-size:14px;color:#6b7280;">${di.address || ''}</p>
                    <p style="margin:2px 0 0 0;font-size:14px;color:#6b7280;">${di.postalCode || ''} ${di.city || ''}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#fff8f8;border:1px solid #f3e8e8;border-radius:0 0 16px 16px;padding:24px 32px;text-align:center;">
              <p style="margin:0;font-size:14px;color:#6b7280;">Une question ? Contactez-nous :</p>
              <p style="margin:8px 0 0 0;font-size:15px;font-weight:600;color:#D4949C;">miiraflowers@gmail.com</p>
              <p style="margin:10px 0 0 0;font-size:14px;color:#6b7280;">Retrouvez-nous sur Instagram :</p>
              <p style="margin:6px 0 0 0;font-size:15px;font-weight:600;color:#D4949C;">
                <a href="https://www.instagram.com/miira_flowers/" style="color:#D4949C;text-decoration:none;">@miira_flowers</a>
              </p>
              <p style="margin:16px 0 0 0;font-size:22px;font-family:Georgia,serif;font-style:italic;color:#D4949C;">Mira Flowers 🌹</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

function escapeDeep(value: any): any {
  if (typeof value === 'string') {
    return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);
  }
  if (Array.isArray(value)) return value.map(escapeDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) out[k] = escapeDeep(v);
    return out;
  }
  return value;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    if (!RESEND_API_KEY) throw new Error('RESEND_API_KEY is not configured');

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // 🔒 Sécurité : seul le serveur (clé service_role) peut déclencher un envoi.
    // Sans ce contrôle, n'importe qui pouvait envoyer des emails « Mira Flowers »
    // à n'importe quelle adresse avec la clé publique du site.
    if (!supabaseKey || req.headers.get('Authorization') !== `Bearer ${supabaseKey}`) {
      return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

    const rawOrderData = await req.json();
    const clientEmail = rawOrderData.deliveryInfo?.email;
    const orderNumber = rawOrderData.orderNumber;
    // Échappe tout le texte saisi par le client avant de l'injecter dans le HTML
    const orderData = escapeDeep(rawOrderData);

    console.log('=== SEND EMAIL CALLED ===');
    console.log('Order number:', orderNumber);
    console.log('Client email:', clientEmail);
    console.log('Total:', orderData.total);
    console.log('Subtotal:', orderData.subtotal);
    console.log('Express:', orderData.expressDelivery, orderData.expressFee);

    const adminEmailHTML = generateAdminEmailHTML(orderData);

    const adminRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${RESEND_API_KEY}` },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [ADMIN_EMAIL],
        subject: `🌹 Nouvelle commande #${orderNumber} — ${(orderData.total ?? 0).toFixed(2)}€${orderData.expressDelivery ? ' ⚡ EXPRESS' : ''} — ${orderData.deliveryInfo?.deliveryDate || ''}`,
        html: adminEmailHTML,
      }),
    });

    const adminBody = await adminRes.text();
    console.log('Admin email response status:', adminRes.status);
    if (!adminRes.ok) throw new Error(`Resend admin error ${adminRes.status}: ${adminBody}`);

    let clientEmailId = null;
    if (clientEmail) {
      const clientEmailHTML = generateClientEmailHTML(orderData);
      const clientRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [clientEmail],
          subject: `🌸 Confirmation de votre commande #${orderNumber} — Mira Flowers`,
          html: clientEmailHTML,
        }),
      });
      const clientBody = await clientRes.text();
      if (clientRes.ok) {
        const clientResult = JSON.parse(clientBody);
        clientEmailId = clientResult.id;
      } else {
        console.error('Client email failed:', clientBody);
      }
    }

    if (supabase && orderNumber) {
      await supabase.from('orders').update({ email_sent: true }).eq('order_number', orderNumber);
    }

    const adminResult = JSON.parse(adminBody);
    return new Response(
      JSON.stringify({ success: true, adminEmailId: adminResult.id, clientEmailId, clientEmailSentTo: clientEmail }),
      { headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  } catch (error) {
    console.error('=== EMAIL ERROR ===', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
    );
  }
});
