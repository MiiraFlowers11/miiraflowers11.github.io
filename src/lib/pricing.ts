import type { FlowerColor, LeafType } from '@/pages/bouquet-creator/components/bouquetData';
import { SUPPLEMENTS, FLOWER_COLORS, LEAF_TYPES } from '@/pages/bouquet-creator/components/bouquetData';
import type { DeliveryMethodId, ShopSettings } from './shopConfig';

/** Configuration complète d'un bouquet (ce qui part en commande). */
export interface BouquetConfig {
  bouquetSize: number;
  flowerColors: (FlowerColor | null)[];
  selectedLeaf: LeafType;
  selectedSupplements: string[];
  selectedLetter: string;
  supplementPlacements: Record<string, number[]>;
  ribbonText: string;
  ribbonColor: string;
  ribbonBowColor: string;
  ledColor: string;
  /** Collerette : '#FFFFFF' (blanche) ou '#1A1A1A' (noire) */
  colleretteColor?: string;
}

export interface CartItem extends BouquetConfig {
  id: string;
  quantity: number;
  unitPrice: number;
  giftMessage?: string;
  addedAt: number;
}

export const EMPTY_CONFIG: BouquetConfig = {
  bouquetSize: 1,
  flowerColors: [null],
  selectedLeaf: 'blanc-simple',
  selectedSupplements: [],
  selectedLetter: '',
  supplementPlacements: {},
  ribbonText: '',
  ribbonColor: '#2C2C2C',
  ribbonBowColor: '#E8204A',
  ledColor: '#FFFFFF',
  colleretteColor: '#FFFFFF',
};

export function formatPrice(value: number): string {
  const v = Math.round(value * 100) / 100;
  return `${v.toLocaleString('fr-FR', {
    minimumFractionDigits: v % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}€`;
}

