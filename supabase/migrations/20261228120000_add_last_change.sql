-- When any data in Croft was last added, edited or deleted. Shown in the
-- header as "surveyed [date]" (SPEC: Header).
--
-- The app writes it after each successful save (recordChange()). Not a
-- trigger: a broken trigger would block saves, and it couldn't see Calendar,
-- whose events live in Google.
--
-- Rollback:
--   begin;
--   drop table last_change;
--   notify pgrst, 'reload schema';
--   commit;

begin;

-- id can only be true, and a primary key is unique: never more than one row
create table last_change (
  id boolean primary key default true check (id),
  changed_at timestamptz not null
);

alter table last_change enable row level security;

-- Start from an explicit slate: Supabase can grant new tables to both roles
-- by default. No insert or delete for the app, so the row can't go missing.
revoke all on last_change from anon, authenticated;
grant select, update on last_change to authenticated;

create policy "owner can read" on last_change
for select to authenticated
using ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid);

create policy "owner can update" on last_change
for update to authenticated
using ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid)
with check ((select auth.uid()) = 'adf09e40-bf86-46d2-8ecb-00ccc256054b'::uuid);

-- Start with a real date: the newest brew or bean. greatest() skips nulls, so
-- now() is only used if both tables are empty.
insert into last_change (changed_at)
select coalesce(
  greatest(
    (select max(created_at) from coffee_logs),
    (select max(created_at) from beans)
  ),
  now()
);

-- PostgREST caches the schema; without this the API doesn't see the table yet
notify pgrst, 'reload schema';

commit;
