import { useState, useMemo, useRef, useCallback, useEffect, Suspense, lazy, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BouquetPreview from './components/BouquetPreview';
import RoseSVG from './components/RoseSVG';
import {
  FlowerColor,
  LeafType,
  SUPPLEMENTS,
  LEAF_TYPES,
  FLOWER_COLORS,
  LETTERS,
  generateAllPositions,
  WHOLE_BOUQUET_SUPPLEMENTS,
  withWholeBouquetPlacements,
} from './components/bouquetData';
import { useStock } from '../../hooks/useStock';
import SeoHead from '../../components/feature/SeoHead';
import JsonLd from '../../components/feature/JsonLd';
import { useCart, useShopSettings } from '@/context/ShopContext';
import { CartButton } from '@/components/shop/SiteChrome';
import { BANNER_COLORS, DEFAULT_BANNER_COLOR, LED_COLOR, estimateDelivery, isBannerColor } from '@/lib/shopConfig';
import MiniBouquet from '@/components/shop/MiniBouquet';
import { INSPIRATIONS } from '@/data/inspirations';
import {
  type BouquetConfig,
  computeUnitPrice,
  decodeConfig,
  encodeConfig,
  formatPrice,
  getBasePrice,
  getSizeOptions,
  getSupplementPrice,
  sanitizeConfig,
  validateConfig,
} from '@/lib/pricing';

const Bouquet3D = lazy(() => import('@/components/three/Bouquet3D'));

function Loading3D({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
      <div className="w-10 h-10 rounded-full border-2 border-[#F4C2C2] border-t-[#D4949C] animate-spin" />
      <span className="text-xs text-[#4A4A4A]/50">Préparation de la 3D…</span>
    </div>
  );
}

const DRAFT_KEY = 'mira_creator_draft_v1';

function readDraft(): BouquetConfig | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? sanitizeConfig(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Étape guidée                                                       */
/* ------------------------------------------------------------------ */
const STEPS = [
  { id: 'size', label: 'Roses', icon: 'ri-flower-line', num: 1 },
  { id: 'colors', label: 'Couleurs', icon: 'ri-palette-line', num: 2 },
  { id: 'leaves', label: 'Feuilles', icon: 'ri-leaf-line', num: 3 },
  { id: 'supplements', label: 'Extras', icon: 'ri-sparkling-line', num: 4 },
] as const;

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://miiraflowers11.github.io';

const bouquetCreatorJsonLd: Record<string, unknown> = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/bouquet-sur-mesure`,
      url: `${SITE_URL}/bouquet-sur-mesure`,
      name: 'Créateur de Bouquet Sur-Mesure | Mira Flowers',
      description:
        'Créez votre bouquet de fleurs éternelles sur-mesure en ligne. Choisissez vos couleurs, votre taille et vos extras. Livraison partout en France.',
      inLanguage: 'fr-FR',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Bouquet Sur-Mesure', item: `${SITE_URL}/bouquet-sur-mesure` },
        ],
      },
    },
    {
      '@type': 'Service',
      '@id': `${SITE_URL}/bouquet-sur-mesure#service`,
      name: 'Création de Bouquet de Fleurs Éternelles Sur-Mesure',
      description:
        'Service de création de bouquets de fleurs éternelles personnalisés. Choisissez le nombre de roses, les couleurs, l\'emballage et les extras.',
      provider: { '@id': `${SITE_URL}/#business` },
      areaServed: { '@type': 'Country', name: 'France' },
      url: `${SITE_URL}/bouquet-sur-mesure`,
    },
  ],
};

