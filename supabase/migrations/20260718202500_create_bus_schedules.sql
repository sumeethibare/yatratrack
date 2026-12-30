-- Create schedules table
create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  bus_id uuid not null references public.buses(id) on delete cascade,
  departure_time time not null,
  arrival_time time not null,
  arrival_day_offset smallint default 0 check (arrival_day_offset in (0, 1)),
  service_days smallint[] not null check (service_days <@ array[0,1,2,3,4,5,6]::smallint[]),
  platform varchar(20) check (platform is null or (char_length(platform) > 0 and char_length(platform) <= 20)),
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null
);

-- Add indexes
create index schedules_route_id_idx on public.schedules (route_id);
create index schedules_bus_id_idx on public.schedules (bus_id);
create index schedules_is_active_idx on public.schedules (is_active);

-- Enable RLS
alter table public.schedules enable row level security;

-- Revoke write permissions
revoke all on public.schedules from public, anon, authenticated;
grant select on public.schedules to anon, authenticated;

-- Public users may read only active schedules whose route and bus are also active.
create policy "Allow select for active schedules on active routes and buses"
  on public.schedules
  for select
  to anon, authenticated
  using (
    is_active = true
    and exists (
      select 1 from public.routes r
      where r.id = route_id and r.is_active = true
    )
    and exists (
      select 1 from public.buses b
      where b.id = bus_id and b.is_active = true
    )
  );

-- Seed data
-- Two schedules per bus matching their active assignments in seed.sql
insert into public.schedules (route_id, bus_id, departure_time, arrival_time, arrival_day_offset, service_days, platform)
values
  -- Bus 1, Route 1
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b301', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f01', '08:00:00', '11:30:00', 0, array[0,1,2,3,4,5,6]::smallint[], 'Platform 1'),
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b301', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f01', '14:00:00', '17:30:00', 0, array[0,1,2,3,4,5,6]::smallint[], 'Platform 3'),
  
  -- Bus 2, Route 2
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b302', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f02', '09:15:00', '10:00:00', 0, array[1,2,3,4,5]::smallint[], 'Bay 2'),
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b302', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f02', '16:30:00', '17:15:00', 0, array[1,2,3,4,5]::smallint[], 'Bay 2'),
  
  -- Bus 3, Route 3
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b303', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f03', '07:30:00', '09:45:00', 0, array[1,2,3,4,5,6]::smallint[], 'PF-4'),
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b303', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f03', '13:15:00', '15:30:00', 0, array[1,2,3,4,5,6]::smallint[], 'PF-4'),
  
  -- Bus 4, Route 4
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b304', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f04', '06:00:00', '12:15:00', 0, array[0,6]::smallint[], 'Platform 12'),
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b304', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f04', '22:00:00', '04:15:00', 1, array[0,1,2,3,4,5,6]::smallint[], 'Platform 8'),
  
  -- Bus 5, Route 5
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b305', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f05', '10:00:00', '11:45:00', 0, array[0,1,2,3,4,5,6]::smallint[], 'Bay A'),
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b305', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f05', '15:00:00', '16:45:00', 0, array[0,1,2,3,4,5,6]::smallint[], 'Bay B'),
  
  -- Bus 6, Route 6
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b306', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f06', '11:30:00', '13:00:00', 0, array[0,2,4,6]::smallint[], 'P6'),
  ('d60dfb14-87cc-44d4-b7c1-fa9cb7a3b306', 'e8b15d0b-6893-4e42-990a-5c2d3a3d5f06', '17:45:00', '19:15:00', 0, array[0,2,4,6]::smallint[], 'P6');
