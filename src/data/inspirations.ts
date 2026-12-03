import type { BouquetConfig } from '@/lib/pricing';
import type { FlowerColor } from '@/pages/bouquet-creator/components/bouquetData';
import { PHOTOS } from './creations';

/**
 * Modèles prêts à commander (« Inspirations »), tirés des vraies créations
 * Mira Flowers. Ils ouvrent le créateur pré-rempli : le client peut commander
 * tel quel ou ajuster (lettre, prénoms, taille…).
 */
export interface Inspiration {
  id: string;
  name: string;
  tagline: string;
  occasion: string;
  /** Photo réelle du modèle */
  photo?: string;
  config: BouquetConfig;
}

function fill(size: number, color: FlowerColor): FlowerColor[] {
  return new Array(size).fill(color);
}

function base(partial: Partial<BouquetConfig> & { bouquetSize: number; flowerColors: (FlowerColor | null)[] }): BouquetConfig {
  return {
    selectedLeaf: 'noir-mate',
    selectedSupplements: [],
    selectedLetter: '',
    supplementPlacements: {},
    ribbonText: '',
    ribbonColor: '#2C2C2C',
    ribbonBowColor: '#E8204A',
    ledColor: '#FFFFFF',
    ...partial,
  };
}

export const INSPIRATIONS: Inspiration[] = [
  {
    id: 'initiale-noir-mat',
    name: 'L’Initiale',
    tagline: 'Roses bordeaux, initiale blanche',
    occasion: 'Le best-seller',
    photo: PHOTOS.initialeA,
    config: base({ bouquetSize: 20, flowerColors: fill(20, 'rouge'), selectedLeaf: 'noir-mate', selectedSupplements: ['initial'], selectedLetter: 'A' }),
  },
  {
    id: 'banderole-prenoms',
    name: 'Nos Prénoms',
    tagline: 'Banderole noire personnalisée',
    occasion: 'Couple / anniversaire',
    photo: PHOTOS.banderole,
    config: base({
      bouquetSize: 25,
      flowerColors: fill(25, 'rouge'),
      selectedLeaf: 'noir-bordure-noir',
      selectedSupplements: ['perso-ruban'],
      ribbonText: 'Naomi & Amin',
      ribbonColor: '#2C2C2C',
    }),
  },
  {
    id: 'peluche-initiale',
    name: 'Le Doudou',
    tagline: 'Peluche incrustée et initiale',
    occasion: 'Cadeau qui fait craquer',
    photo: PHOTOS.pelucheM,
    config: base({ bouquetSize: 20, flowerColors: fill(20, 'rouge'), selectedLeaf: 'noir-mate', selectedSupplements: ['peluche-incruste', 'initial'], selectedLetter: 'M' }),
  },
  {
    id: 'initiale-paillettes',
    name: 'L’Étincelle',
    tagline: 'Roses pailletées, initiale blanche',
    occasion: 'Saint-Valentin',
    photo: PHOTOS.initialeS,
    config: base({ bouquetSize: 30, flowerColors: fill(30, 'rouge'), selectedLeaf: 'noir-bordure-noir', selectedSupplements: ['paillette', 'initial'], selectedLetter: 'S' }),
  },
  {
    id: 'initiale-blanc',
    name: 'Le Contraste',
    tagline: 'Roses pailletées, emballage blanc',
    occasion: 'Anniversaire',
    photo: PHOTOS.initialeD,
    config: base({ bouquetSize: 25, flowerColors: fill(25, 'rouge'), selectedLeaf: 'blanc-simple', selectedSupplements: ['paillette', 'initial'], selectedLetter: 'D' }),
  },
  {
    id: 'douceur-rose',
    name: 'Douceur',
    tagline: 'Roses bordeaux, collerette perlée',
    occasion: 'Pour elle',
    photo: PHOTOS.cerises,
    config: base({ bouquetSize: 25, flowerColors: fill(25, 'rouge'), selectedLeaf: 'rose-bordure-rose', selectedSupplements: ['collerette'] }),
  },
];
