import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart, useShopSettings } from '@/context/ShopContext';
import MiniBouquet from './MiniBouquet';
import { estimateDelivery } from '@/lib/shopConfig';
import { bouquetTitle, colorHex, formatPrice, summarizeColors, supplementName, leafName, encodeConfig } from '@/lib/pricing';

export default function CartDrawer() {
  const { items, isOpen, close, update, remove, subtotal, count } = useCart();
  const { settings } = useShopSettings();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, close]);

  const threshold = settings.freeShippingThreshold;
  const remainingForFree = threshold > 0 ? Math.max(0, threshold - subtotal) : 0;

  return (
    <div className={`fixed inset-0 z-[1000] ${isOpen ? '' : 'pointer-events-none'}`} aria-hidden={!isOpen}>
      <div
        className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={close}
      />
      <aside
        role="dialog"
        aria-label="Panier"
        className={`absolute right-0 top-0 h-full w-full max-w-[420px] bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-100">
          <div>
            <h2 className="font-serif text-xl text-ink">Votre panier</h2>
            <p className="text-xs text-ink/50">{count} article{count > 1 ? 's' : ''}</p>
          </div>
          <button onClick={close} className="w-9 h-9 rounded-full hover:bg-brand-50 flex items-center justify-center cursor-pointer" aria-label="Fermer">
            <i className="ri-close-line text-xl text-ink/70" />
          </button>
        </div>

        {threshold > 0 && items.length > 0 && (
          <div className="px-5 py-3 bg-brand-50 border-b border-brand-100">
            {remainingForFree > 0 ? (
              <p className="text-xs text-ink/70">
                Plus que <strong className="text-brand-500">{formatPrice(remainingForFree)}</strong> pour la livraison offerte 🚚
              </p>
            ) : (
              <p className="text-xs text-emerald-700 font-medium">🎉 Livraison offerte sur votre commande !</p>
            )}
            <div className="mt-2 h-1.5 bg-white rounded-full overflow-hidden">
              <div className="h-full bg-brand-400 transition-all" style={{ width: `${Math.min(100, (subtotal / threshold) * 100)}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6">
              <div className="w-20 h-20 rounded-full bg-brand-50 flex items-center justify-center mb-4">
                <i className="ri-shopping-bag-3-line text-3xl text-brand-400" />
              </div>
              <p className="font-serif text-lg text-ink mb-1">Votre panier est vide</p>
              <p className="text-sm text-ink/50 mb-6">Composez un bouquet unique en quelques clics.</p>
              <Link
                to="/bouquet-sur-mesure"
                onClick={close}
                className="px-6 py-3 rounded-full bg-brand-400 text-white text-sm font-medium hover:bg-brand-500 transition-colors"
              >
                Créer mon bouquet
              </Link>
            </div>
          ) : (
            items.map((it) => (
              <div key={it.id} className="flex gap-3 p-3 rounded-2xl border border-brand-100 bg-cream/60">
                <div className="w-20 h-20 shrink-0 rounded-xl bg-gradient-to-br from-brand-50 to-white flex items-center justify-center">
                  <MiniBouquet config={it} size={76} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-sm text-ink leading-tight">{bouquetTitle(it.bouquetSize)}</p>
                    <button
                      onClick={() => remove(it.id)}
                      className="text-ink/30 hover:text-red-500 cursor-pointer shrink-0"
                      aria-label="Retirer du panier"
                    >
                      <i className="ri-delete-bin-6-line" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1 mt-1 flex-wrap">
                    {summarizeColors(it.flowerColors).map((c) => (
                      <span key={c.id} className="inline-flex items-center gap-1 text-[10px] text-ink/60">
                        <span className="w-2.5 h-2.5 rounded-full border border-black/10" style={{ background: colorHex(c.id) }} />×{c.count}
                      </span>
                    ))}
                    <span className="text-[10px] text-ink/40">· {leafName(it.selectedLeaf)}</span>
                  </div>
                  {it.selectedSupplements.length > 0 && (
                    <p className="text-[10px] text-ink/50 mt-0.5 line-clamp-2">
                      + {it.selectedSupplements.map(supplementName).join(', ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center border border-brand-200 rounded-full">
                      <button
                        onClick={() => (it.quantity > 1 ? update(it.id, { quantity: it.quantity - 1 }) : remove(it.id))}
                        className="w-7 h-7 flex items-center justify-center text-ink/60 hover:text-brand-500 cursor-pointer"
                        aria-label="Diminuer"
                      >
                        <i className="ri-subtract-line text-xs" />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold">{it.quantity}</span>
                      <button
                        onClick={() => update(it.id, { quantity: Math.min(settings.maxQuantityPerItem, it.quantity + 1) })}
                        className="w-7 h-7 flex items-center justify-center text-ink/60 hover:text-brand-500 cursor-pointer"
                        aria-label="Augmenter"
                      >
                        <i className="ri-add-line text-xs" />
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        close();
                        navigate(`/bouquet-sur-mesure?design=${encodeConfig(it)}&edit=${it.id}`);
                      }}
                      className="text-[11px] text-brand-500 hover:underline cursor-pointer"
                    >
                      Modifier
                    </button>
                    <span className="font-semibold text-sm text-brand-500">{formatPrice(it.unitPrice * it.quantity)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-brand-100 p-5 space-y-3 bg-white">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink/70">Sous-total</span>
              <span className="font-serif text-2xl text-ink">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-[11px] text-ink/50 flex items-center gap-1.5">
              <i className="ri-truck-line text-brand-400" /> Livraison estimée {estimateDelivery(settings, 'colissimo', false).label} (environ 2 semaines, fait main : merci de votre indulgence)
            </p>
            <p className="text-[11px] text-ink/40">Frais de livraison et codes promo calculés à l&apos;étape suivante.</p>
            <button
              onClick={() => {
                close();
                navigate('/commande');
              }}
              disabled={!settings.shopOpen}
              className="w-full py-3.5 rounded-full bg-ink text-white font-medium hover:bg-black transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <i className="ri-lock-line" /> Passer commande
            </button>
            <button onClick={close} className="w-full text-xs text-ink/50 hover:text-brand-500 cursor-pointer">
              Continuer mes achats
            </button>
            <div className="flex items-center justify-center gap-3 pt-1 text-ink/30 text-lg">
              <i className="ri-visa-line" />
              <i className="ri-mastercard-line" />
              <i className="ri-apple-fill" />
              <i className="ri-google-fill" />
              <span className="text-[10px] text-ink/40">Paiement sécurisé Stripe</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
