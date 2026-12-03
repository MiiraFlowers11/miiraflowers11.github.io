/**
 * Mode « aperçu » : build spécial publié en lien privé pour visualiser le site.
 * Activé uniquement avec VITE_PREVIEW=1 (jamais dans le build de production).
 *  - routes en #/… (la page publiée ne gère pas les URL profondes)
 *  - admin explorable en mode démo (données fictives)
 *  - aucun appel à la vraie base Supabase, paiement désactivé
 */
export const IS_PREVIEW = import.meta.env.VITE_PREVIEW === '1';
