-- Create bus_route_progress table if it doesn't exist
create table if not exists public.bus_route_progress (
  bus_id uuid primary key references public.buses(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  current_stop_id uuid references public.stops(id) on delete set null,
  next_stop_id uuid references public.stops(id) on delete set null,
  status text not null check (status in ('on_time', 'delayed', 'reached_destination', 'out_of_service')),
  delay_minutes integer not null default 0 check (delay_minutes >= 0),
  updated_at timestamptz not null default now()
);

-- Create bus_stop_predictions table if it doesn't exist
create table if not exists public.bus_stop_predictions (
  bus_id uuid not null references public.buses(id) on delete cascade,
  stop_id uuid not null references public.stops(id) on delete cascade,
  estimated_arrival_at timestamptz not null,
  predicted_at timestamptz not null default now(),
  primary key (bus_id, stop_id)
);

-- Indexes for performance
create index if not exists bus_route_progress_route_id_idx on public.bus_route_progress(route_id);
create index if not exists bus_route_progress_current_stop_id_idx on public.bus_route_progress(current_stop_id);
create index if not exists bus_route_progress_next_stop_id_idx on public.bus_route_progress(next_stop_id);
create index if not exists bus_route_progress_updated_at_idx on public.bus_route_progress(updated_at desc);

create index if not exists bus_stop_predictions_stop_id_idx on public.bus_stop_predictions(stop_id);
create index if not exists bus_stop_predictions_bus_id_idx on public.bus_stop_predictions(bus_id);

-- Enable RLS
alter table public.bus_route_progress enable row level security;
alter table public.bus_stop_predictions enable row level security;

-- Revoke all privileges from anon and authenticated
revoke all on public.bus_route_progress from anon, authenticated;
revoke all on public.bus_stop_predictions from anon, authenticated;

-- Grant select
grant select on public.bus_route_progress to anon, authenticated;
grant select on public.bus_stop_predictions to anon, authenticated;

-- Drop existing policies if they exist to avoid conflict
drop policy if exists select_active_bus_route_progress on public.bus_route_progress;
drop policy if exists select_active_bus_stop_predictions on public.bus_stop_predictions;

-- Create RLS Policies
create policy select_active_bus_route_progress on public.bus_route_progress
  for select
  to anon, authenticated
  using (
    (select b.is_active from public.buses b where b.id = bus_id) = true
    and
    (select r.is_active from public.routes r where r.id = route_id) = true
  );

create policy select_active_bus_stop_predictions on public.bus_stop_predictions
  for select
  to anon, authenticated
  using (
    (select b.is_active from public.buses b where b.id = bus_id) = true
    and
    exists (
      select 1 
      from public.bus_route_assignments bra
      join public.routes r on r.id = bra.route_id
      where bra.bus_id = bus_stop_predictions.bus_id
      and bra.is_active = true
      and r.is_active = true
    )
  );

-- Add the tables to the supabase_realtime publication safely
do $$
begin
  if not exists (
    select 1 
    from pg_publication_tables 
    where pubname = 'supabase_realtime' 
    and schemaname = 'public' 
    and tablename = 'bus_route_progress'
  ) then
    alter publication supabase_realtime add table public.bus_route_progress;
  end if;
  
  if not exists (
    select 1 
    from pg_publication_tables 
    where pubname = 'supabase_realtime' 
    and schemaname = 'public' 
    and tablename = 'bus_stop_predictions'
  ) then
    alter publication supabase_realtime add table public.bus_stop_predictions;
  end if;
end;
$$;
