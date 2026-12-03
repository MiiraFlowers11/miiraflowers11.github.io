import { useState } from 'react';
import { useAdminData } from './AdminLayout';
import { Badge, Btn, Drawer, EmptyState, Field, PageHeader, Panel, Toggle, inputCls } from './ui';
import { eur, isPaid, usePromos, type PromoCode } from './data';

const EMPTY: PromoCode = { code: '', type: 'percent', value: 10, active: true, expires_at: null, max_uses: null, uses: 0, min_order: 0, description: '' };

export default function AdminPromos() {
  const { promos, loading, error, upsert, remove } = usePromos();
  const { ordersApi } = useAdminData();
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const stats = (code: string) => {
    const os = ordersApi.orders.filter((o) => isPaid(o) && o.promoCode?.toUpperCase() === code.toUpperCase());
    return { n: os.length, rev: os.reduce((s, o) => s + o.total, 0), disc: os.reduce((s, o) => s + o.discountAmount, 0) };
  };

  const statusOf = (p: PromoCode) => {
    if (!p.active) return { tone: 'gray' as const, label: 'Désactivé' };
    if (p.expires_at && new Date(p.expires_at) < new Date()) return { tone: 'red' as const, label: 'Expiré' };
    if (p.max_uses && p.uses >= p.max_uses) return { tone: 'amber' as const, label: 'Épuisé' };
    return { tone: 'green' as const, label: 'Actif' };
  };

  const save = async () => {
    if (!editing) return;
    const code = editing.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
      setMsg('Le code doit faire 3 à 30 caractères (lettres, chiffres, - ou _).');
      return;
    }
    if (editing.value <= 0 || (editing.type === 'percent' && editing.value > 100)) {
      setMsg('Valeur de réduction invalide.');
      return;
    }
    if (isNew && promos.some((p) => p.code === code)) {
      setMsg('Ce code existe déjà.');
      return;
    }
    const r = await upsert({ ...editing, code });
    if (!r.ok) setMsg(`Erreur : ${r.error}`);
    else {
      setEditing(null);
      setMsg(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Promotions"
        subtitle="Codes de réduction validés côté serveur au moment du paiement"
        actions={
          <Btn
            variant="primary"
            icon="ri-add-line"
            onClick={() => {
              setEditing({ ...EMPTY });
              setIsNew(true);
              setMsg(null);
            }}
          >
            Nouveau code
          </Btn>
        }
      />

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 ring-1 ring-amber-200 text-sm text-amber-800">
          Table <code>promo_codes</code> inaccessible ({error}). Appliquez la migration SQL fournie (voir le guide).
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-3 mb-5">
        {[
          ['💡 Bienvenue', 'BIENVENUE10 : -10 % sur la 1ʳᵉ commande, à mettre en story Instagram.'],
          ['💘 Événements', 'Saint-Valentin, Fête des mères : code limité dans le temps → urgence.'],
          ['🤝 Influence', 'Un code par influenceuse pour mesurer exactement ses ventes ici.'],
        ].map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-white ring-1 ring-black/5 p-4">
            <p className="text-sm font-medium">{t}</p>
            <p className="text-xs text-black/50 mt-1">{d}</p>
          </div>
        ))}
      </div>

      <Panel bodyClassName="p-0">
        {loading ? (
          <p className="p-6 text-sm text-black/40">Chargement…</p>
        ) : promos.length === 0 ? (
          <EmptyState icon="ri-coupon-3-line" title="Aucun code promo" text="Créez votre premier code pour booster les ventes." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-black/40 border-b border-black/5">
                <tr>
                  <th className="text-left px-5 py-3 font-medium">Code</th>
                  <th className="text-left px-3 py-3 font-medium">Réduction</th>
                  <th className="text-left px-3 py-3 font-medium hidden md:table-cell">Conditions</th>
                  <th className="text-left px-3 py-3 font-medium">Utilisations</th>
                  <th className="text-left px-3 py-3 font-medium hidden lg:table-cell">CA généré</th>
                  <th className="text-left px-3 py-3 font-medium">État</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {promos.map((p) => {
                  const st = statusOf(p);
                  const s = stats(p.code);
                  return (
                    <tr key={p.code} className="hover:bg-stone-50">
                      <td className="px-5 py-3">
                        <p className="font-mono font-semibold">{p.code}</p>
                        {p.description && <p className="text-[11px] text-black/40">{p.description}</p>}
                      </td>
                      <td className="px-3 py-3 font-medium">{p.type === 'percent' ? `-${p.value}%` : `-${eur(p.value, 2)}`}</td>
                      <td className="px-3 py-3 hidden md:table-cell text-xs text-black/55">
                        {p.min_order > 0 ? `Dès ${eur(p.min_order)}` : 'Sans minimum'}
                        {p.expires_at && <> · jusqu&apos;au {new Date(p.expires_at).toLocaleDateString('fr-FR')}</>}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {p.uses}
                        {p.max_uses ? <span className="text-black/40"> / {p.max_uses}</span> : ''}
                      </td>
                      <td className="px-3 py-3 hidden lg:table-cell tabular-nums text-black/60">{eur(s.rev)}</td>
                      <td className="px-3 py-3">
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <Toggle checked={p.active} onChange={(v) => upsert({ ...p, active: v })} label={`Activer ${p.code}`} />
                          <button
                            onClick={() => {
                              setEditing({ ...p });
                              setIsNew(false);
                              setMsg(null);
                            }}
                            className="w-8 h-8 rounded-lg hover:bg-black/5 cursor-pointer"
                            aria-label="Modifier"
                          >
                            <i className="ri-pencil-line" />
                          </button>
                          <button
                            onClick={() => window.confirm(`Supprimer le code ${p.code} ?`) && remove(p.code)}
                            className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer"
                            aria-label="Supprimer"
                          >
                            <i className="ri-delete-bin-6-line" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {editing && (
        <Drawer
          open
          onClose={() => setEditing(null)}
          width="max-w-md"
          title={<span className="font-semibold">{isNew ? 'Nouveau code promo' : `Modifier ${editing.code}`}</span>}
          footer={
            <div className="flex items-center gap-2">
              {msg && <span className="text-xs text-red-600 flex-1">{msg}</span>}
              <Btn variant="ghost" onClick={() => setEditing(null)} className="ml-auto">Annuler</Btn>
              <Btn variant="primary" icon="ri-check-line" onClick={save}>Enregistrer</Btn>
            </div>
          }
        >
          <div className="p-6 space-y-4">
            <Field label="Code">
              <input
                value={editing.code}
                disabled={!isNew}
                onChange={(e) => setEditing({ ...editing, code: e.target.value.toUpperCase() })}
                className={`${inputCls} font-mono uppercase disabled:bg-stone-50`}
                placeholder="BIENVENUE10"
              />
            </Field>
            <Field label="Description interne">
              <input value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputCls} placeholder="Ex : Story Instagram mai" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as PromoCode['type'] })} className={inputCls}>
                  <option value="percent">Pourcentage</option>
                  <option value="fixed">Montant fixe (€)</option>
                </select>
              </Field>
              <Field label={editing.type === 'percent' ? 'Réduction (%)' : 'Réduction (€)'}>
                <input type="number" min={0} step={editing.type === 'percent' ? 1 : 0.5} value={editing.value} onChange={(e) => setEditing({ ...editing, value: Number(e.target.value) })} className={inputCls} />
              </Field>
            </div>
            <Field label="Montant minimum de commande (€)" hint="0 = aucun">
              <input type="number" min={0} value={editing.min_order} onChange={(e) => setEditing({ ...editing, min_order: Number(e.target.value) })} className={inputCls} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date d'expiration" hint="facultatif">
                <input type="date" value={editing.expires_at?.slice(0, 10) ?? ''} onChange={(e) => setEditing({ ...editing, expires_at: e.target.value || null })} className={inputCls} />
              </Field>
              <Field label="Utilisations max" hint="facultatif">
                <input
                  type="number"
                  min={0}
                  value={editing.max_uses ?? ''}
                  onChange={(e) => setEditing({ ...editing, max_uses: e.target.value ? Number(e.target.value) : null })}
                  className={inputCls}
                />
              </Field>
            </div>
            <label className="flex items-center justify-between p-3 rounded-xl bg-white ring-1 ring-black/5">
              <span className="text-sm">Code actif</span>
              <Toggle checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} />
            </label>
          </div>
        </Drawer>
      )}
    </div>
  );
}
