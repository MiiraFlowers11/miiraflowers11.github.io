-- =====================================================================
--  Mira Flowers — Boutique v2
--  À exécuter UNE fois dans Supabase > SQL Editor (ré-exécutable sans risque).
--
--  1. Ajoute les colonnes de suivi des commandes (statut, notes, suivi…)
--  2. Crée les tables : admins, promo_codes, shop_settings
--  3. Crée les fonctions atomiques de stock / promo
--  4. ACTIVE LA SÉCURITÉ (RLS) : seuls les admins lisent les commandes et
--     modifient le stock. Avant, n'importe quel visiteur pouvait modifier le
--     stock avec la clé publique du site.
-- =====================================================================

-- ---------- 1. Admins ----------------------------------------------------
create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

-- 👉 REMPLACEZ par votre adresse (celle du compte créé dans Authentication > Users)
insert into public.admins (email) values ('VOTRE_EMAIL_ADMIN@exemple.fr')
on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 2. Commandes : nouvelles colonnes ----------------------------
alter table public.orders add column if not exists status text;
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists total numeric(10,2);
alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists delivery_date date;
alter table public.orders add column if not exists admin_notes text;
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists created_at timestamptz default now();

-- Reprise de l'historique : une commande dont le stock a été déduit a été payée
update public.orders
set status = case when stock_deducted then 'paid' else 'pending' end
where status is null;

update public.orders
set total = coalesce(total, nullif(order_data ->> 'total', '')::numeric),
    customer_email = coalesce(customer_email, lower(order_data -> 'deliveryInfo' ->> 'email'))
where total is null or customer_email is null;

alter table public.orders alter column status set default 'pending';

create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_customer_email_idx on public.orders (customer_email);
create index if not exists orders_session_id_idx on public.orders (session_id);

-- ---------- 3. Codes promo ----------------------------------------------
create table if not exists public.promo_codes (
  code text primary key,
  type text not null default 'percent' check (type in ('percent', 'fixed')),
  value numeric(10,2) not null check (value > 0),
  active boolean not null default true,
  expires_at date,
  max_uses integer,
  uses integer not null default 0,
  min_order numeric(10,2) not null default 0,
  description text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.increment_promo_use(p_code text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.promo_codes set uses = uses + 1 where code = upper(p_code);
$$;
revoke execute on function public.increment_promo_use(text) from public, anon, authenticated;

-- ---------- 4. Réglages boutique ----------------------------------------
create table if not exists public.shop_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.shop_settings (id, data) values (1, '{}'::jsonb) on conflict do nothing;

-- ---------- 5. Stock : décrément atomique --------------------------------
create or replace function public.decrement_stock(p_id text, p_qty integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.stock_items
  set quantity = greatest(0, quantity - p_qty),
      status = case when quantity - p_qty <= 0 then 'out-of-stock' else status end,
      updated_at = now()
  where id = p_id;
$$;
revoke execute on function public.decrement_stock(text, integer) from public, anon, authenticated;

-- Rubans (gérés dans l'onglet Stock de l'admin)
insert into public.stock_items (id, name, type, category, color, hex, quantity, status) values
  ('ruban-rouge', 'Ruban Rouge', 'supplement', 'supplement', '#E8204A', '#E8204A', 100, 'in-stock'),
  ('ruban-rose',  'Ruban Rose',  'supplement', 'supplement', '#FF80AA', '#FF80AA', 100, 'in-stock'),
  ('ruban-or',    'Ruban Or',    'supplement', 'supplement', '#FFD700', '#FFD700', 100, 'in-stock'),
  ('ruban-blanc', 'Ruban Blanc', 'supplement', 'supplement', '#FFFFFF', '#FFFFFF', 100, 'in-stock'),
  ('ruban-noir',  'Ruban Noir',  'supplement', 'supplement', '#2C2C2C', '#2C2C2C', 100, 'in-stock'),
  ('ruban-bleu',  'Ruban Bleu',  'supplement', 'supplement', '#00CFFF', '#00CFFF', 100, 'in-stock')
on conflict (id) do nothing;

-- ---------- 6. Sécurité (Row Level Security) -----------------------------
alter table public.orders enable row level security;
alter table public.stock_items enable row level security;
alter table public.promo_codes enable row level security;
alter table public.shop_settings enable row level security;
alter table public.admins enable row level security;

-- Supprime d'éventuelles anciennes politiques trop permissives
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('orders','stock_items','promo_codes','shop_settings','admins')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Commandes : uniquement les admins (le site passe par les fonctions serveur)
create policy "orders_admin_select" on public.orders for select to authenticated using (public.is_admin());
create policy "orders_admin_update" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Stock : lecture publique (le créateur affiche les ruptures), écriture admin
create policy "stock_public_read" on public.stock_items for select to anon, authenticated using (true);
create policy "stock_admin_insert" on public.stock_items for insert to authenticated with check (public.is_admin());
create policy "stock_admin_update" on public.stock_items for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Codes promo : admin uniquement (validation publique via la fonction serveur)
create policy "promo_admin_all" on public.promo_codes for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Réglages : lecture publique (prix affichés), écriture admin
create policy "settings_public_read" on public.shop_settings for select to anon, authenticated using (true);
create policy "settings_admin_write" on public.shop_settings for insert to authenticated with check (public.is_admin());
create policy "settings_admin_update" on public.shop_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Admins : chacun peut vérifier sa propre ligne
create policy "admins_self_read" on public.admins for select to authenticated using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ---------- 7. Temps réel ------------------------------------------------
do $$
begin
  begin alter publication supabase_realtime add table public.orders; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.stock_items; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.shop_settings; exception when duplicate_object then null; end;
end $$;

-- ---------- 8. Code promo de bienvenue (facultatif) ----------------------
insert into public.promo_codes (code, type, value, description)
values ('BIENVENUE10', 'percent', 10, 'Première commande')
on conflict do nothing;
