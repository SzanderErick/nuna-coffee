-- Nuna Coffee MVP initial schema, RLS, storage buckets and atomic order creation RPC.
create extension if not exists pgcrypto;

create type public.selection_type as enum ('SINGLE', 'MULTI');
create type public.fulfillment_type as enum ('PICKUP', 'DELIVERY');
create type public.payment_method as enum ('CASH_ON_PICKUP', 'QR');
create type public.payment_status as enum ('UNPAID', 'PAYMENT_SUBMITTED', 'PAID');
create type public.order_status as enum ('RECEIVED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 1 and 60),
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_public_order_idx on public.categories (is_active, display_order, created_at, id);
create trigger categories_updated_at before update on public.categories for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 1 and 80),
  description text check (description is null or char_length(description) <= 300),
  base_price_cents integer not null check (base_price_cents between 100 and 1000000),
  image_url text check (image_url is null or (char_length(image_url) <= 500 and image_url ~ '^https?://')),
  display_order integer not null default 0 check (display_order >= 0),
  is_available boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_order_idx on public.products (category_id, display_order, created_at, id);
create index products_active_idx on public.products (is_active, is_available);
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();

create table public.option_groups (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  selection_type public.selection_type not null,
  is_required boolean not null default false,
  min_selections integer not null default 0 check (min_selections between 0 and 10),
  max_selections integer not null default 1 check (max_selections between 1 and 10),
  display_order integer not null default 0 check (display_order >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint option_groups_selection_rules check (
    (selection_type = 'SINGLE' and max_selections = 1 and min_selections = case when is_required then 1 else 0 end)
    or (selection_type = 'MULTI' and min_selections <= max_selections and (not is_required or min_selections >= 1))
  )
);
create index option_groups_product_idx on public.option_groups (product_id, display_order, created_at, id);
create trigger option_groups_updated_at before update on public.option_groups for each row execute function public.set_updated_at();

create table public.options (
  id uuid primary key default gen_random_uuid(),
  option_group_id uuid not null references public.option_groups(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  price_delta_cents integer not null default 0 check (price_delta_cents between 0 and 100000),
  is_default boolean not null default false,
  is_available boolean not null default true,
  is_active boolean not null default true,
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index options_group_idx on public.options (option_group_id, display_order, created_at, id);
create unique index options_one_default_per_group_idx on public.options (option_group_id) where is_default;
create trigger options_updated_at before update on public.options for each row execute function public.set_updated_at();

create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'Nuna Coffee' check (char_length(btrim(store_name)) between 1 and 60),
  address text not null default 'Renato Prada 20, entre Eduardo Pérez y G. Pacheco',
  whatsapp_number text not null check (whatsapp_number ~ '^\+591[0-9]{7,8}$'),
  accepting_orders boolean not null default true,
  delivery_enabled boolean not null default false,
  delivery_enabled_at timestamptz,
  payment_qr_image_path text check (payment_qr_image_path is null or char_length(payment_qr_image_path) <= 200),
  payment_qr_image_url text check (payment_qr_image_url is null or char_length(payment_qr_image_url) <= 500),
  payment_qr_updated_at timestamptz,
  creator_name text not null default 'Equipo Nuna Coffee' check (char_length(btrim(creator_name)) between 1 and 80),
  creator_bio text not null default 'Café de especialidad en Potosí.' check (char_length(btrim(creator_bio)) between 1 and 600),
  updated_at timestamptz not null default now(),
  updated_by_auth_user_id uuid references auth.users(id) on delete set null
);
create trigger store_settings_updated_at before update on public.store_settings for each row execute function public.set_updated_at();

create table public.order_counters (
  date_key text primary key check (date_key ~ '^[0-9]{8}$'),
  last_number integer not null default 0 check (last_number >= 0),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique check (order_number ~ '^N-[0-9]{8}-[0-9]{3,}$'),
  tracking_token text not null unique check (tracking_token ~ '^[A-Za-z0-9_-]{32}$'),
  customer_name text not null check (char_length(btrim(customer_name)) between 2 and 60),
  customer_phone text not null check (customer_phone ~ '^\+591[0-9]{7,8}$'),
  fulfillment_type public.fulfillment_type not null,
  pickup_time text check (pickup_time is null or char_length(btrim(pickup_time)) between 1 and 40),
  delivery_reference text check (delivery_reference is null or char_length(btrim(delivery_reference)) between 1 and 200),
  notes text check (notes is null or char_length(notes) <= 300),
  status public.order_status not null default 'RECEIVED',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'UNPAID',
  currency text not null default 'BOB' check (currency = 'BOB'),
  subtotal_cents integer not null check (subtotal_cents >= 100),
  total_cents integer not null check (total_cents >= 100),
  payment_proof_path text check (payment_proof_path is null or char_length(payment_proof_path) <= 500),
  payment_proof_mime_type text check (payment_proof_mime_type is null or payment_proof_mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  payment_proof_size_bytes integer check (payment_proof_size_bytes is null or payment_proof_size_bytes between 1 and 5242880),
  payment_proof_uploaded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status_updated_at timestamptz not null default now(),
  constraint orders_fulfillment_fields check (
    (fulfillment_type = 'PICKUP' and pickup_time is not null and delivery_reference is null)
    or (fulfillment_type = 'DELIVERY' and delivery_reference is not null and pickup_time is null)
  ),
  constraint orders_payment_proof_fields check (
    (payment_method = 'CASH_ON_PICKUP' and payment_proof_path is null and payment_proof_mime_type is null and payment_proof_size_bytes is null and payment_proof_uploaded_at is null and payment_status in ('UNPAID', 'PAID'))
    or (payment_method = 'QR' and payment_proof_path is not null and payment_proof_mime_type is not null and payment_proof_size_bytes is not null and payment_proof_uploaded_at is not null and payment_status in ('PAYMENT_SUBMITTED', 'UNPAID', 'PAID'))
  )
);
create index orders_status_created_idx on public.orders (status, created_at);
create index orders_created_idx on public.orders (created_at);
create index orders_payment_status_idx on public.orders (payment_status);
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null check (char_length(product_name) between 1 and 80),
  unit_price_cents integer not null check (unit_price_cents >= 100),
  quantity integer not null check (quantity between 1 and 20),
  line_total_cents integer not null check (line_total_cents >= 100),
  notes text check (notes is null or char_length(notes) <= 200),
  created_at timestamptz not null default now()
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_item_options (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  option_id uuid references public.options(id) on delete set null,
  option_name text not null check (char_length(option_name) between 1 and 60),
  price_delta_cents integer not null check (price_delta_cents between 0 and 100000)
);
create index order_item_options_item_idx on public.order_item_options (order_item_id);

create table public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  reason text check (reason is null or char_length(reason) <= 200),
  changed_by_auth_user_id uuid references auth.users(id) on delete set null,
  changed_by_email text check (changed_by_email is null or char_length(changed_by_email) <= 254),
  created_at timestamptz not null default now()
);
create index order_status_events_order_idx on public.order_status_events (order_id, created_at);

-- RLS: deny by default for anon/authenticated; all access is server-side with service role.
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.option_groups enable row level security;
alter table public.options enable row level security;
alter table public.store_settings enable row level security;
alter table public.order_counters enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_options enable row level security;
alter table public.order_status_events enable row level security;

-- Storage buckets.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('payment-qr', 'payment-qr', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('payment-proofs', 'payment-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "public read payment-qr" on storage.objects;
create policy "public read payment-qr" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'payment-qr');

-- Atomic order creation: allocate daily counter, insert order, snapshots and initial event.
create or replace function public.create_order(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_date_key text := p_payload->>'businessDateKey';
  v_seq integer;
  v_order_number text;
  v_order_id uuid := (p_payload->>'id')::uuid;
  v_now timestamptz := now();
  v_item jsonb;
  v_option jsonb;
begin
  insert into public.order_counters (date_key, last_number, updated_at)
  values (v_date_key, 1, v_now)
  on conflict (date_key) do update
    set last_number = public.order_counters.last_number + 1, updated_at = v_now
  returning last_number into v_seq;

  v_order_number := 'N-' || v_date_key || '-' || lpad(v_seq::text, 3, '0');

  insert into public.orders (
    id, order_number, tracking_token, customer_name, customer_phone, fulfillment_type,
    pickup_time, delivery_reference, notes, status, payment_method, payment_status, currency,
    subtotal_cents, total_cents, payment_proof_path, payment_proof_mime_type,
    payment_proof_size_bytes, payment_proof_uploaded_at, created_at, updated_at, status_updated_at
  ) values (
    v_order_id, v_order_number, p_payload->>'trackingToken', btrim(p_payload->>'customerName'),
    p_payload->>'customerPhone', (p_payload->>'fulfillmentType')::public.fulfillment_type,
    nullif(p_payload->>'pickupTime', ''), nullif(p_payload->>'deliveryReference', ''),
    nullif(p_payload->>'notes', ''), 'RECEIVED', (p_payload->>'paymentMethod')::public.payment_method,
    (p_payload->>'paymentStatus')::public.payment_status, 'BOB',
    (p_payload->>'subtotalCents')::integer, (p_payload->>'totalCents')::integer,
    nullif(p_payload->>'paymentProofPath', ''), nullif(p_payload->>'paymentProofMimeType', ''),
    (p_payload->>'paymentProofSizeBytes')::integer,
    nullif(p_payload->>'paymentProofUploadedAt', '')::timestamptz,
    v_now, v_now, v_now
  );

  for v_item in select value from jsonb_array_elements(p_payload->'items') loop
    insert into public.order_items (
      id, order_id, product_id, product_name, unit_price_cents, quantity, line_total_cents, notes, created_at
    ) values (
      (v_item->>'id')::uuid, v_order_id, (v_item->>'productId')::uuid, v_item->>'productName',
      (v_item->>'unitPriceCents')::integer, (v_item->>'quantity')::integer,
      (v_item->>'lineTotalCents')::integer, nullif(v_item->>'notes', ''), v_now
    );

    for v_option in select value from jsonb_array_elements(coalesce(v_item->'options', '[]'::jsonb)) loop
      insert into public.order_item_options (
        id, order_item_id, option_id, option_name, price_delta_cents
      ) values (
        (v_option->>'id')::uuid, (v_item->>'id')::uuid, (v_option->>'optionId')::uuid,
        v_option->>'optionName', (v_option->>'priceDeltaCents')::integer
      );
    end loop;
  end loop;

  insert into public.order_status_events (
    id, order_id, from_status, to_status, reason, changed_by_auth_user_id, changed_by_email, created_at
  ) values (
    (p_payload->>'initialEventId')::uuid, v_order_id, null, 'RECEIVED', null, null, null, v_now
  );

  return jsonb_build_object(
    'id', v_order_id,
    'orderNumber', v_order_number,
    'createdAt', v_now,
    'updatedAt', v_now,
    'statusUpdatedAt', v_now
  );
end;
$$;

revoke all on function public.create_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb) to service_role;

-- Atomic admin status transition with audit event.
create or replace function public.transition_order(
  p_order_id uuid,
  p_to_status public.order_status,
  p_reason text,
  p_admin_id uuid,
  p_admin_email text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_now timestamptz := now();
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if not (
    (v_order.status = 'RECEIVED' and p_to_status in ('PREPARING', 'CANCELLED')) or
    (v_order.status = 'PREPARING' and p_to_status in ('READY', 'CANCELLED')) or
    (v_order.status = 'READY' and p_to_status in ('COMPLETED', 'CANCELLED'))
  ) then
    return jsonb_build_object('status', 'invalid_transition', 'currentStatus', v_order.status);
  end if;

  if p_to_status = 'CANCELLED' and (v_reason is null or char_length(v_reason) > 200) then
    return jsonb_build_object('status', 'validation_error');
  end if;
  if p_to_status <> 'CANCELLED' and v_reason is not null then
    return jsonb_build_object('status', 'validation_error');
  end if;

  update public.orders
    set status = p_to_status, status_updated_at = v_now, updated_at = v_now
    where id = p_order_id;

  insert into public.order_status_events (
    id, order_id, from_status, to_status, reason, changed_by_auth_user_id, changed_by_email, created_at
  ) values (
    gen_random_uuid(), p_order_id, v_order.status, p_to_status,
    case when p_to_status = 'CANCELLED' then v_reason else null end,
    p_admin_id, lower(p_admin_email), v_now
  );

  return jsonb_build_object('status', 'ok', 'id', p_order_id);
end;
$$;

revoke all on function public.transition_order(uuid, public.order_status, text, uuid, text) from public, anon, authenticated;
grant execute on function public.transition_order(uuid, public.order_status, text, uuid, text) to service_role;
