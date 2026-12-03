import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/context/ShopContext';
import { bouquetTitle, formatPriceFixed } from '@/lib/pricing';
import MiniBouquet from '@/components/shop/MiniBouquet';
import SeoHead from '@/components/feature/SeoHead';
import { SiteFooter, SiteHeader } from '@/components/shop/SiteChrome';

type State =
  | { kind: 'loading' }
  | { kind: 'paid'; order: any }
  | { kind: 'pending' }
  | { kind: 'error'; message: string };

export default function CheckoutSuccessPage() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const { clear } = useCart();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    if (!sessionId) {
      setState({ kind: 'error', message: 'Lien de confirmation incomplet.' });
      return;
    }
    let attempts = 0;
    const check = async () => {
      attempts++;
      try {
        const { data, error } = await supabase.functions.invoke('get-stripe-session', { body: { sessionId } });
        if (error) throw error;
        if (data?.status === 'paid') {
          clear();
          setState({ kind: 'paid', order: data.orderData });
          return;
        }
        if (attempts < 5) setTimeout(check, 2000);
        else setState({ kind: 'pending' });
      } catch (e: any) {
        if (attempts < 3) setTimeout(check, 2000);
        else setState({ kind: 'error', message: e?.message ?? 'Erreur réseau' });
      }
    };
    check();
  }, [sessionId, clear]);

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <SeoHead title="Merci pour votre commande | Mira Flowers" noIndex />
      <SiteHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12">
        {state.kind === 'loading' && (
          <div className="text-center py-24">
            <div className="w-12 h-12 mx-auto rounded-full border-2 border-brand-200 border-t-brand-400 animate-spin mb-4" />
            <p className="text-ink/60">Confirmation de votre paiement…</p>
          </div>
        )}

        {state.kind === 'paid' && <PaidView order={state.order} />}

        {state.kind === 'pending' && (
          <div className="bg-white rounded-3xl p-10 text-center border border-brand-100">
            <i className="ri-time-line text-5xl text-amber-400" />
            <h1 className="font-serif text-3xl mt-4 mb-2">Paiement en cours de validation</h1>
            <p className="text-ink/60">
              Votre banque met un peu de temps à confirmer. Vous recevrez un email dès que c&apos;est fait. Aucune action n&apos;est nécessaire.
            </p>
          </div>
        )}

        {state.kind === 'error' && (
          <div className="bg-white rounded-3xl p-10 text-center border border-brand-100">
            <i className="ri-error-warning-line text-5xl text-red-400" />
            <h1 className="font-serif text-3xl mt-4 mb-2">Nous n&apos;avons pas pu vérifier le paiement</h1>
            <p className="text-ink/60 mb-6">
              Si vous avez été débité, pas d&apos;inquiétude : votre commande est enregistrée. Écrivez-nous à{' '}
              <a className="text-brand-500 underline" href="mailto:miiraflowers@gmail.com">miiraflowers@gmail.com</a>.
            </p>
            <p className="text-xs text-ink/40">{state.message}</p>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function PaidView({ order }: { order: any }) {
  const di = order?.deliveryInfo ?? {};
  const items: any[] = order?.cartItems ?? [];
  return (
    <div className="animate-fadeUp">
      <div className="text-center mb-10">
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-brand-200 to-brand-400 flex items-center justify-center shadow-lg mb-5">
          <i className="ri-check-line text-4xl text-white" />
        </div>
        <h1 className="font-serif text-4xl text-ink mb-2">
          Merci {di.firstName} <span className="italic text-brand-400">!</span>
        </h1>
        <p className="text-ink/60">Votre commande est confirmée. Un email récapitulatif vient de vous être envoyé.</p>
        <div className="inline-block mt-5 px-5 py-2.5 rounded-full border-2 border-dashed border-brand-200 bg-white font-mono font-bold text-brand-500">
          #{order?.orderNumber}
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-brand-100 overflow-hidden">
        <div className="divide-y divide-brand-100">
          {items.map((it, i) => (
            <div key={i} className="flex items-center gap-4 p-5">
              <div className="w-20 h-20 rounded-2xl bg-brand-50 flex items-center justify-center shrink-0">
                <MiniBouquet config={it} size={76} />
              </div>
              <div className="flex-1">
                <p className="font-medium text-ink">{bouquetTitle(it.bouquetSize)}</p>
                <p className="text-xs text-ink/50">Quantité : {it.quantity}</p>
              </div>
              <span className="font-semibold">{formatPriceFixed((it.unitPrice ?? 0) * (it.quantity ?? 1))}</span>
            </div>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-4 p-5 bg-brand-50/50 border-t border-brand-100">
          <div className="text-sm">
            <p className="text-xs uppercase tracking-wider text-ink/40 mb-1">Livraison estimée</p>
            <p className="font-medium text-ink">{String(di.deliveryDate ?? "").replace(/^Estimée /, "")}</p>
            <p className="text-ink/60">{di.deliveryTime ? `Délai ${di.deliveryTime}` : ""}</p>
          </div>
          <div className="text-sm sm:text-right">
            <p className="text-xs uppercase tracking-wider text-ink/40 mb-1">Total payé</p>
            <p className="font-serif text-3xl text-ink">{formatPriceFixed(order?.total ?? 0)}</p>
          </div>
        </div>
      </div>

      <div className="mt-10 grid sm:grid-cols-3 gap-4 text-center">
        {[
          ['ri-mail-check-line', 'Confirmation', 'Email envoyé'],
          ['ri-scissors-cut-line', 'Confection', 'À la main, avec amour'],
          ['ri-truck-line', 'Livraison', 'Environ 2 semaines'],
        ].map(([icon, t, s]) => (
          <div key={t} className="p-5 bg-white rounded-2xl border border-brand-100">
            <i className={`${icon} text-2xl text-brand-400`} />
            <p className="font-medium text-ink mt-2 text-sm">{t}</p>
            <p className="text-xs text-ink/50">{s}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 text-center bg-gradient-to-br from-brand-400 to-brand-500 rounded-3xl p-8 text-white">
        <p className="font-serif text-2xl mb-2">Partagez votre création 💐</p>
        <p className="text-white/85 text-sm mb-5">Identifiez-nous sur Instagram quand vous recevez votre bouquet !</p>
        <a
          href="https://www.instagram.com/miira_flowers/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-brand-500 font-medium"
        >
          <i className="ri-instagram-line" /> @miira_flowers
        </a>
      </div>

      <div className="text-center mt-8">
        <Link to="/" className="text-sm text-ink/60 hover:text-brand-500">Retour à l&apos;accueil</Link>
      </div>
    </div>
  );
}
