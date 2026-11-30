-- 0178 — test projects (Launch S32): the production journey test's projects, made by the test account listed in the
-- api's TEST_USER_IDS. Unlike a sample (`is_demo`) a test project behaves as a real one (real results, real email to
-- the founder), so the journey proves the real product; it is left out of every count of real projects (the nightly
-- numbers, the north star, real_businesses) and the gateway sends nothing from it outside TEST_OUTBOUND_DOMAINS. Set
-- at Take charge by the api only, never changed after.
alter table businesses add column is_test boolean not null default false;
--> statement-breakpoint
create or replace view real_businesses as
  select b.id, (b.id = 'f0f0f0f0-0000-4000-8000-00000000f00d'::uuid) as is_house from businesses b where not b.is_demo and not b.is_test;
--> statement-breakpoint
comment on view real_businesses is 'Every project that is not a sample or a test project; is_house marks Foundmill''s own. A query that reads more than one project joins this.';
