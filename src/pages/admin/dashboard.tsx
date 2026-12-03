import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAdminData } from './AdminLayout';
import { Badge, Btn, PageHeader, Panel, StatusBadge, EmptyState } from './ui';
import { daysUntil, eur, isPaid, relativeDay, dateTime, useCustomers, type AdminOrder } from './data';
import { useShopSettings } from '@/context/ShopContext';
import { ORDER_STATUSES } from '@/lib/shopConfig';
import { colorHex, colorName, leafName, supplementName } from '@/lib/pricing';
import { useAdmin } from '@/components/AdminGuard';

/* ================================================================== */
/*  Configuration personnalisable du tableau de bord                   */
/* ================================================================== */

type WidgetId =
  | 'kpis'
  | 'revenue'
  | 'todo'
  | 'goal'
  | 'pipeline'
  | 'colors'
  | 'extras'
  | 'sizes'
  | 'delivery'
  | 'leaves'
  | 'stock'
  | 'abandoned'
  | 'customers'
  | 'recent';

type WidgetSize = 4 | 6 | 8 | 12;

interface WidgetPref {
  id: WidgetId;
  visible: boolean;
  size: WidgetSize;
}

const WIDGET_META: Record<WidgetId, { title: string; icon: string; description: string }> = {
  kpis: { title: 'Indicateurs clés', icon: 'ri-pulse-line', description: 'CA, commandes, panier moyen, bouquets' },
  revenue: { title: "Chiffre d'affaires", icon: 'ri-line-chart-line', description: 'Évolution sur la période' },
  todo: { title: 'À faire aujourd’hui', icon: 'ri-task-line', description: 'Commandes à préparer et livraisons proches' },
  goal: { title: 'Objectif du mois', icon: 'ri-focus-3-line', description: 'Progression vers votre objectif de CA' },
  pipeline: { title: 'Statut des commandes', icon: 'ri-flow-chart', description: 'Répartition par étape' },
  colors: { title: 'Couleurs préférées', icon: 'ri-palette-line', description: 'Roses vendues par couleur' },
  extras: { title: 'Extras les plus vendus', icon: 'ri-sparkling-line', description: 'Suppléments et revenus générés' },
  sizes: { title: 'Tailles de bouquet', icon: 'ri-flower-line', description: 'Nombre de roses choisi' },
  delivery: { title: 'Modes de livraison', icon: 'ri-truck-line', description: 'Répartition des envois' },
  leaves: { title: 'Emballages', icon: 'ri-leaf-line', description: 'Feuilles les plus choisies' },
  stock: { title: 'Alertes stock', icon: 'ri-alarm-warning-line', description: 'Ruptures et stocks faibles' },
  abandoned: { title: 'Paniers abandonnés', icon: 'ri-shopping-cart-2-line', description: 'Paiements non finalisés à relancer' },
  customers: { title: 'Clients', icon: 'ri-group-line', description: 'Nouveaux, fidèles, meilleurs clients' },
  recent: { title: 'Dernières commandes', icon: 'ri-history-line', description: 'Les 8 plus récentes' },
};

const DEFAULT_LAYOUT: WidgetPref[] = [
  { id: 'kpis', visible: true, size: 12 },
  { id: 'revenue', visible: true, size: 8 },
  { id: 'todo', visible: true, size: 4 },
  { id: 'goal', visible: true, size: 4 },
  { id: 'colors', visible: true, size: 4 },
  { id: 'extras', visible: true, size: 4 },
  { id: 'recent', visible: true, size: 8 },
  { id: 'stock', visible: true, size: 4 },
  { id: 'pipeline', visible: true, size: 6 },
  { id: 'abandoned', visible: true, size: 6 },
  { id: 'sizes', visible: true, size: 4 },
  { id: 'delivery', visible: true, size: 4 },
  { id: 'customers', visible: true, size: 4 },
  { id: 'leaves', visible: false, size: 4 },
];

const LAYOUT_KEY = 'mira_admin_dashboard_v1';
const GOAL_KEY = 'mira_admin_goal_v1';

function loadLayout(): WidgetPref[] {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as WidgetPref[];
      const known = saved.filter((w) => WIDGET_META[w.id]);
      const missing = DEFAULT_LAYOUT.filter((d) => !known.some((k) => k.id === d.id));
      return [...known, ...missing.map((m) => ({ ...m, visible: false }))];
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_LAYOUT;
}

const PERIODS = [
  { id: '7', label: '7 j', days: 7 },
  { id: '30', label: '30 j', days: 30 },
  { id: '90', label: '90 j', days: 90 },
  { id: '365', label: '12 mois', days: 365 },
] as const;

const SPAN: Record<WidgetSize, string> = {
  4: 'xl:col-span-4',
  6: 'xl:col-span-6',
  8: 'md:col-span-2 xl:col-span-8',
  12: 'md:col-span-2 xl:col-span-12',
};

