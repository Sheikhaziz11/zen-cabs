-- Zen Cabs — Bookings schema for Supabase
-- Run this whole file in Supabase SQL Editor (Dashboard → SQL Editor → New query)

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_id text not null unique,
  customer_name text not null,
  customer_phone text not null,
  booking_date date not null,
  booking_time text,
  pickup_location text not null,
  drop_location text not null,
  car_type text not null,
  vehicle_name text,
  trip_details text,
  price numeric(10, 2) not null default 0,
  booking_status text not null default 'pending'
    check (booking_status in ('pending', 'confirmed', 'completed', 'cancelled')),
  booking_source text not null default 'phone'
    check (booking_source in ('phone', 'whatsapp', 'website', 'other')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'partial', 'paid')),
  payment_method text
    check (payment_method in ('cash', 'upi', 'bank_transfer', 'card', 'other') or payment_method is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_booking_date on public.bookings (booking_date);
create index if not exists idx_bookings_customer_phone on public.bookings (customer_phone);
create index if not exists idx_bookings_status on public.bookings (booking_status);
create index if not exists idx_bookings_source on public.bookings (booking_source);
create index if not exists idx_bookings_created_at on public.bookings (created_at desc);

-- Keep updated_at current on every edit
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- Auto-generate a human-friendly booking_id like ZC-00001 if not supplied
create sequence if not exists public.bookings_seq;

create or replace function public.set_booking_id()
returns trigger as $$
begin
  if new.booking_id is null or new.booking_id = '' then
    new.booking_id := 'ZC-' || lpad(nextval('public.bookings_seq')::text, 5, '0');
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_bookings_set_id on public.bookings;
create trigger trg_bookings_set_id
  before insert on public.bookings
  for each row execute function public.set_booking_id();

-- Row Level Security: only authenticated (admin) users may read/write bookings.
-- The public booking form on the website should call a Supabase Edge Function
-- or a server-side insert instead of inserting directly as an anonymous user.
alter table public.bookings enable row level security;

drop policy if exists "Authenticated users can read bookings" on public.bookings;
create policy "Authenticated users can read bookings"
  on public.bookings for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can insert bookings" on public.bookings;
create policy "Authenticated users can insert bookings"
  on public.bookings for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update bookings" on public.bookings;
create policy "Authenticated users can update bookings"
  on public.bookings for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated users can delete bookings" on public.bookings;
create policy "Authenticated users can delete bookings"
  on public.bookings for delete
  to authenticated
  using (true);

-- Optional: allow the public website's booking form to insert as an anonymous
-- visitor (customer-submitted bookings), while still blocking anon read/update/delete.
-- Uncomment if you want the public <BookingForm> to write directly via supabase-js.
-- drop policy if exists "Public can create bookings" on public.bookings;
-- create policy "Public can create bookings"
--   on public.bookings for insert
--   to anon
--   with check (booking_status = 'pending' and booking_source = 'website');
