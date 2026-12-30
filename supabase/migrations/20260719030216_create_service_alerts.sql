-- Create service_alerts table
create table public.service_alerts (
  id uuid primary key default gen_random_uuid(),
  route_id uuid references public.routes(id) on delete set null,
  bus_id uuid references public.buses(id) on delete set null,
  alert_type text not null check (alert_type in ('general', 'delay', 'cancellation', 'route_change', 'emergency')),
  severity text not null check (severity in ('info', 'warning', 'critical')),
  title text not null check (length(trim(title)) > 0),
  message text not null check (length(trim(message)) > 0),
  starts_at timestamp with time zone default now() not null,
  ends_at timestamp with time zone,
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null
);

-- Indexes for performance & foreign keys
create index service_alerts_route_id_idx on public.service_alerts (route_id);
create index service_alerts_bus_id_idx on public.service_alerts (bus_id);
create index service_alerts_active_period_idx on public.service_alerts (is_active, starts_at, ends_at) where (is_active = true);

-- Enable Row Level Security
alter table public.service_alerts enable row level security;

-- Revoke write permissions from public/anon/authenticated
revoke all on public.service_alerts from public, anon, authenticated;
grant select on public.service_alerts to anon, authenticated;

-- Allow reading only active alerts within their start/end period
create policy "Allow select for active alerts in valid period"
  on public.service_alerts
  for select
  to anon, authenticated
  using (
    is_active = true
    and starts_at <= now()
    and (ends_at is null or ends_at >= now())
  );
