-- Garbage Pail Kids and similar cards come in lettered versions (8a, 8b) with different names.
alter table public.my_cards add column if not exists version text;
