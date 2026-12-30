-- 1. Create routes table
create table public.routes (
  id uuid primary key default gen_random_uuid(),
  route_code text not null unique check (length(trim(route_code)) > 0),
  route_name text not null check (length(trim(route_name)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Create stops table
create table public.stops (
  id uuid primary key default gen_random_uuid(),
  stop_code text not null unique check (length(trim(stop_code)) > 0),
  stop_name text not null check (length(trim(stop_name)) > 0),
  latitude double precision not null check (latitude >= -90 and latitude <= 90),
  longitude double precision not null check (longitude >= -180 and longitude <= 180),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Create route_stops table
create table public.route_stops (
  route_id uuid not null references public.routes(id) on delete cascade,
  stop_id uuid not null references public.stops(id) on delete restrict,
  stop_order integer not null check (stop_order > 0),
  created_at timestamptz not null default now(),
  primary key (route_id, stop_order)
);

-- 4. Create buses table
create table public.buses (
  id uuid primary key default gen_random_uuid(),
  bus_number text not null unique check (length(trim(bus_number)) > 0),
  display_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Create bus_route_assignments table
create table public.bus_route_assignments (
  id uuid primary key default gen_random_uuid(),
  bus_id uuid not null references public.buses(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  is_active boolean not null default true,
  assigned_at timestamptz not null default now()
);

-- Indexes for performance & constraints
-- Partial unique index: only one active route assignment per bus
create unique index bus_route_assignments_one_active_idx on public.bus_route_assignments (bus_id) where (is_active = true);

-- Foreign key indexes
create index route_stops_stop_id_idx on public.route_stops (stop_id);
create index bus_route_assignments_route_id_idx on public.bus_route_assignments (route_id);

-- Lookup indexes
create index routes_active_idx on public.routes (is_active) where (is_active = true);
create index stops_active_idx on public.stops (is_active) where (is_active = true);
create index buses_active_idx on public.buses (is_active) where (is_active = true);
create index bus_route_assignments_active_idx on public.bus_route_assignments (is_active) where (is_active = true);

-- Row Level Security
alter table public.routes enable row level security;
alter table public.stops enable row level security;
alter table public.route_stops enable row level security;
alter table public.buses enable row level security;
alter table public.bus_route_assignments enable row level security;

-- Grants
-- Revoke all default privileges from public for safety
revoke all on public.routes from anon, authenticated;
revoke all on public.stops from anon, authenticated;
revoke all on public.route_stops from anon, authenticated;
revoke all on public.buses from anon, authenticated;
revoke all on public.bus_route_assignments from anon, authenticated;

-- Explicitly grant SELECT to anon and authenticated roles
grant select on public.routes to anon, authenticated;
grant select on public.stops to anon, authenticated;
grant select on public.route_stops to anon, authenticated;
grant select on public.buses to anon, authenticated;
grant select on public.bus_route_assignments to anon, authenticated;

-- SELECT policies
create policy select_active_routes on public.routes
  for select
  to anon, authenticated
  using (is_active = true);

create policy select_active_stops on public.stops
  for select
  to anon, authenticated
  using (is_active = true);

create policy select_active_buses on public.buses
  for select
  to anon, authenticated
  using (is_active = true);

create policy select_active_route_stops on public.route_stops
  for select
  to anon, authenticated
  using (
    (select r.is_active from public.routes r where r.id = route_id) = true
    and
    (select s.is_active from public.stops s where s.id = stop_id) = true
  );

create policy select_active_assignments on public.bus_route_assignments
  for select
  to anon, authenticated
  using (
    is_active = true
    and
    (select b.is_active from public.buses b where b.id = bus_id) = true
    and
    (select r.is_active from public.routes r where r.id = route_id) = true
  );
