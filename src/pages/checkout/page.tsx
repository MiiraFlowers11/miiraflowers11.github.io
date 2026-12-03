import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useCart, useShopSettings } from '@/context/ShopContext';
import { supabase } from '@/lib/supabase';
import { estimateDelivery, type DeliveryMethodId } from '@/lib/shopConfig';
import {
  bouquetTitle,
  colorHex,
  computeQuote,
  formatPriceFixed,
  leafName,
  summarizeColors,
  supplementName,
  type PromoInfo,
} from '@/lib/pricing';
import MiniBouquet from '@/components/shop/MiniBouquet';
import SeoHead from '@/components/feature/SeoHead';
import { AnnouncementBar } from '@/components/shop/SiteChrome';
import { IS_PREVIEW } from '@/lib/preview';

const FORM_KEY = 'mira_checkout_form_v1';

interface FormState {
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  address: string;
  postalCode: string;
  city: string;
  relayPoint: string;
  instructions: string;
}

const EMPTY_FORM: FormState = {
  email: '',
  phone: '',
  firstName: '',
  lastName: '',
  address: '',
  postalCode: '',
  city: '',
  relayPoint: '',
  instructions: '',
};

function generateOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `MF-${ymd}-${rand}`;
}

export default function CheckoutPage() {
  const { items, subtotal } = useCart();
  const { settings } = useShopSettings();

  const [form, setForm] = useState<FormState>(() => {
    try {
      const saved = localStorage.getItem(FORM_KEY);
      if (saved) return { ...EMPTY_FORM, ...JSON.parse(saved), instructions: '' };
    } catch {
      /* ignore */
    }
    return EMPTY_FORM;
  });
  const enabledMethods = (Object.keys(settings.delivery) as DeliveryMethodId[]).filter((k) => settings.delivery[k].enabled);
  const [method, setMethod] = useState<DeliveryMethodId>(enabledMethods[0] ?? 'colissimo');
  const [express, setExpress] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<PromoInfo | null>(null);
  const [promoState, setPromoState] = useState<{ loading: boolean; error: string | null }>({ loading: false, error: null });
  const [acceptCgv, setAcceptCgv] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!enabledMethods.includes(method) && enabledMethods[0]) setMethod(enabledMethods[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.delivery]);

  // Mémorise les coordonnées (confort client)
  useEffect(() => {
    const { email, phone, firstName, lastName, address, postalCode, city } = form;
    try {
      localStorage.setItem(FORM_KEY, JSON.stringify({ email, phone, firstName, lastName, address, postalCode, city }));
    } catch {
      /* ignore */
    }
  }, [form]);

  const estimate = useMemo(() => estimateDelivery(settings, method, express), [settings, method, express]);

  const quote = useMemo(() => computeQuote(items, settings, method, express, promo), [items, settings, method, express, promo]);
  const methodCfg = settings.delivery[method];
  const needsAddress = methodCfg?.requiresAddress ?? true;

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const missing: string[] = [];
  if (!/^\S+@\S+\.\S+$/.test(form.email)) missing.push('email');
  if (form.phone.replace(/\D/g, '').length < 9) missing.push('phone');
  if (!form.firstName.trim()) missing.push('firstName');
  if (!form.lastName.trim()) missing.push('lastName');
  if (needsAddress) {
    if (!form.address.trim()) missing.push('address');
    if (!/^\d{5}$/.test(form.postalCode.trim())) missing.push('postalCode');
    if (!form.city.trim()) missing.push('city');
  }
  const invalid = (k: string) => touched && missing.includes(k);

  const applyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setPromoState({ loading: true, error: null });
    try {
      const { data, error: fnError } = await supabase.functions.invoke('create-stripe-checkout', {
        body: { action: 'validate-promo', promoCode: code, subtotal },
      });
      if (fnError) throw fnError;
      if (data?.promo) {
        setPromo(data.promo as PromoInfo);
        setPromoState({ loading: false, error: null });
      } else {
        setPromo(null);
        setPromoState({ loading: false, error: data?.error ?? 'Code invalide ou expiré' });
      }
    } catch {
      setPromo(null);
      setPromoState({ loading: false, error: 'Impossible de vérifier le code pour le moment' });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (missing.length > 0) {
      setError('Merci de compléter les champs en rouge.');
      document.querySelector('[data-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!acceptCgv) {
      setError('Merci d’accepter les conditions générales de vente.');
      return;
    }
    if (IS_PREVIEW) {
      setError('Aperçu : le paiement est désactivé ici. Sur le vrai site, le client est redirigé vers le paiement sécurisé Stripe.');
      return;
    }
    setSubmitting(true);
    const orderNumber = generateOrderNumber();
    const origin = window.location.origin + (__BASE_PATH__ === '/' ? '' : __BASE_PATH__.replace(/\/$/, ''));
    try {
      const { data, error: fnError } = await supabase.functions.invoke('create-stripe-checkout', {
        body: {
          orderNumber,
          cartItems: items.map((it) => ({
            bouquetSize: it.bouquetSize,
            flowerColors: it.flowerColors,
            selectedLeaf: it.selectedLeaf,
            selectedSupplements: it.selectedSupplements,
            selectedLetter: it.selectedLetter,
            supplementPlacements: it.supplementPlacements,
            ribbonText: it.ribbonText,
            ribbonColor: it.ribbonColor,
            ribbonBowColor: it.ribbonBowColor,
            ledColor: it.ledColor,
            colleretteColor: it.colleretteColor ?? '#FFFFFF',
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            giftMessage: it.giftMessage ?? '',
          })),
          deliveryInfo: {
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            address: needsAddress ? form.address.trim() : 'Remise en main propre',
            postalCode: needsAddress ? form.postalCode.trim() : '',
            city: needsAddress ? form.city.trim() : '',
            relayPoint: method === 'mondial-relay' ? form.relayPoint.trim() : '',
            instructions: form.instructions.trim(),
            // Livraison approximative (aucune date garantie)
            deliveryDate: `Estimée ${estimate.label}`,
            deliveryDateISO: estimate.targetISO,
            deliveryTime: estimate.short,
          },
          deliveryMethod: method,
          expressDelivery: express,
          promoCode: promo?.code ?? null,
          successUrl: `${origin}/commande/confirmation`,
          cancelUrl: `${origin}/commande?annule=1`,
        },
      });
      if (fnError) throw fnError;
      if (data?.url) {
        try {
          sessionStorage.setItem('mira_last_order', orderNumber);
        } catch {
          /* ignore */
        }
        window.location.href = data.url;
        return;
      }
      throw new Error(data?.error ?? 'Réponse de paiement invalide');
    } catch (err: any) {
      setError(
        `Le paiement n’a pas pu démarrer (${err?.message ?? 'erreur réseau'}). Réessayez ou contactez-nous sur Instagram.`,
      );
      setSubmitting(false);
    }
  };

  const cancelled = new URLSearchParams(window.location.search).get('annule') === '1';

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-cream flex flex-col">
        <SeoHead title="Commande | Mira Flowers" noIndex />
        <CheckoutHeader />
        <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
          <i className="ri-shopping-bag-3-line text-5xl text-brand-300 mb-4" />
          <h1 className="font-serif text-3xl text-ink mb-2">Votre panier est vide</h1>
          <p className="text-ink/60 mb-8">Créez votre bouquet sur-mesure avant de passer commande.</p>
          <Link to="/bouquet-sur-mesure" className="px-8 py-3.5 rounded-full bg-brand-400 text-white font-medium hover:bg-brand-500">
            Créer mon bouquet
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <SeoHead title="Finaliser ma commande | Mira Flowers" noIndex />
      <AnnouncementBar />
      <CheckoutHeader />

      <form onSubmit={handleSubmit} noValidate className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-[1fr_400px] gap-8">
        <div className="space-y-6 min-w-0">
          {cancelled && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800 flex gap-2">
              <i className="ri-information-line text-lg" />
              Paiement annulé — votre panier est intact, vous pouvez réessayer quand vous voulez.
            </div>
          )}
          {!settings.shopOpen && (
            <div className="p-4 rounded-2xl bg-ink text-white text-sm">{settings.closedMessage}</div>
          )}

          <Card step={1} title="Vos coordonnées" icon="ri-user-heart-line">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Prénom" invalid={invalid('firstName')}>
                <input className={inputCls(invalid('firstName'))} value={form.firstName} onChange={(e) => set('firstName', e.target.value)} autoComplete="given-name" />
              </Field>
              <Field label="Nom" invalid={invalid('lastName')}>
                <input className={inputCls(invalid('lastName'))} value={form.lastName} onChange={(e) => set('lastName', e.target.value)} autoComplete="family-name" />
              </Field>
              <Field label="Email" invalid={invalid('email')} hint="Pour la confirmation de commande">
                <input type="email" className={inputCls(invalid('email'))} value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
              </Field>
              <Field label="Téléphone" invalid={invalid('phone')} hint="Pour le suivi de livraison">
                <input type="tel" className={inputCls(invalid('phone'))} value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" />
              </Field>
            </div>
          </Card>

          <Card step={2} title="Mode de livraison" icon="ri-truck-line">
            <div className="grid gap-3">
              {enabledMethods.map((id) => {
                const m = settings.delivery[id];
                const active = method === id;
                const free = quote.freeShippingApplied && active;
                return (
                  <label
                    key={id}
                    className={`flex items-center gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                      active ? 'border-brand-400 bg-brand-50' : 'border-brand-100 hover:border-brand-200 bg-white'
                    }`}
                  >
                    <input type="radio" name="method" className="sr-only" checked={active} onChange={() => setMethod(id)} />
                    <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${active ? 'border-brand-400' : 'border-brand-200'}`}>
                      {active && <span className="w-2.5 h-2.5 rounded-full bg-brand-400" />}
                    </span>
                    <i className={`text-2xl text-brand-400 ${id === 'handover' ? 'ri-hand-heart-line' : id === 'mondial-relay' ? 'ri-store-2-line' : 'ri-home-heart-line'}`} />
                    <span className="flex-1 min-w-0">
                      <span className="block font-medium text-ink text-sm">{m.label}</span>
                      <span className="block text-xs text-ink/50">{m.description} · {m.days}</span>
                    </span>
                    <span className="font-semibold text-sm text-ink whitespace-nowrap">
                      {m.price === 0 || free ? <span className="text-emerald-600">Offert</span> : formatPriceFixed(m.price)}
                    </span>
                  </label>
                );
              })}
            </div>

            {method === 'handover' && (
              <div className="mt-5 flex items-start gap-3 p-4 rounded-2xl bg-brand-50 border border-brand-200">
                <i className="ri-instagram-line text-2xl text-brand-400 shrink-0" />
                <p className="text-sm text-ink/80 leading-relaxed">
                  Pour une remise en main propre, venez nous écrire en DM sur Instagram{' '}
                  <a
                    href="https://www.instagram.com/miira_flowers/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-brand-500 underline"
                  >
                    @miira_flowers
                  </a>{' '}
                  pour qu'on puisse discuter ensemble de la date.
                </p>
              </div>
            )}

            {needsAddress && (
              <div className="grid sm:grid-cols-6 gap-4 mt-5">
                <div className="sm:col-span-6">
                  <Field label="Adresse" invalid={invalid('address')}>
                    <input className={inputCls(invalid('address'))} value={form.address} onChange={(e) => set('address', e.target.value)} autoComplete="street-address" />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Code postal" invalid={invalid('postalCode')}>
                    <input inputMode="numeric" maxLength={5} className={inputCls(invalid('postalCode'))} value={form.postalCode} onChange={(e) => set('postalCode', e.target.value.replace(/\D/g, ''))} autoComplete="postal-code" />
                  </Field>
                </div>
                <div className="sm:col-span-4">
                  <Field label="Ville" invalid={invalid('city')}>
                    <input className={inputCls(invalid('city'))} value={form.city} onChange={(e) => set('city', e.target.value)} autoComplete="address-level2" />
                  </Field>
                </div>
                {method === 'mondial-relay' && (
                  <div className="sm:col-span-6">
                    <Field label="Point relais souhaité (facultatif)" hint="Nom ou adresse du point relais — sinon nous choisissons le plus proche de chez vous">
                      <input className={inputCls(false)} value={form.relayPoint} onChange={(e) => set('relayPoint', e.target.value)} />
                    </Field>
                  </div>
                )}
              </div>
            )}
            <div className="mt-4">
              <Field
                label="Instructions de livraison (facultatif)"
                hint={method === 'handover' ? 'Vos disponibilités pour la remise' : 'Digicode, étage, disponibilités…'}
              >
                <textarea
                  rows={2}
                  maxLength={300}
                  className={`${inputCls(false)} resize-none`}
                  value={form.instructions}
                  onChange={(e) => set('instructions', e.target.value)}
                />
              </Field>
            </div>
          </Card>

          <Card step={3} title="Délai de livraison" icon="ri-calendar-heart-line">
            {/* Frise : confection → expédition → réception (dates approximatives) */}
            <div className="rounded-2xl bg-brand-50/70 ring-1 ring-brand-100 p-4 sm:p-5">
              <ol className="grid grid-cols-3 gap-2 text-center">
                {[
                  { icon: 'ri-scissors-cut-line', t: 'Confection', d: `~${estimate.productionDays} jours` },
                  { icon: method === 'handover' ? 'ri-hand-heart-line' : 'ri-truck-line', t: method === 'handover' ? 'Remise' : 'Expédition', d: method === 'handover' ? 'sur rendez-vous' : `~${estimate.shippingDays} jours` },
                  { icon: 'ri-gift-2-line', t: 'Chez vous', d: estimate.short },
                ].map((s, i) => (
                  <li key={s.t} className="relative flex flex-col items-center">
                    {i < 2 && <span className="absolute top-5 left-[calc(50%+22px)] right-[calc(-50%+22px)] h-px bg-brand-200" aria-hidden="true" />}
                    <span className="w-10 h-10 rounded-full bg-white ring-1 ring-brand-200 flex items-center justify-center text-brand-500">
                      <i className={s.icon} />
                    </span>
                    <span className="mt-2 text-xs font-semibold text-ink">{s.t}</span>
                    <span className="text-[11px] text-ink/55">{s.d}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-center text-ink">
                {method === 'handover' ? 'Bouquet prêt' : 'Livraison estimée'} <strong className="text-brand-600">{estimate.label}</strong>
              </p>
              <p className="mt-1 text-[11px] text-center text-ink/50">
                Date indicative, sans jour garanti.
                {method === 'handover' && ' Écrivez-nous en DM Instagram (@miira_flowers) pour fixer la date ensemble.'}
              </p>
            </div>
            <div className="mt-3 flex gap-3 rounded-2xl bg-white ring-1 ring-brand-100 p-4">
              <i className="ri-hand-heart-line text-xl text-brand-400 shrink-0" />
              <p className="text-xs text-ink/70 leading-relaxed">
                <strong className="text-ink">Tout est fait main, rose par rose.</strong> Merci d&apos;être indulgent : selon les périodes,
                la confection peut prendre quelques jours de plus. Nous faisons toujours au plus vite, sans jamais sacrifier la qualité de votre bouquet.
              </p>
            </div>
            {settings.expressEnabled && (
              <label className={`mt-4 flex items-start gap-3 p-4 rounded-2xl border-2 cursor-pointer transition-all ${express ? 'border-amber-400 bg-amber-50' : 'border-brand-100 bg-white hover:border-amber-200'}`}>
                <input type="checkbox" checked={express} onChange={(e) => setExpress(e.target.checked)} className="mt-1 accent-amber-500 w-4 h-4" />
                <span className="flex-1">
                  <span className="font-medium text-sm text-ink flex items-center gap-1.5">
                    <i className="ri-flashlight-fill text-amber-500" /> Confection express
                  </span>
                  <span className="block text-xs text-ink/60">Votre bouquet passe en priorité : confection en ~{settings.expressLeadDays} jours au lieu de ~{settings.leadDays}.</span>
                </span>
                <span className="font-semibold text-sm">+{formatPriceFixed(settings.expressFee)}</span>
              </label>
            )}
          </Card>

        </div>

        {/* ---------- Récapitulatif ---------- */}
        <aside className="lg:sticky lg:top-6 self-start space-y-4">
          <div className="bg-white rounded-3xl border border-brand-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-brand-100 flex items-center justify-between">
              <h2 className="font-serif text-lg text-ink">Récapitulatif</h2>
              <Link to="/bouquet-sur-mesure" className="text-xs text-brand-500 hover:underline">+ Ajouter un bouquet</Link>
            </div>
            <div className="max-h-[320px] overflow-y-auto divide-y divide-brand-100">
              {items.map((it) => (
                <div key={it.id} className="flex gap-3 p-4">
                  <div className="relative w-16 h-16 shrink-0 rounded-xl bg-brand-50 flex items-center justify-center">
                    <MiniBouquet config={it} size={60} />
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-ink text-white text-[10px] font-bold flex items-center justify-center">
                      {it.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{bouquetTitle(it.bouquetSize)}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      {summarizeColors(it.flowerColors).map((c) => (
                        <span key={c.id} className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ background: colorHex(c.id) }} />
                      ))}
                      <span className="text-[10px] text-ink/50">{leafName(it.selectedLeaf)}</span>
                    </div>
                    {it.selectedSupplements.length > 0 && (
                      <p className="text-[10px] text-ink/50 line-clamp-1">+ {it.selectedSupplements.map(supplementName).join(', ')}</p>
                    )}
                  </div>
                  <span className="text-sm font-semibold text-ink whitespace-nowrap">{formatPriceFixed(it.unitPrice * it.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="p-5 border-t border-brand-100">
              {promo ? (
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm">
                  <span className="text-emerald-700 font-medium flex items-center gap-1.5">
                    <i className="ri-coupon-3-line" /> {promo.code} ({promo.type === 'percent' ? `-${promo.value}%` : `-${formatPriceFixed(promo.value)}`})
                  </span>
                  <button type="button" onClick={() => setPromo(null)} className="text-emerald-700/60 hover:text-red-500 cursor-pointer" aria-label="Retirer le code">
                    <i className="ri-close-line" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        applyPromo();
                      }
                    }}
                    placeholder="Code promo"
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-brand-200 text-sm focus:outline-none focus:border-brand-400 uppercase"
                  />
                  <button
                    type="button"
                    onClick={applyPromo}
                    disabled={promoState.loading || !promoInput.trim()}
                    className="px-4 rounded-xl bg-brand-50 text-brand-500 text-sm font-medium hover:bg-brand-100 disabled:opacity-50 cursor-pointer"
                  >
                    {promoState.loading ? <i className="ri-loader-4-line animate-spin" /> : 'Appliquer'}
                  </button>
                </div>
              )}
              {promoState.error && <p className="text-xs text-red-500 mt-2">{promoState.error}</p>}
            </div>

            <div className="px-5 pb-5 space-y-2 text-sm">
              <Row label="Sous-total" value={formatPriceFixed(quote.subtotal)} />
              {quote.discountAmount > 0 && <Row label="Réduction" value={`-${formatPriceFixed(quote.discountAmount)}`} accent="text-emerald-600" />}
              <Row label={`Livraison · ${methodCfg?.label ?? ''}`} value={quote.deliveryFees === 0 ? 'Offerte' : formatPriceFixed(quote.deliveryFees)} />
              {quote.expressFee > 0 && <Row label="Confection express" value={formatPriceFixed(quote.expressFee)} />}
              <div className="flex items-end justify-between pt-3 mt-1 border-t border-brand-100">
                <span className="font-serif text-ink">Total TTC</span>
                <span className="font-serif text-3xl text-ink">{formatPriceFixed(quote.total)}</span>
              </div>
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-ink/70 cursor-pointer px-1">
            <input type="checkbox" checked={acceptCgv} onChange={(e) => setAcceptCgv(e.target.checked)} className="mt-0.5 accent-brand-400 w-4 h-4" />
            <span>
              J&apos;accepte les{' '}
              <Link to="/informations-legales#cgv" target="_blank" className="underline hover:text-brand-500">conditions générales de vente</Link>. Produit personnalisé : pas de droit de rétractation (art. L221-28 du Code de la consommation).
            </span>
          </label>

          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

          <button
            type="submit"
            disabled={submitting || !settings.shopOpen}
            className="w-full py-4 rounded-full bg-ink text-white font-medium text-base hover:bg-black transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 shadow-lg"
          >
            {submitting ? (
              <>
                <i className="ri-loader-4-line animate-spin" /> Redirection vers le paiement…
              </>
            ) : (
              <>
                <i className="ri-lock-2-line" /> Payer {formatPriceFixed(quote.total)}
              </>
            )}
          </button>
          <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-ink/50">
            <div className="p-2 rounded-xl bg-white border border-brand-100"><i className="ri-shield-check-line text-lg text-brand-400 block" />Paiement sécurisé</div>
            <div className="p-2 rounded-xl bg-white border border-brand-100"><i className="ri-hand-heart-line text-lg text-brand-400 block" />Fait main en France</div>
            <div className="p-2 rounded-xl bg-white border border-brand-100"><i className="ri-infinity-line text-lg text-brand-400 block" />Fleurs éternelles</div>
          </div>
        </aside>
      </form>
    </div>
  );
}

function CheckoutHeader() {
  return (
    <header className="bg-white border-b border-brand-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/bouquet-sur-mesure" className="text-sm text-ink/60 hover:text-brand-500 flex items-center gap-1">
          <i className="ri-arrow-left-line" /> <span className="hidden sm:inline">Retour</span>
        </Link>
        <Link to="/" className="font-serif italic text-2xl text-brand-400">Mira Flowers</Link>
        <span className="text-xs text-ink/50 flex items-center gap-1"><i className="ri-lock-line" /> Sécurisé</span>
      </div>
    </header>
  );
}

function Card({ step, title, icon, optional, children }: { step: number; title: string; icon: string; optional?: boolean; children: ReactNode }) {
  return (
    <section className="bg-white rounded-3xl border border-brand-100 shadow-sm p-5 sm:p-6 animate-fadeUp">
      <h2 className="flex items-center gap-3 mb-5">
        <span className="w-8 h-8 rounded-full bg-brand-400 text-white text-sm font-bold flex items-center justify-center">{step}</span>
        <span className="font-serif text-xl text-ink">{title}</span>
        <i className={`${icon} text-brand-300 text-lg`} />
        {optional && <span className="ml-auto text-[11px] text-ink/40">Facultatif</span>}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, hint, invalid, children }: { label: string; hint?: string; invalid?: boolean; children: ReactNode }) {
  return (
    <label className="block" data-invalid={invalid ? 'true' : undefined}>
      <span className="flex items-center justify-between mb-1.5">
        <span className={`text-xs font-medium ${invalid ? 'text-red-600' : 'text-ink/70'}`}>{label}</span>
        {hint && <span className="text-[10px] text-ink/40">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function inputCls(invalid: boolean) {
  return `w-full px-4 py-3 rounded-xl border bg-white text-sm text-ink focus:outline-none focus:ring-2 transition-all ${
    invalid ? 'border-red-300 focus:ring-red-200' : 'border-brand-200 focus:border-brand-400 focus:ring-brand-100'
  }`;
}

function Row({ label, value, accent = 'text-ink' }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ink/60 truncate">{label}</span>
      <span className={`font-medium whitespace-nowrap ${accent}`}>{value}</span>
    </div>
  );
}
