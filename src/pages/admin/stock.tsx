import { useEffect, useMemo, useState } from 'react';
import { useAdminData } from './AdminLayout';
import { Badge, Btn, PageHeader, Panel, Toggle, inputCls } from './ui';
import { downloadCsv, isPaid } from './data';
import { useShopSettings } from '@/context/ShopContext';
import { RIBBON_COLORS } from '@/lib/shopConfig';
import { LEAF_TYPES, SUPPLEMENTS } from '@/pages/bouquet-creator/components/bouquetData';
import type { StockItem } from '@/data/stockData';

type Cat = 'all' | 'rose' | 'leaf' | 'supplement' | 'ribbon' | 'alerts';

const EXCLUDED = ['lettre', 'noeud', 'broche', 'mini-noeud-perle', 'feuillage'];
const GROUP_LABEL: Record<string, string> = { rose: 'Rose', leaf: 'Emballage', supplement: 'Extra', ribbon: 'Ruban' };

export default function AdminStock() {
  const { stockApi, ordersApi } = useAdminData();
  const { stock, updateItemQuantity, updateItemStatus, isConnected, refreshStock } = stockApi;
  const { settings } = useShopSettings();
  const [cat, setCat] = useState<Cat>('all');
  const [q, setQ] = useState('');
  const [flash, setFlash] = useState<string | null>(null);

  // Ajoute les rubans s'ils n'existent pas encore côté base (affichage)
  const items = useMemo<(StockItem & { group: Exclude<Cat, 'all' | 'alerts'> })[]>(() => {
    const base = stock
      .filter((s) => !EXCLUDED.includes(s.id))
      .map((s) => ({
        ...s,
        group: (s.id.startsWith('ruban-') ? 'ribbon' : s.category === 'rose' ? 'rose' : s.category === 'leaf' ? 'leaf' : 'supplement') as Exclude<Cat, 'all' | 'alerts'>,
      }));
    RIBBON_COLORS.forEach((r) => {
      if (!base.some((b) => b.id === r.stockId))
        base.push({ id: r.stockId, name: `Ruban ${r.label}`, type: 'supplement', category: 'supplement', color: r.color, quantity: 100, status: 'in-stock', group: 'ribbon' });
    });
    return base;
  }, [stock]);

  // Consommation des 30 derniers jours → estimation de l'autonomie
  const usage = useMemo(() => {
    const since = Date.now() - 30 * 86400000;
    const m = new Map<string, number>();
    ordersApi.orders
      .filter((o) => isPaid(o) && new Date(o.createdAt).getTime() >= since)
      .forEach((o) =>
        o.items.forEach((it) => {
          const q = it.quantity ?? 1;
          it.flowerColors.forEach((c) => c && m.set(c, (m.get(c) ?? 0) + q));
          m.set(it.selectedLeaf, (m.get(it.selectedLeaf) ?? 0) + q);
          it.selectedSupplements.forEach((s) => m.set(s, (m.get(s) ?? 0) + q));
        }),
      );
    return m;
  }, [ordersApi.orders]);

  const isAlert = (s: StockItem) => s.status === 'out-of-stock' || s.quantity <= settings.lowStockThreshold;

  const filtered = items.filter((s) => {
    if (cat === 'alerts' && !isAlert(s)) return false;
    if (cat !== 'all' && cat !== 'alerts' && s.group !== cat) return false;
    return !q || s.name.toLowerCase().includes(q.toLowerCase());
  });

  const groups: { id: Exclude<Cat, 'all' | 'alerts'>; label: string; icon: string }[] = [
    { id: 'rose', label: 'Roses', icon: 'ri-flower-line' },
    { id: 'leaf', label: 'Emballages', icon: 'ri-leaf-line' },
    { id: 'supplement', label: 'Extras', icon: 'ri-sparkling-line' },
    { id: 'ribbon', label: 'Rubans', icon: 'ri-scissors-cut-line' },
  ];

  const notify = (m: string) => {
    setFlash(m);
    setTimeout(() => setFlash(null), 1800);
  };

  const totals = {
    alerts: items.filter(isAlert).length,
    out: items.filter((s) => s.status === 'out-of-stock' || s.quantity === 0).length,
    roses: items.filter((s) => s.group === 'rose').reduce((a, s) => a + s.quantity, 0),
  };

  return (
    <div>
      <PageHeader
        title="Stock"
        subtitle={
          <span className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-stone-400'}`} />
            {isConnected ? 'Synchronisé en temps réel avec la boutique' : 'Hors ligne — modifications gardées localement'}
            {flash && <span className="text-emerald-600 ml-2">✓ {flash}</span>}
          </span>
        }
        actions={
          <>
            <Btn icon="ri-refresh-line" onClick={refreshStock}>Actualiser</Btn>
            <Btn
              icon="ri-download-2-line"
              onClick={() =>
                downloadCsv(`stock-mira-${new Date().toISOString().slice(0, 10)}.csv`, [
                  ['Article', 'Catégorie', 'Quantité', 'Statut', 'Ventes 30j'],
                  ...items.map((s) => [s.name, groups.find((g) => g.id === s.group)?.label ?? '', s.quantity, s.status === 'in-stock' ? 'Disponible' : 'Indisponible', usage.get(s.id) ?? 0]),
                ])
              }
            >
              Export
            </Btn>
          </>
        }
      />

      <div className="grid grid-cols-3 gap-3 mb-5">
        <Stat label="Roses en stock" value={totals.roses} icon="ri-flower-line" />
        <Stat label="Stocks faibles" value={totals.alerts - totals.out} icon="ri-alert-line" tone="text-amber-600" />
        <Stat label="Ruptures" value={totals.out} icon="ri-close-circle-line" tone="text-red-600" />
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[{ id: 'all', label: 'Tout', icon: 'ri-apps-line' }, ...groups, { id: 'alerts', label: `Alertes (${totals.alerts})`, icon: 'ri-alarm-warning-line' }].map((g) => (
            <button
              key={g.id}
              onClick={() => setCat(g.id as Cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ring-1 ring-inset flex items-center gap-1 ${
                cat === g.id ? 'bg-plum-900 text-white ring-plum-900' : 'bg-white text-black/60 ring-black/10'
              }`}
            >
              <i className={g.icon} /> {g.label}
            </button>
          ))}
        </div>
        <div className="relative md:ml-auto md:w-64">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher…" className={`${inputCls} pl-9`} />
        </div>
      </div>

      <Panel bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-black/40 border-b border-black/5">
              <tr>
                <th className="text-left px-5 py-3 font-medium">Article</th>
                <th className="text-left px-3 py-3 font-medium">Quantité</th>
                <th className="text-left px-3 py-3 font-medium hidden md:table-cell">Réassort rapide</th>
                <th className="text-left px-3 py-3 font-medium hidden lg:table-cell">Ventes 30 j</th>
                <th className="text-left px-3 py-3 font-medium">En vente</th>
                <th className="text-left px-5 py-3 font-medium">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {filtered.map((s) => (
                <StockRow
                  key={s.id}
                  item={s}
                  sold30={usage.get(s.id) ?? 0}
                  threshold={settings.lowStockThreshold}
                  onQty={async (n) => {
                    await updateItemQuantity(s.id, n);
                    notify('Sauvegardé');
                  }}
                  onToggle={async () => {
                    await updateItemStatus(s.id, s.status === 'in-stock' ? 'out-of-stock' : 'in-stock');
                    notify('Sauvegardé');
                  }}
                />
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-sm text-black/40 py-10">Aucun article</p>}
        </div>
      </Panel>
      <p className="text-xs text-black/40 mt-3">
        Le stock est automatiquement déduit à chaque commande payée. Un article à 0 ou désactivé n&apos;est plus proposé dans le créateur de bouquet.
      </p>
    </div>
  );
}

function Stat({ label, value, icon, tone = 'text-plum-900' }: { label: string; value: number; icon: string; tone?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-black/[0.06] p-4 flex items-center gap-3">
      <span className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center">
        <i className={`${icon} text-lg ${tone}`} />
      </span>
      <div>
        <p className={`text-xl font-semibold tabular-nums ${tone}`}>{value}</p>
        <p className="text-[11px] text-black/50">{label}</p>
      </div>
    </div>
  );
}

function Swatch({ item }: { item: StockItem & { group: string } }) {
  if (item.group === 'rose' || item.group === 'ribbon') {
    return <span className="w-9 h-9 rounded-full ring-1 ring-black/10 shadow-inner shrink-0" style={{ background: item.hex ?? item.color ?? '#ddd' }} />;
  }
  if (item.group === 'leaf') {
    const l = LEAF_TYPES.find((x) => x.id === item.id);
    return (
      <span
        className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center"
        style={{ background: l?.color ?? '#eee', boxShadow: `inset 0 0 0 3px ${l?.border !== 'none' ? l?.border : '#e5e5e5'}, 0 0 0 1px #0001` }}
      >
        <i className="ri-leaf-fill text-sm" style={{ color: l?.color === '#FFFFFF' ? '#9CA3AF' : '#ffffffaa' }} />
      </span>
    );
  }
  return (
    <span className="w-9 h-9 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center shrink-0">
      <i className={item.icon ?? SUPPLEMENTS.find((s) => s.id === item.id)?.icon ?? 'ri-sparkling-line'} />
    </span>
  );
}

function StockRow({
  item,
  sold30,
  threshold,
  onQty,
  onToggle,
}: {
  item: StockItem & { group: string };
  sold30: number;
  threshold: number;
  onQty: (n: number) => void;
  onToggle: () => void;
}) {
  const [draft, setDraft] = useState(String(item.quantity));
  useEffect(() => setDraft(String(item.quantity)), [item.quantity]);
  const commit = () => {
    const n = Math.max(0, parseInt(draft, 10) || 0);
    if (n !== item.quantity) onQty(n);
    else setDraft(String(item.quantity));
  };
  const out = item.status === 'out-of-stock' || item.quantity === 0;
  const low = !out && item.quantity <= threshold;
  const daysLeft = sold30 > 0 ? Math.floor(item.quantity / (sold30 / 30)) : null;

  return (
    <tr className="hover:bg-stone-50/60">
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          <Swatch item={item} />
          <span className="min-w-0">
            <span className="block font-medium">{item.name}</span>
            <span className="block text-[11px] text-black/40">{GROUP_LABEL[item.group]}</span>
          </span>
        </div>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-1">
          <button onClick={() => onQty(Math.max(0, item.quantity - 1))} className="w-8 h-8 rounded-lg ring-1 ring-black/10 hover:bg-stone-100 cursor-pointer" aria-label="Retirer 1">
            <i className="ri-subtract-line" />
          </button>
          <input
            value={draft}
            inputMode="numeric"
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="w-16 h-8 text-center rounded-lg ring-1 ring-black/10 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-300"
            aria-label={`Quantité ${item.name}`}
          />
          <button onClick={() => onQty(item.quantity + 1)} className="w-8 h-8 rounded-lg ring-1 ring-black/10 hover:bg-stone-100 cursor-pointer" aria-label="Ajouter 1">
            <i className="ri-add-line" />
          </button>
        </div>
      </td>
      <td className="px-3 py-3 hidden md:table-cell">
        <div className="flex gap-1">
          {[10, 25, 50].map((n) => (
            <button key={n} onClick={() => onQty(item.quantity + n)} className="px-2 py-1 rounded-lg text-xs bg-stone-100 hover:bg-plum-900 hover:text-white cursor-pointer tabular-nums">
              +{n}
            </button>
          ))}
        </div>
      </td>
      <td className="px-3 py-3 hidden lg:table-cell text-xs text-black/60 whitespace-nowrap">
        <span className="tabular-nums">{sold30}</span>
        {daysLeft !== null && <span className={`ml-2 ${daysLeft < 14 ? 'text-amber-600' : 'text-black/35'}`}>≈ {daysLeft} j restants</span>}
      </td>
      <td className="px-3 py-3">
        <Toggle checked={item.status === 'in-stock'} onChange={onToggle} label={`Mettre en vente ${item.name}`} />
      </td>
      <td className="px-5 py-3">
        {out ? (
          <Badge tone="red"><i className="ri-close-circle-line" />Rupture</Badge>
        ) : low ? (
          <Badge tone="amber"><i className="ri-alert-line" />Stock faible</Badge>
        ) : (
          <Badge tone="green"><i className="ri-checkbox-circle-line" />OK</Badge>
        )}
      </td>
    </tr>
  );
}
