-- XLZ Showcase · Supabase 初始化
-- 在 Supabase Dashboard → SQL Editor 整段执行。
-- 首个管理员需在 SQL 执行后于 Authentication → Users 创建：admin@xlz.local

create extension if not exists pgcrypto;

-- ---------- 管理员资料 ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 20),
  role text not null default 'admin' check (role in ('admin')),
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower_key on public.profiles (lower(username));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uname text;
begin
  if new.email is null or new.email not like '%@xlz.local' then
    raise exception 'Only @xlz.local accounts are allowed';
  end if;
  uname := split_part(new.email, '@', 1);
  if char_length(uname) < 2 or char_length(uname) > 20 then
    raise exception 'Invalid username';
  end if;
  insert into public.profiles (id, username, role)
  values (new.id, uname, 'admin')
  on conflict (id) do update set username = excluded.username;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- 品类 / 颜色词典 ----------
create table if not exists public.categories (
  id text primary key,
  zh text not null default '',
  pt text not null default '',
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.color_dict (
  id text primary key,
  zh text not null default '',
  pt text not null default '',
  hex text not null default '#000000',
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- 产品 ----------
create table if not exists public.products (
  id text primary key,
  category_id text not null references public.categories(id) on delete restrict,
  name_zh text not null default '',
  name_pt text not null default '',
  model text not null default '',
  price numeric(10,2) not null default 0 check (price >= 0),
  wholesale numeric(10,2) check (wholesale is null or wholesale >= 0),
  sizes text[] not null default '{}',
  colors jsonb not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  images jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
  on_shelf boolean not null default true,
  is_new boolean not null default false,
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_onshelf_idx on public.products (on_shelf, created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
before update on public.products
for each row execute function public.touch_updated_at();

-- ---------- 店铺设置（单条） ----------
create table if not exists public.settings (
  id text primary key default 'main' check (id = 'main'),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

drop trigger if exists settings_touch_updated_at on public.settings;
create trigger settings_touch_updated_at
before update on public.settings
for each row execute function public.touch_updated_at();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.color_dict enable row level security;
alter table public.products enable row level security;
alter table public.settings enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories
for select to anon, authenticated using (true);
drop policy if exists categories_write on public.categories;
create policy categories_write on public.categories
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists colors_read on public.color_dict;
create policy colors_read on public.color_dict
for select to anon, authenticated using (true);
drop policy if exists colors_write on public.color_dict;
create policy colors_write on public.color_dict
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists products_read on public.products;
create policy products_read on public.products
for select to anon, authenticated using (on_shelf or public.is_admin());
drop policy if exists products_write on public.products;
create policy products_write on public.products
for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings
for select to anon, authenticated using (true);
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('brand-assets', 'brand-assets', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists assets_public_read on storage.objects;
create policy assets_public_read on storage.objects
for select to anon, authenticated
using (bucket_id in ('product-images','brand-assets'));

drop policy if exists assets_admin_write on storage.objects;
create policy assets_admin_write on storage.objects
for all to authenticated
using (bucket_id in ('product-images','brand-assets') and public.is_admin())
with check (bucket_id in ('product-images','brand-assets') and public.is_admin());

-- ---------- 权限 ----------
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.color_dict, public.products, public.settings to anon, authenticated;
grant insert, update, delete on public.categories, public.color_dict, public.products, public.settings to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles, public.categories, public.color_dict, public.products, public.settings to service_role;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 基础数据 ----------
-- 如果管理员已在 SQL 执行前创建，补一条 profile。
insert into public.profiles (id, username, role)
select id, split_part(email, '@', 1), 'admin'
from auth.users
where email like '%@xlz.local'
on conflict (id) do nothing;

insert into public.categories (id, zh, pt, sort) values
  ('tops', '上衣', 'Partes de Cima', 1),
  ('bottoms', '下装', 'Partes de Baixo', 2)
on conflict (id) do nothing;

insert into public.color_dict (id, zh, pt, hex, sort) values
('preto','黑色','Preto','#111214',1),
('branco','白色','Branco','#F7F5EF',2),
('vermelho','红色','Vermelho','#C8102E',3),
('bege','米色','Bege','#D9C7AE',4),
('offwhite','米白','Off-white','#EFE6D4',5),
('creme','奶油色','Creme','#F2E8D8',6),
('pessego','杏色','Pêssego','#E2BE9C',7),
('camel','驼色','Camel','#B98C5E',8),
('caqui','卡其','Caqui','#B7A57C',9),
('marrom','棕色','Marrom','#7A5742',10),
('cafe','咖色','Marrom Café','#6B4B36',11),
('marromEsc','深棕','Marrom Escuro','#4A3527',12),
('azul','蓝色','Azul','#2E5A94',13),
('azulJeans','牛仔蓝','Azul Jeans','#3E6493',14),
('azulMarinho','藏青','Azul Marinho','#1B2A4A',15),
('azulClaro','浅蓝','Azul Claro','#A9C6E8',16),
('verde','绿色','Verde','#1F6B3F',17),
('verdeMusgo','墨绿','Verde Musgo','#24513A',18),
('verdeOliva','军绿','Verde Oliva','#556B2F',19),
('verdeMenta','薄荷绿','Verde Menta','#98D8C8',20),
('amarelo','黄色','Amarelo','#E9B81C',21),
('laranja','橙色','Laranja','#D9722B',22),
('rosa','粉色','Rosa','#E5A0B0',23),
('roxo','紫色','Roxo','#6C4C8C',24),
('cinza','灰色','Cinza','#9AA3A0',25),
('vinho','酒红','Vinho','#6E1226',26),
('prateado','银色','Prateado','#C0C0C0',27),
('dourado','金色','Dourado','#D4AF37',28)
on conflict (id) do nothing;

insert into public.settings (id, data) values ('main', $json${
  "phone": "+55 11 91234-5678",
  "address": {"zh":"圣保罗市中心 25 de Março 街 1234 号","pt":"Rua 25 de Março, 1234 — Centro, São Paulo — SP"},
  "mapQuery": "Rua 25 de Março 1234 São Paulo",
  "brand": {"zh":"XLZ","pt":"XLZ"},
  "brandSub": {"zh":"ATACADO","pt":"ATACADO"},
  "kicker": {"zh":"2026 秋冬系列","pt":"Coleção 2026"},
  "heroTitle": {"zh":"本周上新","pt":"Novo drop"},
  "heroSub": {"zh":"圣保罗档口现货 · 支持拿货","pt":"Peças prontas em São Paulo para revenda"},
  "logo": {"src":"","fav":""},
  "social": {
    "whatsapp": {"url":"","qr":""},
    "tiktok": {"url":"","qr":""},
    "instagram": {"url":"","qr":""},
    "facebook": {"url":"","qr":""}
  }
}$json$::jsonb)
on conflict (id) do nothing;
