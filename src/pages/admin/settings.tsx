import { useEffect, useState, type ReactNode } from 'react';
import { useShopSettings } from '@/context/ShopContext';
import { DEFAULT_SETTINGS, type DeliveryMethodId, type ShopSettings } from '@/lib/shopConfig';
import { SUPPLEMENTS } from '@/pages/bouquet-creator/components/bouquetData';
import { Btn, Field, PageHeader, Panel, Toggle, inputCls } from './ui';
import { isDemoMode } from '@/lib/adminAuth';

export default function AdminSettings() {
  const { settings, save } = useShopSettings();
  const [draft, setDraft] = useState<ShopSettings>(settings);
  const [status, setStatus] = useState<{ kind: 'idle' | 'saving' | 'ok' | 'error'; msg?: string }>({ kind: 'idle' });
  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  useEffect(() => setDraft(settings), [settings]);

  const set = <K extends keyof ShopSettings>(k: K, v: ShopSettings[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setDelivery = (id: DeliveryMethodId, patch: Partial<ShopSettings['delivery'][DeliveryMethodId]>) =>
    setDraft((d) => ({ ...d, delivery: { ...d.delivery, [id]: { ...d.delivery[id], ...patch } } }));

  const onSave = async () => {
    setStatus({ kind: 'saving' });
    if (isDemoMode()) {
      setStatus({ kind: 'ok', msg: 'Mode démo : enregistré dans ce navigateur uniquement.' });
      await save(draft);
      return;
    }
    const r = await save(draft);
    setStatus(r.ok ? { kind: 'ok', msg: 'Paramètres publiés sur la boutique ✓' } : { kind: 'error', msg: `Non enregistré sur le serveur : ${r.error}` });
    setTimeout(() => setStatus({ kind: 'idle' }), 4000);
  };

  return (
    <div className="pb-24">
      <PageHeader title="Paramètres" subtitle="Tarifs, livraison et vie de la boutique — appliqués instantanément au site et au paiement" />

      <div className="grid xl:grid-cols-2 gap-5">
        <Section title="Boutique" icon="ri-store-3-line">
          <Row label="Boutique ouverte" hint="Fermée = commandes désactivées (vacances, rupture…)">
            <Toggle checked={draft.shopOpen} onChange={(v) => set('shopOpen', v)} />
          </Row>
          {!draft.shopOpen && (
            <Field label="Message affiché pendant la fermeture">
              <input className={inputCls} value={draft.closedMessage} onChange={(e) => set('closedMessage', e.target.value)} />
            </Field>
          )}
          <Row label="Bandeau d'annonce" hint="Affiché en haut du site (promo, délais…)">
            <Toggle checked={draft.announcement.enabled} onChange={(v) => set('announcement', { ...draft.announcement, enabled: v })} />
          </Row>
          {draft.announcement.enabled && (
            <Field label="Texte du bandeau">
              <input
                className={inputCls}
                placeholder="🌹 Saint-Valentin : commandez avant le 8 février !"
                value={draft.announcement.text}
                onChange={(e) => set('announcement', { ...draft.announcement, text: e.target.value })}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Seuil d'alerte stock">
              <input type="number" min={0} className={inputCls} value={draft.lowStockThreshold} onChange={(e) => set('lowStockThreshold', Number(e.target.value))} />
            </Field>
            <Field label="Quantité max par bouquet">
              <input type="number" min={1} className={inputCls} value={draft.maxQuantityPerItem} onChange={(e) => set('maxQuantityPerItem', Math.max(1, Number(e.target.value)))} />
            </Field>
          </div>
        </Section>

        <Section title="Délais & express" icon="ri-timer-flash-line">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Confection (jours)">
              <input type="number" min={0} className={inputCls} value={draft.leadDays} onChange={(e) => set('leadDays', Number(e.target.value))} />
            </Field>
            <Field label="Expédition (jours)">
              <input type="number" min={0} className={inputCls} value={draft.shippingDays} onChange={(e) => set('shippingDays', Number(e.target.value))} />
            </Field>
            <Field label="Confection express (jours)">
              <input type="number" min={0} className={inputCls} value={draft.expressLeadDays} onChange={(e) => set('expressLeadDays', Number(e.target.value))} />
            </Field>
          </div>
          <p className="text-xs text-black/45">
            Le client voit une livraison <strong>estimée</strong> (fenêtre de ± 2 jours), jamais une date garantie. Actuellement : environ{' '}
            {draft.leadDays + draft.shippingDays} jours ({draft.leadDays} de confection + {draft.shippingDays} d&apos;expédition).
          </p>
          <Row label="Option express" hint="Le client paie pour passer en priorité">
            <Toggle checked={draft.expressEnabled} onChange={(v) => set('expressEnabled', v)} />
          </Row>
          {draft.expressEnabled && (
            <Field label="Prix de l'option express (€)">
              <input type="number" min={0} step={0.5} className={inputCls} value={draft.expressFee} onChange={(e) => set('expressFee', Number(e.target.value))} />
            </Field>
          )}
        </Section>

        <Section title="Livraison" icon="ri-truck-line">
          {(Object.keys(draft.delivery) as DeliveryMethodId[]).map((id) => {
            const m = draft.delivery[id];
            return (
              <div key={id} className={`rounded-xl ring-1 p-4 space-y-3 ${m.enabled ? 'ring-black/10 bg-white' : 'ring-black/5 bg-stone-50 opacity-70'}`}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{m.label}</p>
                  <Toggle checked={m.enabled} onChange={(v) => setDelivery(id, { enabled: v })} label={`Activer ${m.label}`} />
                </div>
                {m.enabled && (
                  <div className="grid grid-cols-3 gap-2">
                    <Field label="Nom affiché">
                      <input className={inputCls} value={m.label} onChange={(e) => setDelivery(id, { label: e.target.value })} />
                    </Field>
                    <Field label="Délai">
                      <input className={inputCls} value={m.days} onChange={(e) => setDelivery(id, { days: e.target.value })} />
                    </Field>
                    <Field label="Prix (€)">
                      <input type="number" min={0} step={0.01} className={inputCls} value={m.price} onChange={(e) => setDelivery(id, { price: Number(e.target.value) })} />
                    </Field>
                  </div>
                )}
              </div>
            );
          })}
          <Field label="Livraison offerte dès (€)" hint="0 = désactivé">
            <input type="number" min={0} className={inputCls} value={draft.freeShippingThreshold} onChange={(e) => set('freeShippingThreshold', Number(e.target.value))} />
          </Field>
          <p className="text-xs text-black/45">
            💡 Astuce conversion : un seuil légèrement au-dessus de votre panier moyen pousse les clients à ajouter un extra.
          </p>
        </Section>

        <Section title="Prix des bouquets" icon="ri-flower-line">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {Object.keys(draft.sizePrices)
              .sort((a, b) => Number(a) - Number(b))
              .map((size) => (
                <Field key={size} label={`${size} rose${Number(size) > 1 ? 's' : ''}`}>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      className={`${inputCls} pr-6`}
                      value={draft.sizePrices[size]}
                      onChange={(e) => set('sizePrices', { ...draft.sizePrices, [size]: Number(e.target.value) })}
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-black/40">€</span>
                  </div>
                </Field>
              ))}
          </div>
        </Section>

        <Section title="Prix des extras" icon="ri-sparkling-line" className="xl:col-span-2">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {SUPPLEMENTS.map((s) => (
              <Field key={s.id} label={s.name}>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    className={`${inputCls} pr-6`}
                    value={draft.supplementPrices[s.id] ?? 0}
                    onChange={(e) => set('supplementPrices', { ...draft.supplementPrices, [s.id]: Number(e.target.value) })}
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-black/40">€</span>
                </div>
              </Field>
            ))}
          </div>
        </Section>
      </div>

      {/* Barre d'enregistrement */}
      <div className={`fixed bottom-0 left-0 lg:left-64 right-0 z-40 transition-transform ${dirty || status.kind !== 'idle' ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 pb-4">
          <div className="bg-plum-900 text-white rounded-2xl shadow-2xl px-5 py-3.5 flex items-center gap-3 flex-wrap">
            <span className="text-sm flex-1">
              {status.kind === 'ok' ? status.msg : status.kind === 'error' ? <span className="text-red-300">{status.msg}</span> : 'Modifications non enregistrées'}
            </span>
            <Btn variant="ghost" className="!text-white/70 hover:!bg-white/10" onClick={() => setDraft(settings)} disabled={!dirty}>
              Annuler
            </Btn>
            <Btn variant="ghost" className="!text-white/70 hover:!bg-white/10" onClick={() => setDraft(structuredClone(DEFAULT_SETTINGS))}>
              Valeurs par défaut
            </Btn>
            <Btn variant="brand" icon={status.kind === 'saving' ? 'ri-loader-4-line animate-spin' : 'ri-save-3-line'} onClick={onSave} disabled={!dirty || status.kind === 'saving'}>
              Enregistrer & publier
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon, children, className = '' }: { title: string; icon: string; children: ReactNode; className?: string }) {
  return (
    <Panel
      className={className}
      title={
        <span className="flex items-center gap-2">
          <i className={`${icon} text-brand-500`} /> {title}
        </span>
      }
      bodyClassName="p-5 space-y-4"
    >
      {children}
    </Panel>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-black/45">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
