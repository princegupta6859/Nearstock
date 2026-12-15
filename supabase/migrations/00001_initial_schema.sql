-- ============================================================
-- NearStock Initial Schema
-- Hyperlocal product discovery platform
-- ============================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

create type user_role as enum ('buyer', 'seller', 'admin');

create type verification_status as enum ('pending', 'approved', 'rejected', 'suspended');

create type request_status as enum (
  'submitted',
  'sent_to_sellers',
  'responding',
  'offers_received',
  'no_response',
  'expired',
  'cancelled'
);

create type recipient_response_status as enum (
  'pending',
  'offer_received',
  'alternative_offered',
  'rejected',
  'no_response'
);

create type response_type as enum ('exact_match', 'alternative');

create type availability_status as enum ('in_stock', 'limited_stock', 'needs_confirmation');

create type notification_type as enum (
  'new_request',
  'new_offer',
  'request_expiring',
  'request_expired',
  'request_cancelled',
  'verification_update',
  'system'
);

create type report_status as enum ('open', 'investigating', 'resolved', 'dismissed');

-- ============================================================
-- TABLES
-- ============================================================

-- profiles: extends auth.users with application data
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  role user_role not null default 'buyer',
  preferred_location text,
  preferred_latitude numeric(10, 7),
  preferred_longitude numeric(10, 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_email_format check (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

create index profiles_role_idx on public.profiles(role);
create index profiles_email_idx on public.profiles(email);

-- categories: product categories, admin-managed
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  icon text, -- lucide icon name
  is_active boolean not null default false,
  is_launch_category boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index categories_active_idx on public.categories(is_active);

-- seller_businesses: business details for seller role users
create table public.seller_businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles(id) on delete cascade,
  business_name text not null,
  description text,
  phone text not null,
  whatsapp text,
  address text not null,
  city text not null default 'Greater Noida',
  state text not null default 'Uttar Pradesh',
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  verification_status verification_status not null default 'pending',
  business_hours jsonb default '{"mon":{"open":"09:00","close":"20:00","closed":false},"tue":{"open":"09:00","close":"20:00","closed":false},"wed":{"open":"09:00","close":"20:00","closed":false},"thu":{"open":"09:00","close":"20:00","closed":false},"fri":{"open":"09:00","close":"20:00","closed":false},"sat":{"open":"09:00","close":"20:00","closed":false},"sun":{"open":"10:00","close":"18:00","closed":true}}'::jsonb,
  logo_url text,
  store_images text[] default '{}',
  verification_documents text[] default '{}',
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seller_businesses_verification_idx on public.seller_businesses(verification_status);
create index seller_businesses_location_idx on public.seller_businesses(latitude, longitude);

-- seller_categories: which categories a seller deals in
create table public.seller_categories (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_businesses(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  created_at timestamptz not null default now(),

  constraint seller_categories_unique unique (seller_id, category_id)
);

create index seller_categories_category_idx on public.seller_categories(category_id);

-- service_areas: sellers define the area they serve (radius around their shop)
create table public.service_areas (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_businesses(id) on delete cascade,
  radius_km numeric(5, 1) not null default 15.0 check (radius_km > 0 and radius_km <= 50),
  created_at timestamptz not null default now(),

  constraint service_areas_unique unique (seller_id)
);

-- product_requests: buyer product requests
create table public.product_requests (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  product_name text not null,
  category_id uuid not null references public.categories(id),
  quantity numeric(12, 2),
  unit text,
  brand_preference text,
  specifications text,
  description text,
  image_url text,
  location_text text not null,
  latitude numeric(10, 7) not null,
  longitude numeric(10, 7) not null,
  radius_km numeric(5, 1) not null default 10.0 check (radius_km > 0 and radius_km <= 50),
  status request_status not null default 'submitted',
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index product_requests_buyer_idx on public.product_requests(buyer_id);
create index product_requests_status_idx on public.product_requests(status);
create index product_requests_category_idx on public.product_requests(category_id);
create index product_requests_expiry_idx on public.product_requests(expires_at);

-- request_recipients: which sellers a request was sent to
create table public.request_recipients (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.product_requests(id) on delete cascade,
  seller_id uuid not null references public.seller_businesses(id) on delete cascade,
  delivery_status text not null default 'notified' check (delivery_status in ('notified', 'delivered', 'failed')),
  response_status recipient_response_status not null default 'pending',
  distance_km numeric(6, 2), -- approximate distance from seller to request location
  notified_at timestamptz not null default now(),
  responded_at timestamptz,

  constraint request_recipients_unique unique (request_id, seller_id)
);

create index request_recipients_request_idx on public.request_recipients(request_id);
create index request_recipients_seller_idx on public.request_recipients(seller_id);
create index request_recipients_response_status_idx on public.request_recipients(response_status);

-- seller_responses: offers submitted by sellers
create table public.seller_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.product_requests(id) on delete cascade,
  seller_id uuid not null references public.seller_businesses(id) on delete cascade,
  response_type response_type not null default 'exact_match',
  is_exact_match boolean not null default true,
  product_name text not null,
  price numeric(12, 2),
  available_quantity numeric(12, 2),
  brand text,
  specifications text,
  notes text,
  availability_status availability_status not null default 'in_stock',
  contact_clicks integer not null default 0,
  confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),

  constraint seller_responses_unique unique (request_id, seller_id)
);

create index seller_responses_request_idx on public.seller_responses(request_id);
create index seller_responses_seller_idx on public.seller_responses(seller_id);

-- notifications: in-app notification centre
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  notification_type notification_type not null default 'system',
  related_request_id uuid references public.product_requests(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications(user_id);
create index notifications_unread_idx on public.notifications(user_id, is_read) where is_read = false;

-- reports: abuse reports
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete set null,
  request_id uuid references public.product_requests(id) on delete set null,
  reason text not null,
  description text,
  status report_status not null default 'open',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- admin_settings: configurable platform settings
create table public.admin_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text not null unique,
  setting_value jsonb not null,
  description text,
  updated_at timestamptz not null default now()
);

-- audit_logs: admin action log
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_admin_idx on public.audit_logs(admin_id);
create index audit_logs_created_idx on public.audit_logs(created_at desc);

-- seller_products: optional product catalog for sellers
create table public.seller_products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_businesses(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  brand text,
  description text,
  price numeric(12, 2),
  stock_status availability_status not null default 'in_stock',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seller_products_seller_idx on public.seller_products(seller_id);

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Calculate haversine distance between two coordinates (in km)
create or replace function public.haversine_distance(
  lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric
) returns numeric as $$
declare
  r numeric := 6371; -- Earth radius in km
  dlat numeric;
  dlon numeric;
  a numeric;
  c numeric;
begin
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  a := sin(dlat / 2) * sin(dlat / 2) +
       cos(radians(lat1)) * cos(radians(lat2)) *
       sin(dlon / 2) * sin(dlon / 2);
  c := 2 * atan2(sqrt(a), sqrt(1 - a));
  return r * c;
end;
$$ language plpgsql immutable;

-- Get setting value helper
create or replace function public.get_setting(setting_key text, default_value jsonb)
returns jsonb as $$
  select coalesce(
    (select setting_value from public.admin_settings where setting_key = $1 limit 1),
    default_value
  );
$$ language sql stable;

-- Handle new user signup: create profile automatically
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email, phone, role, preferred_location)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'New User'),
    new.email,
    new.raw_user_meta_data->>'phone',
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'buyer'),
    new.raw_user_meta_data->>'preferred_location'
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger seller_businesses_updated_at before update on public.seller_businesses
  for each row execute function public.handle_updated_at();

