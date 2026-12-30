-- A private museum, with its galleries and exhibits, is visible only to the site owner.
alter table public.museums add column is_private boolean not null default false;
update public.museums set is_private = true where slug = 'family-museum';

drop policy "Public can read museums" on public.museums;
create policy "Anyone can read public museums" on public.museums for select using (not is_private);
create policy "Site owner can read private museums" on public.museums for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role::text = 'owner'));

-- These follow the museum: if you cannot see it, you cannot see what is inside.
drop policy "Public can read galleries" on public.galleries;
create policy "Galleries follow their museum" on public.galleries for select
  using (museum_id is null or museum_id in (select id from public.museums));
drop policy "Public can read exhibits" on public.exhibits;
create policy "Exhibits follow their museum" on public.exhibits for select
  using (museum_id is null or museum_id in (select id from public.museums));
drop policy "Public can read artifact galleries" on public.artifact_galleries;
create policy "Gallery contents follow their gallery" on public.artifact_galleries for select
  using (gallery_id in (select id from public.galleries));
drop policy "Public can read artifact exhibits" on public.artifact_exhibits;
create policy "Exhibit contents follow their exhibit" on public.artifact_exhibits for select
  using (exhibit_id in (select id from public.exhibits));
