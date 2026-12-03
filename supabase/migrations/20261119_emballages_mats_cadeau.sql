-- =====================================================================
--  Mira Flowers — v2.3 : emballages mats, emballage cadeau, extras retirés
--  À exécuter après les deux migrations précédentes (ré-exécutable).
-- =====================================================================

insert into public.stock_items (id, name, type, category, color, hex, icon, quantity, status) values
  ('noir-mate',        'Noir mat',          'leaf',       'leaf',       '#2C2C2C', '#2C2C2C', null,             100, 'in-stock'),
  ('blanc-mate',       'Blanc mat',         'leaf',       'leaf',       '#F3EFEA', '#F3EFEA', null,             100, 'in-stock'),
  ('emballage-cadeau', 'Emballage cadeau',  'supplement', 'supplement', null,      null,      'ri-gift-2-line', 100, 'in-stock')
on conflict (id) do nothing;

update public.stock_items set name = 'LED' where id = 'led';

-- Le mini nœud en perle et le feuillage ne sont plus proposés :
-- on les passe en indisponible (l'historique des commandes est conservé).
update public.stock_items set status = 'out-of-stock' where id in ('mini-noeud-perle', 'feuillage');
