-- =====================================================================
--  Mira Flowers — v2.2 : emballages roses + libellés
--  À exécuter APRÈS 20261117_boutique_v2.sql (ré-exécutable sans risque).
-- =====================================================================

-- Emballages roses (créés s'ils n'existent pas encore dans le stock)
insert into public.stock_items (id, name, type, category, color, hex, quantity, status) values
  ('rose-mate',         'Rose mat',           'leaf', 'leaf', '#E3AAB3', '#E3AAB3', 100, 'in-stock'),
  ('rose-bordure-dore', 'Rose bordure dorée', 'leaf', 'leaf', '#F4A0B0', '#F4A0B0', 100, 'in-stock'),
  ('rose-bordure-rose', 'Rose bordure rose',  'leaf', 'leaf', '#F4A0B0', '#F4A0B0', 100, 'in-stock')
on conflict (id) do nothing;

-- Libellés harmonisés (n'affecte pas les quantités)
update public.stock_items set name = 'Rose bordure dorée'  where id = 'rose-bordure-dore';
update public.stock_items set name = 'Blanc bordure dorée' where id = 'blanc-dore';
update public.stock_items set name = 'Noir bordure dorée'  where id = 'noir-dore';
update public.stock_items set name = 'Initiale'            where id = 'initial';
update public.stock_items set name = 'Banderole personnalisée' where id = 'perso-ruban';
update public.stock_items set name = 'LED blanches'        where id = 'led';
update public.stock_items set name = 'Broches en diamant (tout le bouquet)' where id = 'broche-diamant';
update public.stock_items set name = 'Broches en perle (tout le bouquet)'   where id = 'broche-perle';
update public.stock_items set name = 'Peluche incrustée'   where id = 'peluche-incruste';