create trigger product_requests_updated_at before update on public.product_requests
  for each row execute function public.handle_updated_at();

create trigger categories_updated_at before update on public.categories
  for each row execute function public.handle_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.seller_businesses enable row level security;
alter table public.seller_categories enable row level security;
alter table public.service_areas enable row level security;
alter table public.product_requests enable row level security;
alter table public.request_recipients enable row level security;
alter table public.seller_responses enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.admin_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.seller_products enable row level security;

-- Helper function to check role (security definer to avoid RLS recursion)
create or replace function public.has_role(role user_role)
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and profiles.role = has_role.role
  );
$$ language sql security definer stable;

-- Helper: current user's seller business id
create or replace function public.current_seller_id()
returns uuid as $$
  select id from public.seller_businesses where owner_id = auth.uid() limit 1;
$$ language sql security definer stable;

-- PROFILES
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid() or public.has_role('admin'));

create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid());

create policy "profiles_admin_update" on public.profiles
  for update using (public.has_role('admin'));

-- CATEGORIES: readable by all, writable by admin only
create policy "categories_select_all" on public.categories
  for select using (true);

create policy "categories_admin_write" on public.categories
  for all using (public.has_role('admin'));

-- SELLER_BUSINESSES
create policy "seller_business_select_own" on public.seller_businesses
  for select using (owner_id = auth.uid() or public.has_role('admin'));

