// Catalogue & tarification CÔTÉ SERVEUR — source de vérité pour le paiement.
// Doit rester aligné avec src/lib/shopConfig.ts (mêmes valeurs par défaut).
// Les prix réels sont lus dans la table `shop_settings` (éditable depuis l'admin) ;
// le client ne peut donc jamais imposer un prix, une remise ou des frais.

// deno-lint-ignore-file no-explicit-any

export const DEFAULT_SETTINGS = {
  shopOpen: true,
  closedMessage: 'La boutique est momentanément fermée.',
  sizePrices: { '1': 4, '5': 17, '10': 25, '15': 33, '20': 42, '25': 50, '30': 59, '35': 67, '40': 76, '45': 84, '50': 93, '55': 101, '60': 110, '65': 118, '70': 127, '75': 135, '80': 144, '85': 152, '90': 161, '95': 169, '100': 178 } as Record<string, number>,
  supplementPrices: {
    initial: 6,
    paillette: 3,
    'broche-diamant': 3,
    collerette: 3,
    'perso-ruban': 7,
    'broche-birthday': 2,
    'broche-perle': 3,
    papillon: 2,
    led: 5,
    'noeud-ruban': 2,
    'peluche-incruste': 10,
    'grand-noeud-perle': 5,
    couronne: 5,
    'mini-peluche': 3,
    'emballage-cadeau': 10,
  } as Record<string, number>,
  delivery: {
    'mondial-relay': { enabled: true, label: 'Mondial Relay', price: 4.99, days: '3-5 jours ouvrés' },
    colissimo: { enabled: true, label: 'Colissimo', price: 6.99, days: '2-3 jours ouvrés' },
    handover: { enabled: true, label: 'Remise en main propre', price: 0, days: 'Date au choix' },
  } as Record<string, { enabled: boolean; label: string; price: number; days: string }>,
  freeShippingThreshold: 0,
  expressEnabled: true,
  expressFee: 5,
  maxQuantityPerItem: 10,
};

export type Settings = typeof DEFAULT_SETTINGS;

export const SUPPLEMENT_NAMES: Record<string, string> = {
  initial: 'Initiale',
  paillette: 'Paillettes',
  'mini-noeud-perle': 'Mini nœud papillon en perle',
  'broche-diamant': 'Broches en diamant (tout le bouquet)',
  collerette: 'Collerette',
  'perso-ruban': 'Banderole personnalisée',
  'broche-birthday': 'Broche « Happy Birthday »',
  feuillage: 'Feuillage',
  'broche-perle': 'Broches en perle (tout le bouquet)',
  papillon: 'Papillon',
  led: 'LED',
  'emballage-cadeau': 'Emballage cadeau',
  'noeud-ruban': 'Nœud papillon en ruban',
  'peluche-incruste': 'Peluche incrustée',
  'grand-noeud-perle': 'Grand nœud papillon en perle',
  couronne: 'Couronne',
  'mini-peluche': 'Mini peluche',
};

const VALID_COLORS = new Set(['rose', 'rouge', 'bleu', 'blanc']);
const WHOLE_BOUQUET = ['broche-diamant', 'broche-perle'];
const VALID_LEAVES = new Set([
  'blanc-simple', 'blanc-dore', 'noir-simple', 'noir-dore',
  'blanc-bordure-blanc', 'noir-bordure-noir', 'blanc-mate', 'noir-mate', 'rose-mate', 'rose-bordure-rose', 'rose-bordure-dore',
]);

