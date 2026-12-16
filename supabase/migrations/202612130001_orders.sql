create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  client_request_id uuid not null unique,
  order_number text not null unique,
  customer jsonb not null,
  items jsonb not null,
  product_subtotal bigint not null default 0 check (product_subtotal >= 0),
  has_quote_items boolean not null default false,
  delivery_fee bigint check (delivery_fee is null or delivery_fee >= 0),
  total_amount bigint check (total_amount is null or total_amount >= 0),
  status text not null default 'awaiting_quote'
    check (status in ('awaiting_quote', 'awaiting_payment', 'processing', 'dispatched', 'delivered', 'cancelled')),
  payment_status text not null default 'not_started'
    check (payment_status in ('not_started', 'pending', 'paid', 'failed', 'refunded')),
  paystack_reference text unique,
  payment_url text,
  tracking_details text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);

alter table public.orders enable row level security;

revoke all on public.orders from anon, authenticated;
grant all on public.orders to service_role;
