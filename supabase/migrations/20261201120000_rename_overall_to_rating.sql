-- Rename coffee_logs.overall to rating (SPEC: rating is the manual verdict on
-- a brew, separate from the six intensity metrics; a bean's rating is the
-- average of its brews).
--
-- The CHECK expression and the view's avg(...) reference the column by
-- attnum, so they follow the column rename on their own. Two names do not:
-- the auto-generated constraint name and the view's output alias.
--
-- Rollback (run as one transaction):
--   begin;
--   alter table coffee_logs rename column rating to overall;
--   alter table coffee_logs rename constraint coffee_logs_rating_check to coffee_logs_overall_check;
--   alter view bean_aggregates rename column rating to overall;
--   notify pgrst, 'reload schema';
--   commit;

begin;

alter table coffee_logs rename column overall to rating;
alter table coffee_logs rename constraint coffee_logs_overall_check to coffee_logs_rating_check;
alter view bean_aggregates rename column overall to rating;

-- PostgREST caches the schema; without this the API keeps serving `overall`.
notify pgrst, 'reload schema';

commit;
