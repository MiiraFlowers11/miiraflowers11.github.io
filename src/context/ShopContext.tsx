import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { DEFAULT_SETTINGS, mergeSettings, type ShopSettings } from '@/lib/shopConfig';
import type { CartItem } from '@/lib/pricing';
import { computeUnitPrice } from '@/lib/pricing';

/* ================================================================== */
/*  Réglages boutique (lus depuis Supabase, avec repli par défaut)     */
/* ================================================================== */

const SETTINGS_CACHE_KEY = 'mira_shop_settings_v1';

interface SettingsCtx {
  settings: ShopSettings;
  loaded: boolean;
  reload: () => Promise<void>;
  save: (next: ShopSettings) => Promise<{ ok: boolean; error?: string }>;
}

const SettingsContext = createContext<SettingsCtx | null>(null);

function readCachedSettings(): ShopSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (raw) return mergeSettings(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return structuredClone(DEFAULT_SETTINGS);
}

export function ShopSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ShopSettings>(readCachedSettings);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('shop_settings').select('data').eq('id', 1).maybeSingle();
      if (error) throw error;
      if (data?.data) {
        const merged = mergeSettings(data.data as Partial<ShopSettings>);
        setSettings(merged);
        try {
          localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(merged));
        } catch {
          /* ignore */
        }
      }
    } catch {
      // Table absente ou réseau indisponible → on garde les valeurs par défaut / cache
    } finally {
      setLoaded(true);
    }
  }, []);

  const save = useCallback(async (next: ShopSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    try {
      const { error } = await supabase
        .from('shop_settings')
        .upsert({ id: 1, data: next, updated_at: new Date().toISOString() });
      if (error) throw error;
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e?.message ?? 'Erreur inconnue' };
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => ({ settings, loaded, reload, save }), [settings, loaded, reload, save]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useShopSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useShopSettings must be used inside ShopSettingsProvider');
  return ctx;
}

/* ================================================================== */
/*  Panier                                                             */
/* ================================================================== */

const CART_KEY = 'mira_cart_v1';

interface CartCtx {
  items: CartItem[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (item: Omit<CartItem, 'id' | 'addedAt' | 'unitPrice'>) => void;
  update: (id: string, patch: Partial<CartItem>) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartCtx | null>(null);

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    /* ignore */
  }
  return [];
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { settings } = useShopSettings();
  const [rawItems, setRawItems] = useState<CartItem[]>(readCart);
  const [isOpen, setIsOpen] = useState(false);

  // Les prix sont toujours recalculés avec les tarifs courants
  const items = useMemo(
    () => rawItems.map((it) => ({ ...it, unitPrice: computeUnitPrice(it, settings) })),
    [rawItems, settings],
  );

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(rawItems));
    } catch {
      /* ignore */
    }
  }, [rawItems]);

  // Synchronisation multi-onglets
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setRawItems(readCart());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback<CartCtx['add']>(
    (item) => {
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      setRawItems((prev) => [...prev, { ...item, id, addedAt: Date.now(), unitPrice: computeUnitPrice(item, settings) }]);
      setIsOpen(true);
    },
    [settings],
  );

  const update = useCallback((id: string, patch: Partial<CartItem>) => {
    setRawItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const remove = useCallback((id: string) => setRawItems((prev) => prev.filter((it) => it.id !== id)), []);
  const clear = useCallback(() => setRawItems([]), []);

  const value = useMemo<CartCtx>(
    () => ({
      items,
      count: items.reduce((s, it) => s + it.quantity, 0),
      subtotal: items.reduce((s, it) => s + it.unitPrice * it.quantity, 0),
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      add,
      update,
      remove,
      clear,
    }),
    [items, isOpen, add, update, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
