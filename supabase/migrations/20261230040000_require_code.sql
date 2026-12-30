-- Once an account has an authenticator, a password alone no longer opens its cards.
-- Accounts without one are unchanged, which is also the way back in: see docs/CARD_ARCHIVE_SETUP.md.
create function public.passed_sign_in_steps() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
revoke execute on function public.passed_sign_in_steps() from public, anon;
grant execute on function public.passed_sign_in_steps() to authenticated;

-- Restrictive: these must pass as well as the existing owner rules.
create policy "Cards need every sign-in step" on public.my_cards as restrictive for all to authenticated
  using ((select public.passed_sign_in_steps())) with check ((select public.passed_sign_in_steps()));
create policy "Scans need every sign-in step" on public.card_scans as restrictive for all to authenticated
  using ((select public.passed_sign_in_steps())) with check ((select public.passed_sign_in_steps()));
create policy "Card photos need every sign-in step" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'card-photos' or (select public.passed_sign_in_steps()))
  with check (bucket_id <> 'card-photos' or (select public.passed_sign_in_steps()));

create or replace function public.site_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  since date := (now() at time zone 'America/Indiana/Indianapolis')::date - 29;
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role::text = 'owner') then
    raise exception 'Only the site owner can see this page.' using errcode = '42501';
  end if;
  if not public.passed_sign_in_steps() then
    raise exception 'Enter your authenticator code first.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'visitors', coalesce(v.visitors, 0), 'views', coalesce(v.views, 0)) order by d), '[]')
      from generate_series(since, since + 29, interval '1 day') d
      left join (select day, count(distinct visitor) visitors, coalesce(sum(views) filter (where path not like '/in/%'), 0) views from public.site_visits group by day) v on v.day = d::date),
    'pages', (select coalesce(jsonb_agg(x), '[]') from (select path as name, sum(views) as count from public.site_visits where day >= since and path not like '/in/%' group by path order by 2 desc limit 8) x),
    'sources', (select coalesce(jsonb_agg(x), '[]') from (select v.name, count(*) as count from (select coalesce(max(nullif(source, '')), 'Direct or unknown') as name from public.site_visits where day >= since group by day, visitor) v group by v.name order by 2 desc limit 8) x),
    'devices', (select coalesce(jsonb_agg(x), '[]') from (select device as name, count(distinct (day, visitor)) as count from public.site_visits where day >= since group by 1 order by 2 desc) x),
    'use', (select coalesce(jsonb_agg(x), '[]') from (select path as name, count(distinct (day, visitor)) as count from public.site_visits where day >= since and path like '/in/%' group by path order by 2 desc limit 12) x),
    'observatory', jsonb_build_object(
      'universes', (select count(*) from public.universes), 'galaxies', (select count(*) from public.galaxies),
      'museums', (select count(*) from public.museums), 'galleries', (select count(*) from public.galleries),
      'exhibits', (select count(*) from public.exhibits), 'objects', (select count(*) from public.artifacts)),
    'museums', (select coalesce(jsonb_agg(x order by x.objects desc, x.name), '[]') from (
      select m.name,
        (select count(*) from public.galleries g where g.museum_id = m.id) as galleries,
        (select count(*) from public.galleries g where g.museum_id = m.id and not exists (select 1 from public.artifact_galleries a where a.gallery_id = g.id)) as empty_galleries,
        (select count(*) from public.exhibits e where e.museum_id = m.id) as exhibits,
        (select count(distinct a.artifact_id) from public.artifact_galleries a join public.galleries g on g.id = a.gallery_id where g.museum_id = m.id) as objects
      from public.museums m) x),
    'gpk', (select jsonb_build_object(
        'total', count(*), 'uncertain', count(*) filter (where a.canonical_status = 'uncertain'),
        'artist', count(nullif(a.artist, '')),
        'images', count(*) filter (where exists (select 1 from public.artifact_images i where i.artifact_id = a.id)),
        'owned', count(*) filter (where exists (select 1 from public.collection_holdings h where h.artifact_id = a.id)),
        'updated', max(a.updated_at))
      from public.artifacts a where a.brand = 'Garbage Pail Kids'),
    'gpk_series', (select coalesce(jsonb_agg(x order by x.year, x.number), '[]') from (
      select series as name, min(release_year) as year, count(*) as count, coalesce(substring(series from '\d+$')::int, 0) as number
      from public.artifacts where brand = 'Garbage Pail Kids' group by series) x),
    'errors', (select coalesce(jsonb_agg(x), '[]') from (select path, message, sum(times) as times, max(last_at) as last_at from public.site_errors where day >= since + 23 group by 1, 2 order by 4 desc limit 10) x),
    'code_required', exists (select 1 from pg_catalog.pg_policies where schemaname = 'public' and tablename = 'my_cards' and policyname = 'Cards need every sign-in step'),
    'accounts', (select count(*) from auth.users),
    'two_step', (select count(*) from auth.mfa_factors where user_id = me and status = 'verified'),
    'sessions', (select coalesce(jsonb_agg(x), '[]') from (
      select s.id::text = (auth.jwt() ->> 'session_id') as current, coalesce(s.user_agent, '') as agent, host(s.ip) as ip,
        s.created_at as signed_in, greatest(s.updated_at, s.created_at) as last_used
      from auth.sessions s where s.user_id = me order by 5 desc limit 50) x),
    'open_tables', (select coalesce(jsonb_agg(c.relname), '[]') from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
    'public_buckets', (select coalesce(jsonb_agg(b.id), '[]') from storage.buckets b where b.public),
    'cards_private', not has_table_privilege('anon', 'public.my_cards', 'select'),
    'database_bytes', pg_catalog.pg_database_size(current_database()),
    'photo_bytes', (select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o),
    'scans_today', (select count(*) from public.card_scans where owner_id = me and created_at > now() - interval '24 hours')
  );
end $$;