/* ================================================================== */

export default function AdminDashboard() {
  const { ordersApi, stockApi } = useAdminData();
  const { settings } = useShopSettings();
  const session = useAdmin();
  const [layout, setLayout] = useState<WidgetPref[]>(loadLayout);
  const [editing, setEditing] = useState(false);
  const [periodId, setPeriodId] = useState<(typeof PERIODS)[number]['id']>(() => {
    try {
      return (localStorage.getItem('mira_admin_period') as any) || '30';
    } catch {
      return '30';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
      localStorage.setItem('mira_admin_period', periodId);
    } catch {
      /* ignore */
    }
  }, [layout, periodId]);

  const period = PERIODS.find((p) => p.id === periodId) ?? PERIODS[1];
  const { orders } = ordersApi;

  const { current, previous } = useMemo(() => {
    const now = Date.now();
    const start = now - period.days * 86400000;
    const prevStart = start - period.days * 86400000;
    const paid = orders.filter(isPaid);
    return {
      current: paid.filter((o) => new Date(o.createdAt).getTime() >= start),
      previous: paid.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= prevStart && t < start;
      }),
    };
  }, [orders, period.days]);

  const move = (id: WidgetId, dir: -1 | 1) => {
    setLayout((prev) => {
      const visible = prev.filter((w) => w.visible);
      const idx = visible.findIndex((w) => w.id === id);
      const target = visible[idx + dir];
      if (!target) return prev;
      const a = prev.findIndex((w) => w.id === id);
      const b = prev.findIndex((w) => w.id === target.id);
      const copy = [...prev];
      [copy[a], copy[b]] = [copy[b], copy[a]];
      return copy;
    });
  };
  const patch = (id: WidgetId, p: Partial<WidgetPref>) => setLayout((prev) => prev.map((w) => (w.id === id ? { ...w, ...p } : w)));

  const hidden = layout.filter((w) => !w.visible);
  const firstName = session.status === 'authed' ? session.user.email?.split('@')[0] : '';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';

  const renderWidget = (id: WidgetId): ReactNode => {
    switch (id) {
      case 'kpis':
        return <KpisWidget current={current} previous={previous} />;
      case 'revenue':
        return <RevenueWidget orders={orders.filter(isPaid)} days={period.days} />;
      case 'todo':
        return <TodoWidget orders={orders} />;
      case 'goal':
        return <GoalWidget orders={orders} />;
      case 'pipeline':
        return <PipelineWidget orders={orders} />;
      case 'colors':
        return <ColorsWidget orders={current} />;
      case 'extras':
        return <ExtrasWidget orders={current} />;
      case 'sizes':
        return <SizesWidget orders={current} />;
      case 'delivery':
        return <DeliveryWidget orders={current} settingsLabels={Object.fromEntries(Object.entries(settings.delivery).map(([k, v]) => [k, v.label]))} />;
      case 'leaves':
        return <LeavesWidget orders={current} />;
      case 'stock':
        return <StockWidget stock={stockApi.stock} threshold={settings.lowStockThreshold} />;
      case 'abandoned':
        return <AbandonedWidget orders={orders} />;
      case 'customers':
        return <CustomersWidget orders={orders} current={current} />;
      case 'recent':
        return <RecentWidget orders={orders} />;
    }
  };

  return (
    <div>
      <PageHeader
        title={`${greeting}${firstName ? `, ${firstName}` : ''} 🌸`}
        subtitle={new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={
          <>
            <div className="inline-flex p-1 rounded-xl bg-white ring-1 ring-black/10">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeriodId(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${periodId === p.id ? 'bg-plum-900 text-white' : 'text-black/60 hover:text-black'}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Btn variant={editing ? 'brand' : 'secondary'} icon={editing ? 'ri-check-line' : 'ri-layout-masonry-line'} onClick={() => setEditing((e) => !e)}>
              {editing ? 'Terminer' : 'Personnaliser'}
            </Btn>
          </>
        }
      />

      {editing && (
        <div className="mb-6 p-4 rounded-2xl bg-white ring-1 ring-brand-200 animate-fadeUp">
          <div className="flex items-center justify-between gap-3 mb-3">
            <p className="text-sm font-medium text-plum-900">
              <i className="ri-magic-line text-brand-500 mr-1" /> Mode personnalisation — réorganisez, redimensionnez ou masquez les blocs.
            </p>
            <Btn variant="ghost" icon="ri-restart-line" onClick={() => setLayout(DEFAULT_LAYOUT)}>
              Réinitialiser
            </Btn>
          </div>
          {hidden.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <span className="text-xs text-black/50 self-center mr-1">Ajouter :</span>
              {hidden.map((w) => (
                <button
                  key={w.id}
                  onClick={() => patch(w.id, { visible: true })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs bg-brand-50 text-brand-600 ring-1 ring-brand-200 hover:bg-brand-100 cursor-pointer"
                >
                  <i className="ri-add-line" /> {WIDGET_META[w.id].title}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-black/40">Tous les blocs sont affichés.</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 lg:gap-5">
        {layout
          .filter((w) => w.visible)
          .map((w, i, arr) => (
            <div key={w.id} className={`${SPAN[w.size]} min-w-0 relative ${editing ? 'outline-dashed outline-2 outline-offset-4 outline-brand-300 rounded-2xl' : ''}`}>
              {editing && (
                <div className="absolute -top-3 right-3 z-10 flex items-center gap-0.5 bg-plum-900 text-white rounded-full px-1.5 py-1 shadow-lg">
                  <span className="text-[10px] px-1.5 text-white/70 hidden sm:inline">{WIDGET_META[w.id].title}</span>
                  <IconBtn icon="ri-arrow-up-line" label="Monter" disabled={i === 0} onClick={() => move(w.id, -1)} />
                  <IconBtn icon="ri-arrow-down-line" label="Descendre" disabled={i === arr.length - 1} onClick={() => move(w.id, 1)} />
                  <select
                    value={w.size}
                    onChange={(e) => patch(w.id, { size: Number(e.target.value) as WidgetSize })}
                    className="bg-transparent text-[11px] px-1 cursor-pointer focus:outline-none"
                    aria-label="Largeur"
                  >
                    <option value={4} className="text-black">⅓</option>
                    <option value={6} className="text-black">½</option>
                    <option value={8} className="text-black">⅔</option>
                    <option value={12} className="text-black">Pleine</option>
                  </select>
                  <IconBtn icon="ri-eye-off-line" label="Masquer" onClick={() => patch(w.id, { visible: false })} />
                </div>
              )}
              {renderWidget(w.id)}
            </div>
          ))}
      </div>
    </div>
  );
}

function IconBtn({ icon, label, onClick, disabled }: { icon: string; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} title={label} aria-label={label} className="w-6 h-6 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer text-xs">
      <i className={icon} />
    </button>
  );
}

/* ================================================================== */
/*  Widgets                                                            */
/* ================================================================== */

function delta(cur: number, prev: number) {
  if (prev === 0) return cur > 0 ? null : 0;
  return ((cur - prev) / prev) * 100;
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[11px] text-emerald-600 font-medium">Nouveau</span>;
  const up = value >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${up ? 'text-emerald-600' : 'text-red-500'}`}>
      <i className={up ? 'ri-arrow-right-up-line' : 'ri-arrow-right-down-line'} />
      {Math.abs(value).toFixed(0)}%
    </span>
  );
}

function sumBouquets(orders: AdminOrder[]) {
  return orders.reduce((s, o) => s + o.items.reduce((a, it) => a + (it.quantity ?? 1), 0), 0);
}

function KpisWidget({ current, previous }: { current: AdminOrder[]; previous: AdminOrder[] }) {
  const rev = current.reduce((s, o) => s + o.total, 0);
  const prevRev = previous.reduce((s, o) => s + o.total, 0);
  const aov = current.length ? rev / current.length : 0;
  const prevAov = previous.length ? prevRev / previous.length : 0;
  const bq = sumBouquets(current);
  const prevBq = sumBouquets(previous);
  const kpis = [
    { label: "Chiffre d'affaires", value: eur(rev), d: delta(rev, prevRev), icon: 'ri-money-euro-circle-line' },
    { label: 'Commandes payées', value: String(current.length), d: delta(current.length, previous.length), icon: 'ri-shopping-bag-3-line' },
    { label: 'Panier moyen', value: eur(aov, 2), d: delta(aov, prevAov), icon: 'ri-scales-3-line' },
    { label: 'Bouquets vendus', value: String(bq), d: delta(bq, prevBq), icon: 'ri-flower-line' },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((k) => (
        <div key={k.label} className="bg-white rounded-2xl border border-black/[0.06] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-black/50">{k.label}</span>
            <span className="w-8 h-8 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center">
              <i className={k.icon} />
            </span>
          </div>
          <p className="text-2xl sm:text-[28px] font-semibold tracking-tight text-plum-900 tabular-nums">{k.value}</p>
          <p className="mt-1 flex items-center gap-1.5">
            <Delta value={k.d} />
            <span className="text-[11px] text-black/35">vs période précédente</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function RevenueWidget({ orders, days }: { orders: AdminOrder[]; days: number }) {
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue');
  const data = useMemo(() => {
    const byMonth = days > 120;
    const buckets = new Map<string, { label: string; revenue: number; orders: number }>();
    const now = new Date();
    if (byMonth) {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        buckets.set(key, { label: d.toLocaleDateString('fr-FR', { month: 'short' }), revenue: 0, orders: 0 });
      }
      orders.forEach((o) => {
        const d = new Date(o.createdAt);
        const b = buckets.get(`${d.getFullYear()}-${d.getMonth()}`);
        if (b) {
          b.revenue += o.total;
          b.orders += 1;
        }
      });
    } else {
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toDateString();
        buckets.set(key, { label: d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }), revenue: 0, orders: 0 });
      }
      orders.forEach((o) => {
        const b = buckets.get(new Date(o.createdAt).toDateString());
        if (b) {
          b.revenue += o.total;
          b.orders += 1;
        }
      });
    }
    return [...buckets.values()].map((b) => ({ ...b, revenue: Math.round(b.revenue * 100) / 100 }));
  }, [orders, days]);
  const total = data.reduce((s, d) => s + (metric === 'revenue' ? d.revenue : d.orders), 0);

  return (
    <Panel
      title={metric === 'revenue' ? "Chiffre d'affaires" : 'Commandes'}
      subtitle={metric === 'revenue' ? `${eur(total)} sur la période` : `${total} commandes sur la période`}
      action={
        <div className="inline-flex p-0.5 rounded-lg bg-stone-100 text-[11px]">
          {(['revenue', 'orders'] as const).map((m) => (
            <button key={m} onClick={() => setMetric(m)} className={`px-2.5 py-1 rounded-md cursor-pointer ${metric === m ? 'bg-white shadow-sm font-medium' : 'text-black/50'}`}>
              {m === 'revenue' ? 'CA' : 'Commandes'}
            </button>
          ))}
        </div>
      }
      className="h-full"
    >
      <div className="h-64 -ml-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C47F88" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#C47F88" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#00000010" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#00000066' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
            <YAxis
              tick={{ fontSize: 11, fill: '#00000066' }}
              tickLine={false}
              axisLine={false}
              width={48}
              allowDecimals={metric !== 'orders'}
              tickFormatter={(v) => (metric === 'revenue' ? `${v}€` : String(v))}
            />
            <Tooltip
              cursor={{ stroke: '#C47F88', strokeDasharray: '3 3' }}
              contentStyle={{ borderRadius: 12, border: '1px solid #0000000f', fontSize: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.08)' }}
              formatter={(v: number) => [metric === 'revenue' ? eur(v, 2) : `${v} commande${v > 1 ? 's' : ''}`, metric === 'revenue' ? 'CA' : 'Commandes']}
            />
            <Area type="monotone" dataKey={metric} stroke="#C47F88" strokeWidth={2} fill="url(#revFill)" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function TodoWidget({ orders }: { orders: AdminOrder[] }) {
  const toPrepare = orders.filter((o) => o.status === 'paid' || o.status === 'preparing');
  const upcoming = orders
    .filter((o) => ['paid', 'preparing', 'ready'].includes(o.status))
    .map((o) => ({ o, d: daysUntil(o.deliveryDateISO) }))
    .filter((x) => x.d !== null && x.d <= 7)
    .sort((a, b) => (a.d ?? 0) - (b.d ?? 0))
    .slice(0, 5);
  const late = upcoming.filter((x) => (x.d ?? 0) < 0).length;
  return (
    <Panel title="À faire" subtitle={`${toPrepare.length} commande${toPrepare.length > 1 ? 's' : ''} en cours`} className="h-full" action={<Link to="/admin/commandes?view=board" className="text-xs text-brand-600 hover:underline">Atelier →</Link>}>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {[
          ['Nouvelles', orders.filter((o) => o.status === 'paid').length, 'text-sky-600'],
          ['En cours', orders.filter((o) => o.status === 'preparing').length, 'text-amber-600'],
          ['Prêtes', orders.filter((o) => o.status === 'ready').length, 'text-violet-600'],
        ].map(([l, n, c]) => (
          <Link to="/admin/commandes?view=board" key={l as string} className="rounded-xl bg-stone-50 p-2.5 text-center hover:bg-stone-100">
            <p className={`text-xl font-semibold tabular-nums ${c}`}>{n}</p>
            <p className="text-[10px] text-black/50">{l}</p>
          </Link>
        ))}
      </div>
      {late > 0 && (
        <p className="mb-3 text-xs text-red-600 bg-red-50 rounded-lg px-2.5 py-1.5">
          <i className="ri-error-warning-line" /> {late} commande{late > 1 ? 's' : ''} en retard
        </p>
      )}
      <p className="text-[11px] uppercase tracking-wider text-black/40 mb-2">Livraisons des 7 prochains jours</p>
      {upcoming.length === 0 ? (
        <p className="text-sm text-black/40 py-3">Rien de prévu 🌿</p>
      ) : (
        <ul className="space-y-1.5">
          {upcoming.map(({ o, d }) => (
            <li key={o.key}>
              <Link to={`/admin/commandes?o=${encodeURIComponent(o.key)}`} className="block p-2 rounded-xl hover:bg-stone-50">
                <span className="flex items-center justify-between gap-2">
                  <span className="min-w-0 text-sm truncate font-medium">
                    {o.customer.firstName} {o.customer.lastName.slice(0, 1)}.
                    <span className="text-black/40 text-xs font-normal"> · {o.items.map((i) => `${i.bouquetSize} roses`).join(' + ')}</span>
                  </span>
                  {o.express && <i className="ri-flashlight-fill text-amber-500 shrink-0" title="Express" />}
                </span>
                <span className="flex items-center justify-between gap-2 mt-0.5">
                  <span className={`text-[11px] font-semibold capitalize ${d !== null && d < 0 ? 'text-red-600' : d === 0 ? 'text-brand-600' : 'text-black/50'}`}>
                    <i className="ri-calendar-line mr-0.5" />
                    {relativeDay(o.deliveryDateISO)}
                  </span>
                  <StatusBadge status={o.status} size="xs" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function GoalWidget({ orders }: { orders: AdminOrder[] }) {
  const [goal, setGoal] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(GOAL_KEY)) || 2000;
    } catch {
      return 2000;
    }
  });
  const [edit, setEdit] = useState(false);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const rev = orders.filter((o) => isPaid(o) && new Date(o.createdAt).getTime() >= monthStart).reduce((s, o) => s + o.total, 0);
  const pct = goal > 0 ? Math.min(100, (rev / goal) * 100) : 0;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const projected = (rev / now.getDate()) * daysInMonth;
  const R = 54;
  const C = 2 * Math.PI * R;
  return (
    <Panel
      title="Objectif du mois"
      subtitle={now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
      className="h-full"
      action={
        <button onClick={() => setEdit((e) => !e)} className="text-xs text-brand-600 hover:underline cursor-pointer">
          {edit ? 'OK' : 'Modifier'}
        </button>
      }
    >
      {edit && (
        <div className="mb-4 flex items-center gap-2">
          <input
            type="number"
            min={0}
            step={100}
            value={goal}
            onChange={(e) => {
              const v = Math.max(0, Number(e.target.value));
              setGoal(v);
              try {
                localStorage.setItem(GOAL_KEY, String(v));
              } catch {
                /* ignore */
              }
            }}
            className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm"
            aria-label="Objectif mensuel en euros"
          />
          <span className="text-sm text-black/50">€</span>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-center gap-5">
        <svg width="132" height="132" viewBox="0 0 132 132" className="shrink-0" role="img" aria-label={`${pct.toFixed(0)}% de l'objectif atteint`}>
          <circle cx="66" cy="66" r={R} fill="none" stroke="#F4EDEA" strokeWidth="12" />
          <circle
            cx="66"
            cy="66"
            r={R}
            fill="none"
            stroke="#C47F88"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct / 100)}
            transform="rotate(-90 66 66)"
            style={{ transition: 'stroke-dashoffset .8s ease' }}
          />
          <text x="66" y="62" textAnchor="middle" className="fill-plum-900" style={{ fontSize: 24, fontWeight: 600 }}>
            {pct.toFixed(0)}%
          </text>
          <text x="66" y="82" textAnchor="middle" style={{ fontSize: 10, fill: '#00000066' }}>
            atteint
          </text>
        </svg>
        <div className="space-y-2 text-sm min-w-0">
          <div>
            <p className="text-[11px] text-black/45">Réalisé</p>
            <p className="font-semibold tabular-nums">{eur(rev)}</p>
          </div>
          <div>
            <p className="text-[11px] text-black/45">Objectif</p>
            <p className="font-semibold tabular-nums">{eur(goal)}</p>
          </div>
          <div>
            <p className="text-[11px] text-black/45">Projection fin de mois</p>
            <p className={`font-semibold tabular-nums ${projected >= goal ? 'text-emerald-600' : 'text-amber-600'}`}>{eur(projected)}</p>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function PipelineWidget({ orders }: { orders: AdminOrder[] }) {
  const recent = orders.filter((o) => Date.now() - new Date(o.createdAt).getTime() < 60 * 86400000);
  const counts = ORDER_STATUSES.map((s) => ({ ...s, n: recent.filter((o) => o.status === s.id).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));
  return (
    <Panel title="Statut des commandes" subtitle="60 derniers jours" className="h-full">
      <ul className="space-y-2.5">
        {counts.map((c) => (
          <li key={c.id} className="flex items-center gap-3">
            <span className="w-28 text-xs text-black/60 flex items-center gap-1.5 shrink-0">
              <i className={c.icon} /> {c.short}
            </span>
            <div className="flex-1 h-2.5 bg-stone-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-plum-700" style={{ width: `${(c.n / max) * 100}%`, opacity: c.n ? 1 : 0 }} />
            </div>
            <span className="w-8 text-right text-sm font-semibold tabular-nums">{c.n}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ColorsWidget({ orders }: { orders: AdminOrder[] }) {
  const data = useMemo(() => {
    const m = new Map<string, number>();
    orders.forEach((o) =>
      o.items.forEach((it) =>
        (it.flowerColors ?? []).forEach((c) => {
          if (c) m.set(c, (m.get(c) ?? 0) + (it.quantity ?? 1));
        }),
      ),
    );
    return [...m.entries()].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
  }, [orders]);
  const total = data.reduce((s, d) => s + d.n, 0);
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <Panel title="Couleurs préférées" subtitle={`${total} roses sur la période`} className="h-full">
      {data.length === 0 ? (
        <p className="text-sm text-black/40 py-6 text-center">Pas encore de ventes</p>
      ) : (
        <ul className="space-y-3">
          {data.map((d) => (
            <li key={d.id}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="flex items-center gap-2 text-black/70">
                  <span className="w-3 h-3 rounded-full ring-1 ring-black/15" style={{ background: colorHex(d.id) }} />
                  {colorName(d.id)}
                </span>
                <span className="tabular-nums text-black/60">
                  {d.n} · {((d.n / total) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full ring-1 ring-inset ring-black/10" style={{ width: `${(d.n / max) * 100}%`, background: colorHex(d.id) }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function ExtrasWidget({ orders }: { orders: AdminOrder[] }) {
  const { settings } = useShopSettings();
  const data = useMemo(() => {
    const m = new Map<string, number>();
    let bouquets = 0;
    orders.forEach((o) =>
      o.items.forEach((it) => {
        bouquets += it.quantity ?? 1;
        (it.selectedSupplements ?? []).forEach((s) => m.set(s, (m.get(s) ?? 0) + (it.quantity ?? 1)));
      }),
    );
    const rows = [...m.entries()]
      .map(([id, n]) => ({ id, n, rev: n * (settings.supplementPrices[id] ?? 0) }))
      .sort((a, b) => b.rev - a.rev);
    const withExtra = orders.reduce((s, o) => s + o.items.filter((it) => (it.selectedSupplements ?? []).length > 0).reduce((a, it) => a + (it.quantity ?? 1), 0), 0);
    return { rows, attach: bouquets ? (withExtra / bouquets) * 100 : 0, total: rows.reduce((s, r) => s + r.rev, 0) };
  }, [orders, settings.supplementPrices]);
  return (
    <Panel title="Extras les plus vendus" subtitle={`${eur(data.total)} générés · ${data.attach.toFixed(0)}% des bouquets ont un extra`} className="h-full">
      {data.rows.length === 0 ? (
        <p className="text-sm text-black/40 py-6 text-center">Aucun extra vendu</p>
      ) : (
        <ol className="space-y-2">
          {data.rows.slice(0, 6).map((r, i) => (
            <li key={r.id} className="flex items-center gap-3 text-sm">
              <span className="w-5 h-5 rounded-md bg-stone-100 text-[10px] font-semibold flex items-center justify-center text-black/50">{i + 1}</span>
              <span className="flex-1 truncate text-black/75">{supplementName(r.id)}</span>
              <span className="text-xs text-black/40 tabular-nums">×{r.n}</span>
              <span className="w-16 text-right font-medium tabular-nums">{eur(r.rev)}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function SimpleBars({ data, unit }: { data: { label: string; n: number }[]; unit: string }) {
  return (
    <div className="h-48 -ml-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="#00000010" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#00000080' }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#00000066' }} tickLine={false} axisLine={false} width={32} />
          <Tooltip
            cursor={{ fill: '#C47F8814' }}
            contentStyle={{ borderRadius: 12, border: '1px solid #0000000f', fontSize: 12 }}
            formatter={(v: number) => [`${v} ${unit}`, '']}
            separator=""
          />
          <Bar dataKey="n" fill="#C47F88" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SizesWidget({ orders }: { orders: AdminOrder[] }) {
  const data = useMemo(() => {
    const m = new Map<number, number>();
    orders.forEach((o) => o.items.forEach((it) => m.set(it.bouquetSize, (m.get(it.bouquetSize) ?? 0) + (it.quantity ?? 1))));
    return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([s, n]) => ({ label: `${s}`, n }));
  }, [orders]);
  return (
    <Panel title="Tailles de bouquet" subtitle="Nombre de roses par bouquet vendu" className="h-full">
      {data.length ? <SimpleBars data={data} unit="bouquets" /> : <p className="text-sm text-black/40 py-6 text-center">Pas encore de données</p>}
    </Panel>
  );
}

function DeliveryWidget({ orders, settingsLabels }: { orders: AdminOrder[]; settingsLabels: Record<string, string> }) {
  const data = useMemo(() => {
    const m = new Map<string, number>();
    orders.forEach((o) => m.set(o.deliveryMethod, (m.get(o.deliveryMethod) ?? 0) + 1));
    return [...m.entries()].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
  }, [orders]);
  const total = Math.max(1, data.reduce((s, d) => s + d.n, 0));
  const express = orders.filter((o) => o.express).length;
  return (
    <Panel title="Modes de livraison" subtitle={`${express} commande${express > 1 ? 's' : ''} express`} className="h-full">
      {data.length === 0 ? (
        <p className="text-sm text-black/40 py-6 text-center">Pas encore de données</p>
      ) : (
        <>
          <div className="flex h-3 rounded-full overflow-hidden gap-[2px] mb-4">
            {data.map((d, i) => (
              <div key={d.id} style={{ width: `${(d.n / total) * 100}%`, background: ['#874D56', '#C47F88', '#E8AAB1'][i] ?? '#ddd' }} />
            ))}
          </div>
          <ul className="space-y-2">
            {data.map((d, i) => (
              <li key={d.id} className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ['#874D56', '#C47F88', '#E8AAB1'][i] ?? '#ddd' }} />
                <span className="flex-1 text-black/70">{settingsLabels[d.id] ?? d.id}</span>
                <span className="tabular-nums text-black/50 text-xs">{d.n}</span>
                <span className="w-10 text-right font-medium tabular-nums">{((d.n / total) * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}

function LeavesWidget({ orders }: { orders: AdminOrder[] }) {
  const data = useMemo(() => {
    const m = new Map<string, number>();
    orders.forEach((o) => o.items.forEach((it) => m.set(it.selectedLeaf, (m.get(it.selectedLeaf) ?? 0) + (it.quantity ?? 1))));
    return [...m.entries()].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
  }, [orders]);
  return (
    <Panel title="Emballages" subtitle="Feuilles les plus choisies" className="h-full">
      <ol className="space-y-2">
        {data.slice(0, 6).map((d, i) => (
          <li key={d.id} className="flex items-center gap-3 text-sm">
            <span className="w-5 h-5 rounded-md bg-stone-100 text-[10px] font-semibold flex items-center justify-center text-black/50">{i + 1}</span>
            <span className="flex-1 truncate">{leafName(d.id)}</span>
            <span className="tabular-nums text-black/60">{d.n}</span>
          </li>
        ))}
        {data.length === 0 && <p className="text-sm text-black/40 py-6 text-center">Pas encore de données</p>}
      </ol>
    </Panel>
  );
}

function StockWidget({ stock, threshold }: { stock: { id: string; name: string; category?: string; quantity: number; status: string; hex?: string; color?: string }[]; threshold: number }) {
  const alerts = stock
    .filter((s) => s.status === 'out-of-stock' || s.quantity <= threshold)
    .sort((a, b) => a.quantity - b.quantity);
  const cat = (c?: string) => (c === 'rose' ? 'Rose' : c === 'leaf' ? 'Emballage' : 'Extra');
  return (
    <Panel
      title="Alertes stock"
      subtitle={`Seuil d'alerte : ${threshold} unités`}
      className="h-full"
      action={<Link to="/admin/stock" className="text-xs text-brand-600 hover:underline">Gérer →</Link>}
    >
      {alerts.length === 0 ? (
        <div className="py-6 text-center">
          <i className="ri-checkbox-circle-line text-3xl text-emerald-500" />
          <p className="text-sm text-black/60 mt-1">Tout est en stock</p>
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-64 overflow-y-auto">
          {alerts.map((s) => (
            <li key={s.id} className="flex items-center gap-2.5 p-2 rounded-xl bg-stone-50">
              <span className="w-2 h-8 rounded-full" style={{ background: s.status === 'out-of-stock' || s.quantity === 0 ? '#DC2626' : '#F59E0B' }} />
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{s.name}</span>
                <span className="block text-[10px] text-black/40">{cat(s.category)}</span>
              </span>
              {s.status === 'out-of-stock' || s.quantity === 0 ? <Badge tone="red"><i className="ri-close-circle-line" />Rupture</Badge> : <Badge tone="amber"><i className="ri-alert-line" />{s.quantity} restants</Badge>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function AbandonedWidget({ orders }: { orders: AdminOrder[] }) {
  const list = orders
    .filter((o) => o.status === 'pending' && Date.now() - new Date(o.createdAt).getTime() > 3600000 && Date.now() - new Date(o.createdAt).getTime() < 14 * 86400000)
    .slice(0, 6);
  const lost = list.reduce((s, o) => s + o.total, 0);
  const paidEmails = new Set(orders.filter(isPaid).map((o) => o.customer.email));
  return (
    <Panel title="Paniers abandonnés" subtitle={`${eur(lost)} à récupérer (14 derniers jours)`} className="h-full">
      {list.length === 0 ? (
        <EmptyState icon="ri-emotion-happy-line" title="Aucun panier abandonné" text="Tous les paiements commencés ont abouti." />
      ) : (
        <ul className="divide-y divide-black/5">
          {list.map((o) => {
            const converted = paidEmails.has(o.customer.email);
            const subject = encodeURIComponent('Votre bouquet Mira Flowers vous attend 🌸');
            const body = encodeURIComponent(
              `Bonjour ${o.customer.firstName},\n\nNous avons remarqué que votre commande n'a pas pu être finalisée. Votre bouquet vous attend toujours !\n\nUne question ? Répondez simplement à ce mail.\n\nÀ très vite,\nMira Flowers`,
            );
            return (
              <li key={o.key} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">
                    {o.customer.firstName} {o.customer.lastName}
                    {converted && <Badge tone="green">a recommandé</Badge>}
                  </p>
                  <p className="text-[11px] text-black/40 truncate">
                    {dateTime(o.createdAt)} · {o.customer.email}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums">{eur(o.total, 2)}</span>
                {!converted && o.customer.email && (
                  <a href={`mailto:${o.customer.email}?subject=${subject}&body=${body}`} className="px-2.5 py-1.5 rounded-lg text-xs bg-brand-50 text-brand-600 hover:bg-brand-100 whitespace-nowrap">
                    <i className="ri-mail-send-line" /> Relancer
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function CustomersWidget({ orders, current }: { orders: AdminOrder[]; current: AdminOrder[] }) {
  const customers = useCustomers(orders);
  const returning = customers.filter((c) => c.orders > 1).length;
  const curEmails = new Set(current.map((o) => o.customer.email));
  const newOnes = customers.filter((c) => curEmails.has(c.email) && current.some((o) => o.customer.email === c.email && o.createdAt === c.firstOrder)).length;
  return (
    <Panel title="Clients" subtitle={`${customers.length} clients au total`} className="h-full" action={<Link to="/admin/clients" className="text-xs text-brand-600 hover:underline">Voir →</Link>}>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="rounded-xl bg-stone-50 p-3">
          <p className="text-xl font-semibold tabular-nums">{newOnes}</p>
          <p className="text-[11px] text-black/50">Nouveaux (période)</p>
        </div>
        <div className="rounded-xl bg-stone-50 p-3">
          <p className="text-xl font-semibold tabular-nums">{customers.length ? ((returning / customers.length) * 100).toFixed(0) : 0}%</p>
          <p className="text-[11px] text-black/50">Clients fidèles</p>
        </div>
      </div>
      <p className="text-[11px] uppercase tracking-wider text-black/40 mb-2">Meilleurs clients</p>
      <ul className="space-y-1.5">
        {customers.slice(0, 4).map((c) => (
          <li key={c.email} className="flex items-center gap-2 text-sm">
            <span className="w-7 h-7 rounded-full bg-brand-100 text-brand-600 text-xs font-semibold flex items-center justify-center">{c.name.slice(0, 1) || '?'}</span>
            <span className="flex-1 truncate">{c.name || c.email}</span>
            <span className="text-[11px] text-black/40">{c.orders} cmd</span>
            <span className="font-medium tabular-nums">{eur(c.revenue)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function RecentWidget({ orders }: { orders: AdminOrder[] }) {
  const list = orders.slice(0, 8);
  return (
    <Panel title="Dernières commandes" action={<Link to="/admin/commandes" className="text-xs text-brand-600 hover:underline">Tout voir →</Link>} className="h-full" bodyClassName="p-0">
      {list.length === 0 ? (
        <EmptyState icon="ri-inbox-line" title="Aucune commande pour l’instant" text="Elles apparaîtront ici en temps réel." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-black/5">
              {list.map((o) => (
                <tr key={o.key} className="hover:bg-stone-50">
                  <td className="px-5 py-3">
                    <Link to={`/admin/commandes?o=${encodeURIComponent(o.key)}`} className="font-medium hover:text-brand-600">
                      {o.customer.firstName} {o.customer.lastName}
                    </Link>
                    <p className="text-[11px] text-black/40 font-mono">#{o.orderNumber}</p>
                  </td>
                  <td className="px-3 py-3 text-xs text-black/50 whitespace-nowrap hidden sm:table-cell">{dateTime(o.createdAt)}</td>
                  <td className="px-3 py-3 text-xs text-black/60 hidden md:table-cell">{o.items.map((i) => `${i.bouquetSize} roses`).join(', ')}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={o.status} size="xs" />
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums whitespace-nowrap">{eur(o.total, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
