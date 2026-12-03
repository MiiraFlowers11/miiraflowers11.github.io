export type FlowerColor = 'rose' | 'rouge' | 'bleu' | 'blanc' | null;
export type LeafType =
  | 'blanc-simple'
  | 'blanc-dore'
  | 'noir-simple'
  | 'noir-dore'
  | 'blanc-bordure-blanc'
  | 'blanc-mate'
  | 'noir-mate'
  | 'noir-bordure-noir'
  | 'rose-mate'
  | 'rose-bordure-rose'
  | 'rose-bordure-dore';

export interface FlowerPosition {
  x: number;
  y: number;
  size: number;
  totalRadius: number;
}

export interface Supplement {
  id: string;
  name: string;
  price: number;
  placeable?: boolean; // le client choisit sur quelle(s) fleur(s) le poser
  wholeBouquet?: boolean; // posé sur TOUTES les roses (pas de choix fleur par fleur)
  icon?: string; // icône pour l'affichage sur la fleur
  flowerEquivalent?: number; // nombre de fleurs équivalentes en longueur (pour broche-birthday = 3)
}

/** Extras appliqués à tout le bouquet (tout ou rien) — un seul type de broche à la fois. */
export const WHOLE_BOUQUET_SUPPLEMENTS = ['broche-diamant', 'broche-perle'];

/** Emplacements effectifs : les extras « tout le bouquet » couvrent toutes les roses. */
export function withWholeBouquetPlacements(
  placements: Record<string, number[]>,
  selected: string[],
  size: number,
): Record<string, number[]> {
  const out = { ...placements };
  WHOLE_BOUQUET_SUPPLEMENTS.forEach((id) => {
    if (selected.includes(id)) out[id] = Array.from({ length: size }, (_, i) => i);
    else delete out[id];
  });
  return out;
}

export const FLOWER_COLORS = [
  { id: 'rose' as const, name: 'Rose', hex: '#F4A0B0' },
  { id: 'rouge' as const, name: 'Rouge', hex: '#9E1A2E' },
  { id: 'bleu' as const, name: 'Bleu', hex: '#4169E1' },
  { id: 'blanc' as const, name: 'Blanc', hex: '#FFFFFF' },
];

export const SUPPLEMENTS: Supplement[] = [
  { id: 'initial', name: 'Initiale', price: 6, placeable: false },
  { id: 'paillette', name: 'Paillettes', price: 3, placeable: false },
  { id: 'broche-diamant', name: 'Broches en diamant (tout le bouquet)', price: 3, placeable: false, wholeBouquet: true, icon: 'ri-vip-diamond-line' },
  { id: 'collerette', name: 'Collerette', price: 3, placeable: false, icon: 'ri-flower-line' },
  { id: 'perso-ruban', name: 'Banderole personnalisée', price: 7, placeable: false },
  { id: 'broche-birthday', name: 'Broche « Happy Birthday »', price: 2, placeable: true, icon: 'ri-cake-line', flowerEquivalent: 3 },
  { id: 'broche-perle', name: 'Broches en perle (tout le bouquet)', price: 3, placeable: false, wholeBouquet: true, icon: 'ri-donut-chart-line' },
  { id: 'papillon', name: 'Papillon', price: 2, placeable: true, icon: 'ri-bug-line' },
  { id: 'led', name: 'LED', price: 5, placeable: false, icon: 'ri-lightbulb-line' },
  { id: 'emballage-cadeau', name: 'Emballage cadeau', price: 10, placeable: false, icon: 'ri-gift-2-line' },
  { id: 'noeud-ruban', name: 'Nœud papillon en ruban', price: 2, placeable: true, icon: 'ri-gift-2-line' },
  { id: 'peluche-incruste', name: 'Peluche incrustée', price: 10, placeable: false, icon: 'ri-bear-smile-line' },
  { id: 'grand-noeud-perle', name: 'Grand nœud papillon en perle', price: 5, placeable: true, icon: 'ri-award-line' },
  { id: 'couronne', name: 'Couronne', price: 5, placeable: true, icon: 'ri-vip-crown-line' },
  { id: 'mini-peluche', name: 'Mini peluche', price: 3, placeable: true, icon: 'ri-heart-smile-line' },
];

