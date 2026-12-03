import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAdminData } from './AdminLayout';
import { Badge, Btn, Drawer, EmptyState, PageHeader, Panel, StatusBadge, inputCls } from './ui';
import { daysUntil, dateTime, downloadCsv, eur, isPaid, relativeDay, type AdminOrder } from './data';
import { ORDER_STATUSES, ribbonLabel, type OrderStatus } from '@/lib/shopConfig';
import { useShopSettings } from '@/context/ShopContext';
import { colorHex, colorName, leafName, summarizeColors, supplementName } from '@/lib/pricing';
import MiniBouquet from '@/components/shop/MiniBouquet';
import { supabase } from '@/lib/supabase';

type View = 'list' | 'board';
type SortKey = 'created' | 'delivery' | 'total';

const BOARD_COLUMNS: OrderStatus[] = ['paid', 'preparing', 'ready', 'shipped'];

export default function AdminOrders() {
  const { ordersApi } = useAdminData();
  const { orders, loading, updateOrder, reload, demo } = ordersApi;
  const { settings } = useShopSettings();
  const [params, setParams] = useSearchParams();
  const view: View = params.get('view') === 'board' ? 'board' : 'list';
  const selectedKey = params.get('o');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | OrderStatus>('active');
  const [sort, setSort] = useState<SortKey>('created');
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const setView = (v: View) => {
    const p = new URLSearchParams(params);
    if (v === 'board') p.set('view', 'board');
    else p.delete('view');
    setParams(p, { replace: true });
  };
  const openOrder = (key: string | null) => {
    const p = new URLSearchParams(params);
    if (key) p.set('o', key);
    else p.delete('o');
    setParams(p, { replace: true });
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = orders.filter((o) => {
      if (status === 'active' && !['paid', 'preparing', 'ready', 'shipped'].includes(o.status)) return false;
      if (status !== 'all' && status !== 'active' && o.status !== status) return false;
      if (!term) return true;
      return [o.orderNumber, o.customer.firstName, o.customer.lastName, o.customer.email, o.customer.phone, o.customer.city, o.promoCode ?? '']
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
    list = [...list].sort((a, b) => {
      if (sort === 'total') return b.total - a.total;
      if (sort === 'delivery') return (a.deliveryDateISO ?? '9999').localeCompare(b.deliveryDateISO ?? '9999');
      return b.createdAt.localeCompare(a.createdAt);
    });
    return list;
  }, [orders, q, status, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length, active: 0 };
    orders.forEach((o) => {
      c[o.status] = (c[o.status] ?? 0) + 1;
      if (['paid', 'preparing', 'ready', 'shipped'].includes(o.status)) c.active += 1;
    });
    return c;
  }, [orders]);

  const selected = orders.find((o) => o.key === selectedKey) ?? null;

  const exportCsv = (list: AdminOrder[]) => {
    downloadCsv(`commandes-mira-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['N° commande', 'Date', 'Statut', 'Prénom', 'Nom', 'Email', 'Téléphone', 'Adresse', 'CP', 'Ville', 'Livraison', 'Date livraison', 'Créneau', 'Express', 'Articles', 'Sous-total', 'Réduction', 'Frais livraison', 'Total', 'Code promo', 'Message carte', 'Suivi'],
      ...list.map((o) => [
        o.orderNumber,
        new Date(o.createdAt).toLocaleString('fr-FR'),
        ORDER_STATUSES.find((s) => s.id === o.status)?.label ?? o.status,
        o.customer.firstName,
        o.customer.lastName,
        o.customer.email,
        o.customer.phone,
        o.customer.address,
        o.customer.postalCode,
        o.customer.city,
        settings.delivery[o.deliveryMethod]?.label ?? o.deliveryMethod,
        o.deliveryDateISO ?? o.deliveryDate,
        o.deliveryTime,
        o.express ? 'Oui' : 'Non',
        o.items.map((it) => `${it.quantity}× ${it.bouquetSize} roses (${summarizeColors(it.flowerColors).map((c) => `${colorName(c.id)} ${c.count}`).join(', ')}; ${leafName(it.selectedLeaf)}${it.selectedSupplements.length ? '; ' + it.selectedSupplements.map(supplementName).join(', ') : ''})`).join(' | '),
        o.subtotal.toFixed(2),
        o.discountAmount.toFixed(2),
        o.deliveryFees.toFixed(2),
        o.total.toFixed(2),
        o.promoCode ?? '',
        o.giftMessage,
        o.trackingNumber,
      ]),
    ]);
  };

  const syncPayments = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await supabase.functions.invoke('resend-pending-emails', { body: {} });
      if (res.error) throw res.error;
      const d = res.data ?? {};
      setSyncMsg(`Synchronisation terminée : ${d.recovered ?? 0} paiement(s) récupéré(s), ${d.emailsSent ?? d.sent ?? 0} email(s) envoyé(s).`);
      reload();
    } catch (e: any) {
      setSyncMsg(`Erreur : ${e?.message ?? 'inconnue'}`);
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMsg(null), 8000);
    }
  };

  const bulkStatus = async (s: OrderStatus) => {
    const list = orders.filter((o) => checked.has(o.key));
    for (const o of list) await updateOrder(o, { status: s });
    setChecked(new Set());
  };

  return (
    <div>
      <PageHeader
        title="Commandes"
        subtitle={`${counts.active} en cours · ${orders.filter(isPaid).length} payées au total`}
        actions={
          <>
            <div className="inline-flex p-1 rounded-xl bg-white ring-1 ring-black/10">
              {(['list', 'board'] as View[]).map((v) => (
                <button key={v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer flex items-center gap-1.5 ${view === v ? 'bg-plum-900 text-white' : 'text-black/60'}`}>
                  <i className={v === 'list' ? 'ri-list-check' : 'ri-layout-column-line'} />
                  {v === 'list' ? 'Liste' : 'Atelier'}
                </button>
              ))}
            </div>
            {!demo && (
              <Btn icon={syncing ? 'ri-loader-4-line animate-spin' : 'ri-refresh-line'} onClick={syncPayments} disabled={syncing} title="Vérifie les paiements Stripe non confirmés et renvoie les emails manquants">
                Synchroniser
              </Btn>
            )}
            <Btn icon="ri-download-2-line" onClick={() => exportCsv(filtered)}>
              Export CSV
            </Btn>
          </>
        }
      />

      {syncMsg && <div className="mb-4 p-3 rounded-xl bg-white ring-1 ring-black/10 text-sm">{syncMsg}</div>}

      {/* Filtres */}
      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher : nom, email, n° de commande, ville…" className={`${inputCls} pl-9 py-2.5`} />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={`${inputCls} lg:w-56`} aria-label="Trier">
          <option value="created">Plus récentes</option>
          <option value="delivery">Date de livraison</option>
          <option value="total">Montant</option>
        </select>
      </div>
      {view === 'list' && (
        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3 -mx-1 px-1">
          {[
            { id: 'active', label: 'En cours' },
            { id: 'all', label: 'Toutes' },
            ...ORDER_STATUSES.map((s) => ({ id: s.id, label: s.short })),
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatus(f.id as any)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ring-1 ring-inset ${
                status === f.id ? 'bg-plum-900 text-white ring-plum-900' : 'bg-white text-black/60 ring-black/10 hover:ring-black/20'
              }`}
            >
              {f.label} <span className="opacity-60 ml-0.5">{counts[f.id] ?? 0}</span>
            </button>
          ))}
        </div>
      )}

      {checked.size > 0 && (
        <div className="mb-3 p-3 rounded-xl bg-plum-900 text-white flex items-center gap-3 flex-wrap animate-fadeUp">
          <span className="text-sm">{checked.size} sélectionnée(s)</span>
          <span className="text-xs text-white/50">Passer en :</span>
          {(['preparing', 'ready', 'shipped', 'delivered'] as OrderStatus[]).map((s) => (
            <button key={s} onClick={() => bulkStatus(s)} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer">
              {ORDER_STATUSES.find((x) => x.id === s)?.short}
            </button>
          ))}
          <button onClick={() => exportCsv(orders.filter((o) => checked.has(o.key)))} className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer">
            <i className="ri-download-2-line" /> CSV
          </button>
          <button onClick={() => setChecked(new Set())} className="ml-auto text-xs text-white/60 hover:text-white cursor-pointer">
            Annuler
          </button>
        </div>
      )}

      {loading ? (
        <Panel>
          <div className="space-y-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl bg-stone-100" />
            ))}
          </div>
        </Panel>
      ) : view === 'list' ? (
        <Panel bodyClassName="p-0">
          {filtered.length === 0 ? (
            <EmptyState icon="ri-inbox-line" title="Aucune commande" text="Aucune commande ne correspond à ces filtres." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-black/40 border-b border-black/5">
                  <tr>
                    <th className="pl-5 pr-2 py-3 w-8">
                      <input
                        type="checkbox"
                        className="accent-plum-900"
                        checked={filtered.length > 0 && filtered.every((o) => checked.has(o.key))}
                        onChange={(e) => setChecked(e.target.checked ? new Set(filtered.map((o) => o.key)) : new Set())}
                        aria-label="Tout sélectionner"
                      />
                    </th>
                    <th className="text-left px-3 py-3 font-medium">Commande</th>
                    <th className="text-left px-3 py-3 font-medium">Client</th>
                    <th className="text-left px-3 py-3 font-medium hidden md:table-cell">Bouquets</th>
                    <th className="text-left px-3 py-3 font-medium">Livraison</th>
                    <th className="text-left px-3 py-3 font-medium">Statut</th>
                    <th className="text-right px-5 py-3 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {filtered.map((o) => {
                    const d = daysUntil(o.deliveryDateISO);
                    const late = d !== null && d < 0 && ['paid', 'preparing', 'ready'].includes(o.status);
                    return (
                      <tr key={o.key} className="hover:bg-stone-50 cursor-pointer" onClick={() => openOrder(o.key)}>
                        <td className="pl-5 pr-2 py-3" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className="accent-plum-900"
                            checked={checked.has(o.key)}
                            onChange={(e) => {
                              const n = new Set(checked);
                              if (e.target.checked) n.add(o.key);
                              else n.delete(o.key);
                              setChecked(n);
                            }}
                            aria-label={`Sélectionner ${o.orderNumber}`}
                          />
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-mono text-xs font-semibold">#{o.orderNumber}</p>
                          <p className="text-[11px] text-black/40">{dateTime(o.createdAt)}</p>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-medium">{o.customer.firstName} {o.customer.lastName}</p>
                          <p className="text-[11px] text-black/40">{o.customer.city || o.customer.email}</p>
                        </td>
                        <td className="px-3 py-3 hidden md:table-cell">
                          <div className="flex items-center gap-2">
                            {o.items.slice(0, 3).map((it, i) => (
                              <div key={i} className="w-9 h-9 rounded-lg bg-brand-50 flex items-center justify-center" title={`${it.bouquetSize} roses`}>
                                <MiniBouquet config={it} size={34} />
                              </div>
                            ))}
                            <span className="text-xs text-black/50">{o.items.map((i) => `${i.quantity > 1 ? i.quantity + '×' : ''}${i.bouquetSize}r`).join(' + ')}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <p className={`text-xs font-medium capitalize ${late ? 'text-red-600' : ''}`}>
                            {late && <i className="ri-error-warning-line mr-0.5" />}
                            {relativeDay(o.deliveryDateISO)}
                            {o.express && <i className="ri-flashlight-fill text-amber-500 ml-1" title="Express" />}
                          </p>
                          <p className="text-[11px] text-black/40">{settings.delivery[o.deliveryMethod]?.label ?? o.deliveryMethod}</p>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={o.status} size="xs" />
                        </td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums whitespace-nowrap">{eur(o.total, 2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      ) : (
        <Board orders={orders.filter((o) => BOARD_COLUMNS.includes(o.status) && (!q || filtered.includes(o)))} onOpen={openOrder} onMove={(o, s) => updateOrder(o, { status: s })} />
      )}

      <OrderDrawer order={selected} onClose={() => openOrder(null)} onUpdate={updateOrder} />
    </div>
  );
}

/* ================================================================== */
/*  Vue Atelier (kanban)                                               */
/* ================================================================== */

function Board({ orders, onOpen, onMove }: { orders: AdminOrder[]; onOpen: (k: string) => void; onMove: (o: AdminOrder, s: OrderStatus) => void }) {
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [over, setOver] = useState<OrderStatus | null>(null);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {BOARD_COLUMNS.map((col, ci) => {
        const meta = ORDER_STATUSES.find((s) => s.id === col)!;
        const list = orders
          .filter((o) => o.status === col)
          .sort((a, b) => (a.deliveryDateISO ?? '9').localeCompare(b.deliveryDateISO ?? '9'));
        return (
          <div
            key={col}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(col);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={() => {
              const o = orders.find((x) => x.key === dragKey);
              if (o && o.status !== col) onMove(o, col);
              setDragKey(null);
              setOver(null);
            }}
            className={`rounded-2xl p-3 min-h-[200px] transition-colors ${over === col ? 'bg-brand-100' : 'bg-stone-200/50'}`}
          >
            <div className="flex items-center justify-between px-1 mb-3">
              <span className="text-sm font-semibold flex items-center gap-1.5">
                <i className={meta.icon} /> {meta.label}
              </span>
              <span className="text-xs text-black/40 font-medium">{list.length}</span>
            </div>
            <div className="space-y-2.5">
              {list.map((o) => {
                const d = daysUntil(o.deliveryDateISO);
                const next = BOARD_COLUMNS[ci + 1] ?? 'delivered';
                return (
                  <div
                    key={o.key}
                    draggable
                    onDragStart={() => setDragKey(o.key)}
                    onClick={() => onOpen(o.key)}
                    className="bg-white rounded-xl p-3 shadow-sm ring-1 ring-black/5 hover:ring-brand-300 cursor-pointer active:cursor-grabbing"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{o.customer.firstName} {o.customer.lastName}</p>
                        <p className="text-[10px] font-mono text-black/40">#{o.orderNumber}</p>
                      </div>
                      <span className={`text-[11px] font-semibold capitalize whitespace-nowrap ${d !== null && d < 0 ? 'text-red-600' : d !== null && d <= 1 ? 'text-brand-600' : 'text-black/50'}`}>
                        {relativeDay(o.deliveryDateISO)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mb-2">
                      {o.items.map((it, i) => (
                        <div key={i} className="w-12 h-12 rounded-lg bg-brand-50 flex items-center justify-center">
                          <MiniBouquet config={it} size={46} />
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {o.express && <Badge tone="amber"><i className="ri-flashlight-fill" />Express</Badge>}
                      {o.giftMessage && <Badge tone="brand"><i className="ri-quill-pen-line" />Carte</Badge>}
                      {o.items.some((i) => i.selectedSupplements.includes('initial')) && <Badge tone="violet">Initiale</Badge>}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMove(o, next);
                      }}
                      className="mt-2.5 w-full py-1.5 rounded-lg bg-stone-50 hover:bg-plum-900 hover:text-white text-[11px] font-medium cursor-pointer transition-colors"
                    >
                      → {ORDER_STATUSES.find((s) => s.id === next)?.short}
                    </button>
                  </div>
                );
              })}
              {list.length === 0 && <p className="text-xs text-black/30 text-center py-6">Glissez une commande ici</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ================================================================== */
/*  Fiche commande                                                     */
/* ================================================================== */

function OrderDrawer({
  order,
  onClose,
  onUpdate,
}: {
  order: AdminOrder | null;
  onClose: () => void;
  onUpdate: (o: AdminOrder, p: { status?: OrderStatus; adminNotes?: string; trackingNumber?: string }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const { settings } = useShopSettings();
  const [notes, setNotes] = useState('');
  const [tracking, setTracking] = useState('');
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    setNotes(order?.adminNotes ?? '');
    setTracking(order?.trackingNumber ?? '');
  }, [order?.key, order?.adminNotes, order?.trackingNumber]);

  if (!order) return null;
  const o = order;
  const c = o.customer;

  const save = async (p: Parameters<typeof onUpdate>[1]) => {
    const r = await onUpdate(o, p);
    setSaved(r.ok ? 'Enregistré' : `Erreur : ${r.error}`);
    setTimeout(() => setSaved(null), 2500);
  };

  const flow: OrderStatus[] = ['paid', 'preparing', 'ready', 'shipped', 'delivered'];
  const stepIdx = flow.indexOf(o.status);

  const shippingMail = () => {
    const subject = encodeURIComponent(`Votre bouquet Mira Flowers est en route 🌸 (#${o.orderNumber})`);
    const body = encodeURIComponent(
      `Bonjour ${c.firstName},\n\nBonne nouvelle : votre commande #${o.orderNumber} vient d'être expédiée !${tracking ? `\n\nNuméro de suivi : ${tracking}` : ''}\n\nMerci pour votre confiance,\nMira Flowers`,
    );
    return `mailto:${c.email}?subject=${subject}&body=${body}`;
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width="max-w-3xl"
      title={
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono font-semibold">#{o.orderNumber}</span>
          <StatusBadge status={o.status} />
          {o.express && <Badge tone="amber"><i className="ri-flashlight-fill" />Express</Badge>}
          {saved && <span className="text-xs text-emerald-600">{saved}</span>}
        </div>
      }
      footer={
        <div className="flex items-center gap-2 flex-wrap">
          <select value={o.status} onChange={(e) => save({ status: e.target.value as OrderStatus })} className={`${inputCls} w-auto`} aria-label="Statut">
            {ORDER_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          {stepIdx >= 0 && stepIdx < flow.length - 1 && (
            <Btn variant="primary" icon="ri-arrow-right-line" onClick={() => save({ status: flow[stepIdx + 1] })}>
              {ORDER_STATUSES.find((s) => s.id === flow[stepIdx + 1])?.label}
            </Btn>
          )}
          <Btn icon="ri-printer-line" onClick={() => printSheet(o, settings.delivery[o.deliveryMethod]?.label ?? o.deliveryMethod)} className="ml-auto">
            Fiche atelier
          </Btn>
        </div>
      }
    >
      <div className="p-6 space-y-5">
        {/* Progression */}
        {stepIdx >= 0 && (
          <div className="flex items-center">
            {flow.map((s, i) => {
              const meta = ORDER_STATUSES.find((x) => x.id === s)!;
              const done = i <= stepIdx;
              return (
                <div key={s} className="flex-1 flex items-center last:flex-none">
                  <button
                    onClick={() => save({ status: s })}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm cursor-pointer shrink-0 ${done ? 'bg-plum-900 text-white' : 'bg-stone-200 text-black/40'}`}
                    title={meta.label}
                  >
                    <i className={meta.icon} />
                  </button>
                  {i < flow.length - 1 && <div className={`flex-1 h-0.5 mx-1 ${i < stepIdx ? 'bg-plum-900' : 'bg-stone-200'}`} />}
                </div>
              );
            })}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          <Panel title="Client">
            <p className="font-medium">{c.firstName} {c.lastName}</p>
            <div className="mt-2 space-y-1 text-sm text-black/70">
              <a href={`mailto:${c.email}`} className="flex items-center gap-2 hover:text-brand-600"><i className="ri-mail-line" />{c.email}</a>
              {c.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 hover:text-brand-600"><i className="ri-phone-line" />{c.phone}</a>}
              {c.phone && (
                <a href={`https://wa.me/${c.phone.replace(/\D/g, '').replace(/^0/, '33')}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-emerald-600">
                  <i className="ri-whatsapp-line" />WhatsApp
                </a>
              )}
            </div>
          </Panel>
          <Panel title="Livraison">
            <p className="text-sm font-medium">{settings.delivery[o.deliveryMethod]?.label ?? o.deliveryMethod}</p>
            {o.deliveryMethod !== 'handover' && (
              <p className="text-sm text-black/70 mt-1">
                {c.address}<br />{c.postalCode} {c.city}
              </p>
            )}
            {o.relayPoint && <p className="text-xs text-black/60 mt-1"><i className="ri-store-2-line" /> Relais : {o.relayPoint}</p>}
            <p className="mt-2 text-sm text-emerald-700 font-medium capitalize">
              <i className="ri-calendar-line" /> {o.deliveryDate || o.deliveryDateISO}{o.deliveryTime ? ` · ${o.deliveryTime}` : ""}
            </p>
            {o.occasion && <p className="mt-2 text-xs text-brand-600"><i className="ri-cake-2-line" /> Occasion : {o.occasion}</p>}
            {o.instructions && <p className="mt-2 text-xs italic text-black/60">« {o.instructions} »</p>}
          </Panel>
        </div>

        {(o.giftMessage || o.recipientName) && (
          <div className="rounded-2xl bg-brand-50 ring-1 ring-brand-200 p-5">
            <p className="text-[11px] uppercase tracking-wider text-brand-600 mb-1">
              Carte cadeau {o.recipientName && `· pour ${o.recipientName}`}
            </p>
            {o.giftMessage && <p className="font-script text-2xl text-plum-900">{o.giftMessage}</p>}
          </div>
        )}

        {o.items.map((it, i) => (
          <Panel key={i} title={`Bouquet ${i + 1} — ${it.bouquetSize} roses${it.quantity > 1 ? ` × ${it.quantity}` : ''}`} action={<span className="text-sm font-semibold">{eur((it.unitPrice ?? 0) * (it.quantity ?? 1), 2)}</span>}>
            <div className="grid sm:grid-cols-[220px_1fr] gap-5">
              <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-white flex items-center justify-center p-2">
                <MiniBouquet config={it} size={200} />
              </div>
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-black/40 mb-1">Couleurs</p>
                  <div className="flex flex-wrap gap-1.5">
                    {summarizeColors(it.flowerColors).map((cc) => (
                      <span key={cc.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-stone-50 text-xs">
                        <span className="w-3 h-3 rounded-full ring-1 ring-black/15" style={{ background: colorHex(cc.id) }} />
                        {colorName(cc.id)} × {cc.count}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-black/40 mt-2 mb-1">Couleur de chaque fleur (numéros identiques au créateur)</p>
                  <div className="flex flex-wrap gap-1">
                    {it.flowerColors.map((col, k) => (
                      <span
                        key={k}
                        title={`Fleur ${k + 1} : ${colorName(col)}`}
                        className="w-6 h-6 rounded-full ring-1 ring-black/15 text-[9px] font-semibold flex items-center justify-center"
                        style={{ background: colorHex(col), color: col === 'blanc' || col === 'rose' ? '#3A3237' : '#fff' }}
                      >
                        {k + 1}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-black/40 mb-1">Emballage</p>
                  <p>{leafName(it.selectedLeaf)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-black/40 mb-1">Extras</p>
                  {it.selectedSupplements.length === 0 ? (
                    <p className="text-black/40">Aucun</p>
                  ) : (
                    <ul className="space-y-1">
                      {it.selectedSupplements.map((s) => {
                        const pl = it.supplementPlacements?.[s] ?? [];
                        return (
                          <li key={s} className="flex items-start gap-1.5">
                            <i className="ri-checkbox-circle-fill text-brand-400 mt-0.5" />
                            <span>
                              {supplementName(s)}
                              {s === 'initial' && it.selectedLetter && <strong className="ml-1 text-brand-600">« {it.selectedLetter} »</strong>}
                              {s === 'perso-ruban' && it.ribbonText && <span className="ml-1">« {it.ribbonText} » ({ribbonLabel(it.ribbonColor ?? '')})</span>}
                              {s === 'noeud-ruban' && <span className="ml-1 text-black/50">({ribbonLabel(it.ribbonBowColor ?? '')})</span>}
                              {s === 'collerette' && <strong className="ml-1">{it.colleretteColor === '#1A1A1A' ? 'noire' : 'blanche'}</strong>}
                              {pl.length > 0 && <span className="text-[11px] text-black/40 ml-1">— fleur{pl.length > 1 ? 's' : ''} n° {pl.map((n) => n + 1).join(', ')}</span>}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </Panel>
        ))}

        <Panel title="Paiement">
          <dl className="space-y-1.5 text-sm">
            <Line k="Sous-total" v={eur(o.subtotal, 2)} />
            {o.discountAmount > 0 && <Line k={`Réduction${o.promoCode ? ` (${o.promoCode})` : ''}`} v={`-${eur(o.discountAmount, 2)}`} />}
            <Line k="Livraison" v={eur(o.deliveryFees, 2)} />
            {o.expressFee > 0 && <Line k="Express" v={eur(o.expressFee, 2)} />}
            <div className="flex justify-between pt-2 border-t border-black/5 font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{eur(o.total, 2)}</dd>
            </div>
          </dl>
          <p className="text-[11px] text-black/40 mt-3">
            Créée le {dateTime(o.createdAt)} · Email de confirmation : {o.emailSent ? 'envoyé ✓' : 'non envoyé'}
          </p>
        </Panel>

        <Panel title="Suivi interne">
          <div className="space-y-3">
            <label className="block">
              <span className="text-xs text-black/50">Numéro de suivi colis</span>
              <div className="flex gap-2 mt-1">
                <input value={tracking} onChange={(e) => setTracking(e.target.value)} className={inputCls} placeholder="Ex : 6A12345678901" />
                <Btn onClick={() => save({ trackingNumber: tracking })}>OK</Btn>
              </div>
            </label>
            <label className="block">
              <span className="text-xs text-black/50">Notes privées</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => notes !== o.adminNotes && save({ adminNotes: notes })}
                rows={3}
                className={`${inputCls} mt-1 resize-none`}
                placeholder="Visible uniquement par vous…"
              />
            </label>
            {c.email && (
              <a href={shippingMail()} className="inline-flex items-center gap-1.5 text-sm text-brand-600 hover:underline">
                <i className="ri-mail-send-line" /> Prévenir le client de l&apos;expédition
              </a>
            )}
          </div>
        </Panel>
      </div>
    </Drawer>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-black/60">{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}

/* ================================================================== */
/*  Impression fiche atelier                                           */
/* ================================================================== */

function esc(s: string) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
}

function printSheet(o: AdminOrder, methodLabel: string) {
  const w = window.open('', '_blank', 'width=820,height=1000');
  if (!w) return;
  const items = o.items
    .map((it, i) => {
      const colors = summarizeColors(it.flowerColors)
        .map((c) => `<span class="chip"><span class="dot" style="background:${colorHex(c.id)}"></span>${esc(colorName(c.id))} × ${c.count}</span>`)
        .join(' ');
      const order = it.flowerColors.map((c, k) => `<td><b>${k + 1}</b><br><span class="dot" style="background:${colorHex(c)}"></span></td>`).join('');
      const extras = it.selectedSupplements
        .map((s) => {
          const pl = it.supplementPlacements?.[s] ?? [];
          let d = esc(supplementName(s));
          if (s === 'initial' && it.selectedLetter) d += ` — lettre <b>${esc(it.selectedLetter)}</b>`;
          if (s === 'perso-ruban' && it.ribbonText) d += ` — « ${esc(it.ribbonText)} » (${esc(ribbonLabel(it.ribbonColor ?? ''))})`;
          if (s === 'noeud-ruban') d += ` (${esc(ribbonLabel(it.ribbonBowColor ?? ''))})`;
          if (s === 'collerette') d += ` — <b>${it.colleretteColor === '#1A1A1A' ? 'noire' : 'blanche'}</b>`;
          if (pl.length) d += ` — fleurs n° ${pl.map((n) => n + 1).join(', ')}`;
          return `<li>☐ ${d}</li>`;
        })
        .join('');
      return `<section><h2>Bouquet ${i + 1} — ${it.bouquetSize} roses ${it.quantity > 1 ? `× ${it.quantity}` : ''}</h2>
        <p>${colors}</p><p><b>Emballage :</b> ${esc(leafName(it.selectedLeaf))}</p>
        <table class="order"><tr>${order}</tr></table>
        <ul>${extras || '<li>Aucun extra</li>'}</ul></section>`;
    })
    .join('');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Fiche ${esc(o.orderNumber)}</title>
  <style>body{font-family:Arial,sans-serif;color:#222;padding:28px;max-width:760px;margin:auto}h1{font-size:22px;margin:0}h2{font-size:16px;margin:18px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #C47F88;padding-bottom:12px}.big{font-size:18px;font-weight:bold}
  .chip{display:inline-flex;align-items:center;gap:4px;border:1px solid #ddd;border-radius:12px;padding:2px 8px;margin:2px;font-size:13px}.dot{display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid #999}
  table.order{border-collapse:collapse;margin:8px 0;flex-wrap:wrap}table.order td{border:1px solid #eee;text-align:center;font-size:10px;padding:3px 4px}ul{padding-left:4px;list-style:none}li{margin:4px 0}
  .card{border:2px dashed #C47F88;border-radius:10px;padding:14px;margin-top:16px;font-size:18px;font-style:italic}.express{background:#FEF3C7;color:#92400E;padding:4px 10px;border-radius:8px;font-weight:bold;display:inline-block;margin-top:6px}
  @media print{button{display:none}}</style></head><body>
  <div class="top"><div><h1>Mira Flowers — Fiche atelier</h1><p>Commande <b>#${esc(o.orderNumber)}</b> · ${esc(new Date(o.createdAt).toLocaleString('fr-FR'))}</p>${o.express ? '<span class="express">⚡ EXPRESS</span>' : ''}</div>
  <div style="text-align:right"><div class="big">${esc(o.deliveryDate || o.deliveryDateISO || '')}</div><div>${esc(o.deliveryTime)}</div><div>${esc(methodLabel)}</div></div></div>
  <h2>Client</h2><p><b>${esc(o.customer.firstName)} ${esc(o.customer.lastName)}</b> · ${esc(o.customer.phone)} · ${esc(o.customer.email)}<br>${esc(o.customer.address)} ${esc(o.customer.postalCode)} ${esc(o.customer.city)}${o.relayPoint ? `<br>Relais : ${esc(o.relayPoint)}` : ''}</p>
  ${o.instructions ? `<p><i>Instructions : ${esc(o.instructions)}</i></p>` : ''}
  ${items}
  ${o.giftMessage ? `<div class="card">${o.recipientName ? `Pour ${esc(o.recipientName)} — ` : ''}${esc(o.giftMessage)}</div>` : ''}
  <h2>Contrôle qualité</h2><ul><li>☐ Couleurs conformes</li><li>☐ Extras posés aux bons emplacements</li><li>☐ Photo prise pour Instagram</li><li>☐ Carte glissée${o.recipientName ? ' (sans prix)' : ''}</li></ul>
  <button onclick="print()" style="margin-top:20px;padding:10px 18px">Imprimer</button>
  </body></html>`);
  w.document.close();
}
