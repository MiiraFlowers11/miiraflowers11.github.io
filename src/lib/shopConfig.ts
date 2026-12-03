/**
 * Configuration boutique — source unique de vérité côté front.
 *
 * Les valeurs ci-dessous sont les valeurs PAR DÉFAUT. Elles sont surchargées
 * par la ligne `shop_settings` (id = 1) dans Supabase, éditable depuis
 * l'admin (Paramètres). Le serveur (supabase/functions/_shared/catalog.ts)
 * utilise exactement la même structure : les prix affichés et les prix
 * facturés sont donc toujours identiques.
 */

export type DeliveryMethodId = 'mondial-relay' | 'colissimo' | 'handover';

export interface DeliveryMethodConfig {
  enabled: boolean;
  label: string;
  description: string;
  price: number;
  days: string;
  requiresAddress: boolean;
}

export interface ShopSettings {
  shopOpen: boolean;
  closedMessage: string;
  announcement: { enabled: boolean; text: string };
  sizePrices: Record<string, number>;
  supplementPrices: Record<string, number>;
  delivery: Record<DeliveryMethodId, DeliveryMethodConfig>;
  freeShippingThreshold: number; // 0 = désactivé
  expressEnabled: boolean;
  expressFee: number;
  leadDays: number; // délai de confection standard (jours)
  shippingDays: number; // délai d'acheminement après expédition (jours)
  expressLeadDays: number; // confection en express (jours)
  lowStockThreshold: number;
  maxQuantityPerItem: number;
}

export const DEFAULT_SETTINGS: ShopSettings = {
  shopOpen: true,
  closedMessage: "La boutique est momentanément fermée. Revenez très vite !",
  announcement: { enabled: false, text: '' },
  sizePrices: { '1': 4, '5': 17, '10': 25, '15': 33, '20': 42, '25': 50, '30': 59, '35': 67, '40': 76, '45': 84, '50': 93, '55': 101, '60': 110, '65': 118, '70': 127, '75': 135, '80': 144, '85': 152, '90': 161, '95': 169, '100': 178 },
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
  },
  delivery: {
    'mondial-relay': {
      enabled: true,
      label: 'Mondial Relay',
      description: 'Livraison en point relais',
      price: 4.99,
      days: '3-5 jours ouvrés',
      requiresAddress: true,
    },
    colissimo: {
      enabled: true,
      label: 'Colissimo',
      description: 'Livraison à domicile',
      price: 6.99,
      days: '2-3 jours ouvrés',
      requiresAddress: true,
    },
    handover: {
      enabled: true,
      label: 'Remise en main propre',
      description: 'Écrivez-nous en DM Instagram pour fixer la date',
      price: 0,
      days: 'Date au choix',
      requiresAddress: false,
    },
  },
  freeShippingThreshold: 0,
  expressEnabled: true,
  expressFee: 5,
  leadDays: 7,
  shippingDays: 7,
  expressLeadDays: 3,
  lowStockThreshold: 10,
  maxQuantityPerItem: 10,
};

/** Fusion profonde « défauts + valeurs Supabase » (tolérante aux champs manquants). */
export function mergeSettings(partial: Partial<ShopSettings> | null | undefined): ShopSettings {
  if (!partial || typeof partial !== 'object') return structuredClone(DEFAULT_SETTINGS);
  const d = DEFAULT_SETTINGS;
  const delivery = { ...d.delivery } as ShopSettings['delivery'];
  (Object.keys(d.delivery) as DeliveryMethodId[]).forEach((k) => {
    delivery[k] = { ...d.delivery[k], ...(partial.delivery?.[k] ?? {}) };
  });
  return {
    ...d,
    ...partial,
    announcement: { ...d.announcement, ...(partial.announcement ?? {}) },
    sizePrices: { ...d.sizePrices, ...(partial.sizePrices ?? {}) },
    supplementPrices: { ...d.supplementPrices, ...(partial.supplementPrices ?? {}) },
    delivery,
  };
}

