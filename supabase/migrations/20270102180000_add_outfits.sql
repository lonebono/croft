-- Outfit ideas from the stylist (SPEC: Wardrobe). One row per idea; ideas
-- asked for together share a batch_id and, as one insert, a created_at.
--
-- item_ids points at clothing_items without a foreign key (arrays can't have
-- one), so the app skips outfits with a deleted piece when it reads them.
--
-- Rollback (deletes every idea; clothes are not touched):
--   begin;
--   drop table outfits;
--   notify pgrst, 'reload schema';
--   commit;

begin;

create table outfits (
  id uuid primary key default gen_random_uuid(),
  vibe text not null check (btrim(vibe) <> ''),
  scene text not null check (btrim(scene) <> ''),
  item_ids uuid[] not null check (cardinality(item_ids) > 0),
  batch_id uuid not null,
  created_at timestamptz not null default now()
);

alter table outfits enable row level security;

-- Start from an explicit slate: Supabase can grant new tables to both roles
-- by default. No update: ideas are replaced, never edited.
revoke all on outfits from anon, authenticated;
grant select, insert, delete on outfits to authenticated;

create policy "owner only" on outfits
for all to authenticated
using ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid)
with check ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid);

-- PostgREST caches the schema; without this the API doesn't see the table yet
notify pgrst, 'reload schema';

commit;
