-- The wardrobe inventory (SPEC: Wardrobe). One row per piece of clothing.
--
-- Only `type` is an enum: it decides which other choices exist. The rest of
-- what is picked in the form (kind, colour, fit...) is text, checked by the app
-- against the lists in lib/parcels/wardrobe/types.ts, so adding a choice there
-- needs no migration.
--
-- away_since is when a piece went to the laundry; null means it is home.
--
-- Rollback (DELETES EVERY PIECE):
--   begin;
--   drop table clothing_items;
--   drop type clothing_type;
--   notify pgrst, 'reload schema';
--   commit;

begin;

create type clothing_type as enum (
  'top', 'bottom', 'shoes', 'layer', 'headwear', 'accessory'
);

create table clothing_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  brand text check (btrim(brand) <> ''),
  type clothing_type not null,
  kind text not null check (btrim(kind) <> ''),
  colour text not null check (btrim(colour) <> ''),
  pattern text check (btrim(pattern) <> ''),
  sleeve text check (btrim(sleeve) <> ''),
  length text check (btrim(length) <> ''),
  fit text check (btrim(fit) <> ''),
  material text check (btrim(material) <> ''),
  size text check (btrim(size) <> ''),
  away_since timestamptz,
  created_at timestamptz not null default now()
);

alter table clothing_items enable row level security;

-- Start from an explicit slate: Supabase can grant new tables to both roles
-- by default
revoke all on clothing_items from anon, authenticated;
grant select, insert, update, delete on clothing_items to authenticated;

create policy "owner only" on clothing_items
for all to authenticated
using ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid)
with check ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid);

-- PostgREST caches the schema; without this the API doesn't see the table yet
notify pgrst, 'reload schema';

commit;
