-- 2027 Planner — Supabase Schema & Row Level Security
-- Run this SQL in your Supabase project's SQL Editor.

-- 1. Planner state table (one row per authenticated user)
create table if not exists public.planner_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  onboarding_complete boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.planner_profiles enable row level security;

drop policy if exists "Users can read own planner" on public.planner_profiles;
create policy "Users can read own planner"
  on public.planner_profiles
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own planner" on public.planner_profiles;
create policy "Users can insert own planner"
  on public.planner_profiles
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own planner" on public.planner_profiles;
create policy "Users can update own planner"
  on public.planner_profiles
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own planner" on public.planner_profiles;
create policy "Users can delete own planner"
  on public.planner_profiles
  for delete
  using (auth.uid() = user_id);

-- Auto-update updated_at
create or replace function public.handle_planner_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists planner_profiles_updated_at on public.planner_profiles;
create trigger planner_profiles_updated_at
  before update on public.planner_profiles
  for each row
  execute function public.handle_planner_updated_at();

-- 2. Vision Board Storage Bucket (per-user folder isolation)
insert into storage.buckets (id, name, public)
values ('vision-board', 'vision-board', false)
on conflict (id) do nothing;

drop policy if exists "Users can view own vision photos" on storage.objects;
create policy "Users can view own vision photos"
  on storage.objects
  for select
  using (
    bucket_id = 'vision-board'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload own vision photos" on storage.objects;
create policy "Users can upload own vision photos"
  on storage.objects
  for insert
  with check (
    bucket_id = 'vision-board'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own vision photos" on storage.objects;
create policy "Users can update own vision photos"
  on storage.objects
  for update
  using (
    bucket_id = 'vision-board'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own vision photos" on storage.objects;
create policy "Users can delete own vision photos"
  on storage.objects
  for delete
  using (
    bucket_id = 'vision-board'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
