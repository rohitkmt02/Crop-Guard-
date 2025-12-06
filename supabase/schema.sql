-- ============================================
-- FARMER AI - FULL DATABASE SCHEMA
-- ============================================
-- This file consolidates all previous schema files into a single source of truth.
-- Use this for a FRESH setup.
-- ============================================

-- 1. CORE TABLES (from setup-supabase.sql)

-- uploads table
create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  user_id text null,
  image_url text null, -- Added from add-image-url-column.sql
  crop text not null,
  disease_label text not null,
  confidence float8,
  advice jsonb,
  lat float8,
  lng float8,
  weather jsonb,
  created_at timestamp with time zone default now()
);

-- feedback table
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  upload_id uuid references public.uploads(id) on delete cascade,
  corrected_label text,
  user_note text,
  created_at timestamp with time zone default now()
);

-- admin knowledge base
create table if not exists public.admin_kb (
  disease_id uuid primary key default gen_random_uuid(),
  name text,
  symptoms text,
  remedy_short text,
  remedy_long text,
  languages jsonb,
  prevalent_states_jsonb jsonb -- Added from schema_ecommerce.sql
);

-- ============================================
-- 2. E-COMMERCE & LOCALIZATION (from schema_ecommerce.sql)
-- ============================================

-- PROFILES (Extending user data)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text,
  full_name text,
  mobile_no text,
  location_district text,
  state text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- PRODUCTS
create table if not exists public.products (
  product_id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_inr numeric(10, 2) not null,
  stock_level int default 0,
  manufacturer_id text,
  technical_formula text, -- e.g., "Imidacloprid 30.5% SC"
  image_url text,
  category text,
  created_at timestamp with time zone default now()
);

-- CARTS
create table if not exists public.carts (
  cart_id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  session_token uuid,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- CART_ITEMS
create table if not exists public.cart_items (
  item_id uuid primary key default gen_random_uuid(),
  cart_id uuid references public.carts(cart_id) on delete cascade,
  product_id uuid references public.products(product_id) on delete cascade,
  quantity int default 1,
  created_at timestamp with time zone default now(),
  unique(cart_id, product_id)
);

-- SHIPPING_ADDRESSES
create table if not exists public.shipping_addresses (
  address_id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  full_name text,
  line_1 text not null,
  line_2 text,
  city text not null,
  state text not null,
  pin_code text not null,
  mobile_no text not null,
  is_default boolean default false,
  created_at timestamp with time zone default now()
);

-- ORDERS
create table if not exists public.orders (
  order_id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  status text default 'pending',
  total_amount numeric(10, 2) not null,
  payment_ref text,
  shipping_address_id uuid references public.shipping_addresses(address_id),
  created_at timestamp with time zone default now()
);

-- ORDER_ITEMS
create table if not exists public.order_items (
  order_item_id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(order_id) on delete cascade,
  product_id uuid references public.products(product_id),
  quantity int not null,
  price_at_purchase numeric(10, 2) not null,
  created_at timestamp with time zone default now()
);

-- DIAGNOSIS_PRODUCTS_LINK
create table if not exists public.diagnosis_products_link (
  link_id uuid primary key default gen_random_uuid(),
  disease_id uuid references public.admin_kb(disease_id) on delete cascade,
  product_id uuid references public.products(product_id) on delete cascade,
  priority_score int check (priority_score >= 1 and priority_score <= 10),
  treatment_type text,
  dosage_metric text,
  created_at timestamp with time zone default now()
);

-- ============================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
alter table public.uploads enable row level security;
alter table public.feedback enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.shipping_addresses enable row level security;
alter table public.diagnosis_products_link enable row level security;

-- POLICIES

-- Uploads & Feedback (Demo policies)
create policy if not exists anon_insert_uploads on public.uploads for insert to anon with check (true);
create policy if not exists anon_select_uploads on public.uploads for select to anon using (true);
create policy if not exists anon_insert_feedback on public.feedback for insert to anon with check (true);
create policy if not exists anon_select_feedback on public.feedback for select to anon using (true);

-- Profiles
create policy "Users can view their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);

-- Products
create policy "Anyone can view products" on public.products for select using (true);

-- Carts
create policy "Users can access their own carts" on public.carts for all using (auth.uid() = user_id);

-- Cart Items
create policy "Users can access their own cart items" on public.cart_items for all using (
  exists (select 1 from public.carts where carts.cart_id = cart_items.cart_id and carts.user_id = auth.uid())
);

-- Orders
create policy "Users can view their own orders" on public.orders for select using (auth.uid() = user_id);
create policy "Users can create orders" on public.orders for insert with check (auth.uid() = user_id);

-- Order Items
create policy "Users can view their own order items" on public.order_items for select using (
  exists (select 1 from public.orders where orders.order_id = order_items.order_id and orders.user_id = auth.uid())
);

-- Shipping Addresses
create policy "Users can manage their own addresses" on public.shipping_addresses for all using (auth.uid() = user_id);

-- Diagnosis Links
create policy "Anyone can view diagnosis links" on public.diagnosis_products_link for select using (true);

-- ============================================
-- 4. SEED DATA (Optional)
-- ============================================
insert into public.products (name, price_inr, technical_formula, stock_level, category)
values 
('Neem Oil 10000ppm', 450.00, 'Azadirachtin 1%', 100, 'Biological'),
('Bavistin', 250.00, 'Carbendazim 50% WP', 50, 'Fungicide'),
('Confidor', 350.00, 'Imidacloprid 17.8% SL', 80, 'Insecticide');