export async function loadSettings(supabase: any): Promise<Settings> {
  try {
    const { data } = await supabase.from('shop_settings').select('data').eq('id', 1).maybeSingle();
    const p = data?.data ?? {};
    const delivery = { ...DEFAULT_SETTINGS.delivery };
    for (const k of Object.keys(delivery)) delivery[k] = { ...delivery[k], ...(p.delivery?.[k] ?? {}) };
    return {
      ...DEFAULT_SETTINGS,
      ...p,
      sizePrices: { ...DEFAULT_SETTINGS.sizePrices, ...(p.sizePrices ?? {}) },
      supplementPrices: { ...DEFAULT_SETTINGS.supplementPrices, ...(p.supplementPrices ?? {}) },
      delivery,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Nettoie un article du panier envoyé par le navigateur. Lève une erreur si invalide. */
export function sanitizeItem(raw: any, settings: Settings) {
  const size = Number(raw?.bouquetSize);
  if (!(String(size) in settings.sizePrices)) throw new Error(`Taille de bouquet invalide : ${raw?.bouquetSize}`);
  const quantity = Math.floor(Number(raw?.quantity ?? 1));
  if (!(quantity >= 1 && quantity <= (settings.maxQuantityPerItem || 10))) throw new Error('Quantité invalide');
  const flowerColors = Array.from({ length: size }, (_, i) => {
    const c = raw?.flowerColors?.[i];
    return VALID_COLORS.has(c) ? c : null;
  });
  if (flowerColors.some((c) => c === null)) throw new Error('Toutes les roses doivent avoir une couleur');
  const selectedSupplements: string[] = Array.isArray(raw?.selectedSupplements)
    ? [...new Set(raw.selectedSupplements.filter((s: any) => typeof s === 'string' && s in DEFAULT_SETTINGS.supplementPrices))] as string[]
    : [];
  // Broches diamant / perle : sur tout le bouquet, et une seule sorte à la fois
  if (selectedSupplements.includes('broche-diamant') && selectedSupplements.includes('broche-perle')) {
    throw new Error('Choisissez soit les broches en diamant, soit les broches en perle');
  }
  const placements: Record<string, number[]> = {};
  if (raw?.supplementPlacements && typeof raw.supplementPlacements === 'object') {
    for (const [k, v] of Object.entries(raw.supplementPlacements)) {
      if (selectedSupplements.includes(k) && Array.isArray(v)) placements[k] = (v as any[]).filter((n) => Number.isInteger(n) && n >= 0 && n < size);
    }
  }
  for (const id of WHOLE_BOUQUET) {
    if (selectedSupplements.includes(id)) placements[id] = Array.from({ length: size }, (_, i) => i);
  }
  const str = (v: any, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  const unitPrice = round2(
    settings.sizePrices[String(size)] + selectedSupplements.reduce((s, id) => s + (settings.supplementPrices[id] ?? 0), 0),
  );
  return {
    bouquetSize: size,
    flowerColors,
    selectedLeaf: VALID_LEAVES.has(raw?.selectedLeaf) ? raw.selectedLeaf : 'blanc-simple',
    selectedSupplements,
    selectedLetter: str(raw?.selectedLetter, 1).toUpperCase(),
    supplementPlacements: placements,
    ribbonText: str(raw?.ribbonText, 30),
    // Banderole : noir ou blanc uniquement
    ribbonColor: ['#FFFFFF', '#2C2C2C'].includes(String(raw?.ribbonColor).toUpperCase()) ? String(raw.ribbonColor).toUpperCase() : '#2C2C2C',
    ribbonBowColor: str(raw?.ribbonBowColor, 9),
    // LED : toujours blanches
    ledColor: '#FFFFFF',
    // Collerette : blanche ou noire
    colleretteColor: String(raw?.colleretteColor).toUpperCase() === '#1A1A1A' ? '#1A1A1A' : '#FFFFFF',
    giftMessage: str(raw?.giftMessage, 200),
    quantity,
    unitPrice,
  };
}

export type CleanItem = ReturnType<typeof sanitizeItem>;

export interface Promo {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
}

/** Valide un code promo en base. Retourne null + raison si invalide. */
export async function validatePromo(supabase: any, code: string | null | undefined, subtotal: number): Promise<{ promo: Promo | null; error?: string }> {
  if (!code) return { promo: null };
  const clean = String(code).trim().toUpperCase();
  const { data, error } = await supabase.from('promo_codes').select('*').eq('code', clean).maybeSingle();
  if (error || !data) return { promo: null, error: 'Code inconnu' };
  if (!data.active) return { promo: null, error: 'Ce code n’est plus actif' };
  if (data.expires_at) {
    // expires_at est une date : le code reste valable toute la journée indiquée
    const end = new Date(data.expires_at);
    end.setUTCHours(23, 59, 59, 999);
    if (end.getTime() < Date.now()) return { promo: null, error: 'Ce code a expiré' };
  }
  if (data.max_uses && data.uses >= data.max_uses) return { promo: null, error: 'Ce code a atteint sa limite d’utilisation' };
  if (data.min_order && subtotal < Number(data.min_order)) return { promo: null, error: `Valable dès ${Number(data.min_order).toFixed(2)} € d’achat` };
  return { promo: { code: clean, type: data.type === 'fixed' ? 'fixed' : 'percent', value: Number(data.value) } };
}

export function computeTotals(items: CleanItem[], settings: Settings, deliveryMethod: string, express: boolean, promo: Promo | null) {
  const method = settings.delivery[deliveryMethod];
  if (!method || !method.enabled) throw new Error('Mode de livraison indisponible');
  const subtotal = round2(items.reduce((s, it) => s + it.unitPrice * it.quantity, 0));
  let deliveryFees = Number(method.price) || 0;
  if (settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold) deliveryFees = 0;
  const expressFee = express && settings.expressEnabled ? Number(settings.expressFee) || 0 : 0;
  let discountAmount = 0;
  if (promo) discountAmount = promo.type === 'percent' ? (subtotal * Math.min(100, promo.value)) / 100 : Math.min(promo.value, subtotal);
  discountAmount = round2(discountAmount);
  const total = round2(Math.max(0, subtotal - discountAmount + deliveryFees + expressFee));
  return { subtotal, deliveryFees, expressFee, discountAmount, total, methodLabel: method.label, methodDays: method.days };
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}
