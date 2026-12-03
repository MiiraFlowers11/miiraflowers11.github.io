import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStock } from '../../hooks/useStock';
import {
  clearAdminSession,
  isAdminAuthenticated,
  type StockItem,
} from '../../data/stockData';
import { SUPPLEMENTS } from '../bouquet-creator/components/bouquetData';
import { supabase } from '../../lib/supabase';
import SeoHead from '../../components/feature/SeoHead';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { stock: stockData, isConnected, updateItemQuantity, updateItemStatus } = useStock();
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [sendingEmails, setSendingEmails] = useState(false);
  const [emailResult, setEmailResult] = useState<{ success: boolean; message: string } | null>(null);

  // La vérification d'authentification est gérée par AdminGuard dans le router

  const handleQuantityChange = async (id: string, newQuantity: number) => {
    const qty = Math.max(0, newQuantity);
    await updateItemQuantity(id, qty);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 1500);
  };

  const handleStatusToggle = async (id: string) => {
    const item = stockData?.find((i) => i.id === id);
    if (!item) return;
    
    const newStatus = item.status === 'in-stock' ? 'out-of-stock' : 'in-stock';
    await updateItemStatus(id, newStatus);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 1500);
  };

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin/login');
  };

  const handleResendEmails = async () => {
    setSendingEmails(true);
    setEmailResult(null);
    try {
      const res = await supabase.functions.invoke('resend-pending-emails', { body: {} });
      if (res.error) {
        setEmailResult({ success: false, message: `Erreur : ${res.error.message}` });
      } else {
        const sent = res.data?.sent ?? 0;
        const results = res.data?.results ?? [];
        const ok = results.filter((r: any) => r.adminOk).length;
        setEmailResult({
          success: true,
          message: sent === 0
            ? 'Aucune commande en attente.'
            : `${ok} email(s) envoyé(s) sur ${sent} commande(s).`,
        });
      }
    } catch (e: any) {
      setEmailResult({ success: false, message: `Exception : ${e.message}` });
    } finally {
      setSendingEmails(false);
      setTimeout(() => setEmailResult(null), 6000);
    }
  };

  const getStockBadge = (item: StockItem) => {
    if (item.status === 'out-of-stock' || item.quantity === 0) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-red-100 text-red-800">
          Rupture de stock
        </span>
      );
    }
    if (item.quantity <= 30) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-amber-100 text-amber-800">
          <i className="ri-alert-line mr-1"></i>Stock limité ({item.quantity})
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-green-100 text-green-800">
        En stock ({item.quantity})
      </span>
    );
  };

  const getRoseColorDisplay = (rose: StockItem) => {
    const colorMap: Record<string, { gradient: string; border: string }> = {
      rose: {
        gradient: 'radial-gradient(circle at 35% 30%, #FFD6E0 0%, #F4A0B0 40%, #E07090 80%, #C85070 100%)',
        border: '#E07090',
      },
      rouge: {
        gradient: 'radial-gradient(circle at 35% 30%, #FF6B6B 0%, #DC143C 40%, #A00020 80%, #700010 100%)',
        border: '#A00020',
      },
      bleu: {
        gradient: 'radial-gradient(circle at 35% 30%, #90B8FF 0%, #4169E1 40%, #2040B0 80%, #102080 100%)',
        border: '#2040B0',
      },
      blanc: {
        gradient: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #F8F8F8 60%, #E8E8E8 100%)',
        border: '#D0D0D0',
      },
    };
    return colorMap[rose.id] ?? {
      gradient: `radial-gradient(circle at 35% 30%, ${rose.color} 0%, ${rose.color} 100%)`,
      border: rose.color ?? '#ccc',
    };
  };

  const getLeafDisplay = (leaf: StockItem) => {
    // Mapping des types de feuilles avec leurs visuels
    const leafStyles: Record<string, { background: string; border: string; icon?: string; iconColor?: string }> = {
      'blanc-simple': {
        background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #F5F5F5 60%, #E8E8E8 100%)',
        border: '1.5px solid #D0D0D0',
        icon: 'ri-leaf-fill',
        iconColor: '#9CA3AF',
      },
      'blanc-dore': {
        background: 'radial-gradient(circle at 35% 30%, #FFFDF0 0%, #FFF8DC 50%, #F5E8A0 100%)',
        border: '2.5px solid #D4AF37',
        icon: 'ri-leaf-fill',
        iconColor: '#B8960C',
      },
      'noir-simple': {
        background: 'radial-gradient(circle at 35% 30%, #3A3A3A 0%, #2C2C2C 60%, #1A1A1A 100%)',
        border: '1.5px solid #555',
        icon: 'ri-leaf-fill',
        iconColor: '#9CA3AF',
      },
      'noir-dore': {
        background: 'radial-gradient(circle at 35% 30%, #3A3A3A 0%, #2C2C2C 60%, #1A1A1A 100%)',
        border: '2.5px solid #D4AF37',
        icon: 'ri-leaf-fill',
        iconColor: '#D4AF37',
      },
      'blanc-bordure-blanc': {
        background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #F8F8F8 60%, #F0F0F0 100%)',
        border: '2.5px solid #FFFFFF',
        icon: 'ri-leaf-fill',
        iconColor: '#D1D5DB',
      },
      'noir-bordure-noir': {
        background: 'radial-gradient(circle at 35% 30%, #3A3A3A 0%, #2C2C2C 60%, #1A1A1A 100%)',
        border: '2.5px solid #2C2C2C',
        icon: 'ri-leaf-fill',
        iconColor: '#6B7280',
      },
      'rose-bordure-rose': {
        background: 'radial-gradient(circle at 35% 30%, #FFD6E0 0%, #F4A0B0 40%, #E07090 80%, #C85070 100%)',
        border: '2.5px solid #F4A0B0',
        icon: 'ri-leaf-fill',
        iconColor: '#FFFFFF',
      },
      'rose-bordure-dore': {
        background: 'radial-gradient(circle at 35% 30%, #FFD6E0 0%, #F4A0B0 40%, #E07090 80%, #C85070 100%)',
        border: '2.5px solid #D4AF37',
        icon: 'ri-leaf-fill',
        iconColor: '#D4AF37',
      },
    };

    const style = leafStyles[leaf.id] || {
      background: 'radial-gradient(circle at 35% 30%, #E5E7EB 0%, #D1D5DB 60%, #9CA3AF 100%)',
      border: '1.5px solid #9CA3AF',
      icon: 'ri-leaf-fill',
      iconColor: '#6B7280',
    };

    return (
      <div
        className="w-10 h-10 rounded-full shrink-0 shadow-md flex items-center justify-center"
        style={{
          background: style.background,
          border: style.border,
        }}
      >
        {style.icon && (
          <i className={`${style.icon} text-lg`} style={{ color: style.iconColor }}></i>
        )}
      </div>
    );
  };

  // Fonction pour obtenir le prix d'un supplément
  const getSupplementPrice = (supplementId: string): number => {
    const supplement = SUPPLEMENTS.find(s => s.id === supplementId);
    return supplement?.price ?? 0;
  };

  const roses = (stockData ?? []).filter((item) => item.category === 'rose');
  const leaves = (stockData ?? []).filter((item) => item.category === 'leaf');
  // Exclure les anciens IDs en doublon (lettre, noeud) qui ont été remplacés par initial et mini-noeud-perle
  const EXCLUDED_SUPPLEMENT_IDS = ['lettre', 'noeud'];
  const supplements = (stockData ?? []).filter(
    (item) => item.category === 'supplement' && !EXCLUDED_SUPPLEMENT_IDS.includes(item.id)
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50">
      <SeoHead noIndex={true} />
      {/* Header */}
      <header className="bg-white border-b border-pink-100 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-pink-400 to-rose-400 rounded-full flex items-center justify-center">
              <i className="ri-admin-line text-xl text-white"></i>
            </div>
            <div>
              <h1 className="text-2xl font-serif text-gray-800">Mira Flowers</h1>
              <p className="text-sm text-gray-600">Administration</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            {/* Indicateur de connexion temps réel */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${
              isConnected 
                ? 'bg-green-50 border border-green-200 text-green-700' 
                : 'bg-gray-50 border border-gray-200 text-gray-600'
            }`}>
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-400'}`}></span>
              {isConnected ? 'Synchronisé' : 'Déconnecté'}
            </div>
            {saveSuccess && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-200 text-green-700 rounded-full text-sm font-medium">
                <i className="ri-checkbox-circle-line"></i>
                Sauvegardé
              </div>
            )}
            {/* Bouton renvoyer emails */}
            <button
              onClick={handleResendEmails}
              disabled={sendingEmails}
              className="flex items-center gap-2 px-4 py-2 bg-[#D4949C] hover:bg-[#C48494] disabled:opacity-60 text-white rounded-lg transition-all whitespace-nowrap cursor-pointer text-sm font-medium"
            >
              {sendingEmails
                ? <><i className="ri-loader-4-line animate-spin"></i> Envoi...</>
                : <><i className="ri-mail-send-line"></i> Renvoyer emails</>
              }
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all whitespace-nowrap cursor-pointer"
            >
              <i className="ri-logout-box-line"></i>
              <span className="text-sm font-medium">Déconnexion</span>
            </button>
          </div>
        </div>
        {/* Résultat envoi email */}
        {emailResult && (
          <div className={`px-6 py-2 text-sm font-medium flex items-center gap-2 ${
            emailResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            <i className={emailResult.success ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'}></i>
            {emailResult.message}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Info banner */}
        <div className="mb-6 bg-white border border-pink-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center shrink-0">
            <i className="ri-refresh-line text-pink-500 text-lg"></i>
          </div>
          <p className="text-sm text-gray-600">
            Les modifications sont{' '}
            <strong className="text-pink-600">sauvegardées automatiquement</strong>{' '}
            et synchronisées en temps réel sur tout le site.
          </p>
        </div>

        {/* Roses Section */}
        <section className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg border border-pink-100 overflow-hidden">
            <div className="bg-gradient-to-r from-pink-400 to-rose-400 px-6 py-4">
              <h2 className="text-xl font-serif text-white flex items-center gap-2">
                <i className="ri-flower-line"></i>
                Roses
              </h2>
            </div>
            <div className="p-6">
              <div className="grid gap-3">
                {roses.map((rose) => {
                  const colorDisplay = getRoseColorDisplay(rose);
                  return (
                    <div
                      key={rose.id}
                      className="p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-pink-300 transition-all"
                    >
                      {/* Nom */}
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className="w-9 h-9 rounded-full shrink-0 shadow-md flex items-center justify-center"
                          style={{
                            background: colorDisplay.gradient,
                            border: `2px solid ${colorDisplay.border}`,
                          }}
                        >
                          <i className="ri-flower-fill text-sm text-white" style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))' }}></i>
                        </div>
                        <h3 className="font-semibold text-gray-800 text-sm leading-tight">{rose.name}</h3>
                      </div>
                      {/* Contrôles */}
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-gray-500 font-medium whitespace-nowrap">Qté :</label>
                          <button
                            onClick={() => handleQuantityChange(rose.id, rose.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-pink-400 transition-all shrink-0 cursor-pointer"
                          >
                            <i className="ri-subtract-line text-xs"></i>
                          </button>
                          <input
                            type="number"
                            value={rose.quantity}
                            onChange={(e) => handleQuantityChange(rose.id, parseInt(e.target.value) || 0)}
                            className="w-14 px-1 py-1 text-center border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 text-sm font-semibold"
                            min="0"
                          />
                          <button
                            onClick={() => handleQuantityChange(rose.id, rose.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-pink-400 transition-all shrink-0 cursor-pointer"
                          >
                            <i className="ri-add-line text-xs"></i>
                          </button>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleStatusToggle(rose.id)}
                            className={`relative w-11 h-6 rounded-full transition-all shrink-0 cursor-pointer ${
                              rose.status === 'in-stock' && rose.quantity > 0 ? 'bg-green-500' : 'bg-red-400'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow-sm ${
                                rose.status === 'in-stock' && rose.quantity > 0 ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            ></span>
                          </button>
                          {getStockBadge(rose)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Feuilles Section */}
        <section className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg border border-pink-100 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-4">
              <h2 className="text-xl font-serif text-white flex items-center gap-2">
                <i className="ri-leaf-line"></i>
                Feuilles (Emballages)
              </h2>
            </div>
            <div className="p-6">
              <div className="grid gap-3">
                {leaves.map((leaf) => (
                  <div
                    key={leaf.id}
                    className="p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-emerald-300 transition-all"
                  >
                    {/* Nom */}
                    <div className="flex items-center gap-3 mb-3">
                      {getLeafDisplay(leaf)}
                      <h3 className="font-semibold text-gray-800 text-sm leading-tight">{leaf.name}</h3>
                    </div>
                    {/* Contrôles */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-500 font-medium whitespace-nowrap">Qté :</label>
                        <button
                          onClick={() => handleQuantityChange(leaf.id, leaf.quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-emerald-400 transition-all shrink-0 cursor-pointer"
                        >
                          <i className="ri-subtract-line text-xs"></i>
                        </button>
                        <input
                          type="number"
                          value={leaf.quantity}
                          onChange={(e) => handleQuantityChange(leaf.id, parseInt(e.target.value) || 0)}
                          className="w-14 px-1 py-1 text-center border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 text-sm font-semibold"
                          min="0"
                        />
                        <button
                          onClick={() => handleQuantityChange(leaf.id, leaf.quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-emerald-400 transition-all shrink-0 cursor-pointer"
                        >
                          <i className="ri-add-line text-xs"></i>
                        </button>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleStatusToggle(leaf.id)}
                          className={`relative w-11 h-6 rounded-full transition-all shrink-0 cursor-pointer ${
                            leaf.status === 'in-stock' && leaf.quantity > 0 ? 'bg-green-500' : 'bg-red-400'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow-sm ${
                              leaf.status === 'in-stock' && leaf.quantity > 0 ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          ></span>
                        </button>
                        {getStockBadge(leaf)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Supplements Section */}
        <section className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg border border-pink-100 overflow-hidden">
            <div className="bg-gradient-to-r from-pink-400 to-rose-400 px-6 py-4">
              <h2 className="text-xl font-serif text-white flex items-center gap-2">
                <i className="ri-gift-line"></i>
                Suppléments
              </h2>
            </div>
            <div className="p-6">
              <div className="grid gap-3">
                {supplements.map((supplement) => {
                  const price = getSupplementPrice(supplement.id);
                  return (
                    <div
                      key={supplement.id}
                      className="p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-pink-300 transition-all"
                    >
                      {/* Nom + prix */}
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-pink-300 to-rose-300 rounded-full flex items-center justify-center shrink-0 shadow-sm">
                          <i className={`${supplement.icon} text-sm text-white`}></i>
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-gray-800 text-sm leading-tight">{supplement.name}</h3>
                          <p className="text-xs text-pink-600 font-medium">{price.toFixed(2)}€</p>
                        </div>
                      </div>
                      {/* Contrôles */}
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-gray-500 font-medium whitespace-nowrap">Qté :</label>
                          <button
                            onClick={() => handleQuantityChange(supplement.id, supplement.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-pink-400 transition-all shrink-0 cursor-pointer"
                          >
                            <i className="ri-subtract-line text-xs"></i>
                          </button>
                          <input
                            type="number"
                            value={supplement.quantity}
                            onChange={(e) => handleQuantityChange(supplement.id, parseInt(e.target.value) || 0)}
                            className="w-14 px-1 py-1 text-center border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 text-sm font-semibold"
                            min="0"
                          />
                          <button
                            onClick={() => handleQuantityChange(supplement.id, supplement.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-pink-400 transition-all shrink-0 cursor-pointer"
                          >
                            <i className="ri-add-line text-xs"></i>
                          </button>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleStatusToggle(supplement.id)}
                            className={`relative w-11 h-6 rounded-full transition-all shrink-0 cursor-pointer ${
                              supplement.status === 'in-stock' && supplement.quantity > 0 ? 'bg-green-500' : 'bg-red-400'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow-sm ${
                                supplement.status === 'in-stock' && supplement.quantity > 0 ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            ></span>
                          </button>
                          {getStockBadge(supplement)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Couleurs de ruban Section */}
        <section className="mb-8">
          <div className="bg-white rounded-2xl shadow-lg border border-pink-100 overflow-hidden">
            <div className="bg-gradient-to-r from-rose-400 to-pink-300 px-6 py-4">
              <h2 className="text-xl font-serif text-white flex items-center gap-2">
                <i className="ri-scissors-cut-line"></i>
                Couleurs de ruban
              </h2>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-500 mb-4">Couleurs disponibles pour la personnalisation du ruban et du nœud papillon.</p>
              <div className="grid gap-3">
                {[
                  { id: 'ruban-rouge', label: 'Rouge', color: '#E8204A' },
                  { id: 'ruban-rose', label: 'Rose', color: '#FF80AA' },
                  { id: 'ruban-or', label: 'Or', color: '#FFD700' },
                  { id: 'ruban-blanc', label: 'Blanc', color: '#FFFFFF' },
                  { id: 'ruban-noir', label: 'Noir', color: '#2C2C2C' },
                  { id: 'ruban-bleu', label: 'Bleu', color: '#00CFFF' },
                ].map((ribbon) => {
                  const item = stockData?.find((s) => s.id === ribbon.id);
                  const quantity = item?.quantity ?? 100;
                  const status = item?.status ?? 'in-stock';
                  const isAvailable = status === 'in-stock' && quantity > 0;
                  return (
                    <div
                      key={ribbon.id}
                      className="p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-pink-300 transition-all"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className="w-9 h-9 rounded-full shrink-0 shadow-md border-2 border-gray-200"
                          style={{ backgroundColor: ribbon.color }}
                        />
                        <h3 className="font-semibold text-gray-800 text-sm leading-tight">{ribbon.label}</h3>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-gray-500 font-medium whitespace-nowrap">Qté :</label>
                          <button
                            onClick={() => handleQuantityChange(ribbon.id, quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-pink-400 transition-all shrink-0 cursor-pointer"
                          >
                            <i className="ri-subtract-line text-xs"></i>
                          </button>
                          <input
                            type="number"
                            value={quantity}
                            onChange={(e) => handleQuantityChange(ribbon.id, parseInt(e.target.value) || 0)}
                            className="w-14 px-1 py-1 text-center border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 text-sm font-semibold"
                            min="0"
                          />
                          <button
                            onClick={() => handleQuantityChange(ribbon.id, quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 hover:border-pink-400 transition-all shrink-0 cursor-pointer"
                          >
                            <i className="ri-add-line text-xs"></i>
                          </button>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleStatusToggle(ribbon.id)}
                            className={`relative w-11 h-6 rounded-full transition-all shrink-0 cursor-pointer ${
                              isAvailable ? 'bg-green-500' : 'bg-red-400'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform shadow-sm ${
                                isAvailable ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            ></span>
                          </button>
                          {item ? getStockBadge(item) : (
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-green-100 text-green-800">
                              En stock (100)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}