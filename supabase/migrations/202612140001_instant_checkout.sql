create table if not exists public.shipping_quotes (
  id uuid primary key,
  client_request_id uuid not null,
  customer jsonb not null,
  items jsonb not null,
  product_subtotal bigint not null check (product_subtotal >= 0),
  request_token text not null,
  destination_address_code bigint not null,
  matched_address text not null,
  pickup_date date not null,
  package_items jsonb not null,
  package_dimension jsonb not null,
  package_weight_kg numeric not null check (package_weight_kg > 0),
  rates jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists shipping_quotes_request_created_idx
  on public.shipping_quotes (client_request_id, created_at desc);
create index if not exists shipping_quotes_expiry_idx
  on public.shipping_quotes (expires_at);

alter table public.orders
  add column if not exists shipping_quote_id uuid references public.shipping_quotes(id),
  add column if not exists shipping_provider text,
  add column if not exists shipbubble_request_token text,
  add column if not exists shipping_option jsonb,
  add column if not exists shipping_status text not null default 'not_required',
  add column if not exists shipbubble_order_id text,
  add column if not exists courier_name text,
  add column if not exists tracking_code text,
  add column if not exists tracking_url text,
  add column if not exists delivery_eta text,
  add column if not exists shipping_error text;

alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check
  check (payment_status in ('not_started', 'initializing', 'pending', 'paid', 'failed', 'refunded'));

alter table public.orders drop constraint if exists orders_shipping_status_check;
alter table public.orders add constraint orders_shipping_status_check
  check (shipping_status in ('not_required', 'awaiting_payment', 'awaiting_booking', 'booking', 'booking_failed', 'booking_unknown', 'booked'));

create unique index if not exists orders_shipping_quote_unique_idx
  on public.orders (shipping_quote_id) where shipping_quote_id is not null;
create unique index if not exists orders_shipbubble_order_unique_idx
  on public.orders (shipbubble_order_id) where shipbubble_order_id is not null;

alter table public.shipping_quotes enable row level security;
revoke all on public.shipping_quotes from anon, authenticated;
grant all on public.shipping_quotes to service_role;
