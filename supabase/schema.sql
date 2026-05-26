-- Ejecuta esto en Supabase → SQL Editor

create table if not exists products (
  id text primary key,
  slug text unique not null,
  name text not null,
  description text not null,
  long_description text not null,
  price numeric not null,
  currency text not null check (currency in ('eur', 'usd')),
  features jsonb not null default '[]',
  plans jsonb,
  badge text,
  image text,
  system_requirements text,
  changelog text,
  status text not null default 'online' check (status in ('online', 'updating', 'detected')),
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  payment_session_id text unique not null,
  product_id text not null,
  product_name text not null,
  plan_id text not null,
  plan_label text not null,
  plan_days int,
  amount numeric not null,
  currency text not null,
  customer_email text,
  license_key text not null, -- ID de pedido para Discord (ej. VLKY-A1B2-C3D4)
  status text not null default 'paid' check (status in ('pending', 'paid', 'cancelled')),
  payment_method text not null default 'paypal' check (payment_method in ('paypal', 'crypto', 'transfer')),
  crypto_asset text,
  crypto_tx_hash text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- Si ya tenías la tabla orders, ejecuta en SQL Editor:
-- alter table orders add column if not exists status text not null default 'paid';
-- alter table orders add column if not exists payment_method text not null default 'paypal';
-- alter table orders add column if not exists crypto_asset text;
-- alter table orders add column if not exists crypto_tx_hash text;
-- alter table orders add column if not exists paid_at timestamptz;

create index if not exists orders_created_at_idx on orders (created_at desc);
create index if not exists orders_license_key_idx on orders (license_key);

-- Bucket público para imágenes (Storage → New bucket → name: products, public: true)
-- O ejecuta:
-- insert into storage.buckets (id, name, public) values ('products', 'products', true);
