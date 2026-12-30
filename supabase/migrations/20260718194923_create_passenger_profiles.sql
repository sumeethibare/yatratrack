-- Create passenger profiles table
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  display_name text check (char_length(display_name) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS
alter table public.profiles enable row level security;

-- Grant SELECT, INSERT, and UPDATE to authenticated role
grant select, insert, update on public.profiles to authenticated;

-- RLS Policies
-- Users can select only their own profile
create policy "Users can select only their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

-- Users can insert only when id = auth.uid()
create policy "Users can insert only their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

-- Users can update only their own profile
create policy "Users can update only their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
