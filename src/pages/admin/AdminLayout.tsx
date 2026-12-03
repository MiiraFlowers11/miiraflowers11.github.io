import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import SeoHead from '@/components/feature/SeoHead';
import { useAdmin } from '@/components/AdminGuard';
import { signOutAdmin } from '@/lib/adminAuth';
import { useStock } from '@/hooks/useStock';
import { useShopSettings } from '@/context/ShopContext';
import { useOrders, eur, type AdminOrder } from './data';

type OrdersApi = ReturnType<typeof useOrders>;
type StockApi = ReturnType<typeof useStock>;

const AdminDataContext = createContext<{ ordersApi: OrdersApi; stockApi: StockApi } | null>(null);

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData outside AdminLayout');
  return ctx;
}

const NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: 'ri-dashboard-3-line', end: true },
  { to: '/admin/commandes', label: 'Commandes', icon: 'ri-file-list-3-line', badge: 'orders' as const },
  { to: '/admin/stock', label: 'Stock', icon: 'ri-stack-line', badge: 'stock' as const },
  { to: '/admin/clients', label: 'Clients', icon: 'ri-group-line' },
  { to: '/admin/promotions', label: 'Promotions', icon: 'ri-coupon-3-line' },
  { to: '/admin/parametres', label: 'Paramètres', icon: 'ri-settings-4-line' },
];

export default function AdminLayout() {
  const session = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const ordersApi = useOrders();
  const stockApi = useStock();
  const { settings } = useShopSettings();
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState<AdminOrder | null>(null);

  useEffect(() => setMobileNav(false), [location.pathname]);

  // Notification nouvelle commande payée
  useEffect(() => {
    if (!ordersApi.lastNew) return;
    setToast(ordersApi.lastNew);
    ordersApi.clearLastNew();
    try {
      const ctx = new AudioContext();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.6);
    } catch {
      /* ignore */
    }
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [ordersApi.lastNew, ordersApi]);

  const toPrepare = useMemo(() => ordersApi.orders.filter((o) => o.status === 'paid').length, [ordersApi.orders]);
  const stockAlerts = useMemo(
    () => stockApi.stock.filter((s) => s.status === 'out-of-stock' || s.quantity <= settings.lowStockThreshold).length,
    [stockApi.stock, settings.lowStockThreshold],
  );

  const userEmail = session.status === 'authed' ? session.user.email : session.status === 'demo' ? 'Mode démo' : '';
  const securityWarning = session.status === 'authed' && session.adminCheck === 'unknown';

  const logout = async () => {
    await signOutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="px-5 pt-6 pb-5">
        <Link to="/admin" className="block">
          <span className="font-serif italic text-2xl text-brand-200">Mira Flowers</span>
          <span className="block text-[10px] uppercase tracking-[0.25em] text-white/40 mt-0.5">Back-office</span>
        </Link>
      </div>
      <nav className="px-3 space-y-0.5 flex-1">
        {NAV.map((n) => {
          const count = n.badge === 'orders' ? toPrepare : n.badge === 'stock' ? stockAlerts : 0;
          return (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive ? 'bg-white/10 text-white font-medium' : 'text-white/60 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <i className={`${n.icon} text-lg`} />
              <span className="flex-1">{n.label}</span>
              {count > 0 && (
                <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${n.badge === 'stock' ? 'bg-amber-400/90 text-plum-900' : 'bg-brand-400 text-white'}`}>
                  {count}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
      <div className="p-3 space-y-1 border-t border-white/5">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5">
          <i className="ri-external-link-line text-lg" /> Voir la boutique
        </a>
        <div className="flex items-center gap-3 px-3 py-2.5">
          <div className="w-8 h-8 rounded-full bg-brand-400/20 text-brand-200 flex items-center justify-center text-sm font-semibold shrink-0">
            {(userEmail || '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/80 truncate">{userEmail}</p>
            <p className="text-[10px] text-white/40 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${stockApi.isConnected || ordersApi.demo ? 'bg-emerald-400' : 'bg-stone-500'}`} />
              {ordersApi.demo ? 'Données fictives' : stockApi.isConnected ? 'Temps réel actif' : 'Hors ligne'}
            </p>
          </div>
          <button onClick={logout} className="w-8 h-8 rounded-lg text-white/50 hover:text-white hover:bg-white/10 cursor-pointer" title="Déconnexion" aria-label="Déconnexion">
            <i className="ri-logout-box-r-line" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AdminDataContext.Provider value={{ ordersApi, stockApi }}>
      <SeoHead title="Admin | Mira Flowers" noIndex />
      <div className="min-h-screen bg-[#F7F4F2] font-sans text-plum-900">
        <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 bg-plum-900 z-40">{sidebar}</aside>

        {mobileNav && (
          <div className="lg:hidden fixed inset-0 z-[150]">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileNav(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 bg-plum-900 animate-slideIn">{sidebar}</aside>
          </div>
        )}

        <div className="lg:pl-64">
          <header className="lg:hidden sticky top-0 z-30 bg-plum-900 text-white h-14 px-4 flex items-center justify-between">
            <button onClick={() => setMobileNav(true)} className="w-10 h-10 -ml-2 cursor-pointer" aria-label="Menu">
              <i className="ri-menu-2-line text-xl" />
            </button>
            <span className="font-serif italic text-xl text-brand-200">Mira Flowers</span>
            <span className="w-8" />
          </header>

          {ordersApi.demo && (
            <div className="bg-brand-100 text-brand-700 text-xs text-center py-2 px-4">
              <i className="ri-flask-line mr-1" /> Mode démo : données fictives générées localement. Rien n&apos;est enregistré.
            </div>
          )}
          {securityWarning && (
            <div className="bg-amber-100 text-amber-900 text-xs text-center py-2 px-4">
              <i className="ri-shield-flash-line mr-1" /> Sécurité incomplète : la migration SQL n&apos;est pas encore appliquée sur Supabase (voir GUIDE_MISE_EN_PROD.md).
            </div>
          )}
          {ordersApi.error && !ordersApi.demo && (
            <div className="bg-red-50 text-red-700 text-xs text-center py-2 px-4">
              Commandes indisponibles : {ordersApi.error}
            </div>
          )}

          <main className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1400px] mx-auto">
            <Outlet />
          </main>
        </div>

        {toast && (
          <button
            onClick={() => {
              setToast(null);
              navigate(`/admin/commandes?o=${encodeURIComponent(toast.key)}`);
            }}
            className="fixed bottom-5 right-5 z-[300] flex items-center gap-3 bg-plum-900 text-white pl-4 pr-5 py-3.5 rounded-2xl shadow-2xl animate-fadeUp cursor-pointer text-left"
          >
            <span className="w-10 h-10 rounded-full bg-brand-400 flex items-center justify-center">
              <i className="ri-notification-3-line text-lg" />
            </span>
            <span>
              <span className="block text-sm font-semibold">Nouvelle commande ! {eur(toast.total, 2)}</span>
              <span className="block text-xs text-white/60">
                {toast.customer.firstName} {toast.customer.lastName} · #{toast.orderNumber}
              </span>
            </span>
          </button>
        )}
      </div>
    </AdminDataContext.Provider>
  );
}
