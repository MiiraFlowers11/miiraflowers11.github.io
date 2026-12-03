export interface StockItem {
  id: string;
  name: string;
  type: 'flower' | 'supplement' | 'leaf';
  category?: 'rose' | 'supplement' | 'leaf';
  color?: string;
  hex?: string;
  icon?: string;
  quantity: number;
  status: 'in-stock' | 'out-of-stock';
}

export const DEFAULT_STOCK: StockItem[] = [
  // Roses
  {
    id: 'rose',
    name: 'Rose',
    type: 'flower',
    category: 'rose',
    color: '#F4A0B0',
    hex: '#F4A0B0',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'rouge',
    name: 'Rouge',
    type: 'flower',
    category: 'rose',
    color: '#9E1A2E',
    hex: '#9E1A2E',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'bleu',
    name: 'Bleu',
    type: 'flower',
    category: 'rose',
    color: '#4169E1',
    hex: '#4169E1',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'blanc',
    name: 'Blanc',
    type: 'flower',
    category: 'rose',
    color: '#FFFFFF',
    hex: '#FFFFFF',
    quantity: 100,
    status: 'in-stock',
  },
  // Feuilles (Emballages) - 8 types
  {
    id: 'blanc-simple',
    name: 'Blanc',
    type: 'leaf',
    category: 'leaf',
    color: '#FFFFFF',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'blanc-dore',
    name: 'Blanc bordure dorée',
    type: 'leaf',
    category: 'leaf',
    color: '#FFFFFF',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'noir-simple',
    name: 'Noir',
    type: 'leaf',
    category: 'leaf',
    color: '#2C2C2C',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'noir-dore',
    name: 'Noir bordure dorée',
    type: 'leaf',
    category: 'leaf',
    color: '#2C2C2C',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'blanc-bordure-blanc',
    name: 'Blanc bordure blanc',
    type: 'leaf',
    category: 'leaf',
    color: '#FFFFFF',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'noir-bordure-noir',
    name: 'Noir bordure noir',
    type: 'leaf',
    category: 'leaf',
    color: '#2C2C2C',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'rose-bordure-rose',
    name: 'Rose bordure rose',
    type: 'leaf',
    category: 'leaf',
    color: '#F4A0B0',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'rose-bordure-dore',
    name: 'Rose bordure dorée',
    type: 'leaf',
    category: 'leaf',
    color: '#F4A0B0',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'rose-mate',
    name: 'Rose mat',
    type: 'leaf',
    category: 'leaf',
    color: '#E3AAB3',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'noir-mate',
    name: 'Noir mat',
    type: 'leaf',
    category: 'leaf',
    color: '#2C2C2C',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'blanc-mate',
    name: 'Blanc mat',
    type: 'leaf',
    category: 'leaf',
    color: '#F3EFEA',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'emballage-cadeau',
    name: 'Emballage cadeau',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-gift-2-line',
    quantity: 100,
    status: 'in-stock',
  },
  // Suppléments
  {
    id: 'initial',
    name: 'Initial',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-font-size',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'paillette',
    name: 'Paillette',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-sparkling-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'mini-noeud-perle',
    name: 'Mini nœud papillon en perle',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-gift-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'broche-diamant',
    name: 'Broche en diamant',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-vip-diamond-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'collerette',
    name: 'Collerette',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-flower-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'perso-ruban',
    name: 'Personnalisation sur ruban',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-scissors-cut-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'broche-birthday',
    name: 'Broche "Happy Birthday"',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-cake-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'feuillage',
    name: 'Feuillage',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-leaf-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'broche-perle',
    name: 'Broche en perle',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-donut-chart-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'papillon',
    name: 'Papillon',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-bug-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'led',
    name: 'Led',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-lightbulb-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'noeud-ruban',
    name: 'Nœud papillon en ruban',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-gift-2-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'peluche-incruste',
    name: 'Peluche incrusté',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-bear-smile-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'grand-noeud-perle',
    name: 'Grand nœud papillon en perle',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-award-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'couronne',
    name: 'Couronne',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-vip-crown-line',
    quantity: 100,
    status: 'in-stock',
  },
  {
    id: 'mini-peluche',
    name: 'Mini peluche',
    type: 'supplement',
    category: 'supplement',
    icon: 'ri-heart-smile-line',
    quantity: 100,
    status: 'in-stock',
  },
];