create policy "seller_business_select_public_approved" on public.seller_businesses
  for select using (verification_status = 'approved');

create policy "seller_business_insert_own" on public.seller_businesses
  for insert with check (owner_id = auth.uid() and public.has_role('seller'));

create policy "seller_business_update_own" on public.seller_businesses
  for update using (owner_id = auth.uid());

create policy "seller_business_admin_manage" on public.seller_businesses
  for update using (public.has_role('admin'));

-- SELLER_CATEGORIES
create policy "seller_categories_select" on public.seller_categories
  for select using (
    seller_id = public.current_seller_id()
    or public.has_role('admin')
    or exists (
      select 1 from public.seller_businesses sb
      where sb.id = seller_categories.seller_id and sb.verification_status = 'approved'
    )
  );

create policy "seller_categories_manage_own" on public.seller_categories
  for all using (seller_id = public.current_seller_id());

create policy "seller_categories_admin_manage" on public.seller_categories
  for all using (public.has_role('admin'));

-- SERVICE_AREAS
create policy "service_areas_select" on public.service_areas
  for select using (seller_id = public.current_seller_id() or public.has_role('admin'));

create policy "service_areas_manage_own" on public.service_areas
  for all using (seller_id = public.current_seller_id());

-- PRODUCT_REQUESTS
create policy "requests_select_own" on public.product_requests
  for select using (buyer_id = auth.uid() or public.has_role('admin'));

create policy "requests_insert_own" on public.product_requests
  for insert with check (buyer_id = auth.uid() and public.has_role('buyer'));

create policy "requests_update_own" on public.product_requests
  for update using (buyer_id = auth.uid());

create policy "requests_admin_manage" on public.product_requests
  for update using (public.has_role('admin'));

-- Sellers can see requests sent to them (via recipients)
create policy "requests_select_recipients" on public.product_requests
  for select using (
    exists (
      select 1 from public.request_recipients rr
      where rr.request_id = product_requests.id
        and rr.seller_id = public.current_seller_id()
    )
  );

-- REQUEST_RECIPIENTS
create policy "recipients_select_buyer" on public.request_recipients
  for select using (
    seller_id = public.current_seller_id()
    or public.has_role('admin')
    or exists (
      select 1 from public.product_requests pr
      where pr.id = request_recipients.request_id and pr.buyer_id = auth.uid()
    )
  );

create policy "recipients_update_seller" on public.request_recipients
  for update using (seller_id = public.current_seller_id());

create policy "recipients_admin_manage" on public.request_recipients
  for all using (public.has_role('admin'));

-- SELLER_RESPONSES
create policy "responses_select_buyer" on public.seller_responses
  for select using (
    seller_id = public.current_seller_id()
    or public.has_role('admin')
    or exists (
      select 1 from public.product_requests pr
      where pr.id = seller_responses.request_id and pr.buyer_id = auth.uid()
    )
  );

create policy "responses_insert_seller" on public.seller_responses
  for insert with check (
    seller_id = public.current_seller_id()
    and public.has_role('seller')
  );

create policy "responses_update_seller" on public.seller_responses
  for update using (seller_id = public.current_seller_id());

create policy "responses_admin_manage" on public.seller_responses
  for all using (public.has_role('admin'));

