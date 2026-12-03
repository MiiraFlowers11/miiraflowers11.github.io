import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { isDemoMode } from '@/lib/adminAuth';
import { PAID_STATUSES, type DeliveryMethodId, type OrderStatus } from '@/lib/shopConfig';
import type { FlowerColor, LeafType } from '@/pages/bouquet-creator/components/bouquetData';

/* ================================================================== */
/*  Types                                                              */
/* ================================================================== */

export interface OrderItem {
  bouquetSize: number;
  flowerColors: (FlowerColor | null)[];
  selectedLeaf: LeafType;
  selectedSupplements: string[];
  selectedLetter?: string;
  supplementPlacements?: Record<string, number[]>;
  ribbonText?: string;
  ribbonColor?: string;
  ribbonBowColor?: string;
  ledColor?: string;
  colleretteColor?: string;
  quantity: number;
  unitPrice: number;
  giftMessage?: string;
}

export interface AdminOrder {
  key: string;
  sessionId: string | null;
  orderNumber: string;
  createdAt: string;
  paidAt: string | null;
  status: OrderStatus;
  total: number;
  subtotal: number;
  deliveryFees: number;
  discountAmount: number;
  expressFee: number;
  express: boolean;
  deliveryMethod: DeliveryMethodId;
  promoCode: string | null;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    postalCode: string;
    city: string;
  };
  relayPoint: string;
  deliveryDate: string;
  deliveryDateISO: string | null;
  deliveryTime: string;
  occasion: string;
  instructions: string;
  giftMessage: string;
  recipientName: string;
  items: OrderItem[];
  adminNotes: string;
  trackingNumber: string;
  emailSent: boolean;
}

export const isPaid = (o: AdminOrder) => PAID_STATUSES.includes(o.status);

/* ================================================================== */
/*  Normalisation d'une ligne Supabase                                 */
/* ================================================================== */

