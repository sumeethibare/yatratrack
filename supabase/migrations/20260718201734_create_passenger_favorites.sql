-- favorite_routes
create table public.favorite_routes (
  user_id uuid not null references auth.users(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, route_id)
);
create index idx_favorite_routes_route_id on public.favorite_routes(route_id);

alter table public.favorite_routes enable row level security;
grant select, insert, delete on public.favorite_routes to authenticated;

create policy "Users can select own favorite routes"
  on public.favorite_routes for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can insert own favorite routes"
  on public.favorite_routes for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can delete own favorite routes"
  on public.favorite_routes for delete to authenticated
  using ((select auth.uid()) = user_id);

-- favorite_stops
create table public.favorite_stops (
  user_id uuid not null references auth.users(id) on delete cascade,
  stop_id uuid not null references public.stops(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, stop_id)
);
create index idx_favorite_stops_stop_id on public.favorite_stops(stop_id);

alter table public.favorite_stops enable row level security;
grant select, insert, delete on public.favorite_stops to authenticated;

create policy "Users can select own favorite stops"
  on public.favorite_stops for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can insert own favorite stops"
  on public.favorite_stops for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can delete own favorite stops"
  on public.favorite_stops for delete to authenticated
  using ((select auth.uid()) = user_id);
