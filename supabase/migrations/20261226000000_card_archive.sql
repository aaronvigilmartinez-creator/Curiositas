-- Card Archive: private, per-user record of physical trading cards.
-- Adds new objects only. It does not touch the public "artifacts" catalog.
-- One row = one physical card, so each copy can have its own grade, cost and location.

create table public.my_cards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,

  player text not null check (length(trim(player)) > 0),
  team text,
  category text,
  release_year text,
  set_name text,
  card_name text,
  card_type text,
  parallel text,
  card_number text,
  serial_number text,
  is_rookie boolean not null default false,
  is_autograph boolean not null default false,
  is_relic boolean not null default false,
  needs_check text[] not null default '{}',
  notes text,

  purchase_price numeric(12, 2) check (purchase_price >= 0),
  purchase_date date,
  current_value numeric(12, 2) check (current_value >= 0),
  value_date date,
  value_source text,

  grading_status text not null default 'raw'
    check (grading_status in ('raw', 'submitted', 'graded')),
  grading_company text,
  grade text,
  cert_number text,
  storage_location text,

  front_path text,
  back_path text,
  thumb_path text,

  import_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, import_key)
);

create index my_cards_owner_created_idx on public.my_cards (owner_id, created_at desc);

create function public.my_cards_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger my_cards_touch
before update on public.my_cards
for each row execute function public.my_cards_touch();

alter table public.my_cards enable row level security;

create policy "Owner reads own cards" on public.my_cards
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owner adds own cards" on public.my_cards
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Owner edits own cards" on public.my_cards
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "Owner deletes own cards" on public.my_cards
  for delete to authenticated using ((select auth.uid()) = owner_id);

revoke all on public.my_cards from anon, authenticated;
grant select, insert, update, delete on public.my_cards to authenticated;

-- One row per AI scan, so the function can enforce a daily limit.
-- Users may add and read rows but not change or remove them.
create table public.card_scans (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index card_scans_owner_created_idx on public.card_scans (owner_id, created_at desc);
alter table public.card_scans enable row level security;

create policy "Owner reads own scans" on public.card_scans
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Owner logs own scans" on public.card_scans
  for insert to authenticated with check ((select auth.uid()) = owner_id);

revoke all on public.card_scans from anon, authenticated;
grant select on public.card_scans to authenticated;
grant insert (owner_id) on public.card_scans to authenticated;

-- Private photo storage. Files live under a folder named for the owner's user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('card-photos', 'card-photos', false, 10485760, array['image/jpeg']);

create policy "Owner reads own card photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'card-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owner adds own card photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'card-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owner deletes own card photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'card-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