const FR_MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Retrouve une date ISO à partir d'un libellé « samedi 22 novembre 2026 » (anciennes commandes). */
function parseFrenchDate(label: string): string | null {
  if (!label) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(label)) return label.slice(0, 10);
  const m = label.toLowerCase().match(/(\d{1,2})\s+([a-zéû]+)\s+(\d{4})/);
  if (m) {
    const month = FR_MONTHS.indexOf(m[2]);
    if (month >= 0) return `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  const dmy = label.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
}

export function normalizeOrder(row: any): AdminOrder {
  const od = row?.order_data ?? {};
  const di = od.deliveryInfo ?? {};
  const status: OrderStatus = (row.status as OrderStatus) || (row.stock_deducted ? 'paid' : 'pending');
  return {
    key: row.session_id ?? row.order_number ?? String(row.id),
    sessionId: row.session_id ?? null,
    orderNumber: row.order_number ?? od.orderNumber ?? '—',
    createdAt: row.created_at ?? od.createdAt ?? new Date().toISOString(),
    paidAt: row.paid_at ?? null,
    status,
    total: Number(row.total ?? od.total ?? 0),
    subtotal: Number(od.subtotal ?? 0),
    deliveryFees: Number(od.deliveryFees ?? 0),
    discountAmount: Number(od.discountAmount ?? 0),
    expressFee: Number(od.expressFee ?? 0),
    express: Boolean(od.expressDelivery),
    deliveryMethod: (od.deliveryMethod ?? 'colissimo') as DeliveryMethodId,
    promoCode: od.promoApplied?.code ?? od.promoCode ?? null,
    customer: {
      firstName: di.firstName ?? '',
      lastName: di.lastName ?? '',
      email: (di.email ?? row.customer_email ?? '').toLowerCase(),
      phone: di.phone ?? '',
      address: di.address ?? '',
      postalCode: di.postalCode ?? '',
      city: di.city ?? '',
    },
    relayPoint: di.relayPoint ?? '',
    deliveryDate: di.deliveryDate ?? '',
    deliveryDateISO: row.delivery_date ?? di.deliveryDateISO ?? parseFrenchDate(di.deliveryDate ?? ''),
    deliveryTime: di.deliveryTime ?? '',
    occasion: di.occasion ?? '',
    instructions: di.instructions ?? '',
    giftMessage: di.giftMessage ?? '',
    recipientName: di.recipientName ?? '',
    items: Array.isArray(od.cartItems) ? od.cartItems : [],
    adminNotes: row.admin_notes ?? '',
    trackingNumber: row.tracking_number ?? '',
    emailSent: Boolean(row.email_sent),
  };
}

/* ================================================================== */
/*  Données de démonstration (mode démo local)                         */
/* ================================================================== */

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const FIRST = ['Sarah', 'Inès', 'Lina', 'Yasmine', 'Camille', 'Léa', 'Nora', 'Emma', 'Chloé', 'Amel', 'Julie', 'Manon', 'Rayan', 'Karim', 'Lucas', 'Mehdi', 'Thomas', 'Adam'];
const LAST = ['Martin', 'Benali', 'Durand', 'Petit', 'Haddad', 'Moreau', 'Laurent', 'Garcia', 'Roux', 'Fontaine', 'Mercier', 'Chevalier'];
const CITIES = [['Paris', '75011'], ['Lyon', '69003'], ['Marseille', '13008'], ['Lille', '59000'], ['Bordeaux', '33000'], ['Toulouse', '31000'], ['Nice', '06000'], ['Nantes', '44000']];

let demoCache: AdminOrder[] | null = null;

export function generateDemoOrders(): AdminOrder[] {
  if (demoCache) return demoCache;
  const rnd = seeded(42);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
  const sizes = [1, 5, 10, 10, 15, 15, 20, 20, 20, 25, 30];
  const prices: Record<number, number> = { 1: 3, 5: 12, 10: 18, 15: 23, 20: 28, 25: 34, 30: 40 };
  const colors: FlowerColor[] = ['rouge', 'rouge', 'rouge', 'rose', 'rose', 'blanc', 'bleu'];
  const leaves: LeafType[] = ['noir-dore', 'blanc-simple', 'noir-simple', 'rose-bordure-dore', 'blanc-dore'];
  const extras: [string, number][] = [['paillette', 3], ['initial', 6], ['collerette', 3], ['led', 5], ['papillon', 2], ['perso-ruban', 7], ['broche-diamant', 3], ['couronne', 5], ['mini-peluche', 3]];
  const customers = Array.from({ length: 70 }, (_, i) => {
    const f = pick(FIRST);
    const l = pick(LAST);
    const [city, pc] = pick(CITIES);
    return { firstName: f, lastName: l, email: `${f}.${l}${i}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '@exemple.fr', phone: '06 12 34 56 78', address: `${1 + Math.floor(rnd() * 90)} rue des Lilas`, postalCode: pc, city };
  });
  const now = Date.now();
  const orders: AdminOrder[] = [];
  for (let i = 0; i < 160; i++) {
    const daysAgo = Math.floor(Math.pow(rnd(), 1.4) * 120);
    const created = new Date(now - daysAgo * 86400000 - rnd() * 86400000);
    const nItems = rnd() > 0.85 ? 2 : 1;
    const items: OrderItem[] = Array.from({ length: nItems }, () => {
      const size = pick(sizes);
      const main = pick(colors);
      const second = rnd() > 0.6 ? pick(colors) : main;
      const ex = extras.filter(() => rnd() > 0.78).slice(0, 3);
      return {
        bouquetSize: size,
        flowerColors: Array.from({ length: size }, (_, k) => (k % 3 === 0 ? second : main)),
        selectedLeaf: pick(leaves),
        selectedSupplements: ex.map((e) => e[0]),
        selectedLetter: ex.some((e) => e[0] === 'initial') ? pick(['A', 'M', 'S', 'L', 'J']) : '',
        ribbonText: ex.some((e) => e[0] === 'perso-ruban') ? 'Je t’aime' : '',
        quantity: 1,
        unitPrice: prices[size] + ex.reduce((s, e) => s + e[1], 0),
      };
    });
    const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const method: DeliveryMethodId = rnd() > 0.55 ? 'colissimo' : rnd() > 0.4 ? 'mondial-relay' : 'handover';
    const fees = method === 'colissimo' ? 6.99 : method === 'mondial-relay' ? 4.99 : 0;
    const express = rnd() > 0.85;
    const deliveryOffset = -daysAgo + 5 + Math.floor(rnd() * 6);
    const ddate = new Date(now + deliveryOffset * 86400000);
    const iso = ddate.toISOString().slice(0, 10);
    let status: OrderStatus;
    if (rnd() < 0.08) status = 'pending';
    else if (rnd() < 0.03) status = 'cancelled';
    else if (deliveryOffset < -2) status = 'delivered';
    else if (deliveryOffset < 0) status = method === 'handover' ? 'delivered' : 'shipped';
    else if (deliveryOffset < 3) status = rnd() > 0.5 ? 'ready' : 'preparing';
    else status = rnd() > 0.5 ? 'paid' : 'preparing';
    const promo = rnd() > 0.88 ? 'BIENVENUE10' : null;
    const discount = promo ? Math.round(subtotal * 10) / 100 : 0;
    const c = customers[Math.floor(Math.pow(rnd(), 1.3) * customers.length)];
    orders.push({
      key: `demo_${i}`,
      sessionId: `demo_${i}`,
      orderNumber: `MF-${created.toISOString().slice(2, 10).replace(/-/g, '')}-${(1000 + i).toString(36).toUpperCase()}`,
      createdAt: created.toISOString(),
      paidAt: status === 'pending' ? null : created.toISOString(),
      status,
      total: Math.round((subtotal - discount + fees + (express ? 5 : 0)) * 100) / 100,
      subtotal,
      deliveryFees: fees,
      discountAmount: discount,
      expressFee: express ? 5 : 0,
      express,
      deliveryMethod: method,
      promoCode: promo,
      customer: c,
      relayPoint: '',
      deliveryDate: 'Estimée vers le ' + ddate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }),
      deliveryDateISO: iso,
      deliveryTime: '~2 semaines',
      occasion: rnd() > 0.7 ? pick(['Anniversaire', 'Saint-Valentin', 'Fête des mères']) : '',
      instructions: rnd() > 0.8 ? 'Sonner 2 fois, 3e étage' : '',
      giftMessage: rnd() > 0.6 ? 'Joyeux anniversaire mon cœur ❤️' : '',
      recipientName: '',
      items,
      adminNotes: '',
      trackingNumber: status === 'shipped' || status === 'delivered' ? `6A${Math.floor(rnd() * 1e10)}` : '',
      emailSent: status !== 'pending',
    });
  }
  demoCache = orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return demoCache;
}

