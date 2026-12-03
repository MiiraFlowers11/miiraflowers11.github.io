import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import SeoHead from '../../components/feature/SeoHead';
import { DEMO_AVAILABLE, enterDemoMode, signInAdmin } from '@/lib/adminAuth';
import { supabase } from '@/lib/supabase';

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await signInAdmin(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: any) {
      const msg = String(err?.message ?? '');
      setError(
        msg.includes('Invalid login')
          ? 'Email ou mot de passe incorrect.'
          : msg.includes('Email not confirmed')
            ? 'Adresse email non confirmée (voir Supabase > Authentication).'
            : 'Connexion impossible pour le moment. Réessayez.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Saisissez votre email pour recevoir le lien de réinitialisation.');
      return;
    }
    setError('');
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}${__BASE_PATH__.replace(/\/$/, "")}/admin/login`,
    });
    if (resetError) setError('Envoi impossible : ' + resetError.message);
    else setInfo('Si ce compte existe, un email de réinitialisation vient d’être envoyé.');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F7F4F2]">
      <SeoHead title="Administration | Mira Flowers" noIndex />
      <div className="hidden lg:flex relative overflow-hidden bg-plum-900 text-white p-12 flex-col justify-between">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="absolute -left-24 bottom-0 w-80 h-80 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative font-serif italic text-3xl text-brand-200">Mira Flowers</div>
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.3em] text-brand-200/70 mb-4">Back-office</p>
          <h1 className="font-serif text-5xl leading-tight mb-6">
            Pilotez votre boutique,<br />
            <span className="italic text-brand-300">en un coup d&apos;œil.</span>
          </h1>
          <ul className="space-y-3 text-white/70 text-sm">
            <li className="flex items-center gap-3"><i className="ri-dashboard-3-line text-brand-300" /> Tableau de bord personnalisable</li>
            <li className="flex items-center gap-3"><i className="ri-file-list-3-line text-brand-300" /> Commandes en temps réel & fiches atelier</li>
            <li className="flex items-center gap-3"><i className="ri-stack-line text-brand-300" /> Stock, promotions, tarifs et clients</li>
          </ul>
        </div>
        <p className="relative text-xs text-white/40">Connexion sécurisée · Supabase Auth</p>
      </div>

      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden text-center font-serif italic text-3xl text-brand-400 mb-8">Mira Flowers</div>
          <h2 className="text-2xl font-semibold text-plum-900 mb-1">Connexion</h2>
          <p className="text-sm text-black/50 mb-8">Accédez à votre espace d&apos;administration.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-medium text-black/60 mb-1.5">Email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-black/10 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-black/60 mb-1.5">Mot de passe</span>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-black/10 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-black/40 hover:text-black/70 cursor-pointer"
                  aria-label={showPwd ? 'Masquer' : 'Afficher'}
                >
                  <i className={showPwd ? 'ri-eye-off-line' : 'ri-eye-line'} />
                </button>
              </div>
            </label>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-700 flex gap-2">
                <i className="ri-error-warning-line" /> {error}
              </div>
            )}
            {info && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-sm text-emerald-700">{info}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-plum-900 text-white text-sm font-medium hover:bg-black transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
            >
              {loading ? <i className="ri-loader-4-line animate-spin" /> : <i className="ri-login-circle-line" />}
              Se connecter
            </button>
            <button type="button" onClick={handleReset} className="w-full text-xs text-black/50 hover:text-brand-500 cursor-pointer">
              Mot de passe oublié ?
            </button>
          </form>

          {DEMO_AVAILABLE && (
            <button
              type="button"
              onClick={() => {
                enterDemoMode();
                navigate('/admin', { replace: true });
              }}
              className="mt-6 w-full py-3 rounded-xl border-2 border-dashed border-brand-300 text-brand-500 text-sm font-medium hover:bg-brand-50 cursor-pointer"
            >
              <i className="ri-flask-line mr-1" /> Explorer en mode démo (local uniquement)
            </button>
          )}

          <Link to="/" className="mt-8 flex items-center justify-center gap-1 text-xs text-black/40 hover:text-black/70">
            <i className="ri-arrow-left-line" /> Retour au site
          </Link>
        </div>
      </div>
    </div>
  );
}