export default function BouquetCreatorPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings } = useShopSettings();
  const cart = useCart();

  // Configuration initiale : lien partagé (?design=) > brouillon local > vide
  const initial = useMemo<BouquetConfig | null>(() => {
    const shared = searchParams.get('design');
    if (shared) return decodeConfig(shared);
    return readDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const editingId = searchParams.get('edit');

  const [flowerColors, setFlowerColors] = useState<(FlowerColor | null)[]>(initial?.flowerColors ?? [null]);
  const [selectedFlowerIndex, setSelectedFlowerIndex] = useState<number | null>(null);
  const [selectedSupplements, setSelectedSupplements] = useState<string[]>(initial?.selectedSupplements ?? []);
  const [selectedLeaf, setSelectedLeaf] = useState<LeafType>(initial?.selectedLeaf ?? 'blanc-simple');
  const [bouquetSize, setBouquetSize] = useState<number>(initial?.bouquetSize ?? 1);
  const [previewWidth, setPreviewWidth] = useState(0);
  const [selectedLetter, setSelectedLetter] = useState<string>(initial?.selectedLetter ?? '');
  const [activePaintColor, setActivePaintColor] = useState<FlowerColor | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>(initial ? 'colors' : 'size');
  const [bowFlowerIndices, setBowFlowerIndices] = useState<number[]>([]);
  const [bowPlacementMode, setBowPlacementMode] = useState(false);
  const [showStockWarning, setShowStockWarning] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(() => {
    if (initial) return false;
    try {
      return localStorage.getItem('mira_creator_guide_seen') !== '1';
    } catch {
      return true;
    }
  });
  const [ribbonText, setRibbonText] = useState<string>(initial?.ribbonText ?? '');
  // LED : couleur imposée (blanc), aucun choix possible
  const ledColor = LED_COLOR;
  const [colleretteColor, setColleretteColor] = useState<string>(initial?.colleretteColor === '#1A1A1A' ? '#1A1A1A' : '#FFFFFF');
  const [ribbonColor, setRibbonColor] = useState<string>(isBannerColor(initial?.ribbonColor) ? initial!.ribbonColor : DEFAULT_BANNER_COLOR);
  const [ribbonBowColor, setRibbonBowColor] = useState<string>(initial?.ribbonBowColor ?? '#E8204A');

  // Nouveau: état pour le placement des suppléments
  const [supplementPlacements, setSupplementPlacements] = useState<Record<string, number[]>>(initial?.supplementPlacements ?? {});
  const [placementMode, setPlacementMode] = useState<{ supplementId: string } | null>(null);

  // Commande
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [showIssues, setShowIssues] = useState(false);
  const [showInspirations, setShowInspirations] = useState(false);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  /* ---------- Configuration courante (source pour panier / partage / brouillon) ---------- */
  const currentConfig = useMemo<BouquetConfig>(
    () => ({
      bouquetSize,
      flowerColors: Array.from({ length: bouquetSize }, (_, i) => flowerColors[i] ?? null),
      selectedLeaf,
      selectedSupplements,
      selectedLetter,
      supplementPlacements: withWholeBouquetPlacements(supplementPlacements, selectedSupplements, bouquetSize),
      ribbonText,
      ribbonColor,
      ribbonBowColor,
      ledColor,
      colleretteColor,
    }),
    [bouquetSize, flowerColors, selectedLeaf, selectedSupplements, selectedLetter, supplementPlacements, ribbonText, ribbonColor, ribbonBowColor, ledColor, colleretteColor],
  );

  // Sauvegarde automatique du brouillon
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(currentConfig));
    } catch {
      /* ignore */
    }
  }, [currentConfig]);

  const loadConfig = useCallback((cfg: BouquetConfig) => {
    setBouquetSize(cfg.bouquetSize);
    setFlowerColors(cfg.flowerColors);
    setSelectedLeaf(cfg.selectedLeaf);
    setSelectedSupplements(cfg.selectedSupplements);
    setSelectedLetter(cfg.selectedLetter);
    setSupplementPlacements(cfg.supplementPlacements);
    setRibbonText(cfg.ribbonText);
    setRibbonColor(isBannerColor(cfg.ribbonColor) ? cfg.ribbonColor : DEFAULT_BANNER_COLOR);
    setRibbonBowColor(cfg.ribbonBowColor);
    // ledColor : toujours blanc
    setColleretteColor(cfg.colleretteColor === '#1A1A1A' ? '#1A1A1A' : '#FFFFFF');
    setSelectedFlowerIndex(null);
    setPlacementMode(null);
    setActivePaintColor(null);
    setShowIssues(false);
  }, []);

  const configIssues = useMemo(() => validateConfig(currentConfig), [currentConfig]);
  const unitPrice = useMemo(() => computeUnitPrice(currentConfig, settings), [currentConfig, settings]);

  const handleAddToCart = useCallback(() => {
    if (configIssues.length > 0) {
      setShowIssues(true);
      flash(configIssues[0]);
      return;
    }
    if (editingId && cart.items.some((it) => it.id === editingId)) {
      cart.update(editingId, { ...currentConfig, quantity });
      cart.open();
      setSearchParams({}, { replace: true });
    } else {
      cart.add({ ...currentConfig, quantity });
    }
    setShowIssues(false);
    setQuantity(1);
  }, [configIssues, editingId, cart, currentConfig, quantity, flash, setSearchParams]);

  const handleShare = useCallback(async () => {
    const url = `${window.location.origin}${window.location.pathname}?design=${encodeConfig(currentConfig)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Mon bouquet Mira Flowers', text: 'Regarde le bouquet que j’ai créé 💐', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      flash('Lien copié ! Partagez-le à qui vous voulez 💌');
    } catch {
      /* partage annulé */
    }
  }, [currentConfig, flash]);

  const handleReset = useCallback(() => {
    loadConfig({
      bouquetSize,
      flowerColors: new Array(bouquetSize).fill(null),
      selectedLeaf: 'blanc-simple',
      selectedSupplements: [],
      selectedLetter: '',
      supplementPlacements: {},
      ribbonText: '',
      ribbonColor: DEFAULT_BANNER_COLOR,
      ribbonBowColor: '#E8204A',
      ledColor: '#FFFFFF',
    });
    setExpandedSection('colors');
  }, [bouquetSize, loadConfig]);

  // Un seul aperçu monté à la fois (évite les doublons d'identifiants SVG
  // qui faisaient disparaître certains dégradés sur ordinateur)
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  /* ---------- Vue 3D ---------- */
  const [view3D, setView3D] = useState<boolean>(() => {
    try {
      return localStorage.getItem('mira_creator_view') !== '2d';
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('mira_creator_view', view3D ? '3d' : '2d');
    } catch {
      /* ignore */
    }
  }, [view3D]);

  const renderViewToggle = (cls: string) => (
    <div className={`${cls} inline-flex p-1 rounded-full bg-white/85 backdrop-blur shadow-md ring-1 ring-[#F4C2C2]/40`}>
      {[
        { v: false, label: '2D', icon: 'ri-shape-line' },
        { v: true, label: '3D', icon: 'ri-box-3-line' },
      ].map((o) => (
        <button
          key={o.label}
          type="button"
          onClick={() => setView3D(o.v)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all ${
            view3D === o.v ? 'bg-[#2A2428] text-white shadow' : 'text-[#4A4A4A]/60 hover:text-[#D4949C]'
          }`}
          aria-pressed={view3D === o.v}
        >
          <i className={o.icon} /> {o.label}
        </button>
      ))}
    </div>
  );

  const is3DInteractive = activePaintColor !== null || placementMode !== null || bowPlacementMode;
  const paintHex = activePaintColor ? FLOWER_COLORS.find((c) => c.id === activePaintColor)?.hex ?? null : null;

  const previewRef = useRef<HTMLDivElement>(null);
  const mobilePreviewRef = useRef<HTMLDivElement>(null);
  const mobilePreviewScrollRef = useRef<HTMLDivElement>(null);

  // Use Supabase stock hook
  const { stock: stockData, loading: stockLoading } = useStock();

  // Helper function to check if item is in stock
  const isInStock = useCallback((id: string): boolean => {
    const item = stockData.find((s) => s.id === id);
    return item ? item.status === 'in-stock' && item.quantity > 0 : true;
  }, [stockData]);

  /* ---------- « Surprends-moi » : bouquets classiques de la maison (une seule couleur de roses) ---------- */
  const handleSurprise = useCallback(() => {
    // Modèles inspirés des créations Mira Flowers. `w` = poids (plus c'est haut, plus il sort souvent).
    // Uniquement des variantes des vraies créations Mira (photos de la boutique)
    const presets: { w: number; color: FlowerColor; leaves: LeafType[]; extras: string[]; label: string }[] = [
      { w: 6, color: 'rouge', leaves: ['noir-mate', 'noir-bordure-noir'], extras: ['initial'], label: 'roses rouges, emballage noir et initiale' },
      { w: 3, color: 'rouge', leaves: ['noir-bordure-noir', 'noir-mate'], extras: ['paillette', 'initial'], label: 'roses pailletées, emballage noir et initiale' },
      { w: 2, color: 'rouge', leaves: ['blanc-simple', 'blanc-mate'], extras: ['paillette', 'initial'], label: 'roses pailletées, emballage blanc et initiale' },
      { w: 2, color: 'rouge', leaves: ['noir-mate'], extras: ['peluche-incruste', 'initial'], label: 'peluche, roses rouges et initiale' },
      { w: 1, color: 'rouge', leaves: ['rose-bordure-rose', 'rose-mate'], extras: ['collerette'], label: 'roses rouges, emballage rose et collerette perlée' },
      { w: 1, color: 'rouge', leaves: ['noir-bordure-noir', 'noir-mate'], extras: [], label: 'roses rouges, emballage noir' },
    ];
    const usable = presets.filter((p) => isInStock(p.color as string) && p.leaves.some((l) => isInStock(l)));
    const pool = usable.length ? usable : presets;
    let pick = Math.random() * pool.reduce((s, p) => s + p.w, 0);
    const preset = pool.find((p) => (pick -= p.w) < 0) ?? pool[0];
    const leaves = preset.leaves.filter((l) => isInStock(l));
    const leaf = (leaves.length ? leaves : preset.leaves)[Math.floor(Math.random() * (leaves.length || preset.leaves.length))];
    const sizeOpts = getSizeOptions(settings).map((o) => o.value).filter((v) => v >= 10 && v <= 30);
    const size = bouquetSize >= 5 ? bouquetSize : sizeOpts[Math.floor(Math.random() * sizeOpts.length)] ?? 20;
    const extras = preset.extras.filter((s) => isInStock(s));
    const letters = 'AMSLJNKCDE';
    const letter = extras.includes('initial') ? letters[Math.floor(Math.random() * letters.length)] : '';
    loadConfig({
      bouquetSize: size,
      flowerColors: new Array(size).fill(preset.color),
      selectedLeaf: leaf,
      selectedSupplements: extras,
      selectedLetter: letter,
      supplementPlacements: {},
      ribbonText: '',
      ribbonColor: DEFAULT_BANNER_COLOR,
      ribbonBowColor: '#E8204A',
      ledColor: '#FFFFFF',
    });
    setExpandedSection('colors');
    flash(`✨ Idée : ${preset.label}${letter ? ` « ${letter} »` : ''}. Modifiez ce que vous voulez.`);
  }, [isInStock, settings, bouquetSize, loadConfig, flash]);

  // Handler de changement de taille — synchrone et instantané
  const handleSizeChange = useCallback((newSize: number) => {
    setBouquetSize(newSize);
    setFlowerColors((prev) => {
      const newColors = new Array(newSize).fill(null);
      for (let i = 0; i < Math.min(prev.length, newSize); i++) {
        newColors[i] = prev[i];
      }
      const usedColors = [...new Set(prev.filter((c): c is FlowerColor => c !== null))];
      if (usedColors.length === 1) {
        const singleColor = usedColors[0];
        // Respect stock limit: count already placed, fill only up to max available
        const stockItem = stockData.find((s) => s.id === singleColor);
        const maxAvailable = stockItem ? stockItem.quantity : newSize;
        const alreadyPlaced = newColors.filter((c) => c === singleColor).length;
        let canStillAdd = maxAvailable - alreadyPlaced;
        return newColors.map((c) => {
          if (c !== null) return c;
          if (canStillAdd > 0) {
            canStillAdd--;
            return singleColor;
          }
          return null;
        });
      }
      return newColors;
    });
    setSelectedFlowerIndex(null);
    setBowFlowerIndices([]);
    setBowPlacementMode(false);
    setSupplementPlacements({});
    setPlacementMode(null);
  }, [stockData]);

  const uniqueUsedColors = useMemo(
    () => [...new Set(flowerColors.filter((c): c is FlowerColor => c !== null))],
    [flowerColors],
  );

  const showGlitter = selectedSupplements.includes('paillette');
  const showBow = selectedSupplements.includes('noeud');
  const showInitial = selectedSupplements.includes('initial');
  const showCollerette = selectedSupplements.includes('collerette');
  const showLed = selectedSupplements.includes('led');
  const showPeluche = selectedSupplements.includes('peluche-incruste');
  const showRibbon = selectedSupplements.includes('perso-ruban');
  const showGiftWrap = selectedSupplements.includes('emballage-cadeau');

  const coloredCount = flowerColors.filter((c) => c !== null).length;
  const remainingCount = bouquetSize - coloredCount;

  /* ---------- Scroll vers l'aperçu sur mobile — UNIQUEMENT après choix final ---------- */
  const scrollToPreview = useCallback(() => {
    if (window.innerWidth < 1024 && mobilePreviewScrollRef.current) {
      mobilePreviewScrollRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  /* ---------- Paint color ---------- */
  const handleSelectPaintColor = useCallback(
    (color: FlowerColor) => {
      // Check if color is in stock
      if (!isInStock(color)) {
        return;
      }

      // Exit bow placement mode if active
      if (bowPlacementMode) setBowPlacementMode(false);
      // Exit supplement placement mode if active
      if (placementMode) setPlacementMode(null);

      const hasAnyColor = flowerColors.some((c) => c !== null);
      if (!hasAnyColor) {
        // Check stock limit: can't fill all if stock is less than bouquetSize
        const stockItem = stockData.find((s) => s.id === color);
        const maxAvailable = stockItem ? stockItem.quantity : 0;
        if (maxAvailable < bouquetSize) {
          // Fill only up to available stock
          const newColors = new Array(bouquetSize).fill(null);
          for (let i = 0; i < Math.min(maxAvailable, bouquetSize); i++) {
            newColors[i] = color;
          }
          setFlowerColors(newColors);
          setActivePaintColor(color);
          setShowStockWarning(
            `Stock limité : seulement ${maxAvailable} ${color} disponible${maxAvailable > 1 ? 's' : ''}. Complétez avec une autre couleur.`,
          );
          setTimeout(() => setShowStockWarning(null), 5000);
          scrollToPreview();
          return;
        }
        setFlowerColors(new Array(bouquetSize).fill(color));
        setActivePaintColor(color);
        scrollToPreview(); // final choice: first fill
        return;
      }
      if (activePaintColor === color) return;
      setActivePaintColor(color);
      // Don't scroll here — just selecting a paint brush, not a final action
    },
    [
      bouquetSize,
      flowerColors,
      activePaintColor,
      scrollToPreview,
      bowPlacementMode,
      placementMode,
      stockData,
      isInStock,
    ],
  );

  const handleFlowerClick = useCallback(
    (index: number) => {
      // Supplement placement mode: toggle supplement on this flower
      if (placementMode) {
        setSupplementPlacements((prev) => {
          const current = prev[placementMode.supplementId] || [];
          if (current.includes(index)) {
            // Remove from this flower
            return {
              ...prev,
              [placementMode.supplementId]: current.filter((i) => i !== index),
            };
          }
          // Add to this flower
          return {
            ...prev,
            [placementMode.supplementId]: [...current, index],
          };
        });
        scrollToPreview();
        return;
      }

      // Bow placement mode: toggle bow on this flower
      if (bowPlacementMode) {
        setBowFlowerIndices((prev) => {
          if (prev.includes(index)) return prev; // already has a bow
          return [...prev, index];
        });
        setBowPlacementMode(false);
        scrollToPreview();
        return;
      }

      setSelectedFlowerIndex(index);
      if (activePaintColor) {
        // Check stock limit before painting
        const stockItem = stockData.find((s) => s.id === activePaintColor);
        const maxAvailable = stockItem ? stockItem.quantity : 0;
        const currentCountOfColor = flowerColors.filter((c) => c === activePaintColor).length;
        // If this flower already has this color, allow (no change)
        if (flowerColors[index] === activePaintColor) return;
        // Check if adding one more would exceed stock
        if (currentCountOfColor >= maxAvailable) {
          setShowStockWarning(
            `Stock épuisé pour cette couleur ! Maximum ${maxAvailable} disponible${maxAvailable > 1 ? 's' : ''}.`,
          );
          setTimeout(() => setShowStockWarning(null), 4000);
          return;
        }
        setFlowerColors((prev) => {
          const next = [...prev];
          next[index] = activePaintColor;
          return next;
        });
      }
    },
    [activePaintColor, bowPlacementMode, placementMode, scrollToPreview, stockData, flowerColors],
  );

  const handleFillAll = useCallback(
    (colorId: string) => {
      const colour = FLOWER_COLORS.find((c) => c.id === colorId);
      if (!colour) return;
      // Check stock limit
      const stockItem = stockData.find((s) => s.id === colorId);
      const maxAvailable = stockItem ? stockItem.quantity : 0;
      const currentCountOfColor = flowerColors.filter((c) => c === colour.id).length;
      const remainingSlots = flowerColors.filter((c) => c === null).length;
      const canFill = Math.min(remainingSlots, maxAvailable - currentCountOfColor);

      if (canFill <= 0) {
        setShowStockWarning(
          `Stock épuisé pour ${colour.name} ! Maximum ${maxAvailable} disponible${maxAvailable > 1 ? 's' : ''}.`,
        );
        setTimeout(() => setShowStockWarning(null), 4000);
        return;
      }

      if (canFill < remainingSlots) {
        setShowStockWarning(
          `Stock limité : seulement ${canFill} ${colour.name} ajoutée${canFill > 1 ? 's' : ''} (stock: ${maxAvailable}).`,
        );
        setTimeout(() => setShowStockWarning(null), 5000);
      }

      let filled = 0;
      setFlowerColors((prev) =>
        prev.map((c) => {
          if (c === null && filled < canFill) {
            filled++;
            return colour.id as FlowerColor;
          }
          return c;
        }),
      );
      scrollToPreview(); // final choice
    },
    [scrollToPreview, stockData, flowerColors],
  );

  const toggleSupplement = (id: string) => {
    // Check if supplement is in stock
    if (!isInStock(id)) {
      return;
    }

    // Bloquer certains suppléments incompatibles avec 1 rose
    const incompatibleWith1Rose = ['broche-birthday', 'perso-ruban', 'peluche-incruste'];
    if (bouquetSize === 1 && incompatibleWith1Rose.includes(id) && !selectedSupplements.includes(id)) {
      setShowStockWarning(
        "Cet extra n'est pas disponible pour le forfait 1 rose. Choisissez au moins <strong>5 roses</strong> pour l'ajouter.",
      );
      setTimeout(() => setShowStockWarning(null), 5000);
      return;
    }

    const isRemoving = selectedSupplements.includes(id);

    // ── RÈGLE CENTRE : broche-birthday et initiale sont mutuellement exclusifs ──
    if (!isRemoving) {
      if (id === 'broche-birthday' && selectedSupplements.includes('initial')) {
        setShowStockWarning(
          '⚠️ La broche "Happy Birthday" et l\'initiale sont toutes les deux au centre du bouquet — impossible de les combiner. Retirez d\'abord l\'initiale.',
        );
        setTimeout(() => setShowStockWarning(null), 5000);
        return;
      }
      // Broches diamant / perle : posées sur tout le bouquet → une seule sorte à la fois
      const otherBroche = WHOLE_BOUQUET_SUPPLEMENTS.find((b) => b !== id && selectedSupplements.includes(b));
      if (WHOLE_BOUQUET_SUPPLEMENTS.includes(id) && otherBroche) {
        setShowStockWarning(
          'Les broches se posent sur toutes les roses du bouquet : choisissez soit les broches en diamant, soit les broches en perle. Retirez d’abord l’autre choix.',
        );
        setTimeout(() => setShowStockWarning(null), 5000);
        return;
      }
      if (id === 'initial' && selectedSupplements.includes('broche-birthday')) {
        setShowStockWarning(
          '⚠️ L\'initiale et la broche "Happy Birthday" sont toutes les deux au centre du bouquet — impossible de les combiner. Retirez d\'abord la broche.',
        );
        setTimeout(() => setShowStockWarning(null), 5000);
        return;
      }
    }

    setSelectedSupplements((prev) => {
      const next = isRemoving ? prev.filter((s) => s !== id) : [...prev, id];
      if (id === 'initial' && isRemoving) setSelectedLetter('');
      if (id === 'noeud' && isRemoving) {
        setBowFlowerIndices([]);
        setBowPlacementMode(false);
      }
      // Si on retire un supplément placeable, nettoyer ses placements
      const supp = SUPPLEMENTS.find((s) => s.id === id);
      if (supp?.placeable && isRemoving) {
        setSupplementPlacements((prev2) => {
          const updated = { ...prev2 };
          delete updated[id];
          return updated;
        });
        if (placementMode?.supplementId === id) {
          setPlacementMode(null);
        }
      }
      return next;
    });

    // ── Auto-placer la broche birthday au centre (index 0) dès l'ajout ──
    if (id === 'broche-birthday' && !isRemoving) {
      setSupplementPlacements((prev) => ({
        ...prev,
        'broche-birthday': [0],
      }));
      scrollToPreview();
    }

    // Scroll only for non-interactive supplements (paillette, broche)
    if (id === 'paillette' || WHOLE_BOUQUET_SUPPLEMENTS.includes(id)) {
      scrollToPreview();
    }
    // For initial and noeud, don't scroll yet — user still needs to pick letter/flower
  };

  /* ---------- Enter bow placement mode ---------- */
  const enterBowPlacementMode = useCallback(() => {
    setBowPlacementMode(true);
    setActivePaintColor(null); // disable paint while placing bow
    setPlacementMode(null); // disable supplement placement
    scrollToPreview();
  }, [scrollToPreview]);

  /* ---------- Enter supplement placement mode ---------- */
  const enterSupplementPlacementMode = useCallback(
    (supplementId: string) => {
      setPlacementMode({ supplementId });
      setActivePaintColor(null); // disable paint while placing supplement
      setBowPlacementMode(false); // disable bow placement
      scrollToPreview();
    },
    [scrollToPreview],
  );

  /* ---------- Remove a bow from a flower ---------- */
  const removeBowFromFlower = useCallback((index: number) => {
    setBowFlowerIndices((prev) => prev.filter((i) => i !== index));
  }, []);

  /* ---------- Remove a supplement from a flower ---------- */
  const removeSupplementFromFlower = useCallback((supplementId: string, index: number) => {
    setSupplementPlacements((prev) => ({
      ...prev,
      [supplementId]: (prev[supplementId] || []).filter((i) => i !== index),
    }));
  }, []);

  /* ---------- Letter selection ---------- */
  const handleSelectLetter = useCallback(
    (letter: string) => {
      setSelectedLetter(letter);
      scrollToPreview();
    },
    [scrollToPreview],
  );

  const handleClearLetter = useCallback(() => {
    setSelectedLetter('');
  }, []);

  const calculateTotal = () => formatPrice(unitPrice);

  /* ---------- Toggle section ---------- */
  const toggleSection = (sectionId: string) => {
    const opening = expandedSection !== sectionId;
    setExpandedSection(opening ? sectionId : null);
    // No scroll on section toggle
  };

  /* ---------- Patterns ---------- */
  const applyPattern = (patternId: string) => {
    if (uniqueUsedColors.length < 2) return;
    const positions = generateAllPositions(bouquetSize);
    const newColors: FlowerColor[] = [];

    // Calculate available stock for each used color
    const colorStockMap = new Map<FlowerColor, number>();
    uniqueUsedColors.forEach((color) => {
      const stockItem = stockData.find((s) => s.id === color);
      colorStockMap.set(color, stockItem ? stockItem.quantity : 0);
    });
    const colorUsedCount = new Map<FlowerColor, number>();
    uniqueUsedColors.forEach((color) => colorUsedCount.set(color, 0));

    for (let i = 0; i < positions.length; i++) {
      let cIdx = 0;
      if (patternId === 'alterne') cIdx = i % uniqueUsedColors.length;
      else if (patternId === 'moitie') {
        const segment = Math.floor(i / (bouquetSize / uniqueUsedColors.length));
        cIdx = Math.min(segment, uniqueUsedColors.length - 1);
      } else if (patternId === 'spirale') {
        const segment = Math.floor((i / bouquetSize) * uniqueUsedColors.length);
        cIdx = Math.min(segment, uniqueUsedColors.length - 1);
      } else {
        cIdx = Math.abs(i * 2654435761) % uniqueUsedColors.length;
      }

      // Respect stock limits
      let chosenColor = uniqueUsedColors[cIdx];
      const used = colorUsedCount.get(chosenColor) || 0;
      const available = colorStockMap.get(chosenColor) || 0;
      if (used >= available) {
        // Find another color with available stock
        const alt = uniqueUsedColors.find((c) => {
          const u = colorUsedCount.get(c) || 0;
          const a = colorStockMap.get(c) || 0;
          return u < a;
        });
        if (alt) chosenColor = alt;
      }

      colorUsedCount.set(chosenColor, (colorUsedCount.get(chosenColor) || 0) + 1);
      newColors.push(chosenColor);
    }
    setFlowerColors(newColors);
    setSelectedFlowerIndex(null);
    scrollToPreview(); // final choice
  };

  const designPatterns = [
    { id: 'alterne', name: 'Alternées', desc: 'Une à une' },
    { id: 'moitie', name: 'Moitié', desc: 'Deux côtés' },
    { id: 'spirale', name: 'Spirale', desc: 'Du centre' },
    { id: 'aleatoire', name: 'Aléatoire', desc: 'Mélange' },
  ];

  const supplementIcons: Record<string, string> = {
    initial: 'ri-font-size',
    paillette: 'ri-sparkling-2-fill',
    'mini-noeud-perle': 'ri-gift-line',
    'broche-diamant': 'ri-vip-diamond-line',
    collerette: 'ri-flower-line',
    'perso-ruban': 'ri-scissors-cut-line',
    'broche-perle': 'ri-donut-chart-line',
    papillon: 'ri-bug-line',
    led: 'ri-lightbulb-line',
    'noeud-ruban': 'ri-gift-2-line',
    'peluche-incruste': 'ri-bear-smile-line',
    'grand-noeud-perle': 'ri-award-line',
    couronne: 'ri-vip-crown-line',
    'mini-peluche': 'ri-heart-smile-line',
    'emballage-cadeau': 'ri-gift-2-line',
    'broche-birthday': 'ri-cake-line',
    feuillage: 'ri-leaf-line',
  };

  /* ================================================================ */
  /*  Mini preview for pattern buttons                                 */
  /* ================================================================ */
  const renderMiniPreview = (patternId: string) => {
    if (uniqueUsedColors.length < 2) return null;
    const count = Math.min(bouquetSize, 9);
    const colors: FlowerColor[] = [];

    for (let i = 0; i < count; i++) {
      let cIdx = 0;
      if (patternId === 'alterne') cIdx = i % uniqueUsedColors.length;
      else if (patternId === 'moitie') {
        const segment = Math.floor(i / (count / uniqueUsedColors.length));
        cIdx = Math.min(segment, uniqueUsedColors.length - 1);
      } else if (patternId === 'spirale') {
        const segment = Math.floor((i / bouquetSize) * uniqueUsedColors.length);
        cIdx = Math.min(segment, uniqueUsedColors.length - 1);
      } else {
        cIdx = Math.abs(i * 2654435761) % uniqueUsedColors.length;
      }
      colors.push(uniqueUsedColors[cIdx]);
    }

    return (
      <div className="grid grid-cols-3 gap-0.5 w-full h-full">
        {colors.map((colorId, i) => {
          const c = FLOWER_COLORS.find((fc) => fc.id === colorId);
          return (
            <div key={i} className="flex items-center justify-center">
              <RoseSVG color={c?.hex ?? '#ccc'} size={12} />
            </div>
          );
        })}
      </div>
    );
  };

  /* ================================================================ */
  /*  Shared UI blocks                                                 */
  /* ================================================================ */

  const renderColorPalette = () => {
    const hasAnyColor = flowerColors.some((c) => c !== null);
    return (
      <div>
        {/* Explication principale bien visible */}
        <div className="mb-4 rounded-xl border border-[#F4C2C2]/50 overflow-hidden">
          <div className="bg-gradient-to-r from-[#D4949C] to-[#E8A0A8] px-3 py-2 flex items-center gap-2">
            <i className="ri-palette-fill text-white text-sm" />
            <p className="text-xs font-bold text-white">
              🌈 Mélangez plusieurs couleurs dans un seul bouquet !
            </p>
          </div>
          <div className="bg-gradient-to-r from-[#FFF0F3] to-[#FFF5F5] p-3">
            {/* Aperçu des couleurs disponibles */}
            <div className="flex items-center justify-center gap-2 mb-3 flex-wrap">
              {FLOWER_COLORS.map((c) => (
                <div key={c.id} className="flex flex-col items-center gap-1">
                  <div className="w-8 h-8">
                    <RoseSVG color={c.hex} size={32} />
                  </div>
                  <span className="text-[9px] font-semibold" style={{ color: c.hex }}>
                    {c.name}
                  </span>
                </div>
              ))}
              <div className="flex flex-col items-center gap-1 ml-1">
                <div className="flex gap-0.5">
                  {FLOWER_COLORS.slice(0, 3).map((c, i) => (
                    <div key={i} className="w-4 h-4" style={{ marginLeft: i > 0 ? -6 : 0 }}>
                      <RoseSVG color={c.hex} size={16} />
                    </div>
                  ))}
                </div>
                <span className="text-[9px] font-bold text-[#D4949C]">Mélange !</span>
              </div>
            </div>
            {/* Étapes */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 bg-white/70 rounded-lg px-2.5 py-1.5">
                <span className="w-5 h-5 rounded-full bg-[#D4949C] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-[11px] text-[#4A4A4A]/80">
                  Cliquez sur une couleur ci-dessous pour l&apos;activer comme <strong>pinceau</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white/70 rounded-lg px-2.5 py-1.5">
                <span className="w-5 h-5 rounded-full bg-[#D4949C] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="text-[11px] text-[#4A4A4A]/80">
                  Touchez chaque fleur dans l&apos;aperçu pour la <strong>colorier</strong>
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white/70 rounded-lg px-2.5 py-1.5">
                <span className="w-5 h-5 rounded-full bg-[#D4949C] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-[11px] text-[#4A4A4A]/80">
                  Changez de couleur à tout moment — <strong>pas de limite !</strong> 🌸
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Couleurs déjà utilisées dans le bouquet */}
        {uniqueUsedColors.length > 0 && (
          <div className="mb-3 p-2.5 bg-white rounded-xl border border-[#F4C2C2]/40">
            <p className="text-[10px] text-[#4A4A4A]/50 mb-1.5 font-medium uppercase tracking-wide">
              Couleurs dans votre bouquet
            </p>
            <div className="flex flex-wrap gap-1.5">
              {uniqueUsedColors.map((cId) => {
                const c = FLOWER_COLORS.find((fc) => fc.id === cId);
                if (!c) return null;
                const count = flowerColors.filter((fc) => fc === cId).length;
                const stockItem = stockData.find((s) => s.id === cId);
                const maxStock = stockItem ? stockItem.quantity : 0;
                return (
                  <div
                    key={cId}
                    className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium"
                    style={{ backgroundColor: `${c.hex}20`, border: `1.5px solid ${c.hex}60`, color: c.hex }}
                  >
                    <div className="w-3 h-3">
                      <RoseSVG color={c.hex} size={12} />
                    </div>
                    {c.name}
                    <span className="bg-white/70 rounded-full px-1 text-[9px]">
                      {count}/{maxStock}
                    </span>
                  </div>
                );
              })}
              {uniqueUsedColors.length >= 2 && (
                <div className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium bg-[#D4949C]/10 text-[#D4949C] border border-[#D4949C]/30">
                  <i className="ri-sparkling-fill text-[9px]" />
                  Bouquet multicolore !
                </div>
              )}
            </div>
          </div>
        )}

        {/* Hint pinceau actif */}
        <p className="text-xs text-[#4A4A4A]/60 mb-3">
          {!hasAnyColor ? (
            <span className="flex items-center gap-1.5 p-2 bg-[#FFF5F5] rounded-lg">
              <i className="ri-arrow-down-line text-[#D4949C] animate-bounce" />
              <span>
                Choisissez votre <strong>1ère couleur</strong> ci-dessous — elle remplira tout le bouquet
              </span>
            </span>
          ) : activePaintColor ? (
            <span className="flex items-center gap-1.5 p-2 rounded-lg" style={{ backgroundColor: `${FLOWER_COLORS.find((c) => c.id === activePaintColor)?.hex}15` }}>
              <i className="ri-brush-fill" style={{ color: FLOWER_COLORS.find((c) => c.id === activePaintColor)?.hex }} />
              <span>
                Pinceau actif :{' '}
                <strong style={{ color: FLOWER_COLORS.find((c) => c.id === activePaintColor)?.hex }}>
                  {FLOWER_COLORS.find((c) => c.id === activePaintColor)?.name}
                </strong>{' '}
                — touchez les fleurs pour les peindre
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 p-2 bg-[#FFF5F5] rounded-lg">
              <i className="ri-hand-heart-line text-[#D4949C]" />
              Sélectionnez une couleur pour continuer à peindre
            </span>
          )}
        </p>

        {/* Grille de couleurs */}
        <div className="grid grid-cols-3 gap-2">
          {FLOWER_COLORS.map((c) => {
            const isActive = activePaintColor === c.id;
            const isUsed = uniqueUsedColors.includes(c.id as FlowerColor);
            const usedCount = flowerColors.filter((fc) => fc === c.id).length;
            const inStock = isInStock(c.id);
            const stockItem = stockData.find((s) => s.id === c.id);
            const maxStock = stockItem ? stockItem.quantity : 0;
            const isAtLimit = inStock && usedCount >= maxStock;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectPaintColor(c.id as FlowerColor)}
                disabled={!inStock}
                className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1.5 relative ${
                  !inStock
                    ? 'opacity-40 cursor-not-allowed bg-gray-100'
                    : isActive
                    ? 'shadow-lg ring-2 ring-offset-1 cursor-pointer'
                    : 'border-gray-200 hover:border-gray-300 cursor-pointer'
                }`}
                style={{
                  borderColor: !inStock ? '#E5E5E5' : isActive ? c.hex : isUsed ? `${c.hex}80` : undefined,
                  backgroundColor: !inStock ? '#F5F5F5' : isActive ? `${c.hex}15` : isUsed ? `${c.hex}08` : undefined,
                  '--tw-ring-color': isActive ? c.hex : undefined,
                } as React.CSSProperties}
              >
                <div className="w-10 h-10">
                  <RoseSVG color={!inStock ? '#D1D1D1' : c.hex} size={40} />
                </div>
                <span className={`text-xs font-medium whitespace-nowrap ${!inStock ? 'text-gray-400' : 'text-[#4A4A4A]'}`}>
                  {c.name}
                </span>
                {/* Stock indicator */}
                {inStock && (
                  <span
                    className={`text-[9px] font-medium whitespace-nowrap ${isAtLimit ? 'text-orange-500' : 'text-[#4A4A4A]/40'}`}
                  >
                    {isUsed ? `${usedCount}/${maxStock}` : `Stock: ${maxStock}`}
                  </span>
                )}
                {/* Badge épuisé */}
                {!inStock && (
                  <div className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold shadow-md">
                    Rupture
                  </div>
                )}
                {/* Badge stock limit reached */}
                {inStock && isAtLimit && isUsed && (
                  <div className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-orange-500 text-white text-[9px] font-bold shadow-md">
                    Max
                  </div>
                )}
                {/* Badge pinceau actif */}
                {isActive && inStock && !isAtLimit && (
                  <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: c.hex }}>
                    <i className="ri-brush-fill text-white text-[10px]" />
                  </div>
                )}
                {/* Badge nombre de fleurs de cette couleur */}
                {isUsed && !isActive && inStock && !isAtLimit && (
                  <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white shadow-md" style={{ backgroundColor: c.hex }}>
                    {usedCount}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Remplir les restantes */}
        {hasAnyColor && remainingCount > 0 && (
          <div className="mt-3 p-3 bg-[#FFF5F5] rounded-xl">
            <p className="text-xs text-[#4A4A4A]/60 mb-2 flex items-center gap-1">
              <i className="ri-paint-fill text-[#D4949C]" />
              Remplir les <strong>{remainingCount}</strong> fleur{remainingCount > 1 ? 's' : ''} non colorée{remainingCount > 1 ? 's' : ''} avec :
            </p>
            <div className="flex gap-1.5 flex-wrap">
              {FLOWER_COLORS.map((c) => {
                const inStock = isInStock(c.id);
                const stockItem = stockData.find((s) => s.id === c.id);
                const maxStock = stockItem ? stockItem.quantity : 0;
                const usedCount = flowerColors.filter((fc) => fc === c.id).length;
                const canAdd = maxStock - usedCount;
                const isAtLimit = inStock && canAdd <= 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleFillAll(c.id)}
                    disabled={!inStock || isAtLimit}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border transition-all text-xs ${
                      !inStock || isAtLimit
                        ? 'opacity-40 cursor-not-allowed bg-gray-100 border-gray-200'
                        : 'border-gray-200 hover:border-[#D4949C] cursor-pointer bg-white'
                    }`}
                  >
                    <div className="w-4 h-4">
                      <RoseSVG color={!inStock || isAtLimit ? '#D1D1D1' : c.hex} size={16} />
                    </div>
                    <span className={`whitespace-nowrap ${!inStock || isAtLimit ? 'text-gray-400' : 'text-[#4A4A4A]'}`}>
                      {c.name}
                      {inStock && canAdd > 0 && canAdd < remainingCount && (
                        <span className="text-[9px] text-orange-500 ml-0.5">({canAdd})</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  /* ================================================================ */
  /*  Section content renderers                                        */
  /* ================================================================ */

  const renderSizeContent = () => {
    const allSizes = getSizeOptions(settings);
    const bigSizes = allSizes.filter((o) => o.value > 30);
    const bigIndex = bigSizes.findIndex((o) => o.value === bouquetSize);
    const bigCurrent = bigIndex >= 0 ? bigSizes[bigIndex] : bigSizes[0];
    const totalRoseStockAll = stockData
      .filter((s) => s.category === 'rose' && s.status === 'in-stock')
      .reduce((sum, s) => sum + s.quantity, 0);
    const pickBig = (idx: number) => {
      const target = bigSizes[Math.max(0, Math.min(bigSizes.length - 1, idx))];
      if (!target || totalRoseStockAll < target.value) return;
      handleSizeChange(target.value);
    };
    return (
    <div>
    <div className="grid grid-cols-4 gap-2">
      {allSizes.filter((o) => o.value <= 30).map((o) => ({ value: o.value, label: o.value === 1 ? '1 fleur' : `${o.value} roses`, price: formatPrice(o.price) })).map((opt) => {
        const roseStockItems = stockData.filter((s) => s.category === 'rose' && s.status === 'in-stock');
        const totalRoseStock = roseStockItems.reduce((sum, s) => sum + s.quantity, 0);
        const isDisabled = totalRoseStock < opt.value;

        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              if (isDisabled) return;
              handleSizeChange(opt.value);
              scrollToPreview();
            }}
            disabled={isDisabled}
            className={`p-2.5 rounded-xl border-2 transition-all text-center ${
              isDisabled
                ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                : bouquetSize === opt.value
                ? 'border-[#D4949C] bg-[#D4949C]/10 shadow-md cursor-pointer'
                : 'border-[#F4C2C2]/30 hover:border-[#D4949C]'
            }`}
          >
            <div className={`text-lg font-bold ${isDisabled ? 'text-gray-400' : 'text-[#D4949C]'}`}>{opt.value}</div>
            <div className="text-[10px] text-[#4A4A4A] mt-0.5 whitespace-nowrap leading-tight">{opt.label}</div>
            <div className={`text-xs font-bold mt-0.5 ${isDisabled ? 'text-gray-400' : 'text-[#D4949C]'}`}>{opt.price}</div>
            {isDisabled && (
              <div className="text-[8px] text-red-500 font-bold mt-0.5">Rupture</div>
            )}
          </button>
        );
      })}
    </div>
    {bigSizes.length > 0 && bigCurrent && (
      <div
        className={`mt-2 rounded-xl border-2 p-3 transition-all ${
          bigIndex >= 0 ? 'border-[#D4949C] bg-[#D4949C]/10 shadow-md' : 'border-[#F4C2C2]/30'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#4A4A4A]">Plus de 30 roses</p>
            <p className="text-[11px] text-[#4A4A4A]/70">Pour un bouquet XXL, jusqu&apos;à {bigSizes[bigSizes.length - 1].value} roses</p>
          </div>
          {bigIndex < 0 ? (
            <button
              type="button"
              onClick={() => { pickBig(0); scrollToPreview(); }}
              className="shrink-0 rounded-full bg-[#D4949C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C48494] cursor-pointer"
            >
              Choisir
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label="Moins de roses"
                onClick={() => pickBig(bigIndex - 1)}
                disabled={bigIndex === 0}
                className="h-9 w-9 rounded-full border-2 border-[#D4949C] text-[#D4949C] font-bold disabled:opacity-30 cursor-pointer"
              >
                −
              </button>
              <div className="w-16 text-center leading-tight">
                <div className="text-lg font-bold text-[#D4949C]">{bigCurrent.value}</div>
                <div className="text-xs font-bold text-[#D4949C]">{formatPrice(bigCurrent.price)}</div>
              </div>
              <button
                type="button"
                aria-label="Plus de roses"
                onClick={() => pickBig(bigIndex + 1)}
                disabled={bigIndex === bigSizes.length - 1 || totalRoseStockAll < (bigSizes[bigIndex + 1]?.value ?? Infinity)}
                className="h-9 w-9 rounded-full border-2 border-[#D4949C] text-[#D4949C] font-bold disabled:opacity-30 cursor-pointer"
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    )}
    </div>
    );
  };

  const renderColorsContent = () => (
    <div>
      {showStockWarning && (
        <div className="mb-3 p-2.5 bg-orange-50 border border-orange-200 rounded-lg flex items-center gap-2 animate-fadeIn">
          <i className="ri-alert-line text-orange-500" />
          <span className="text-xs text-orange-700 font-medium">{showStockWarning}</span>
        </div>
      )}
      {renderColorPalette()}
      {uniqueUsedColors.length >= 2 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-[#4A4A4A] mb-2 flex items-center gap-1.5">
            <i className="ri-layout-grid-line text-[#D4949C]" />
            Disposition automatique
          </p>
          <div className="grid grid-cols-4 gap-2">
            {designPatterns.map((pattern) => (
              <button
                key={pattern.id}
                type="button"
                onClick={() => applyPattern(pattern.id)}
                className="p-2 rounded-lg border border-[#F4C2C2]/30 hover:border-[#D4949C] transition-all cursor-pointer hover:bg-[#D4949C]/5"
              >
                <div className="w-10 h-10 mx-auto mb-1">{renderMiniPreview(pattern.id)}</div>
                <div className="text-[10px] font-medium text-[#4A4A4A] text-center whitespace-nowrap">{pattern.name}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderLeavesContent = () => {
    // Check if currently selected leaf is out of stock, auto-switch if needed
    const selectedLeafStock = stockData.find((s) => s.id === selectedLeaf);
    const isSelectedLeafAvailable = selectedLeafStock
      ? selectedLeafStock.status === 'in-stock' && selectedLeafStock.quantity > 0
      : true;

    if (!isSelectedLeafAvailable) {
      const firstAvailable = LEAF_TYPES.find((leaf) => {
        const stock = stockData.find((s) => s.id === leaf.id);
        return stock ? stock.status === 'in-stock' && stock.quantity > 0 : true;
      });
      if (firstAvailable && firstAvailable.id !== selectedLeaf) {
        setTimeout(() => setSelectedLeaf(firstAvailable.id as LeafType), 0);
      }
    }

    return (
      <div className="grid grid-cols-2 gap-2">
        {LEAF_TYPES.map((leaf) => {
          const stockItem = stockData.find((s) => s.id === leaf.id);
          const inStock = stockItem ? stockItem.status === 'in-stock' && stockItem.quantity > 0 : true;
          const isLowStock = stockItem ? stockItem.status === 'in-stock' && stockItem.quantity > 0 && stockItem.quantity <= 30 : false;

          return (
            <button
              key={leaf.id}
              type="button"
              onClick={() => {
                if (!inStock) return;
                setSelectedLeaf(leaf.id as LeafType);
                scrollToPreview();
              }}
              disabled={!inStock}
              className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-2 relative min-h-[80px] ${
                !inStock
                  ? 'border-gray-200 bg-gray-100 opacity-50 cursor-not-allowed'
                  : selectedLeaf === leaf.id
                  ? 'border-[#D4949C] bg-[#D4949C]/10 shadow-md cursor-pointer'
                  : 'border-[#F4C2C2]/30 hover:border-[#D4949C] cursor-pointer'
              }`}
            >
              {/* Cercle couleur */}
              <div
                className="w-9 h-9 rounded-full shrink-0"
                style={{
                  backgroundColor: leaf.color,
                  border: leaf.border !== 'none' ? `3px solid ${leaf.border}` : '1px solid #E5E5E5',
                  outline: leaf.border === leaf.color && leaf.color === '#FFFFFF' ? '1px solid #E5E5E5' : 'none',
                  boxShadow: leaf.color === '#FFFFFF' ? '0 0 0 1px #E5E5E5' : 'none',
                }}
              />
              {/* Nom */}
              <span className={`text-xs font-semibold text-center leading-tight ${!inStock ? 'text-gray-400' : 'text-[#4A4A4A]'}`}>
                {leaf.name}
              </span>
              {!inStock && (
                <span className="text-[9px] text-red-500 font-bold">Rupture de stock</span>
              )}
              {isLowStock && (
                <span className="text-[9px] text-orange-500 font-semibold">Stock limité ({stockItem?.quantity})</span>
              )}
              {selectedLeaf === leaf.id && inStock && (
                <i className="ri-checkbox-circle-fill text-sm text-[#D4949C]" />
              )}
              {!inStock && (
                <div className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold shadow-md">
                  Rupture
                </div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const renderSupplementsContent = () => (
    <div className="space-y-2">
      {/* Avertissement global si forfait 1 rose */}
      {bouquetSize === 1 && (
        <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 animate-fadeIn">
          <i className="ri-information-line text-amber-500 text-base shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700">
            <strong>Forfait 1 rose :</strong> la broche « Happy Birthday », la banderole personnalisée et la peluche incrustée ne sont pas disponibles. Choisissez au moins <strong>5 roses</strong> pour les débloquer.
          </p>
        </div>
      )}

      {/* Bannière conflit centre */}
      {selectedSupplements.includes('broche-birthday') && selectedSupplements.includes('initial') && (
        <div className="mb-2 p-3 bg-red-50 border border-red-300 rounded-xl flex items-start gap-2.5 animate-fadeIn">
          <i className="ri-error-warning-fill text-red-500 text-base shrink-0 mt-0.5" />
          <p className="text-xs text-red-700 font-medium">
            Conflit au centre : la broche &quot;Happy Birthday&quot; et l&apos;initiale ne peuvent pas cohabiter au centre du bouquet.
          </p>
        </div>
      )}

      {SUPPLEMENTS.map((supp) => {
        const isActive = selectedSupplements.includes(supp.id);
        const icon = supplementIcons[supp.id] || 'ri-add-line';
        const inStock = isInStock(supp.id);
        const placements = supplementPlacements[supp.id] || [];
        const isInPlacementMode = placementMode?.supplementId === supp.id;
        const incompatibleWith1Rose = ['broche-birthday', 'perso-ruban', 'peluche-incruste'];
        const isBlockedFor1Rose = bouquetSize === 1 && incompatibleWith1Rose.includes(supp.id);

        // Conflit centre : broche-birthday ↔ initial
        const isBirthdayConflict = supp.id === 'broche-birthday' && !isActive && selectedSupplements.includes('initial');
        const isInitialConflict = supp.id === 'initial' && !isActive && selectedSupplements.includes('broche-birthday');
        // Broches « tout le bouquet » : diamant OU perle
        const isBrocheConflict =
          WHOLE_BOUQUET_SUPPLEMENTS.includes(supp.id) && !isActive && WHOLE_BOUQUET_SUPPLEMENTS.some((b) => b !== supp.id && selectedSupplements.includes(b));
        const hasCentreConflict = isBirthdayConflict || isInitialConflict || isBrocheConflict;

        const isDisabled = !inStock || isBlockedFor1Rose || hasCentreConflict;

        return (
          <div key={supp.id}>
            <button
              type="button"
              onClick={() => toggleSupplement(supp.id)}
              disabled={isDisabled}
              className={`w-full p-3 rounded-xl border-2 transition-all flex items-center justify-between gap-2 ${
                isDisabled
                  ? hasCentreConflict
                    ? 'opacity-60 cursor-not-allowed bg-orange-50 border-orange-200'
                    : 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-200'
                  : isActive
                  ? 'border-[#D4949C] bg-[#D4949C]/10 shadow-md cursor-pointer'
                  : 'border-[#F4C2C2]/30 hover:border-[#D4949C] cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    isDisabled
                      ? hasCentreConflict
                        ? 'border-orange-300 bg-orange-100'
                        : 'border-gray-300 bg-gray-100'
                      : isActive
                      ? 'border-[#D4949C] bg-[#D4949C]'
                      : 'border-[#F4C2C2]'
                  }`}
                >
                  {isActive && <i className="ri-check-line text-white text-xs" />}
                  {isBlockedFor1Rose && !hasCentreConflict && <i className="ri-lock-line text-gray-400 text-xs" />}
                  {hasCentreConflict && <i className="ri-forbid-line text-orange-500 text-xs" />}
                </div>
                <div className="w-10 h-10 rounded-lg bg-[#FFF5F5] flex items-center justify-center shrink-0 border border-[#F4C2C2]/40">
                  <i className={`${icon} text-lg ${isDisabled ? hasCentreConflict ? 'text-orange-400' : 'text-gray-400' : 'text-[#D4949C]'}`} />
                </div>
                <div className="flex flex-col items-start min-w-0 flex-1">
                  <span className={`font-medium text-sm leading-tight ${isDisabled ? hasCentreConflict ? 'text-orange-700' : 'text-gray-400' : 'text-[#4A4A4A]'}`}>
                    {supp.name}
                  </span>
                  {supp.wholeBouquet && !isBrocheConflict && (
                    <span className="text-[10px] text-[#4A4A4A]/50 mt-0.5">Posées sur toutes les roses, ou pas du tout</span>
                  )}
                  {isBrocheConflict && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold shrink-0 flex items-center gap-1">
                      <i className="ri-forbid-line text-[9px]" />
                      Une seule sorte de broches par bouquet
                    </span>
                  )}
                  {!inStock && !isBlockedFor1Rose && !hasCentreConflict && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 font-bold shrink-0">
                      Indisponible
                    </span>
                  )}
                  {isBlockedFor1Rose && !hasCentreConflict && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold shrink-0 flex items-center gap-1">
                      <i className="ri-lock-line text-[9px]" />
                      5 roses minimum
                    </span>
                  )}
                  {isBirthdayConflict && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold shrink-0 flex items-center gap-1">
                      <i className="ri-map-pin-2-line text-[9px]" />
                      Centre occupé par l&apos;initiale
                    </span>
                  )}
                  {isInitialConflict && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 font-bold shrink-0 flex items-center gap-1">
                      <i className="ri-map-pin-2-line text-[9px]" />
                      Centre occupé par la broche
                    </span>
                  )}
                </div>
              </div>
              <span className={`font-bold text-sm whitespace-nowrap ${isDisabled ? hasCentreConflict ? 'text-orange-400' : 'text-gray-400' : 'text-[#D4949C]'}`}>
                +{formatPrice(getSupplementPrice(supp.id, settings))}
              </span>
            </button>

            {/* ── Broche Birthday : fixée au centre — pas de bouton de placement ── */}
            {supp.id === 'broche-birthday' && isActive && inStock && (
              <div className="mt-1.5 ml-8 animate-fadeIn">
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-2.5">
                  <i className="ri-map-pin-2-fill text-amber-500 text-base shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-amber-800">Fixée automatiquement au centre</p>
                    <p className="text-[11px] text-amber-600 mt-0.5">
                      La broche &quot;Happy Birthday&quot; est toujours placée sur la rose centrale du bouquet. Son emplacement ne peut pas être modifié.
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-bold text-amber-700">
                      <i className="ri-star-fill text-amber-500 text-[9px]" />
                      Rose centrale — position fixe
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Bouton "Placer sur une fleur" pour les extras plaçables (sauf broche-birthday) ── */}
            {supp.placeable && supp.id !== 'broche-birthday' && isActive && inStock && (
              <div className="mt-1.5 ml-8 animate-fadeIn">
                <div className="p-3 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/40">
                  <p className="text-xs text-[#4A4A4A]/70 mb-2 flex items-center gap-1.5">
                    <i className="ri-map-pin-line text-[#D4949C]" />
                    Choisissez sur quelle(s) fleur(s) placer cet extra :
                  </p>
                  <button
                    type="button"
                    onClick={() => enterSupplementPlacementMode(supp.id)}
                    className={`w-full py-2 px-3 rounded-lg border-2 transition-all flex items-center justify-center gap-2 text-xs font-medium cursor-pointer whitespace-nowrap ${
                      isInPlacementMode
                        ? 'border-[#D4949C] bg-[#D4949C] text-white shadow-md'
                        : 'border-[#D4949C]/40 bg-white text-[#D4949C] hover:bg-[#D4949C]/10'
                    }`}
                  >
                    <i className="ri-cursor-line" />
                    {isInPlacementMode
                      ? "Cliquez sur une fleur dans l'aperçu…"
                      : placements.length > 0
                        ? `Placé sur ${placements.length} fleur${placements.length > 1 ? 's' : ''} — modifier`
                        : 'Placer sur une fleur'}
                  </button>
                  {placements.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {placements.map((flowerIdx) => (
                        <div
                          key={flowerIdx}
                          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4949C]/10 border border-[#D4949C]/30 text-[10px] text-[#D4949C] font-medium"
                        >
                          <i className="ri-flower-line text-[9px]" />
                          Fleur {flowerIdx + 1}
                          <button
                            type="button"
                            onClick={() => removeSupplementFromFlower(supp.id, flowerIdx)}
                            className="ml-0.5 hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <i className="ri-close-line text-[9px]" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Clavier lettre pour "initial" — avec avertissement centre si besoin ── */}
            {supp.id === 'initial' && isActive && (
              <div className="mt-2 ml-8 p-3 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/40 animate-fadeIn">
                <div className="mb-2 flex items-center gap-2 px-2 py-1.5 bg-amber-50 rounded-lg border border-amber-200">
                  <i className="ri-map-pin-2-fill text-amber-500 text-sm shrink-0" />
                  <p className="text-[11px] text-amber-700 font-medium">
                    L&apos;initiale s&apos;affiche au <strong>centre du bouquet</strong>. Elle est incompatible avec la broche &quot;Happy Birthday&quot;.
                  </p>
                </div>
                <p className="text-xs text-[#4A4A4A]/80 mb-2 flex items-center gap-1.5">
                  <i className="ri-font-size-2 text-[#D4949C]" />
                  Choisissez votre lettre :
                </p>
                <div className="grid grid-cols-9 gap-1">
                  {LETTERS.map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => {
                        setSelectedLetter(letter);
                        scrollToPreview();
                      }}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                        selectedLetter === letter
                          ? 'bg-[#D4949C] text-white shadow-md scale-110'
                          : 'bg-white text-[#4A4A4A] border border-[#F4C2C2]/50 hover:border-[#D4949C]'
                      }`}
                    >
                      {letter}
                    </button>
                  ))}
                </div>
                {selectedLetter && (
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs text-[#D4949C]">
                      Lettre : <strong>{selectedLetter}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleClearLetter}
                      className="text-xs text-[#4A4A4A]/40 hover:text-red-400 transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <i className="ri-close-line" />
                      Effacer
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── Nœud papillon en ruban — choix de couleur ── */}
            {supp.id === 'noeud-ruban' && isActive && (
              <div className="mt-2 ml-8 p-3 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/40 animate-fadeIn">
                <p className="text-xs text-[#4A4A4A]/80 mb-2 flex items-center gap-1.5">
                  <i className="ri-palette-line text-[#D4949C]" />
                  Couleur du nœud papillon :
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { color: '#E8204A', label: 'Rouge' },
                    { color: '#FF80AA', label: 'Rose' },
                    { color: '#FFD700', label: 'Or' },
                    { color: '#FFFFFF', label: 'Blanc' },
                    { color: '#2C2C2C', label: 'Noir' },
                    { color: '#00CFFF', label: 'Bleu' },
                  ].map((opt) => (
                    <button
                      key={opt.color}
                      type="button"
                      onClick={() => {
                        setRibbonBowColor(opt.color);
                        scrollToPreview();
                      }}
                      title={opt.label}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border-2 transition-all cursor-pointer ${
                        ribbonBowColor === opt.color
                          ? 'border-[#D4949C] shadow-md scale-105'
                          : 'border-transparent hover:border-[#F4C2C2]'
                      }`}
                    >
                      <div
                        className="w-7 h-7 rounded-full border border-gray-200"
                        style={{ backgroundColor: opt.color }}
                      />
                      <span className="text-[9px] font-medium text-[#4A4A4A]/70 whitespace-nowrap">{opt.label}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2 px-2.5 py-1.5 bg-white rounded-lg border border-[#F4C2C2]/40">
                  <div
                    className="w-5 h-5 rounded-full border border-gray-300 shrink-0"
                    style={{ backgroundColor: ribbonBowColor }}
                  />
                  <span className="text-xs text-[#D4949C]">
                    Couleur sélectionnée : <strong>{[
                      { color: '#E8204A', label: 'Rouge' },
                      { color: '#FF80AA', label: 'Rose' },
                      { color: '#FFD700', label: 'Or' },
                      { color: '#FFFFFF', label: 'Blanc' },
                      { color: '#2C2C2C', label: 'Noir' },
                      { color: '#00CFFF', label: 'Bleu' },
                    ].find((o) => o.color === ribbonBowColor)?.label ?? ribbonBowColor}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* ── Collerette — blanche ou noire ── */}
            {supp.id === 'collerette' && isActive && (
              <div className="mt-2 ml-8 p-3 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/40 animate-fadeIn">
                <p className="text-xs text-[#4A4A4A]/80 mb-2 flex items-center gap-1.5">
                  <i className="ri-palette-line text-[#D4949C]" />
                  Couleur de la collerette :
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { color: '#FFFFFF', label: 'Blanche' },
                    { color: '#1A1A1A', label: 'Noire' },
                  ].map((opt) => {
                    const active = colleretteColor === opt.color;
                    const dark = opt.color !== '#FFFFFF';
                    return (
                      <button
                        key={opt.color}
                        type="button"
                        onClick={() => {
                          setColleretteColor(opt.color);
                          scrollToPreview();
                        }}
                        aria-pressed={active}
                        className={`h-10 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-semibold ${
                          active ? 'border-[#D4949C] shadow-md' : 'border-[#F4C2C2]/40 hover:border-[#F4C2C2]'
                        }`}
                        style={{ backgroundColor: opt.color, color: dark ? '#FFFFFF' : '#2C2C2C' }}
                      >
                        {active && <i className="ri-check-line" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── LED — couleur unique : blanc ── */}
            {supp.id === 'led' && isActive && (
              <div className="mt-2 ml-8 p-3 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/40 animate-fadeIn">
                <div className="flex items-center gap-2 px-2.5 py-2 bg-white rounded-lg border border-[#F4C2C2]/40">
                  <div
                    className="w-5 h-5 rounded-full border border-gray-300 shrink-0"
                    style={{
                      backgroundColor: '#FFFFFF',
                      boxShadow: '0 0 8px rgba(255,255,255,0.9), 0 0 16px rgba(200,220,255,0.6)',
                    }}
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#4A4A4A]">LED</p>
                    <p className="text-[10px] text-[#4A4A4A]/50">Couleur unique, non personnalisable</p>
                  </div>
                  <div className="ml-auto">
                    <i className="ri-lock-line text-[#4A4A4A]/40 text-base" title="Couleur fixe" />
                  </div>
                </div>
              </div>
            )}

            {/* ── Ruban personnalisé — texte + couleur ── */}
            {supp.id === 'perso-ruban' && isActive && (
              <div className="mt-2 ml-8 p-3 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/40 animate-fadeIn">
                <p className="text-xs text-[#4A4A4A]/80 mb-2 flex items-center gap-1.5">
                  <i className="ri-scissors-cut-line text-[#D4949C]" />
                  Texte de la banderole :
                </p>
                <input
                  type="text"
                  value={ribbonText}
                  onChange={(e) => setRibbonText(e.target.value.slice(0, 30))}
                  placeholder="Ex : Je t'aime, Joyeux anniversaire…"
                  maxLength={30}
                  className="w-full px-3 py-2 rounded-lg border border-[#F4C2C2]/60 bg-white text-sm text-[#4A4A4A] placeholder-[#4A4A4A]/30 focus:outline-none focus:border-[#D4949C] transition-colors"
                />
                <div className="flex items-center justify-between mt-1.5 mb-3">
                  <span className="text-[10px] text-[#4A4A4A]/40">{ribbonText.length}/30 caractères</span>
                  {ribbonText && (
                    <button
                      type="button"
                      onClick={() => setRibbonText('')}
                      className="text-[10px] text-[#4A4A4A]/40 hover:text-red-400 transition-colors cursor-pointer flex items-center gap-0.5"
                    >
                      <i className="ri-close-line" />
                      Effacer
                    </button>
                  )}
                </div>

                {/* Couleur de la banderole : noir ou blanc uniquement */}
                <p className="text-xs text-[#4A4A4A]/80 mb-2 flex items-center gap-1.5">
                  <i className="ri-palette-line text-[#D4949C]" />
                  Couleur de la banderole :
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {BANNER_COLORS.map((opt) => {
                    const active = ribbonColor.toLowerCase() === opt.color.toLowerCase();
                    const dark = opt.label === 'Noir';
                    return (
                      <button
                        key={opt.color}
                        type="button"
                        onClick={() => {
                          setRibbonColor(opt.color);
                          scrollToPreview();
                        }}
                        aria-pressed={active}
                        className={`h-10 rounded-xl border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-semibold ${
                          active ? 'border-[#D4949C] shadow-md' : 'border-[#F4C2C2]/40 hover:border-[#F4C2C2]'
                        }`}
                        style={{ backgroundColor: opt.color, color: dark ? '#FFFFFF' : '#2C2C2C' }}
                      >
                        {active && <i className="ri-check-line" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {ribbonText && (
                  <div className="mt-2 flex items-center gap-1.5 px-2.5 py-1.5 bg-pink-50 rounded-lg border border-[#F4C2C2]/40">
                    <div className="w-4 h-4 rounded-full border border-gray-200 shrink-0" style={{ backgroundColor: ribbonColor }} />
                    <span className="text-xs text-[#D4949C]">
                      Banderole : <strong>&laquo; {ribbonText} &raquo;</strong>
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const sectionRenderers: Record<string, () => ReactNode> = {
    size: renderSizeContent,
    colors: renderColorsContent,
    leaves: renderLeavesContent,
    supplements: renderSupplementsContent,
  };

  /* ---------- Section summary badges ---------- */
  const getSectionBadge = (id: string) => {
    if (id === 'size')
      return (
        <span className="text-xs text-[#D4949C] font-bold whitespace-nowrap">
          {bouquetSize} rose{bouquetSize > 1 ? 's' : ''}
        </span>
      );
    if (id === 'colors') {
      if (uniqueUsedColors.length === 0)
        return <span className="text-xs text-[#4A4A4A]/40 whitespace-nowrap">Non choisi</span>;
      return (
        <div className="flex gap-1 items-center">
          {uniqueUsedColors.slice(0, 3).map((cId, idx) => {
            const c = FLOWER_COLORS.find((fc) => fc.id === cId);
            if (!c) return null;
            const count = flowerColors.filter((fc) => fc === cId).length;
            const stockItem = stockData.find((s) => s.id === cId);
            const maxStock = stockItem ? stockItem.quantity : 0;
            return (
              <div
                key={cId}
                className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium"
                style={{ backgroundColor: `${c.hex}20`, border: `1.5px solid ${c.hex}60`, color: c.hex }}
              >
                <div className="w-3 h-3">
                  <RoseSVG color={c.hex} size={12} />
                </div>
                {c.name}
                <span className="bg-white/70 rounded-full px-1 text-[9px]">
                  {count}/{maxStock}
                </span>
              </div>
            );
          })}
          {uniqueUsedColors.length >= 2 && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium bg-[#D4949C]/10 text-[#D4949C] border border-[#D4949C]/30">
              <i className="ri-sparkling-fill text-[9px]" />
              Bouquet multicolore !
            </div>
          )}
        </div>
      );
    }
    if (id === 'leaves') {
      const leaf = LEAF_TYPES.find((l) => l.id === selectedLeaf);
      return (
        <div
          className="w-5 h-5 rounded-full shrink-0"
          style={{
            backgroundColor: leaf?.color,
            border: leaf?.border !== 'none' ? `2px solid ${leaf?.border}` : '1px solid #E5E5E5',
          }}
        />
      );
    }
    if (id === 'supplements') {
      if (selectedSupplements.length === 0)
        return <span className="text-xs text-[#4A4A4A]/40 whitespace-nowrap">Aucun</span>;
      return (
        <span className="text-xs text-[#D4949C] font-bold whitespace-nowrap">
          {selectedSupplements.length} ajout{selectedSupplements.length > 1 ? 's' : ''}
        </span>
      );
    }
    return null;
  };

  /* ---------- Progress bar ---------- */
  const progressPercent = bouquetSize > 0 ? (coloredCount / bouquetSize) * 100 : 0;

  /* ---------- Barre d'outils (surprise / partage / réinitialiser) ---------- */
  const renderToolbar = () => (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleSurprise}
        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-gradient-to-r from-[#D4949C] to-[#E8A0A8] text-white hover:shadow-md transition-all cursor-pointer whitespace-nowrap"
      >
        <i className="ri-magic-line" /> Surprends-moi
      </button>
      <button
        type="button"
        onClick={() => setShowInspirations(true)}
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#F4C2C2]/60 text-[#D4949C] hover:bg-[#FFF5F5] cursor-pointer sm:hidden"
        title="Inspirations"
        aria-label="Inspirations"
      >
        <i className="ri-lightbulb-flash-line" />
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#F4C2C2]/60 text-[#D4949C] hover:bg-[#FFF5F5] cursor-pointer"
        title="Partager ma création"
        aria-label="Partager ma création"
      >
        <i className="ri-share-forward-line" />
      </button>
      <button
        type="button"
        onClick={handleReset}
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#F4C2C2]/60 text-[#4A4A4A]/50 hover:text-red-400 hover:bg-red-50 cursor-pointer"
        title="Recommencer"
        aria-label="Recommencer"
      >
        <i className="ri-restart-line" />
      </button>
    </div>
  );

  /* ---------- Bloc « Ajouter au panier » ---------- */
  const renderCta = () => (
    <div className="space-y-2.5">
      {showIssues && configIssues.length > 0 && (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 animate-fadeIn">
          {configIssues.map((issue) => (
            <p key={issue} className="text-[11px] text-amber-800 flex items-center gap-1.5">
              <i className="ri-error-warning-line" /> {issue}
            </p>
          ))}
        </div>
      )}
      <div className="flex items-stretch gap-2">
        <div className="flex items-center border border-[#F4C2C2] rounded-full bg-white shrink-0">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-9 h-full flex items-center justify-center text-[#4A4A4A]/60 hover:text-[#D4949C] cursor-pointer"
            aria-label="Diminuer la quantité"
          >
            <i className="ri-subtract-line" />
          </button>
          <span className="w-5 text-center text-sm font-semibold">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(settings.maxQuantityPerItem, q + 1))}
            className="w-9 h-full flex items-center justify-center text-[#4A4A4A]/60 hover:text-[#D4949C] cursor-pointer"
            aria-label="Augmenter la quantité"
          >
            <i className="ri-add-line" />
          </button>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!settings.shopOpen}
          className={`flex-1 py-3 px-4 rounded-full font-medium text-sm transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shadow-md disabled:opacity-50 disabled:cursor-not-allowed ${
            configIssues.length === 0 ? 'bg-[#2A2428] text-white hover:bg-black' : 'bg-[#2A2428]/80 text-white'
          }`}
        >
          <i className={editingId ? 'ri-save-3-line' : 'ri-shopping-bag-3-line'} />
          {editingId ? 'Mettre à jour' : 'Ajouter au panier'} · {formatPrice(unitPrice * quantity)}
        </button>
      </div>
      {settings.shopOpen && (
        <p className="text-[11px] text-center text-[#4A4A4A]/55 flex items-center justify-center gap-1.5">
          <i className="ri-truck-line text-[#D4949C]" />
          Fait main · livraison estimée {estimateDelivery(settings, 'colissimo', false).label}
        </p>
      )}
      {!settings.shopOpen && <p className="text-[11px] text-center text-[#4A4A4A]/60">{settings.closedMessage}</p>}
    </div>
  );

  /* ---------- Active supplements badges ---------- */
  const renderActiveBadges = () => {
    if (selectedSupplements.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5 justify-center">
        {showGlitter && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-50 border border-gray-200 text-[#4A4A4A]/70 text-[11px]">
            <i className="ri-sparkling-2-fill text-gray-400" />
            Paillettes blanches
          </span>
        )}
        {showInitial && selectedLetter && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF5F5] border border-[#F4C2C2] text-[#D4949C] text-[11px]">
            <i className="ri-font-size-2" />
            Lettre &laquo; {selectedLetter} &raquo;
          </span>
        )}
        {showBow && bowFlowerIndices.length > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF5F5] border border-[#F4C2C2] text-[#D4949C] text-[11px]">
            <i className="ri-gift-line" />
            {bowFlowerIndices.length} nœud{bowFlowerIndices.length > 1 ? 's' : ''}
          </span>
        )}
        {showBow && bowFlowerIndices.length === 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF5F5] border border-[#F4C2C2] text-[#D4949C] text-[11px]">
            <i className="ri-gift-line" />
            Nœud (non placé)
          </span>
        )}
        {selectedSupplements.includes('broche') && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF5F5] border border-[#F4C2C2] text-[#D4949C] text-[11px]">
            <i className="ri-vip-diamond-line" />
            Broche
          </span>
        )}
        {/* Afficher les suppléments placés */}
        {Object.entries(currentConfig.supplementPlacements).map(([suppId, indices]) => {
          if (indices.length === 0) return null;
          const supp = SUPPLEMENTS.find((s) => s.id === suppId);
          if (!supp) return null;
          return (
            <span key={suppId} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF5F5] border border-[#F4C2C2] text-[#D4949C] text-[11px]">
              <i className={supp.icon || 'ri-add-line'} />
              {supp.name} ({indices.length})
            </span>
          );
        })}
      </div>
    );
  };

  /* ================================================================ */
  /*  Mesure la largeur du conteneur desktop (moved out of JSX)       */
  /* ================================================================ */
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      // On prend uniquement la largeur du conteneur (pas la hauteur)
      // pour que le bouquet se redimensionne exactement comme sur mobile
      if (rect.width > 0) {
        setPreviewWidth(rect.width);
      }
    };

    // Premier appel immédiat + délai pour s'assurer que le layout est stable
    update();
    const timer = setTimeout(update, 100);

    const ro = new ResizeObserver(update);
    ro.observe(el);

    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [isDesktop, view3D]);

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */
  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <SeoHead
        title="Créer Mon Bouquet de Fleurs Éternelles | Mira Flowers"
        noIndex={false}
      />
      <JsonLd data={bouquetCreatorJsonLd} id="json-ld-bouquet-creator" />

      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50 h-[53px]">
        <div className="max-w-7xl mx-auto px-4 h-full">
          <div className="flex items-center justify-between h-full gap-2">
            <Link to="/" className="flex items-center gap-2 text-[#4A4A4A] hover:text-[#D4949C] transition-colors cursor-pointer">
              <i className="ri-arrow-left-line text-lg w-5 h-5 flex items-center justify-center" />
              <span className="text-sm hidden sm:inline">Accueil</span>
            </Link>
            <div className="text-xl font-serif italic text-[#D4949C]">Mira Flowers</div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowInspirations(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#D4949C] border border-[#D4949C]/30 hover:bg-[#FFF5F5] cursor-pointer"
              >
                <i className="ri-lightbulb-flash-line" /> Inspirations
              </button>
              <CartButton />
            </div>
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[900] px-4 py-2.5 rounded-full bg-[#2A2428] text-white text-sm shadow-xl animate-fadeUp max-w-[92vw] text-center">
          {toast}
        </div>
      )}

      {/* Modale Inspirations */}
      {showInspirations && (
        <div className="fixed inset-0 z-[950] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-label="Inspirations">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowInspirations(false)} />
          <div className="relative bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[88vh] overflow-y-auto animate-fadeUp">
            <div className="sticky top-0 bg-white/95 backdrop-blur px-6 py-4 border-b border-[#F4C2C2]/30 flex items-center justify-between z-10">
              <div>
                <h2 className="font-serif text-xl text-[#4A4A4A]">Inspirations</h2>
                <p className="text-xs text-[#4A4A4A]/50">Partez d&apos;un modèle, personnalisez-le ensuite</p>
              </div>
              <button type="button" onClick={() => setShowInspirations(false)} className="w-9 h-9 rounded-full hover:bg-[#FFF5F5] cursor-pointer" aria-label="Fermer">
                <i className="ri-close-line text-xl" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 md:grid-cols-3 gap-4">
              {INSPIRATIONS.map((insp) => (
                <button
                  key={insp.id}
                  type="button"
                  onClick={() => {
                    loadConfig(insp.config);
                    setShowInspirations(false);
                    setShowGuide(false);
                    setExpandedSection('colors');
                    flash(`Modèle « ${insp.name} » chargé ✨`);
                  }}
                  className="group text-left rounded-2xl border border-[#F4C2C2]/40 hover:border-[#D4949C] hover:shadow-lg transition-all overflow-hidden cursor-pointer"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-[#FFF5F5] to-white flex items-center justify-center">
                    {insp.photo ? (
                      <img src={insp.photo} alt={insp.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <MiniBouquet config={insp.config} size={150} className="group-hover:scale-105 transition-transform" />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#D4949C] font-semibold">{insp.occasion}</p>
                    <p className="font-serif text-[#4A4A4A]">{insp.name}</p>
                    <p className="text-xs text-[#4A4A4A]/50">{formatPrice(computeUnitPrice(insp.config, settings))}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/*  GUIDE D'INTRODUCTION — visible sur mobile ET desktop        */}
      {/* ============================================================ */}
      {showGuide && (
        <div className="relative z-30 bg-gradient-to-br from-[#FFF0F3] via-white to-[#FFF5F0] border-b border-[#F4C2C2]/40 shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-5">
            {/* Titre */}
            <div className="text-center mb-4">
              <h2 className="text-lg font-serif text-[#4A4A4A]">
                🌸 Créez votre bouquet <span className="italic text-[#D4949C]">100% personnalisé</span>
              </h2>
              <p className="text-xs text-[#4A4A4A]/60 mt-1">
                C&apos;est simple et rapide — suivez les 4 étapes ci-dessous !
              </p>
            </div>

            {/* Les 4 étapes */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              {/* Étape 1 */}
              <div className="bg-white rounded-2xl p-3.5 border border-[#F4C2C2]/30 shadow-sm text-center">
                <div className="w-10 h-10 bg-[#D4949C]/10 rounded-full flex items-center justify-center mx-auto mb-2">
                  <i className="ri-flower-line text-[#D4949C] text-xl" />
                </div>
                <div className="text-[10px] font-bold text-[#D4949C] uppercase tracking-wide mb-1">Étape 1</div>
                <div className="text-sm font-semibold text-[#4A4A4A] mb-1">Nombre de roses</div>
                <p className="text-[11px] text-[#4A4A4A]/60 leading-relaxed">
                  Choisissez entre <strong>1 et 30 roses</strong> selon l&apos;occasion et votre budget.
                </p>
              </div>

              {/* Étape 2 */}
              <div className="bg-white rounded-2xl p-3.5 border border-[#F4C2C2]/30 shadow-sm text-center">
                <div className="w-10 h-10 bg-[#D4949C]/10 rounded-full flex items-center justify-center mx-auto mb-2">
                  <i className="ri-palette-line text-[#D4949C] text-xl" />
                </div>
                <div className="text-[10px] font-bold text-[#D4949C] uppercase tracking-wide mb-1">Étape 2</div>
                <div className="text-sm font-semibold text-[#4A4A4A] mb-1">Couleurs des roses</div>
                <p className="text-[11px] text-[#4A4A4A]/60 leading-relaxed">
                  <strong>Plusieurs couleurs possibles !</strong> Mélangez rouge, rose, bleu… chaque rose peut avoir sa propre couleur.
                </p>
              </div>

              {/* Étape 3 */}
              <div className="bg-white rounded-2xl p-3.5 border border-[#F4C2C2]/30 shadow-sm text-center">
                <div className="w-10 h-10 bg-[#D4949C]/10 rounded-full flex items-center justify-center mx-auto mb-2">
                  <i className="ri-leaf-line text-[#D4949C] text-xl" />
                </div>
                <div className="text-[10px] font-bold text-[#D4949C] uppercase tracking-wide mb-1">Étape 3</div>
                <div className="text-sm font-semibold text-[#4A4A4A] mb-1">Emballage</div>
                <p className="text-[11px] text-[#4A4A4A]/60 leading-relaxed">
                  Sélectionnez le <strong>style d&apos;emballage</strong> : blanc, noir, rose ou rose mat, avec ou sans bordure dorée.
                </p>
              </div>

              {/* Étape 4 */}
              <div className="bg-white rounded-2xl p-3.5 border border-[#F4C2C2]/30 shadow-sm text-center">
                <div className="w-10 h-10 bg-[#D4949C]/10 rounded-full flex items-center justify-center mx-auto mb-2">
                  <i className="ri-sparkling-line text-[#D4949C] text-xl" />
                </div>
                <div className="text-[10px] font-bold text-[#D4949C] uppercase tracking-wide mb-1">Étape 4</div>
                <div className="text-sm font-semibold text-[#4A4A4A] mb-1">Extras optionnels</div>
                <p className="text-[11px] text-[#4A4A4A]/60 leading-relaxed">
                  Ajoutez des <strong>paillettes, un nœud, une lettre</strong> ou une broche pour personnaliser encore plus.
                </p>
              </div>
            </div>

            {/* Astuce couleurs — mise en avant */}
            <div className="bg-gradient-to-r from-[#D4949C]/10 to-[#F4C2C2]/10 rounded-2xl p-3.5 border border-[#D4949C]/20 flex items-start gap-3 mb-4">
              <div className="w-8 h-8 bg-[#D4949C] rounded-full flex items-center justify-center shrink-0 mt-0.5">
                <i className="ri-lightbulb-flash-line text-white text-sm" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#D4949C] mb-0.5">💡 Le saviez-vous ?</p>
                <p className="text-xs text-[#4A4A4A]/70 leading-relaxed">
                  Vous pouvez <strong>mélanger autant de couleurs que vous voulez</strong> dans votre bouquet !
                  Cliquez sur une couleur pour l&apos;activer comme <em>pinceau</em>, puis touchez chaque rose dans l&apos;aperçu pour la colorier.
                  Changez de couleur à tout moment pour un bouquet vraiment unique 🌈
                </p>
              </div>
            </div>

            {/* Bouton fermer le guide */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setShowGuide(false);
                  try {
                    localStorage.setItem('mira_creator_guide_seen', '1');
                  } catch {
                    /* ignore */
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4949C] text-white rounded-full text-sm font-medium hover:bg-[#C48494] transition-all cursor-pointer shadow-md whitespace-nowrap"
              >
                <i className="ri-scissors-cut-line" />
                C&apos;est parti, je crée mon bouquet !
              </button>
              <button
                type="button"
                onClick={() => setShowInspirations(true)}
                className="ml-2 inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#D4949C] border border-[#D4949C]/40 rounded-full text-sm font-medium hover:bg-[#FFF5F5] transition-all cursor-pointer whitespace-nowrap mt-2 sm:mt-0"
              >
                <i className="ri-lightbulb-flash-line" />
                Voir les inspirations
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/*  MOBILE LAYOUT                                                */}
      {/* ============================================================ */}
      {!isDesktop && (
      <div className="lg:hidden">
        {/* Titre + sous-titre */}
        <div ref={mobilePreviewScrollRef} className="px-4 pt-4 pb-2 text-center">
          <h1 className="text-xl font-serif leading-tight">
            Créez votre bouquet <span className="italic text-[#D4949C]">sur-mesure</span>
          </h1>
          <p className="text-[#4A4A4A]/60 text-xs mt-1">Suivez les étapes pour personnaliser votre création</p>
        </div>

        {/* Aperçu grand format — MOBILE */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="relative">
          {renderViewToggle('absolute top-3 left-3 z-[700]')}
          {view3D ? (
            <Suspense fallback={<Loading3D className="h-[380px]" />}>
              <Bouquet3D
                config={currentConfig}
                interactive={is3DInteractive}
                onFlowerClick={handleFlowerClick}
                selectedIndex={selectedFlowerIndex}
                paintHex={paintHex}
                className="w-full h-[380px] bg-gradient-to-b from-[#FFF5F5] via-white to-[#FFF0F3]"
              />
            </Suspense>
          ) : (
          <div
            ref={mobilePreviewRef}
            className="flex items-center justify-center bg-gradient-to-br from-[#FFF5F5] to-white p-4 overflow-hidden"
            style={{ minHeight: 280 }}
          >
            <BouquetPreview
              bouquetSize={bouquetSize}
              flowerColors={flowerColors}
              selectedLeaf={selectedLeaf}
              selectedFlowerIndex={selectedFlowerIndex}
              onFlowerClick={handleFlowerClick}
              containerWidth={mobilePreviewRef.current?.clientWidth ?? previewWidth}
              isClickable={activePaintColor !== null}
              showGlitter={showGlitter}
              selectedLetter={showInitial ? selectedLetter : ''}
              showBow={showBow}
              bowFlowerIndices={bowFlowerIndices}
              bowPlacementMode={bowPlacementMode}
              supplementPlacements={currentConfig.supplementPlacements}
              placementMode={placementMode}
              ribbonText={ribbonText}
              ribbonColor={ribbonColor}
              ribbonBowColor={ribbonBowColor}
              showCollerette={showCollerette}
              colleretteColor={colleretteColor}
              showLed={showLed}
              ledColor={ledColor}
              showPeluche={showPeluche}
              showRibbon={showRibbon}
              showGiftWrap={showGiftWrap}
            />
          </div>
          )}
          </div>

          {/* Paint / bow / supplement placement hint */}
          {(activePaintColor || bowPlacementMode || placementMode) && (
            <div className="px-4 py-2 bg-[#D4949C]/5 border-t border-[#D4949C]/10 text-center">
              <p className="text-xs text-[#D4949C] font-medium flex items-center justify-center gap-1.5">
                {placementMode ? (
                  <>
                    <i className="ri-cursor-line animate-pulse" />
                    Touchez une fleur pour placer {SUPPLEMENTS.find((s) => s.id === placementMode.supplementId)?.name}
                  </>
                ) : bowPlacementMode ? (
                  <>
                    <i className="ri-cursor-line animate-pulse" />
                    Touchez une fleur pour placer le nœud
                  </>
                ) : (
                  <>
                    <i className="ri-brush-fill" />
                    Pinceau : <strong>{FLOWER_COLORS.find((c) => c.id === activePaintColor)?.name}</strong>
                    <span className="text-[#4A4A4A]/50 font-normal">— touchez les fleurs</span>
                  </>
                )}
              </p>
            </div>
          )}

          {/* Badges + progress */}
          <div className="px-4 py-3 space-y-2 border-t border-[#F4C2C2]/10">
            {renderActiveBadges()}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-[#4A4A4A]/50">
                  {coloredCount}/{bouquetSize} fleurs colorées
                </span>
                {remainingCount > 0 && (
                  <span className="text-[11px] text-[#D4949C] font-medium">
                    {remainingCount} restante{remainingCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 bg-[#F4C2C2]/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4949C] rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Outils rapides */}
        <div className="px-4 mt-3 mb-2">{renderToolbar()}</div>

        {/* Stepper navigation */}
        <div className="px-4 mb-3">
          <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm">
            {STEPS.map((step) => {
              const isActive = expandedSection === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => toggleSection(step.id)}
                  className={`flex-1 py-2 px-1 rounded-lg text-center transition-all cursor-pointer ${
                    isActive ? 'bg-[#D4949C] text-white shadow-md' : 'text-[#4A4A4A]/60 hover:bg-[#FFF5F5]'
                  }`}
                >
                  <div className={`w-5 h-5 mx-auto flex items-center justify-center ${isActive ? 'text-white' : 'text-[#D4949C]'}`}>
                    <i className={`${step.icon} text-sm`} />
                  </div>
                  <span className="text-[10px] font-medium block mt-0.5 whitespace-nowrap">{step.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active section content */}
        {expandedSection && (
          <div className="px-4 mb-3 animate-fadeIn">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#D4949C]/20">
              <h3 className="text-sm font-semibold text-[#4A4A4A] mb-3 flex items-center gap-2">
                <div className="w-6 h-6 bg-[#D4949C] rounded-full flex items-center justify-center shrink-0">
                  <i className={`${STEPS.find((s) => s.id === expandedSection)?.icon} text-white text-[10px]`} />
                </div>
                {expandedSection === 'size' && 'Combien de roses souhaitez-vous ?'}
                {expandedSection === 'colors' && 'Choisissez vos couleurs'}
                {expandedSection === 'leaves' && "Quel emballage préférez-vous ?"}
                {expandedSection === 'supplements' && 'Ajoutez des touches spéciales'}
              </h3>
              {sectionRenderers[expandedSection]?.()}
            </div>
          </div>
        )}

        {/* Récapitulatif + CTA sticky */}
        <div className="sticky bottom-0 z-40 px-4 pb-4 pt-2 bg-gradient-to-t from-[#FAF8F5] via-[#FAF8F5] to-transparent">
          <div className="bg-white rounded-2xl p-3.5 shadow-xl border border-[#D4949C]/20">
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <span className="text-xs text-[#4A4A4A]/60">
                  {bouquetSize === 1 ? '1 fleur' : `${bouquetSize} roses`}
                </span>
                {selectedSupplements.length > 0 && (
                  <span className="text-xs text-[#4A4A4A]/40 ml-1">
                    + {selectedSupplements.length} extra{selectedSupplements.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <span className="font-bold text-xl text-[#D4949C]">{calculateTotal()}</span>
            </div>
            {renderCta()}
          </div>
        </div>
      </div>
      )}

      {/* ============================================================ */}
      {/*  DESKTOP LAYOUT                                               */}
      {/* ============================================================ */}
      {isDesktop && (
      <div className="hidden lg:flex fixed inset-0 top-[53px] z-40">
        {/* Left: Preview */}
        <div className="flex-1 h-full bg-gradient-to-br from-[#FFF5F5] via-white to-[#FFF0F0] flex flex-col relative">
          {renderViewToggle('absolute top-5 left-5 z-[700]')}
          {view3D ? (
            <div className="flex-1 relative">
              <Suspense fallback={<Loading3D className="absolute inset-0" />}>
                <Bouquet3D
                  config={currentConfig}
                  interactive={is3DInteractive}
                  onFlowerClick={handleFlowerClick}
                  selectedIndex={selectedFlowerIndex}
                  paintHex={paintHex}
                  zoom={0.86}
                  className="absolute inset-0"
                />
              </Suspense>
              <p className="absolute top-6 left-1/2 -translate-x-1/2 text-[11px] text-[#4A4A4A]/45 pointer-events-none flex items-center gap-1.5">
                <i className="ri-drag-move-2-line" /> Glissez pour tourner · molette pour zoomer
              </p>
            </div>
          ) : (
          <div className="flex-1 flex items-center justify-center p-8 overflow-hidden">
            <div ref={previewRef} className="w-full h-full flex items-center justify-center">
              <BouquetPreview
                bouquetSize={bouquetSize}
                flowerColors={flowerColors}
                selectedLeaf={selectedLeaf}
                selectedFlowerIndex={selectedFlowerIndex}
                onFlowerClick={handleFlowerClick}
                containerWidth={previewWidth}
                isClickable={activePaintColor !== null}
                showGlitter={showGlitter}
                selectedLetter={showInitial ? selectedLetter : ''}
                showBow={showBow}
                bowFlowerIndices={bowFlowerIndices}
                bowPlacementMode={bowPlacementMode}
                supplementPlacements={currentConfig.supplementPlacements}
                placementMode={placementMode}
                ribbonText={ribbonText}
                ribbonColor={ribbonColor}
                ribbonBowColor={ribbonBowColor}
                showCollerette={showCollerette}
              colleretteColor={colleretteColor}
                showLed={showLed}
                ledColor={ledColor}
                showPeluche={showPeluche}
                showRibbon={showRibbon}
                showGiftWrap={showGiftWrap}
              />
            </div>
          </div>
          )}

          {/* Bottom overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-white/90 via-white/60 to-transparent pointer-events-none">
            {(activePaintColor || bowPlacementMode || placementMode) && (
              <div className="mb-3 p-2.5 bg-white/80 backdrop-blur-sm rounded-xl border border-[#F4C2C2]/40 text-center pointer-events-auto">
                <p className="text-sm text-[#4A4A4A]/70 flex items-center justify-center gap-2">
                  {placementMode ? (
                    <>
                      <i className="ri-cursor-line text-[#D4949C] animate-pulse" />
                      <span>
                        Cliquez sur une fleur pour placer{' '}
                        <strong className="text-[#D4949C]">{SUPPLEMENTS.find((s) => s.id === placementMode.supplementId)?.name}</strong>
                      </span>
                    </>
                  ) : bowPlacementMode ? (
                    <>
                      <i className="ri-cursor-line text-[#D4949C] animate-pulse" />
                      <span>
                        Cliquez sur une fleur pour placer le <strong className="text-[#D4949C]">nœud papillon</strong>
                      </span>
                    </>
                  ) : (
                    <>
                      <i className="ri-brush-fill text-[#D4949C]" />
                      Pinceau : <strong className="text-[#D4949C]">{FLOWER_COLORS.find((c) => c.id === activePaintColor)?.name}</strong>
                      <span>— cliquez sur les fleurs</span>
                    </>
                  )}
                </p>
              </div>
            )}
            {renderActiveBadges() && <div className="mb-3">{renderActiveBadges()}</div>}
            <div className="pointer-events-auto">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-[#4A4A4A]/60">{coloredCount}/{bouquetSize} fleurs colorées</span>
                {remainingCount > 0 && (
                  <span className="text-xs text-[#D4949C] font-medium">
                    {remainingCount} restante{remainingCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 bg-[#F4C2C2]/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4949C] rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Tools panel */}
        <div className="w-[400px] h-full bg-white border-l border-[#F4C2C2]/30 overflow-y-auto shadow-xl flex flex-col">
          <div className="sticky top-0 bg-white/95 backdrop-blur-sm z-10 px-5 py-4 border-b border-[#F4C2C2]/20">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-serif text-[#4A4A4A]">Personnalisation</h2>
                <p className="text-xs text-[#4A4A4A]/50 mt-0.5">
                  {editingId ? 'Vous modifiez un bouquet du panier' : 'Votre création est sauvegardée automatiquement'}
                </p>
              </div>
            </div>
            {renderToolbar()}
          </div>

          <div className="p-5 space-y-1 flex-1">
            {STEPS.map((step, idx) => {
              const isOpen = expandedSection === step.id;
              return (
                <div key={step.id} className={`rounded-xl transition-all ${isOpen ? 'bg-[#FFF5F5] shadow-sm' : ''}`}>
                  <button
                    type="button"
                    onClick={() => toggleSection(step.id)}
                    className="w-full px-4 py-3 flex items-center justify-between cursor-pointer rounded-xl hover:bg-[#FFF5F5]/50 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                          isOpen ? 'bg-[#D4949C] text-white' : 'bg-[#F4C2C2]/30 text-[#D4949C]'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <span className={`text-sm font-medium ${isOpen ? 'text-[#D4949C]' : 'text-[#4A4A4A]'}`}>{step.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isOpen && getSectionBadge(step.id)}
                      <i className={`ri-arrow-${isOpen ? 'up' : 'down'}-s-line text-[#4A4A4A]/40 text-lg`} />
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 animate-fadeIn">
                      <p className="text-xs text-[#4A4A4A]/50 mb-3">{step.id === 'size' && 'Combien de roses souhaitez-vous dans votre bouquet ?'}</p>
                      {sectionRenderers[step.id]?.()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Desktop order summary */}
          <div className="sticky bottom-0 bg-white border-t border-[#F4C2C2]/20 p-5">
            <div className="bg-[#FFF5F5] rounded-xl p-4 mb-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-[#4A4A4A] text-sm">
                    Bouquet de {bouquetSize} rose{bouquetSize > 1 ? 's' : ''}
                  </span>
                  <span className="font-bold text-[#D4949C] text-xs">{formatPrice(getBasePrice(bouquetSize, settings))}</span>
                </div>
                <div className="max-h-24 overflow-y-auto space-y-1.5">
                  {selectedSupplements.map((suppId) => {
                    const supp = SUPPLEMENTS.find((s) => s.id === suppId);
                    return supp ? (
                      <div key={suppId} className="flex items-center justify-between">
                        <span className="text-xs text-[#4A4A4A]">
                          + {supp.name}
                          {suppId === 'initial' && selectedLetter ? ` (${selectedLetter})` : ''}
                          {suppId === 'perso-ruban' && ribbonText ? ` « ${ribbonText} »` : ''}
                        </span>
                        <span className="font-bold text-[#D4949C] text-xs">{formatPrice(getSupplementPrice(suppId, settings))}</span>
                      </div>
                    ) : null;
                  })}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#F4C2C2]/30">
                  <span className="font-serif text-[#4A4A4A] text-sm">Total</span>
                  <span className="font-bold text-2xl text-[#D4949C]">{calculateTotal()}</span>
                </div>
              </div>
            </div>
            {renderCta()}
            {cart.count > 0 && (
              <button
                type="button"
                onClick={() => navigate('/commande')}
                className="w-full mt-2 text-xs text-[#D4949C] hover:underline cursor-pointer"
              >
                Panier : {cart.count} article{cart.count > 1 ? 's' : ''} — finaliser la commande →
              </button>
            )}
          </div>
        </div>
      </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.25s ease-out;
        }
      `}</style>
    </div>
  );
}
