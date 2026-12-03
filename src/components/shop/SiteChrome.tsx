import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart, useShopSettings } from '@/context/ShopContext';

export function AnnouncementBar() {
  const { settings } = useShopSettings();
  if (!settings.shopOpen) {
    return (
      <div className="bg-ink text-white text-center text-xs sm:text-sm py-2 px-4">
        <i className="ri-store-3-line mr-1.5" />
        {settings.closedMessage}
      </div>
    );
  }
  if (!settings.announcement.enabled || !settings.announcement.text) return null;
  return (
    <div className="bg-gradient-to-r from-brand-500 via-brand-400 to-brand-500 text-white text-center text-xs sm:text-sm py-2 px-4 font-medium">
      {settings.announcement.text}
    </div>
  );
}

export function CartButton({ className = '' }: { className?: string }) {
  const { count, open } = useCart();
  const [bump, setBump] = useState(false);
  useEffect(() => {
    if (count === 0) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [count]);
  return (
    <button
      onClick={open}
      className={`relative w-10 h-10 rounded-full flex items-center justify-center hover:bg-brand-50 transition-all cursor-pointer ${bump ? 'scale-110' : ''} ${className}`}
      aria-label={`Ouvrir le panier (${count} article${count > 1 ? 's' : ''})`}
    >
      <i className="ri-shopping-bag-3-line text-xl text-ink" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-400 text-white text-[10px] font-bold flex items-center justify-center">
          {count}
        </span>
      )}
    </button>
  );
}

const NAV = [
  { href: '/#galerie', label: 'Créations' },
  { href: '/#inspirations', label: 'Inspirations' },
  { href: '/#tarifs', label: 'Tarifs' },
  { href: '/#etapes', label: 'Comment ça marche' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/#contact', label: 'Contact' },
];

/** En-tête commun aux pages boutique (hors créateur qui a son propre en-tête). */
export function SiteHeader({ transparentOnTop = false }: { transparentOnTop?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const solid = !transparentOnTop || scrolled || menu;
  const isHome = pathname === '/';

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        solid ? 'bg-white/95 backdrop-blur-md shadow-[0_1px_0_rgba(212,148,156,0.15)]' : 'bg-white/70 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="text-2xl sm:text-3xl font-serif italic text-brand-400 whitespace-nowrap">
          Mira Flowers
        </Link>
        <nav className="hidden lg:flex items-center gap-7">
          {NAV.map((n) =>
            isHome ? (
              <a key={n.href} href={n.href.replace('/', '')} className="text-sm text-ink hover:text-brand-400 transition-colors whitespace-nowrap">
                {n.label}
              </a>
            ) : (
              <Link key={n.href} to={n.href} className="text-sm text-ink hover:text-brand-400 transition-colors whitespace-nowrap">
                {n.label}
              </Link>
            ),
          )}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/bouquet-sur-mesure"
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-400 text-white text-sm font-medium hover:bg-brand-500 transition-colors whitespace-nowrap"
          >
            <i className="ri-palette-line" /> Créer mon bouquet
          </Link>
          <CartButton />
          <button
            className="lg:hidden w-10 h-10 flex items-center justify-center cursor-pointer"
            onClick={() => setMenu((m) => !m)}
            aria-label="Menu"
          >
            <i className={`ri-${menu ? 'close' : 'menu'}-line text-2xl text-brand-400`} />
          </button>
        </div>
      </div>
      {menu && (
        <div className="lg:hidden border-t border-brand-100 bg-white px-6 py-4 space-y-1 animate-fadeUp">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={isHome ? n.href.replace('/', '') : n.href}
              onClick={() => setMenu(false)}
              className="block py-2 text-ink hover:text-brand-400"
            >
              {n.label}
            </a>
          ))}
          <Link
            to="/bouquet-sur-mesure"
            onClick={() => setMenu(false)}
            className="mt-2 flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-brand-400 text-white text-sm font-medium"
          >
            <i className="ri-palette-line" /> Créer mon bouquet
          </Link>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-brand-50 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-3xl shadow-lg shadow-brand-200/10 p-8 sm:p-12">
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-10 mb-8">
            <div>
              <div className="text-3xl font-serif italic text-brand-400 mb-4">Mira Flowers</div>
              <p className="text-ink text-sm mb-6">Créations florales éternelles faites avec amour pour vos moments précieux.</p>
              <a
                href="https://www.instagram.com/miira_flowers/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-brand-200 rounded-full inline-flex items-center justify-center hover:bg-brand-400 transition-colors"
                aria-label="Instagram"
              >
                <i className="ri-instagram-line text-white" />
              </a>
            </div>
            <div>
              <h4 className="text-brand-400 font-bold mb-4 uppercase text-xs tracking-wider">Boutique</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/bouquet-sur-mesure" className="text-ink hover:text-brand-400">Créer mon bouquet</Link></li>
                <li><Link to="/#inspirations" className="text-ink hover:text-brand-400">Inspirations</Link></li>
                <li><Link to="/#tarifs" className="text-ink hover:text-brand-400">Tarifs</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-brand-400 font-bold mb-4 uppercase text-xs tracking-wider">Aide</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/#faq" className="text-ink hover:text-brand-400">Questions fréquentes</Link></li>
                <li><Link to="/informations-legales#livraison" className="text-ink hover:text-brand-400">Livraison</Link></li>
                <li><Link to="/informations-legales#cgv" className="text-ink hover:text-brand-400">CGV</Link></li>
                <li><Link to="/informations-legales#mentions" className="text-ink hover:text-brand-400">Mentions légales</Link></li>
                <li><Link to="/informations-legales#confidentialite" className="text-ink hover:text-brand-400">Confidentialité</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-brand-400 font-bold mb-4 uppercase text-xs tracking-wider">Contact</h4>
              <ul className="space-y-3 text-sm">
                <li><Link to="/#contact" className="text-ink hover:text-brand-400">Nous écrire</Link></li>
                <li><a href="mailto:miiraflowers@gmail.com" className="text-ink hover:text-brand-400 break-all">miiraflowers@gmail.com</a></li>
                <li className="text-ink font-semibold">24h/24 — 7j/7</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-brand-200 pt-6 flex flex-col md:flex-row justify-between items-center gap-3 text-xs text-ink/70">
            <span>© {new Date().getFullYear()} Mira Flowers — Tous droits réservés</span>
            <span className="flex items-center gap-2 text-ink/40 text-base">
              <i className="ri-visa-line" /><i className="ri-mastercard-line" /><i className="ri-apple-fill" /><i className="ri-secure-payment-line" />
            </span>
            <a href="https://uzundigital.fr" target="_blank" rel="noopener noreferrer" className="hover:text-brand-400">
              Site propulsé par UzunDigital
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
