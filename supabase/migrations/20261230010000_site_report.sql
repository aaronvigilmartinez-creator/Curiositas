-- Private visitor counts and page errors, plus one report that only the site owner can read.
-- No IP address is stored. A visitor is a one-way code made with a key that changes daily.
create table public.site_visits (
  day date not null, visitor text not null, path text not null,
  source text not null default '', device text not null, views integer not null default 1,
  primary key (day, visitor, path)
);
create table public.site_errors (
  day date not null, path text not null, message text not null,
  times integer not null default 1, last_at timestamptz not null default now(),
  primary key (day, path, message)
);
create table public.site_day_key (day date primary key, key text not null);

-- Nobody reads or writes these directly. Only the functions below do.
alter table public.site_visits enable row level security;
alter table public.site_errors enable row level security;
alter table public.site_day_key enable row level security;
revoke all on public.site_visits, public.site_errors, public.site_day_key from public, anon, authenticated;

create function public.clean_site_path(p text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p is null or p !~ '^/[A-Za-z0-9/_.-]{0,120}$' then '/other'
    else regexp_replace(p, '[0-9a-f]{8}-[0-9a-f-]{27}', 'card')
  end
$$;

create function public.record_visit(p_path text, p_source text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  agent text := coalesce(headers ->> 'user-agent', '');
  today date := (now() at time zone 'America/Indiana/Indianapolis')::date;
  secret text;
begin
  -- Signed-in visits are the owner's own, and robots are not visitors.
  if auth.uid() is not null or agent = '' or agent ~* 'bot|crawl|spider|slurp|preview|headless|monitor|lighthouse' then return; end if;
  if (select count(*) from public.site_visits where day = today) >= 5000 then return; end if;
  insert into public.site_day_key values (today, encode(extensions.gen_random_bytes(32), 'hex')) on conflict do nothing;
  delete from public.site_day_key where day < today;
  select key into secret from public.site_day_key where day = today;
  insert into public.site_visits (day, visitor, path, source, device) values (
    today,
    left(encode(extensions.digest(secret || split_part(coalesce(headers ->> 'x-forwarded-for', ''), ',', 1) || agent, 'sha256'), 'hex'), 16),
    public.clean_site_path(p_path),
    case when p_source ~ '^[a-z0-9.-]{3,80}$' then p_source else '' end,
    case when agent ~* 'ipad|tablet' then 'Tablet' when agent ~* 'mobi|iphone|android' then 'Phone' else 'Computer' end
  ) on conflict (day, visitor, path) do update set views = least(public.site_visits.views + 1, 1000);
end $$;

create function public.record_site_error(p_path text, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
declare today date := (now() at time zone 'America/Indiana/Indianapolis')::date;
begin
  if coalesce(trim(p_message), '') = '' or (select count(*) from public.site_errors where day = today) >= 200 then return; end if;
  insert into public.site_errors (day, path, message) values (today, public.clean_site_path(p_path), left(trim(p_message), 300))
  on conflict (day, path, message) do update set times = least(public.site_errors.times + 1, 10000), last_at = now();
end $$;

create function public.site_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  since date := (now() at time zone 'America/Indiana/Indianapolis')::date - 29;
begin
  if me is null or not exists (select 1 from public.profiles where id = me and role::text = 'owner') then
    raise exception 'Only the site owner can see this page.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'visitors', coalesce(v.visitors, 0), 'views', coalesce(v.views, 0)) order by d), '[]')
      from generate_series(since, since + 29, interval '1 day') d
      left join (select day, count(distinct visitor) visitors, sum(views) views from public.site_visits group by day) v on v.day = d::date),
    'pages', (select coalesce(jsonb_agg(x), '[]') from (select path as name, sum(views) as count from public.site_visits where day >= since group by path order by 2 desc limit 8) x),
    'sources', (select coalesce(jsonb_agg(x), '[]') from (select v.name, count(*) as count from (select coalesce(max(nullif(source, '')), 'Direct or unknown') as name from public.site_visits where day >= since group by day, visitor) v group by v.name order by 2 desc limit 8) x),
    'devices', (select coalesce(jsonb_agg(x), '[]') from (select device as name, count(distinct (day, visitor)) as count from public.site_visits where day >= since group by 1 order by 2 desc) x),
    'errors', (select coalesce(jsonb_agg(x), '[]') from (select path, message, sum(times) as times, max(last_at) as last_at from public.site_errors where day >= since + 23 group by 1, 2 order by 4 desc limit 10) x),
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

revoke execute on function public.clean_site_path(text), public.record_visit(text, text), public.record_site_error(text, text), public.site_report() from public, anon, authenticated;
grant execute on function public.record_visit(text, text), public.record_site_error(text, text) to anon, authenticated;
grant execute on function public.site_report() to authenticated;