const STOCK_KEY = 'mira_stock';
const ADMIN_SESSION_KEY = 'mira_admin_session';
const STOCK_EVENT = 'mira_stock_updated';

// Normalize old status values to new ones
function normalizeStatus(status: string): 'in-stock' | 'out-of-stock' {
  if (status === 'en-stock' || status === 'in-stock') return 'in-stock';
  return 'out-of-stock';
}

function normalizeStockItems(items: StockItem[]): StockItem[] {
  return items.map(item => ({
    ...item,
    status: normalizeStatus(item.status),
  }));
}

/**
 * Initialise stock data in localStorage.
 * If no data exists, store the default stock.
 * If data exists, merge with defaults to ensure all items exist.
 */
export function initializeStock(): void {
  const existing = localStorage.getItem(STOCK_KEY);
  if (!existing) {
    localStorage.setItem(STOCK_KEY, JSON.stringify(DEFAULT_STOCK));
  } else {
    try {
      const parsed = JSON.parse(existing);
      const normalized = normalizeStockItems(parsed);
      
      // Merge with defaults to ensure all items exist
      const merged = DEFAULT_STOCK.map(defaultItem => {
        const existingItem = normalized.find(item => item.id === defaultItem.id);
        return existingItem || defaultItem;
      });
      
      // Add any extra items that don't exist in defaults
      normalized.forEach(item => {
        if (!merged.find(m => m.id === item.id)) {
          merged.push(item);
        }
      });
      
      localStorage.setItem(STOCK_KEY, JSON.stringify(merged));
    } catch {
      localStorage.setItem(STOCK_KEY, JSON.stringify(DEFAULT_STOCK));
    }
  }
}

/**
 * Retrieve the current stock array.
 * Guarantees a valid StockItem[] is always returned.
 */
export function getStock(): StockItem[] {
  try {
    const data = localStorage.getItem(STOCK_KEY);
    if (data) {
      return normalizeStockItems(JSON.parse(data));
    }
  } catch {
    // Silent fallback to defaults
  }
  return [...DEFAULT_STOCK];
}

/**
 * Alias for getStock – kept for backward compatibility.
 */
export function getStockData(): StockItem[] {
  return getStock();
}

/**
 * Persist updated stock data and broadcast the change.
 */
export function updateStock(stock: StockItem[]): void {
  const normalized = normalizeStockItems(stock);
  localStorage.setItem(STOCK_KEY, JSON.stringify(normalized));
  // Dispatch custom event for same‑tab real‑time sync
  window.dispatchEvent(new CustomEvent(STOCK_EVENT, { detail: normalized }));
}

/**
 * Alias for updateStock – kept for backward compatibility.
 */
export function updateStockData(stock: StockItem[]): void {
  updateStock(stock);
}

/**
 * Find a single stock item by its identifier.
 */
export function getStockItem(id: string): StockItem | undefined {
  const stock = getStock();
  return stock.find(item => item.id === id);
}

/**
 * Check whether a given item is currently available.
 */
export function isInStock(id: string): boolean {
  const item = getStockItem(id);
  return item ? item.status === 'in-stock' && item.quantity > 0 : true;
}

/**
 * Subscribe to stock changes.
 * Returns an unsubscribe function.
 */
export function onStockChange(callback: (stock: StockItem[]) => void): () => void {
  const handleCustomEvent = (e: Event) => {
    const customEvent = e as CustomEvent<StockItem[]>;
    callback(customEvent.detail);
  };

  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === STOCK_KEY && e.newValue) {
      try {
        callback(normalizeStockItems(JSON.parse(e.newValue)));
      } catch {
        // ignore malformed data
      }
    }
  };

  window.addEventListener(STOCK_EVENT, handleCustomEvent);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    window.removeEventListener(STOCK_EVENT, handleCustomEvent);
    window.removeEventListener('storage', handleStorageEvent);
  };
}

/**
 * Admin session management helpers.
 */
export function setAdminSession(token: string): void {
  localStorage.setItem(ADMIN_SESSION_KEY, token);
}

export function getAdminSession(): string | null {
  return localStorage.getItem(ADMIN_SESSION_KEY);
}

export function clearAdminSession(): void {
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

/**
 * Returns true if an admin token exists in localStorage.
 */
export function isAdminAuthenticated(): boolean {
  return !!getAdminSession();
}
