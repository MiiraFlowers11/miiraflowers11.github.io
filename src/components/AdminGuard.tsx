import { createContext, useContext, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { signOutAdmin, useAdminSession, type AdminSession } from '@/lib/adminAuth';

const AdminSessionContext = createContext<AdminSession>({ status: 'loading' });

export function useAdmin() {
  return useContext(AdminSessionContext);
}

export default function AdminGuard({ children }: { children: ReactNode }) {
  const session = useAdminSession();
  const location = useLocation();

  if (session.status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4F2]">
        <div className="w-10 h-10 rounded-full border-2 border-brand-200 border-t-brand-500 animate-spin" />
      </div>
    );
  }

  if (session.status === 'anon') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (session.status === 'forbidden') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4F2] px-4">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-black/5">
          <i className="ri-shield-keyhole-line text-4xl text-red-400" />
          <h1 className="font-serif text-2xl mt-3 mb-2">Accès refusé</h1>
          <p className="text-sm text-black/60 mb-6">
            Le compte <strong>{session.user.email}</strong> n&apos;est pas autorisé à accéder à l&apos;administration.
          </p>
          <button
            onClick={() => signOutAdmin().then(() => window.location.assign('/admin/login'))}
            className="px-5 py-2.5 rounded-xl bg-plum-900 text-white text-sm cursor-pointer"
          >
            Changer de compte
          </button>
        </div>
      </div>
    );
  }

  return <AdminSessionContext.Provider value={session}>{children}</AdminSessionContext.Provider>;
}
