-- An estimate is a likely value (current_value) with a low and high end.
-- price_ref and price_finish remember which catalog card and finish it was priced as.
alter table public.my_cards
  add column if not exists value_low numeric(12, 2) check (value_low >= 0),
  add column if not exists value_high numeric(12, 2) check (value_high >= 0),
  add column if not exists price_ref text,
  add column if not exists price_finish text;