export const RIBBON_COLORS = [
  { color: '#E8204A', label: 'Rouge', stockId: 'ruban-rouge' },
  { color: '#FF80AA', label: 'Rose', stockId: 'ruban-rose' },
  { color: '#FFD700', label: 'Or', stockId: 'ruban-or' },
  { color: '#FFFFFF', label: 'Blanc', stockId: 'ruban-blanc' },
  { color: '#2C2C2C', label: 'Noir', stockId: 'ruban-noir' },
  { color: '#00CFFF', label: 'Bleu', stockId: 'ruban-bleu' },
];

/** Banderole personnalisée (texte) : uniquement noir ou blanc. */
export const BANNER_COLORS = RIBBON_COLORS.filter((r) => r.label === 'Noir' || r.label === 'Blanc');
export const DEFAULT_BANNER_COLOR = '#2C2C2C';
export function isBannerColor(hex: string | undefined | null) {
  return BANNER_COLORS.some((b) => b.color.toLowerCase() === String(hex).toLowerCase());
}

/** Les LED sont toujours blanches (pas de choix de couleur). */
export const LED_COLOR = '#FFFFFF';

export function ribbonLabel(hex: string): string {
  return RIBBON_COLORS.find((r) => r.color.toLowerCase() === hex?.toLowerCase())?.label ?? hex;
}

/* ------------------------------------------------------------------ */
/*  Livraison estimée (pas de date exacte)                             */
/* ------------------------------------------------------------------ */

export interface DeliveryEstimate {
  min: Date;
  max: Date;
  productionDays: number;
  shippingDays: number;
  /** Ex. « entre le 1 et le 5 décembre » */
  label: string;
  /** Ex. « ~2 semaines » */
  short: string;
  /** Date ISO de milieu de fenêtre (pour le tri dans l'admin) */
  targetISO: string;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function iso(d: Date) {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
}

export function formatRange(min: Date, max: Date) {
  const sameMonth = min.getMonth() === max.getMonth() && min.getFullYear() === max.getFullYear();
  const end = max.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const start = sameMonth ? String(min.getDate()) : min.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return `entre le ${start} et le ${end}`;
}

export function estimateDelivery(settings: ShopSettings, method: DeliveryMethodId, express: boolean, from = new Date()): DeliveryEstimate {
  const productionDays = express && settings.expressEnabled ? settings.expressLeadDays : settings.leadDays;
  const shippingDays = method === 'handover' ? 0 : settings.shippingDays;
  const total = productionDays + shippingDays;
  const min = addDays(from, Math.max(1, total - 2));
  const max = addDays(from, total + 2);
  const weeks = Math.round(total / 7);
  const short = total >= 10 ? `~${weeks} semaine${weeks > 1 ? 's' : ''}` : `~${total} jours`;
  return { min, max, productionDays, shippingDays, label: formatRange(min, max), short, targetISO: iso(addDays(from, total)) };
}

export const ORDER_STATUSES = [
  { id: 'pending', label: 'Paiement en attente', short: 'En attente', tone: 'gray', icon: 'ri-time-line' },
  { id: 'paid', label: 'Nouvelle commande', short: 'Payée', tone: 'blue', icon: 'ri-bank-card-line' },
  { id: 'preparing', label: 'En préparation', short: 'Préparation', tone: 'amber', icon: 'ri-scissors-cut-line' },
  { id: 'ready', label: 'Prête / emballée', short: 'Prête', tone: 'violet', icon: 'ri-gift-line' },
  { id: 'shipped', label: 'Expédiée', short: 'Expédiée', tone: 'indigo', icon: 'ri-truck-line' },
  { id: 'delivered', label: 'Livrée', short: 'Livrée', tone: 'green', icon: 'ri-checkbox-circle-line' },
  { id: 'cancelled', label: 'Annulée', short: 'Annulée', tone: 'red', icon: 'ri-close-circle-line' },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]['id'];

export const PAID_STATUSES: OrderStatus[] = ['paid', 'preparing', 'ready', 'shipped', 'delivered'];
