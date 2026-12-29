-- Log café cups beside brews, in the same table. `kind` says which one a row
-- is, and one check constraint keeps each kind complete: a brew still needs its
-- bean, method, dose and output, and a cup needs a shop and a drink.
--
-- Existing rows become brews through the column default. The default stays, so
-- code that doesn't know about kinds yet keeps saving brews.
--
-- For a cup, brewed_at is the day it was bought plus the time it was logged;
-- the app shows only the day. ratio is generated, so it is null for a cup.
--
-- The policies on coffee_logs cover whole rows, so they need no change.
--
-- Rollback (DELETES EVERY CUP: they can't exist without these columns):
--   begin;
--   delete from coffee_logs where kind = 'cup';
--   create or replace view bean_aggregates with (security_invoker = true) as
--   select
--     bean_id,
--     count(*) as brew_count,
--     round(avg(rating), 2) as rating,
--     round(avg(acidity), 2) as acidity,
--     round(avg(sweetness), 2) as sweetness,
--     round(avg(body), 2) as body,
--     round(avg(aroma), 2) as aroma,
--     round(avg(fragrance), 2) as fragrance,
--     round(avg(aftertaste), 2) as aftertaste
--   from coffee_logs
--   group by bean_id;
--   alter table coffee_logs
--     drop constraint coffee_logs_kind_fields_check,
--     drop column kind,
--     drop column shop,
--     drop column drink,
--     drop column price,
--     alter column bean_id set not null,
--     alter column brew_method set not null,
--     alter column dose_g set not null,
--     alter column output_g set not null;
--   drop type coffee_kind;
--   notify pgrst, 'reload schema';
--   commit;

begin;

create type coffee_kind as enum ('brew', 'cup');

alter table coffee_logs
  add column kind coffee_kind not null default 'brew',
  add column shop text check (btrim(shop) <> ''),
  add column drink text check (btrim(drink) <> ''),
  -- pesos, optional
  add column price numeric(8,2) check (price >= 0),
  alter column bean_id drop not null,
  alter column brew_method drop not null,
  alter column dose_g drop not null,
  alter column output_g drop not null;

-- Replaces the four "not null"s dropped above, and refuses a mix of both kinds.
-- Every part is an "is (not) null" test or compares kind, which is never null:
-- a check that comes out null would pass.
alter table coffee_logs
  add constraint coffee_logs_kind_fields_check check (
    (
      kind = 'brew'
      and bean_id is not null
      and brew_method is not null
      and dose_g is not null
      and output_g is not null
      and shop is null
      and drink is null
      and price is null
    )
    or (
      kind = 'cup'
      and shop is not null
      and drink is not null
      and bean_id is null
      and brew_method is null
      and brew_time_seconds is null
      and dose_g is null
      and output_g is null
    )
  );

-- Brews only: cups have no bean, so they would be averaged together as one
-- nameless bean. security_invoker is repeated because replacing a view replaces
-- its options too, and without it the view would ignore the policies.
create or replace view bean_aggregates with (security_invoker = true) as
select
  bean_id,
  count(*) as brew_count,
  round(avg(rating), 2) as rating,
  round(avg(acidity), 2) as acidity,
  round(avg(sweetness), 2) as sweetness,
  round(avg(body), 2) as body,
  round(avg(aroma), 2) as aroma,
  round(avg(fragrance), 2) as fragrance,
  round(avg(aftertaste), 2) as aftertaste
from coffee_logs
where kind = 'brew'
group by bean_id;

-- PostgREST caches the schema; without this the API doesn't see the new columns
notify pgrst, 'reload schema';

commit;
