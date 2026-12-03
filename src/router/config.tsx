import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import AdminGuard from '../components/AdminGuard';

const Home = lazy(() => import('../pages/home/page'));
const BouquetCreator = lazy(() => import('../pages/bouquet-creator/page'));
const Checkout = lazy(() => import('../pages/checkout/page'));
const CheckoutSuccess = lazy(() => import('../pages/checkout/success'));
const Legal = lazy(() => import('../pages/legal/page'));
const AdminLogin = lazy(() => import('../pages/admin-login/page'));
const AdminLayout = lazy(() => import('../pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('../pages/admin/dashboard'));
const AdminOrders = lazy(() => import('../pages/admin/orders'));
const AdminStock = lazy(() => import('../pages/admin/stock'));
const AdminCustomers = lazy(() => import('../pages/admin/customers'));
const AdminPromos = lazy(() => import('../pages/admin/promos'));
const AdminSettings = lazy(() => import('../pages/admin/settings'));
const NotFound = lazy(() => import('../pages/NotFound'));

const routes: RouteObject[] = [
  { path: '/', element: <Home /> },
  { path: '/bouquet-sur-mesure', element: <BouquetCreator /> },
  { path: '/commande', element: <Checkout /> },
  { path: '/commande/confirmation', element: <CheckoutSuccess /> },
  { path: '/informations-legales', element: <Legal /> },
  { path: '/admin/login', element: <AdminLogin /> },
  {
    path: '/admin',
    element: (
      <AdminGuard>
        <AdminLayout />
      </AdminGuard>
    ),
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: 'commandes', element: <AdminOrders /> },
      { path: 'stock', element: <AdminStock /> },
      { path: 'clients', element: <AdminCustomers /> },
      { path: 'promotions', element: <AdminPromos /> },
      { path: 'parametres', element: <AdminSettings /> },
      { path: '*', element: <Navigate to="/admin" replace /> },
    ],
  },
  { path: '*', element: <NotFound /> },
];

export default routes;