export const LEAF_TYPES: {
  id: LeafType;
  name: string;
  color: string;
  border: string;
  textColor: string;
  matte?: boolean;
}[] = [
  { id: 'blanc-simple', name: 'Blanc', color: '#FFFFFF', border: 'none', textColor: '#4A4A4A' },
  { id: 'blanc-dore', name: 'Blanc bordure dorée', color: '#FFFFFF', border: '#D4AF37', textColor: '#4A4A4A' },
  { id: 'blanc-bordure-blanc', name: 'Blanc bordure blanche', color: '#FFFFFF', border: '#FFFFFF', textColor: '#4A4A4A' },
  { id: 'blanc-mate', name: 'Blanc mat', color: '#F3EFEA', border: 'none', textColor: '#4A4A4A', matte: true },
  { id: 'noir-simple', name: 'Noir', color: '#2C2C2C', border: 'none', textColor: '#FFFFFF' },
  { id: 'noir-dore', name: 'Noir bordure dorée', color: '#2C2C2C', border: '#D4AF37', textColor: '#FFFFFF' },
  { id: 'noir-bordure-noir', name: 'Noir bordure noire', color: '#2C2C2C', border: '#2C2C2C', textColor: '#FFFFFF' },
  { id: 'noir-mate', name: 'Noir mat', color: '#2C2C2C', border: 'none', textColor: '#FFFFFF', matte: true },
  { id: 'rose-mate', name: 'Rose mat', color: '#E3AAB3', border: 'none', textColor: '#FFFFFF', matte: true },
  { id: 'rose-bordure-dore', name: 'Rose bordure dorée', color: '#F4A0B0', border: '#D4AF37', textColor: '#FFFFFF' },
  { id: 'rose-bordure-rose', name: 'Rose bordure rose', color: '#F4A0B0', border: '#F4A0B0', textColor: '#FFFFFF' },
];

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const SIZE_OPTIONS = [
  { value: 1, label: '1 fleur', price: '4€', unitPrice: 4 },
  { value: 5, label: '5 roses', price: '17€', unitPrice: 17 / 5 },
  { value: 10, label: '10 roses', price: '25€', unitPrice: 25 / 10 },
  { value: 15, label: '15 roses', price: '33€', unitPrice: 33 / 15 },
  { value: 20, label: '20 roses', price: '42€', unitPrice: 42 / 20 },
  { value: 25, label: '25 roses', price: '50€', unitPrice: 50 / 25 },
  { value: 30, label: '30 roses', price: '59€', unitPrice: 59 / 30 },
];

export function getColorHex(color: FlowerColor): string {
  const found = FLOWER_COLORS.find(c => c.id === color);
  return found ? found.hex : '#D1D1D1';
}

/**
 * Generates the positions for a given number of flowers.
 * Handles edge‑cases (negative or non‑integer counts) gracefully.
 */
