-- 0177 — who builds the project's app (founder, Nov 25, 2026: "build it ourselves" or "build it with Lovable").
--
-- businesses.app_builder   'lovable' once the founder pressed Build it with Lovable on the Chief of Staff's note; null
--                          (the default) means the team's own engineering agents build it. With 'lovable', approving the
--                          plan plans only the project's Foundmill page, and the roadmap's items are not planned as
--                          engineering work; the page, booking and payments stay the team's either way. Build it ourselves
--                          (on the note, or on Product › Roadmap) sets it back to null.
alter table businesses add column app_builder text check (app_builder in ('lovable'));
--> statement-breakpoint
comment on column businesses.app_builder is 'Who builds the app: lovable after Build it with Lovable; null, the team''s engineering agents (0177).';
