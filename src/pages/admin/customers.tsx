import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminData } from './AdminLayout';
import { Badge, Btn, Drawer, EmptyState, PageHeader, Panel, StatusBadge, inputCls } from './ui';
import { dateShort, dateTime, downloadCsv, eur, useCustomers, type Customer } from './data';

type Segment = 'all' | 'vip' | 'loyal' | 'new' | 'sleeping';

export default function AdminCustomers() {
  const { ordersApi } = useAdminData();
  const customers = useCustomers(ordersApi.orders);
  const [q, setQ] = useState('');
  const [seg, setSeg] = useState<Segment>('all');
  const [selected, setSelected] = useState<Customer | null>(null);

  const vipThreshold = useMemo(() => {
    const revs = customers.map((c) => c.revenue).sort((a, b) => b - a);
    return revs[Math.max(0, Math.floor(revs.length * 0.1) - 1)] ?? Infinity;
  }, [customers]);

  const segmentOf = (c: Customer): Segment[] => {
    const s: Segment[] = [];
    const daysSince = (Date.now() - new Date(c.lastOrder).getTime()) / 86400000;
    if (c.revenue >= vipThreshold && customers.length >= 10) s.push('vip');
    if (c.orders > 1) s.push('loyal');
    if ((Date.now() - new Date(c.firstOrder).getTime()) / 86400000 < 30) s.push('new');
    if (daysSince > 90) s.push('sleeping');
    return s;
  };

  const list = customers.filter((c) => {
    if (seg !== 'all' && !segmentOf(c).includes(seg)) return false;
    const t = q.toLowerCase();
    return !t || `${c.name} ${c.email} ${c.city} ${c.phone}`.toLowerCase().includes(t);
  });

  const total = customers.reduce((s, c) => s + c.revenue, 0);
  const ltv = customers.length ? total / customers.length : 0;
  const repeat = customers.length ? (customers.filter((c) => c.orders > 1).length / customers.length) * 100 : 0;

  const SEGMENTS: { id: Segment; label: string; hint: string }[] = [
    { id: 'all', label: 'Tous', hint: '' },
    { id: 'vip', label: '👑 VIP', hint: 'Top 10 % en dépenses' },
    { id: 'loyal', label: '💗 Fidèles', hint: 'Plus d’une commande' },
    { id: 'new', label: '✨ Nouveaux', hint: 'Premier achat < 30 j' },
    { id: 'sleeping', label: '💤 À réveiller', hint: 'Sans achat depuis 90 j' },
  ];

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Construit automatiquement à partir des commandes payées"
        actions={
          <Btn
            icon="ri-download-2-line"
            onClick={() =>
              downloadCsv(`clients-mira-${new Date().toISOString().slice(0, 10)}.csv`, [
                ['Nom', 'Email', 'Téléphone', 'Ville', 'Commandes', 'Total dépensé', 'Première commande', 'Dernière commande'],
                ...list.map((c) => [c.name, c.email, c.phone, c.city, c.orders, c.revenue.toFixed(2), dateShort(c.firstOrder), dateShort(c.lastOrder)]),
              ])
            }
          >
            Export (emailing)
          </Btn>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          ['Clients', String(customers.length), 'ri-group-line'],
          ['Valeur client moyenne', eur(ltv, 2), 'ri-vip-crown-line'],
          ['Taux de réachat', `${repeat.toFixed(0)}%`, 'ri-repeat-line'],
          ['CA total', eur(total), 'ri-money-euro-circle-line'],
        ].map(([l, v, i]) => (
          <div key={l} className="bg-white rounded-2xl border border-black/[0.06] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-black/50">{l}</span>
              <i className={`${i} text-brand-400`} />
            </div>
            <p className="text-xl font-semibold mt-1 tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-4">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {SEGMENTS.map((s) => (
            <button
              key={s.id}
              title={s.hint}
              onClick={() => setSeg(s.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ring-1 ring-inset ${seg === s.id ? 'bg-plum-900 text-white ring-plum-900' : 'bg-white text-black/60 ring-black/10'}`}
            >
              {s.label} <span className="opacity-60">{s.id === 'all' ? customers.length : customers.filter((c) => segmentOf(c).includes(s.id)).length}</span>
            </button>
          ))}
        </div>
        <div className="relative md:ml-auto md:w-72">
          <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-black/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, email, ville…" className={`${inputCls} pl-9`} />
        </div>
      </div>

      <Panel bodyClassName="p-0">
        {list.length === 0 ? (
          <EmptyState icon="ri-user-heart-line" title="Aucun client" text="Les clients apparaissent dès la première commande payée." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-black/40 border-b border-black/5">
                <tr>
                  <th className="text-left px-5 py-3 font-medium">Client</th>
                  <th className="text-left px-3 py-3 font-medium hidden md:table-cell">Ville</th>
                  <th className="text-left px-3 py-3 font-medium">Commandes</th>
                  <th className="text-left px-3 py-3 font-medium hidden sm:table-cell">Dernier achat</th>
                  <th className="text-right px-5 py-3 font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {list.map((c) => (
                  <tr key={c.email} className="hover:bg-stone-50 cursor-pointer" onClick={() => setSelected(c)}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-full bg-brand-100 text-brand-600 font-semibold flex items-center justify-center">{(c.name || c.email).slice(0, 1).toUpperCase()}</span>
                        <div className="min-w-0">
                          <p className="font-medium flex items-center gap-1.5">
                            {c.name || '—'}
                            {segmentOf(c).includes('vip') && <Badge tone="amber">VIP</Badge>}
                          </p>
                          <p className="text-[11px] text-black/40 truncate">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 hidden md:table-cell text-black/60">{c.city}</td>
                    <td className="px-3 py-3 tabular-nums">{c.orders}</td>
                    <td className="px-3 py-3 hidden sm:table-cell text-black/60">{dateShort(c.lastOrder)}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{eur(c.revenue, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {selected && (
        <Drawer open onClose={() => setSelected(null)} title={<span className="font-semibold">{selected.name || selected.email}</span>}>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-xl p-3 ring-1 ring-black/5"><p className="text-lg font-semibold">{selected.orders}</p><p className="text-[11px] text-black/50">commandes</p></div>
              <div className="bg-white rounded-xl p-3 ring-1 ring-black/5"><p className="text-lg font-semibold">{eur(selected.revenue)}</p><p className="text-[11px] text-black/50">dépensés</p></div>
              <div className="bg-white rounded-xl p-3 ring-1 ring-black/5"><p className="text-lg font-semibold">{eur(selected.revenue / selected.orders)}</p><p className="text-[11px] text-black/50">panier moyen</p></div>
            </div>
            <Panel title="Contact">
              <div className="space-y-1.5 text-sm">
                <a className="flex items-center gap-2 hover:text-brand-600" href={`mailto:${selected.email}`}><i className="ri-mail-line" />{selected.email}</a>
                {selected.phone && <a className="flex items-center gap-2 hover:text-brand-600" href={`tel:${selected.phone.replace(/\s/g, '')}`}><i className="ri-phone-line" />{selected.phone}</a>}
                {selected.city && <p className="flex items-center gap-2 text-black/60"><i className="ri-map-pin-line" />{selected.city}</p>}
              </div>
            </Panel>
            <Panel title="Historique" bodyClassName="p-0">
              <ul className="divide-y divide-black/5">
                {ordersApi.orders
                  .filter((o) => o.customer.email === selected.email)
                  .map((o) => (
                    <li key={o.key}>
                      <Link to={`/admin/commandes?o=${encodeURIComponent(o.key)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-stone-50">
                        <div className="flex-1">
                          <p className="text-sm font-mono">#{o.orderNumber}</p>
                          <p className="text-[11px] text-black/40">{dateTime(o.createdAt)} · {o.items.map((i) => `${i.bouquetSize} roses`).join(', ')}</p>
                        </div>
                        <StatusBadge status={o.status} size="xs" />
                        <span className="font-medium tabular-nums">{eur(o.total, 2)}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </Panel>
          </div>
        </Drawer>
      )}
    </div>
  );
}