-- NOTIFICATIONS
create policy "notifications_select_own" on public.notifications
  for select using (user_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update using (user_id = auth.uid());

create policy "notifications_delete_own" on public.notifications
  for delete using (user_id = auth.uid());

-- System inserts notifications via service role (no client-side insert policy)

-- REPORTS
create policy "reports_select_own" on public.reports
  for select using (reporter_id = auth.uid() or public.has_role('admin'));

create policy "reports_insert" on public.reports
  for insert with check (reporter_id = auth.uid());

create policy "reports_admin_manage" on public.reports
  for all using (public.has_role('admin'));

-- ADMIN_SETTINGS: readable by admin only, updated by admin
create policy "settings_admin" on public.admin_settings
  for all using (public.has_role('admin'));

-- AUDIT_LOGS: admin only
create policy "audit_logs_admin" on public.audit_logs
  for all using (public.has_role('admin'));

-- SELLER_PRODUCTS
create policy "products_select_public" on public.seller_products
  for select using (
    is_active = true
    or seller_id = public.current_seller_id()
    or public.has_role('admin')
  );

create policy "products_manage_own" on public.seller_products
  for all using (seller_id = public.current_seller_id());

-- ============================================================
-- MATCHING FUNCTION: find eligible sellers for a request
-- ============================================================

create or replace function public.match_sellers_for_request(request_id uuid)
returns table (seller_id uuid, distance_km numeric) as $$
declare
  req record;
begin
  select * into req from public.product_requests where id = request_id;

  return query
  select
    sb.id,
    public.haversine_distance(req.latitude, req.longitude, sb.latitude, sb.longitude) as distance_km
  from public.seller_businesses sb
  join public.service_areas sa on sa.seller_id = sb.id
  join public.seller_categories sc on sc.seller_id = sb.id
  where
    sb.verification_status = 'approved'
    and sc.category_id = req.category_id
    -- Seller serves this area if request location within seller's service radius
    -- OR seller within buyer's search radius
    and (
      public.haversine_distance(req.latitude, req.longitude, sb.latitude, sb.longitude) <= req.radius_km
      or public.haversine_distance(req.latitude, req.longitude, sb.latitude, sb.longitude) <= sa.radius_km
    )
    -- Exclude sellers who already received this request
    and not exists (
      select 1 from public.request_recipients rr
      where rr.request_id = request_id and rr.seller_id = sb.id
    );
end;
$$ language plpgsql security definer;

-- ============================================================
-- EXPIRATION FUNCTION: mark expired requests and no-responses
-- Called by scheduled job (pg_cron or API route)
-- ============================================================

create or replace function public.expire_stale_requests()
returns integer as $$
declare
  expired_count integer := 0;
begin
  -- Mark requests as expired
  with expired as (
    update public.product_requests
    set status = 'expired', updated_at = now()
    where status in ('submitted', 'sent_to_sellers', 'responding', 'offers_received', 'no_response')
      and expires_at < now()
    returning id, buyer_id
  )
  select count(*) into expired_count from expired;

  -- Mark pending recipients as no_response
  update public.request_recipients rr
  set response_status = 'no_response'
  from public.product_requests pr
  where rr.request_id = pr.id
    and pr.status = 'expired'
    and rr.response_status = 'pending';

  -- Notify buyers of expiration
  insert into public.notifications (user_id, title, message, notification_type, related_request_id)
  select
    pr.buyer_id,
    'Request expired',
    'Your request for "' || pr.product_name || '" has expired. You can submit a new request anytime.',
    'request_expired',
    pr.id
  from public.product_requests pr
  where pr.status = 'expired'
    and pr.updated_at > now() - interval '1 minute';

  return expired_count;
end;
$$ language plpgsql security definer;

-- ============================================================
-- SEED DATA: default categories and settings
-- ============================================================

insert into public.categories (name, slug, description, icon, is_active, is_launch_category, sort_order) values
  ('Hardware & Plumbing', 'hardware-plumbing', 'Pipes, fittings, valves, sanitary ware, and hardware supplies.', 'Wrench', true, true, 1),
  ('Electrical', 'electrical', 'Wiring, switches, lighting, circuit breakers, and electrical fittings.', 'Zap', false, false, 2),
  ('Automobile Parts', 'automobile-parts', 'Spare parts, accessories, and consumables for all vehicle types.', 'Car', false, false, 3),
  ('Industrial Supplies', 'industrial-supplies', 'Industrial equipment, raw materials, and maintenance supplies.', 'Factory', false, false, 4),
  ('Tools & Machinery', 'tools-machinery', 'Power tools, hand tools, and machinery for professionals.', 'Hammer', false, false, 5),
  ('Construction Materials', 'construction-materials', 'Cement, steel, tiles, paints, and building materials.', 'Building2', false, false, 6)
on conflict (name) do nothing;

insert into public.admin_settings (setting_key, setting_value, description) values
  ('request_expiry_minutes', '30', 'Default response window for product requests in minutes'),
  ('search_radius_options', '[5, 10, 15, 25]', 'Available search radius options in km (25 = city-wide)'),
  ('default_search_radius_km', '10', 'Default search radius for new requests'),
  ('seller_auto_approval', 'false', 'Automatically approve new seller registrations'),
  ('notifications_enabled', 'true', 'Enable in-app notifications platform-wide')
on conflict (setting_key) do nothing;