export function generateAllPositions(count: number): FlowerPosition[] {
  // Basic validation – negative or non‑integer counts are treated as 0
  if (!Number.isFinite(count) || count <= 0) return [];

  const flowerSize = 68;
  const spacing = flowerSize * 0.82;

  // ----- Simple predefined layouts -----
  if (count === 1) {
    return [{ x: 0, y: 0, size: flowerSize, totalRadius: flowerSize / 2 + 18 }];
  }

  if (count === 2) {
    const sp = flowerSize * 0.8;
    const totalRadius = sp / 2 + flowerSize / 2 + 18;
    return [
      { x: -sp / 2, y: 0, size: flowerSize, totalRadius },
      { x: sp / 2, y: 0, size: flowerSize, totalRadius },
    ];
  }

  // ----- Complex preset configurations -----
  const positions: { x: number; y: number }[] = [];

  if (count === 10) {
    const outerCount = 9;
    const outerRadius = (outerCount * spacing) / (2 * Math.PI);
    positions.push({ x: 0, y: 0 });
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
    }
    const totalRadius = outerRadius + flowerSize / 2 + 22;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  if (count === 15) {
    // 1 centre + 6 anneau intérieur + 8 anneau extérieur = 15
    const innerCount = 6;
    const outerCount = 8;
    const outerRadius = (outerCount * spacing * 1.65) / (2 * Math.PI);
    const innerRadius = outerRadius * 0.52;
    positions.push({ x: 0, y: 0 });
    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * innerRadius, y: Math.sin(angle) * innerRadius });
    }
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2 - Math.PI / 2 + Math.PI / outerCount;
      positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
    }
    const totalRadius = outerRadius + flowerSize / 2 + 22;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  if (count === 20) {
    // Fleurs qui se touchent : distance entre centres = flowerSize
    // Anneau intérieur (6 fleurs) : innerRadius = flowerSize / (2 * sin(π/6)) = flowerSize
    // Anneau extérieur (13 fleurs) : outerRadius = innerRadius + flowerSize (tangent à l'anneau intérieur)
    const innerRadius = flowerSize; // 68px — centre touche l'anneau intérieur
    const outerRadius = innerRadius + flowerSize; // 136px — anneau intérieur touche l'anneau extérieur
    const innerCount = 6;
    const outerCount = 13;

    positions.push({ x: 0, y: 0 });
    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * innerRadius, y: Math.sin(angle) * innerRadius });
    }
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2 - Math.PI / 2 + Math.PI / outerCount;
      positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
    }
    const totalRadius = outerRadius + flowerSize / 2 + 22;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  if (count === 25) {
    // Même style que 20 roses : fleurs qui se touchent
    // 1 centre + 7 anneau intérieur + 17 anneau extérieur = 25
    // innerRadius : distance centre→anneau intérieur = flowerSize (fleurs se touchent)
    // outerRadius : innerRadius + flowerSize (anneau intérieur touche anneau extérieur)
    const innerRadius = flowerSize;
    const outerRadius = innerRadius + flowerSize;
    const innerCount = 7;
    const outerCount = 17;

    positions.push({ x: 0, y: 0 });
    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * innerRadius, y: Math.sin(angle) * innerRadius });
    }
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2 - Math.PI / 2 + Math.PI / outerCount;
      positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
    }
    const totalRadius = outerRadius + flowerSize / 2 + 22;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  if (count === 24) {
    const innerCount = 7;
    const outerCount = 16;
    const outerRadius = (outerCount * spacing) / (2 * Math.PI);
    const innerRadius = outerRadius * 0.48;
    positions.push({ x: 0, y: 0 });
    for (let i = 0; i < innerCount; i++) {
      const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2 + Math.PI / innerCount;
      positions.push({ x: Math.cos(angle) * innerRadius, y: Math.sin(angle) * innerRadius });
    }
    for (let i = 0; i < outerCount; i++) {
      const angle = (i / outerCount) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
    }
    const totalRadius = outerRadius + flowerSize / 2 + 22;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  // ----- Small circles (<= 6) -----
  if (count <= 6) {
    const outerRadius = (count * spacing) / (2 * Math.PI);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
    }
    const totalRadius = outerRadius + flowerSize / 2 + 20;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  // ----- Gros bouquets (> 30) : anneaux concentriques serrés -----
  if (count > 30) {
    const ringGap = flowerSize * 0.86;
    positions.push({ x: 0, y: 0 });
    let remaining = count - 1;
    let ring = 1;
    let lastRadius = 0;
    while (remaining > 0) {
      const radius = ring * ringGap;
      const capacity = Math.floor((2 * Math.PI * radius) / (flowerSize * 0.84));
      const n = Math.min(capacity, remaining);
      const offset = ring % 2 === 0 ? Math.PI / n : 0;
      for (let i = 0; i < n; i++) {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2 + offset;
        positions.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
      }
      remaining -= n;
      lastRadius = radius;
      ring++;
    }
    const totalRadius = lastRadius + flowerSize / 2 + 22;
    return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
  }

  // ----- General case (fallback) -----
  const innerCircleCount = Math.max(5, Math.min(Math.floor(count * 0.28), 9));
  const innerRadius = (innerCircleCount * spacing) / (2 * Math.PI);
  const outerFlowers = count - 1 - innerCircleCount;
  const outerRadius = innerRadius + spacing * 1.55;

  positions.push({ x: 0, y: 0 });

  for (let i = 0; i < innerCircleCount; i++) {
    const angle = (i / innerCircleCount) * Math.PI * 2 - Math.PI / 2;
    positions.push({ x: Math.cos(angle) * innerRadius, y: Math.sin(angle) * innerRadius });
  }

  for (let i = 0; i < outerFlowers; i++) {
    const angle = (i / outerFlowers) * Math.PI * 2 - Math.PI / 2 + Math.PI / outerFlowers;
    positions.push({ x: Math.cos(angle) * outerRadius, y: Math.sin(angle) * outerRadius });
  }

  const totalRadius = outerRadius + flowerSize / 2 + 22;
  return positions.map(p => ({ ...p, size: flowerSize, totalRadius }));
}