/* ================================================================== */
/*  Hook commandes (Supabase + temps réel)                             */
/* ================================================================== */

export function useOrders() {
  const demo = isDemoMode();
  const [orders, setOrders] = useState<AdminOrder[]>(() => (demo ? generateDemoOrders() : []));
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState<string | null>(null);
  const [lastNew, setLastNew] = useState<AdminOrder | null>(null);

  const load = useCallback(async () => {
    if (demo) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: e } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(5000);
      if (e) throw e;
      setOrders((data ?? []).map(normalizeOrder));
    } catch (e: any) {
      setError(e?.message ?? 'Impossible de charger les commandes');
    } finally {
      setLoading(false);
    }
  }, [demo]);

  useEffect(() => {
    load();
    if (demo) return;
    const channel = supabase
      .channel('admin_orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          const old = payload.old as any;
          setOrders((prev) => prev.filter((o) => o.sessionId !== old.session_id));
          return;
        }
        const next = normalizeOrder(payload.new);
        setOrders((prev) => {
          const idx = prev.findIndex((o) => o.key === next.key);
          if (idx === -1) return [next, ...prev];
          const before = prev[idx];
          if (!isPaid(before) && isPaid(next)) setLastNew(next);
          const copy = [...prev];
          copy[idx] = next;
          return copy;
        });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load, demo]);

  const updateOrder = useCallback(
    async (order: AdminOrder, patch: { status?: OrderStatus; adminNotes?: string; trackingNumber?: string }) => {
      setOrders((prev) => prev.map((o) => (o.key === order.key ? { ...o, ...patch } : o)));
      if (demo) return { ok: true };
      const dbPatch: Record<string, unknown> = {};
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.adminNotes !== undefined) dbPatch.admin_notes = patch.adminNotes;
      if (patch.trackingNumber !== undefined) dbPatch.tracking_number = patch.trackingNumber;
      const q = supabase.from('orders').update(dbPatch);
      const { error: e } = order.sessionId ? await q.eq('session_id', order.sessionId) : await q.eq('order_number', order.orderNumber);
      if (e) {
        load();
        return { ok: false, error: e.message };
      }
      return { ok: true };
    },
    [demo, load],
  );

  return { orders, loading, error, reload: load, updateOrder, lastNew, clearLastNew: () => setLastNew(null), demo };
}

