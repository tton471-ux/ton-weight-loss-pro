-- TON WEIGHT LOSS PRO: Supabase schema
-- Run this file in Supabase Dashboard > SQL Editor.
create table if not exists public.user_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('profile','meal','weight','activity','water')),
  record_id text not null,
  record_date date,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, record_type, record_id)
);

create index if not exists user_records_user_date_idx
  on public.user_records (user_id, record_date desc);
create index if not exists user_records_type_idx
  on public.user_records (user_id, record_type);

alter table public.user_records enable row level security;

drop policy if exists "Users read their own records" on public.user_records;
create policy "Users read their own records"
  on public.user_records for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert their own records" on public.user_records;
create policy "Users insert their own records"
  on public.user_records for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update their own records" on public.user_records;
create policy "Users update their own records"
  on public.user_records for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete their own records" on public.user_records;
create policy "Users delete their own records"
  on public.user_records for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_records to authenticated;
