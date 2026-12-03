import { BrowserRouter, HashRouter, useLocation } from "react-router-dom";
import { Suspense, lazy, useEffect, type ReactNode } from "react";
import { AppRoutes } from "./router";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18n";
import { CartProvider, ShopSettingsProvider } from "./context/ShopContext";
import { IS_PREVIEW } from "./lib/preview";
const CartDrawer = lazy(() => import("./components/shop/CartDrawer"));

function scrollToId(id: string) {
  let tries = 0;
  const tryScroll = () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else if (tries++ < 20) setTimeout(tryScroll, 50);
  };
  tryScroll();
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      // Laisse le temps à la page (lazy) de s'afficher avant de scroller vers l'ancre
      scrollToId(hash.slice(1));
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  // Liens d'ancre simples (#galerie…) : défilement doux sans changer de route
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      const href = a?.getAttribute("href");
      if (!href || !href.startsWith("#") || href.startsWith("#/") || href.length < 2) return;
      e.preventDefault();
      scrollToId(href.slice(1));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-brand-200 border-t-brand-400 animate-spin" />
        <span className="font-serif italic text-brand-400">Mira Flowers</span>
      </div>
    </div>
  );
}

function Router({ children }: { children: ReactNode }) {
  return IS_PREVIEW ? <HashRouter>{children}</HashRouter> : <BrowserRouter basename={__BASE_PATH__}>{children}</BrowserRouter>;
}

function PreviewBadge() {
  if (!IS_PREVIEW) return null;
  return (
    <div className="fixed left-3 bottom-3 z-[1200] pointer-events-none" style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-plum-900/90 text-white text-[11px] px-3 py-1.5 shadow-lg">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-300" /> Aperçu · paiement désactivé
      </span>
    </div>
  );
}

function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <Router>
        <ShopSettingsProvider>
          <CartProvider>
            <ScrollManager />
            <Suspense fallback={<PageLoader />}>
              <AppRoutes />
            </Suspense>
            <Suspense fallback={null}>
              <CartDrawer />
            </Suspense>
            <PreviewBadge />
          </CartProvider>
        </ShopSettingsProvider>
      </Router>
    </I18nextProvider>
  );
}

export default App;