/* ================================================================== */
/*  Codes promo                                                        */
/* ================================================================== */

export interface PromoCode {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  active: boolean;
  expires_at: string | null;
  max_uses: number | null;
  uses: number;
  min_order: number;
  description: string;
  created_at?: string;
}

const DEMO_PROMOS: PromoCode[] = [
  { code: 'BIENVENUE10', type: 'percent', value: 10, active: true, expires_at: null, max_uses: null, uses: 18, min_order: 0, description: 'Première commande' },
  { code: 'SAINTVALENTIN', type: 'percent', value: 15, active: false, expires_at: '2026-02-15', max_uses: 200, uses: 64, min_order: 25, description: 'Opération Saint-Valentin' },
  { code: 'MERCI5', type: 'fixed', value: 5, active: true, expires_at: null, max_uses: 50, uses: 7, min_order: 30, description: 'Client fidèle' },
];

export function usePromos() {
  const demo = isDemoMode();
  const [promos, setPromos] = useState<PromoCode[]>(demo ? DEMO_PROMOS : []);
  const [loading, setLoading] = useState(!demo);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (demo) return;
    setLoading(true);
    const { data, error: e } = await supabase.from('promo_codes').select('*').order('created_at', { ascending: false });
    if (e) setError(e.message);
    else {
      setError(null);
      setPromos((data ?? []) as PromoCode[]);
    }
    setLoading(false);
  }, [demo]);

  useEffect(() => {
    load();
  }, [load]);

  const upsert = useCallback(
    async (p: PromoCode) => {
      setPromos((prev) => {
        const i = prev.findIndex((x) => x.code === p.code);
        if (i === -1) return [p, ...prev];
        const c = [...prev];
        c[i] = p;
        return c;
      });
      if (demo) return { ok: true };
      const { created_at: _c, ...row } = p;
      const { error: e } = await supabase.from('promo_codes').upsert(row);
      if (e) {
        load();
        return { ok: false, error: e.message };
      }
      return { ok: true };
    },
    [demo, load],
  );

  const remove = useCallback(
    async (code: string) => {
      setPromos((prev) => prev.filter((p) => p.code !== code));
      if (demo) return { ok: true };
      const { error: e } = await supabase.from('promo_codes').delete().eq('code', code);
      if (e) {
        load();
        return { ok: false, error: e.message };
      }
      return { ok: true };
    },
    [demo, load],
  );

  return { promos, loading, error, upsert, remove, reload: load };
}

/* ================================================================== */
/*  Clients (agrégés depuis les commandes)                             */
/* ================================================================== */

export interface Customer {
  email: string;
  name: string;
  phone: string;
  city: string;
  orders: number;
  revenue: number;
  firstOrder: string;
  lastOrder: string;
}

export function useCustomers(orders: AdminOrder[]): Customer[] {
  return useMemo(() => {
    const map = new Map<string, Customer>();
    orders.filter(isPaid).forEach((o) => {
      const email = o.customer.email || `inconnu-${o.orderNumber}`;
      const c = map.get(email);
      if (!c) {
        map.set(email, {
          email,
          name: `${o.customer.firstName} ${o.customer.lastName}`.trim(),
          phone: o.customer.phone,
          city: o.customer.city,
          orders: 1,
          revenue: o.total,
          firstOrder: o.createdAt,
          lastOrder: o.createdAt,
        });
      } else {
        c.orders += 1;
        c.revenue += o.total;
        if (o.createdAt < c.firstOrder) c.firstOrder = o.createdAt;
        if (o.createdAt > c.lastOrder) {
          c.lastOrder = o.createdAt;
          c.phone = o.customer.phone || c.phone;
          c.city = o.customer.city || c.city;
        }
      }
    });
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [orders]);
}

/* ================================================================== */
/*  Utilitaires                                                        */
/* ================================================================== */

export function eur(v: number, decimals = 0) {
  return v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: decimals, maximumFractionDigits: decimals === 0 ? 0 : 2 });
}

export function dateShort(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function relativeDay(iso: string | null): string {
  if (!iso) return '—';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return 'Demain';
  if (diff === -1) return 'Hier';
  if (diff > 1 && diff < 7) return target.toLocaleDateString('fr-FR', { weekday: 'long' });
  return target.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 86400000);
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';'))
    .join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