export function formatPriceFixed(value: number): string {
  return `${(Math.round(value * 100) / 100).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

export function getSizeOptions(settings: ShopSettings) {
  return Object.entries(settings.sizePrices)
    .map(([k, price]) => ({ value: Number(k), price }))
    .filter((o) => Number.isFinite(o.value) && o.value > 0)
    .sort((a, b) => a.value - b.value);
}

export function getBasePrice(size: number, settings: ShopSettings): number {
  return settings.sizePrices[String(size)] ?? size * 3;
}

export function getSupplementPrice(id: string, settings: ShopSettings): number {
  return settings.supplementPrices[id] ?? SUPPLEMENTS.find((s) => s.id === id)?.price ?? 0;
}

export function computeUnitPrice(config: Pick<BouquetConfig, 'bouquetSize' | 'selectedSupplements'>, settings: ShopSettings): number {
  let total = getBasePrice(config.bouquetSize, settings);
  for (const id of config.selectedSupplements) total += getSupplementPrice(id, settings);
  return Math.round(total * 100) / 100;
}

export interface Quote {
  subtotal: number;
  deliveryFees: number;
  expressFee: number;
  discountAmount: number;
  total: number;
  freeShippingApplied: boolean;
}

export interface PromoInfo {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
}

export function computeQuote(
  items: CartItem[],
  settings: ShopSettings,
  deliveryMethod: DeliveryMethodId,
  express: boolean,
  promo: PromoInfo | null,
): Quote {
  const subtotal = items.reduce((s, it) => s + computeUnitPrice(it, settings) * it.quantity, 0);
  let deliveryFees = settings.delivery[deliveryMethod]?.price ?? 0;
  const freeShippingApplied =
    settings.freeShippingThreshold > 0 && subtotal >= settings.freeShippingThreshold && deliveryFees > 0;
  if (freeShippingApplied) deliveryFees = 0;
  const expressFee = express && settings.expressEnabled ? settings.expressFee : 0;
  let discountAmount = 0;
  if (promo) {
    discountAmount = promo.type === 'percent' ? (subtotal * promo.value) / 100 : Math.min(promo.value, subtotal);
  }
  discountAmount = Math.round(discountAmount * 100) / 100;
  const total = Math.max(0, Math.round((subtotal - discountAmount + deliveryFees + expressFee) * 100) / 100);
  return { subtotal: Math.round(subtotal * 100) / 100, deliveryFees, expressFee, discountAmount, total, freeShippingApplied };
}

/* ------------------------------------------------------------------ */
/*  Libellés lisibles                                                  */
/* ------------------------------------------------------------------ */

export function colorName(id: string | null): string {
  return FLOWER_COLORS.find((c) => c.id === id)?.name ?? id ?? '—';
}

export function colorHex(id: string | null): string {
  return FLOWER_COLORS.find((c) => c.id === id)?.hex ?? '#D1D1D1';
}

export function leafName(id: string): string {
  return LEAF_TYPES.find((l) => l.id === id)?.name ?? id;
}

export function supplementName(id: string): string {
  return SUPPLEMENTS.find((s) => s.id === id)?.name ?? id;
}

export function summarizeColors(colors: (string | null)[]): { id: string; count: number }[] {
  const map = new Map<string, number>();
  colors.forEach((c) => {
    if (c) map.set(c, (map.get(c) ?? 0) + 1);
  });
  return [...map.entries()].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
}

export function bouquetTitle(size: number): string {
  return size === 1 ? '1 rose éternelle' : `Bouquet de ${size} roses`;
}

/* ------------------------------------------------------------------ */
/*  Partage de création (encodage URL)                                 */
/* ------------------------------------------------------------------ */

export function encodeConfig(config: BouquetConfig): string {
  const json = JSON.stringify(config);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeConfig(encoded: string): BouquetConfig | null {
  try {
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    return sanitizeConfig(parsed);
  } catch {
    return null;
  }
}

/** Valide/normalise une configuration venant de l'extérieur (URL, localStorage). */
export function sanitizeConfig(raw: unknown): BouquetConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<BouquetConfig>;
  const size = Number(r.bouquetSize);
  if (!Number.isFinite(size) || size < 1 || size > 100) return null;
  const validColors = new Set(FLOWER_COLORS.map((c) => c.id as string));
  const colors = Array.from({ length: size }, (_, i) => {
    const c = r.flowerColors?.[i];
    return c && validColors.has(c) ? (c as FlowerColor) : null;
  });
  const validLeaves = new Set(LEAF_TYPES.map((l) => l.id as string));
  const validSupps = new Set(SUPPLEMENTS.map((s) => s.id));
  const supps = Array.isArray(r.selectedSupplements) ? r.selectedSupplements.filter((s) => validSupps.has(s)) : [];
  const placements: Record<string, number[]> = {};
  if (r.supplementPlacements && typeof r.supplementPlacements === 'object') {
    Object.entries(r.supplementPlacements).forEach(([k, v]) => {
      if (validSupps.has(k) && Array.isArray(v)) placements[k] = v.filter((n) => Number.isInteger(n) && n >= 0 && n < size);
    });
  }
  return {
    bouquetSize: size,
    flowerColors: colors,
    selectedLeaf: (r.selectedLeaf && validLeaves.has(r.selectedLeaf) ? r.selectedLeaf : 'blanc-simple') as LeafType,
    selectedSupplements: supps,
    selectedLetter: typeof r.selectedLetter === 'string' ? r.selectedLetter.slice(0, 1).toUpperCase() : '',
    supplementPlacements: placements,
    ribbonText: typeof r.ribbonText === 'string' ? r.ribbonText.slice(0, 30) : '',
    ribbonColor: r.ribbonColor === '#FFFFFF' || r.ribbonColor === '#2C2C2C' ? r.ribbonColor : '#2C2C2C',
    ribbonBowColor: typeof r.ribbonBowColor === 'string' ? r.ribbonBowColor : '#E8204A',
    ledColor: '#FFFFFF', // LED toujours blanches
    colleretteColor: r.colleretteColor === '#1A1A1A' ? '#1A1A1A' : '#FFFFFF',
  };
}

/** Vérifie qu'une configuration est prête à être commandée. */
export function validateConfig(config: BouquetConfig): string[] {
  const issues: string[] = [];
  const missing = config.flowerColors.filter((c) => !c).length;
  if (missing > 0) issues.push(`${missing} rose${missing > 1 ? 's' : ''} sans couleur`);
  if (config.selectedSupplements.includes('initial') && !config.selectedLetter) issues.push("Choisissez la lettre de l'initiale");
  if (config.selectedSupplements.includes('perso-ruban') && !config.ribbonText.trim()) issues.push('Écrivez le message du ruban');
  return issues;
}
