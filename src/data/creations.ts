import initialeA from '@/assets/creations/initiale-a-noir-mat.webp';
import initialeB from '@/assets/creations/initiale-b-noir-translucide.webp';
import initialeS from '@/assets/creations/initiale-s-paillettes.webp';
import initialeD from '@/assets/creations/initiale-d-coeur-blanc.webp';
import pelucheM from '@/assets/creations/peluche-initiale-m.webp';
import banderole from '@/assets/creations/banderole-naomi-amin.webp';
import cerises from '@/assets/creations/bordeaux-cerises-rose.webp';
import { IS_PREVIEW } from '@/lib/preview';

export interface CreationPhoto {
  src: string;
  alt: string;
}

/** Photos des vraies créations Mira Flowers (embarquées dans le site). */
export const MY_CREATIONS: CreationPhoto[] = [
  { src: initialeA, alt: 'Initiale A, roses bordeaux, emballage noir mat' },
  { src: banderole, alt: 'Banderole « Naomi & Amin », emballage noir' },
  { src: initialeB, alt: 'Initiale B et cœur, emballage noir translucide' },
  { src: pelucheM, alt: 'Peluche et initiale M, emballage noir mat' },
  { src: initialeD, alt: 'Initiale D et cœur, roses pailletées, emballage blanc' },
  { src: initialeS, alt: 'Initiale S, roses pailletées, emballage noir' },
  { src: cerises, alt: 'Roses bordeaux, collerette perlée, emballage rose' },
];

/** Anciennes photos hébergées en ligne (affichées sur le vrai site, pas dans l'aperçu). */
const REMOTE: CreationPhoto[] = [
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/c90d76f591fa961219404bbaa0aa046a.jpeg', alt: 'Bouquet Initiales' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/12b124827e24ca173766a8ffa2cf385a.jpeg', alt: 'Douceur Bordeaux' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/feba62431768682e5b0d1dc7ef966b50.jpeg', alt: 'Élégance Noire' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/326b5bb9189c0e957b2d40928aa5a92d.jpeg', alt: 'Rêve Rose' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/abfd8cff4481ccb6f81f74ec633bfdb9.jpeg', alt: 'Cadre Moderne' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/026fda4109b91a12526e25beef572211.jpeg', alt: 'Amour Éternel' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/ceaf9cd92b3d75c16278adeae44b8e68.jpeg', alt: 'Mystère Bleu' },
  { src: 'https://static.readdy.ai/image/a17d3ae5e640a18a289681692364ae47/decf1a53fff127fda30ac6587dc9848b.jpeg', alt: 'Duo Précieux' },
];

/** Galerie complète : tes nouvelles photos d'abord. */
export const GALLERY: CreationPhoto[] = IS_PREVIEW ? MY_CREATIONS : [...MY_CREATIONS, ...REMOTE];

export const PHOTOS = { initialeA, initialeB, initialeS, initialeD, pelucheM, banderole, cerises };
