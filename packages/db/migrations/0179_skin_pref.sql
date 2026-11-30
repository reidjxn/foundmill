-- 0179 — Skins (founder, Nov 30, 2026): the person's choice of how the signed-in product looks, Settings › Preferences
-- › Skins. "classic" is today's look; "pastel" is the same structure in a light, pastel token set. A skin changes the
-- design tokens only (colors, fonts, sizes); it follows the person to every project and device, and never reaches a
-- project's public page or a person's public page.
--
-- RLS unchanged: account_preferences keeps its own-row policy (`user_id = auth.uid()`); a column needs no new policy.
alter table account_preferences add column skin text not null default 'classic' check (skin in ('classic','pastel'));
--> statement-breakpoint
comment on column account_preferences.skin is 'The token set the signed-in product is drawn in for this person (Settings › Preferences › Skins): classic or pastel.';
