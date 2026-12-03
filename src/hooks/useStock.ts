import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { StockItem } from '@/data/stockData';
import { getStock, updateStock } from '@/data/stockData';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface UseStockReturn {
  stock: StockItem[];
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  updateItemQuantity: (id: string, quantity: number) => Promise<void>;
  updateItemStatus: (id: string, status: 'in-stock' | 'out-of-stock') => Promise<void>;
  refreshStock: () => Promise<void>;
}

export function useStock(): UseStockReturn {
  const [stock, setStock] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Charger les données initiales.
  // Essaie Supabase d'abord, puis bascule sur le stock local (localStorage)
  // en cas d'échec réseau pour ne jamais laisser le site sans données.
  const loadStock = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('stock_items')
        .select('*')
        .order('id', { ascending: true });

      if (fetchError) throw fetchError;

      if (data && data.length > 0) {
        setStock(data as StockItem[]);
        setIsConnected(true);
        // Garde une copie locale à jour pour le mode hors-ligne
        updateStock(data as StockItem[]);
        return;
      }

      // Table vide côté Supabase : retombe sur le stock local
      const local = getStock();
      setStock(local);
      setIsConnected(false);
    } catch (err) {
      // Supabase injoignable (projet en pause, réseau, etc.) → stock local
      console.warn('Supabase indisponible, bascule sur le stock local:', err);
      setStock(getStock());
      setError(null);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  }, []);

  // Appliquer une mise à jour optimiste dans l'état local
  const applyLocalUpdate = useCallback((id: string, patch: Partial<StockItem>) => {
    setStock((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  // Mettre à jour la quantité d'un item
  const updateItemQuantity = useCallback(async (id: string, quantity: number) => {
    const newQuantity = Math.max(0, quantity);
    const newStatus: 'in-stock' | 'out-of-stock' = newQuantity === 0 ? 'out-of-stock' : 'in-stock';

    // Mise à jour optimiste immédiate (quel que soit le backend)
    applyLocalUpdate(id, { quantity: newQuantity, status: newStatus });

    try {
      const { error: updateError } = await supabase
        .from('stock_items')
        .update({ quantity: newQuantity, status: newStatus })
        .eq('id', id);

      if (updateError) throw updateError;
      setIsConnected(true);
    } catch (err) {
      console.warn('Mise à jour Supabase impossible, stock local utilisé:', err);
      setIsConnected(false);
    }

    // Persiste toujours en local pour assurer la continuité
    const current = getStock();
    const updated = current.map((item) =>
      item.id === id ? { ...item, quantity: newQuantity, status: newStatus } : item,
    );
    updateStock(updated);
  }, [applyLocalUpdate]);

  // Mettre à jour le statut d'un item
  const updateItemStatus = useCallback(async (id: string, status: 'in-stock' | 'out-of-stock') => {
    // Mise à jour optimiste immédiate
    applyLocalUpdate(id, { status });

    try {
      const { error: updateError } = await supabase
        .from('stock_items')
        .update({ status })
        .eq('id', id);

      if (updateError) throw updateError;
      setIsConnected(true);
    } catch (err) {
      console.warn('Mise à jour Supabase impossible, stock local utilisé:', err);
      setIsConnected(false);
    }

    // Persiste toujours en local
    const current = getStock();
    const updated = current.map((item) =>
      item.id === id ? { ...item, status } : item,
    );
    updateStock(updated);
  }, [applyLocalUpdate]);

  // Rafraîchir manuellement le stock
  const refreshStock = useCallback(async () => {
    await loadStock();
  }, [loadStock]);

  // Configurer la souscription Realtime
  useEffect(() => {
    let channel: RealtimeChannel | null = null;

    const setupRealtimeSubscription = async () => {
      // Charger les données initiales
      await loadStock();

      // S'abonner aux changements en temps réel (uniquement si Supabase répond)
      try {
        channel = supabase
          .channel('stock_items_changes')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'stock_items',
            },
            (payload) => {
              if (payload.eventType === 'INSERT') {
                setStock((prev) => [...prev, payload.new as StockItem]);
              } else if (payload.eventType === 'UPDATE') {
                setStock((prev) =>
                  prev.map((item) =>
                    item.id === (payload.new as StockItem).id
                      ? (payload.new as StockItem)
                      : item,
                  ),
                );
              } else if (payload.eventType === 'DELETE') {
                setStock((prev) =>
                  prev.filter((item) => item.id !== (payload.old as StockItem).id),
                );
              }
            },
          )
          .subscribe((status) => {
            setIsConnected(status === 'SUBSCRIBED');
          });
      } catch (err) {
        console.warn('Souscription Realtime impossible:', err);
        setIsConnected(false);
      }
    };

    setupRealtimeSubscription();

    // Nettoyage
    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [loadStock]);

  return {
    stock,
    loading,
    error,
    isConnected,
    updateItemQuantity,
    updateItemStatus,
    refreshStock,
  };
}