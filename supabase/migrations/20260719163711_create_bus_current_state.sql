-- Create bus_current_state table
create table public.bus_current_state (
  bus_id uuid primary key references public.buses(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  latitude double precision not null check (latitude >= -90 and latitude <= 90),
  longitude double precision not null check (longitude >= -180 and longitude <= 180),
  speed_kph double precision check (speed_kph >= 0),
  heading_degrees double precision check (heading_degrees >= 0 and heading_degrees < 360),
  recorded_at timestamptz not null,
  received_at timestamptz not null default now()
);

-- Indexes for route_id and recorded_at
create index bus_current_state_route_id_idx on public.bus_current_state(route_id);
create index bus_current_state_recorded_at_idx on public.bus_current_state(recorded_at desc);

-- Enable RLS
alter table public.bus_current_state enable row level security;

-- Revoke all privileges from anon and authenticated first
revoke all on public.bus_current_state from anon, authenticated;

-- Grant select to anon and authenticated
grant select on public.bus_current_state to anon, authenticated;

-- RLS Policy for read access: active buses and active routes
create policy select_active_bus_states on public.bus_current_state
  for select
  to anon, authenticated
  using (
    (select b.is_active from public.buses b where b.id = bus_id) = true
    and
    (select r.is_active from public.routes r where r.id = route_id) = true
  );

-- Add the table to the supabase_realtime publication safely
do $$
begin
  if not exists (
    select 1 
    from pg_publication_tables 
    where pubname = 'supabase_realtime' 
    and schemaname = 'public' 
    and tablename = 'bus_current_state'
  ) then
    alter publication supabase_realtime add table public.bus_current_state;
  end if;
end;
$$;
