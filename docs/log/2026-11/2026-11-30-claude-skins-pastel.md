---
date: 2026-11-30
branch: claude/skins-pastel
title: Settings › Preferences › Skins - Classic and Pastel, a per-person token set for the signed-in product
areas: [web, dugout, db, api]
supersedes: []
---
## What changed
- The founder asked (Nov 30, 2026) for a "Skins" section below anthropomorphic agents, with today's look as "Classic" and a first alternative, "Pastel": "structurally the same as classic but pastel, brighter, a light background, pastel, neutral UI ... just the colours, fonts, sizes, etc."
- Migration 0179 adds `account_preferences.skin` (`classic` or `pastel`, default `classic`, a check constraint). The table already has its own-row RLS policy, so a column needs no new policy. The RLS test gains a skin case: the owner reads and writes it, another account sees the defaults and cannot change it, and an unknown skin is refused by the repo and the table.
- `SKINS` in packages/shared; the repo, the patch schema and `founder.preferences.guidance` carry `skin`.
- packages/dugout tokens.css: `:root[data-skin="pastel"]` replaces color, line, text, status, rating, department, gold, glow, glass, slab, elevation, ring and radius tokens. No layout token changes. `tokens.test.ts` checks the contrast floor, distinct status hues, the 3 : 1 control edge, radii below 16 px and that no structural token is overridden.
- A new color, `tint`, carries the light-on-dark alpha tints.
  - 58 files moved from `bg-white/N`, `text-white/N` and `stroke-white/N` to `bg-tint/N`, `text-tint/N` and `stroke-tint/N`.
  - On Classic `--tint` is white, so nothing changes there; on Pastel it is deep ink, so hovers and plates stay visible on light surfaces.
  - The design system's CSS does the same for its solid plates, tracks and hovers: `background-color` mixes of `--white` now mix `--tint`. Highlights and sheens in gradients keep `--white`.
- Second pass (founder, Nov 30, 2026: "use your UI skill to massively improve the pastel skin. Make it more pastel, give it a light top bar, make it overall brighter and lighter, and yes of course fix the avatar overlapping the FOUNDMILL wordmark").
  - Pastel is now "sorbet": a blush canvas, a peach rail, white panels with warm rose edges, sky-tinted raised surfaces, deep ink words and a deep sky accent. The lavender base and the violet accent are gone.
  - One pastel family (sky, mint, butter, rose, lilac, sea, peach, orchid) colors the departments, avatars and the Journey ribbon's bars, through new `--series-signups` and `--series-payments` tokens (Classic: `var(--status-info)` and `var(--gold)`).
  - Status chips have fuller pastel fills (`--tone-fill` 16 %), and a progress bar is a softened fill on its tone's pastel track (`--track-mix`, `--fill-from`, `--fill-to`).
  - The top bar is light: its mixes are tokens with Classic's values as defaults, and its words read `--slab-text` (Classic: the brand's on-primary). On Pastel it is a wash of the brand over the canvas with a brand line under it. KitBar and PhoneBar now use `text-slab-text`.
  - Checked with Northwind's dark green, Ledgerly's bright blue, a hot pink and a pale butter brand.
  - Classic is pixel-identical before and after; the only differences in the screenshots are the clock (Inbox times, the time example in Settings).
- `SkinPicker` (Foundation): two radio cards with a swatch each, read from fixed `--swatch-*` tokens. Settings › Preferences shows it as "Skins" right after "Agents". The choice saves at once through GuidanceHost with a toast.
- Before first paint: the root layout's head script stamps `data-skin="pastel"` from the `fm_skin` cookie, on signed-in paths only. GuidanceHost writes the cookie (named for its owner, like `fm_text_size`), keeps the attribute in step with the account and removes it when the signed-in layout unmounts. Sign-out clears the cookie, and the Privacy Policy's cookie list names it.
- Storybook: a Skin toolbar switch (decorator), plus `Foundation/SkinPicker` stories and a sampler in each skin.
- Playwright `e2e/skins.spec.ts`: choose Pastel, see the attribute and the changed `--canvas`, reload and keep it, open another project and keep it, and check that a public page has neither.
- docs/DESIGN.md §7a holds the skins contract and the Pastel palette, and §2's "Dark only" line now names it as the second exception.
- Two layout fixes on Home, in both skins (coordinating session):
  - Journey: the trend chip ("91% vs prior week") overlapped the New signups row by 13 px. The left column's own "Revenue" key row is gone; the legend above the plot already keys the line, so the chip now clears the row by 6 px, and so does the hovered day's line.
  - Status: the strip's tiles need 163 px and the widget gave them 86, so the captions were cut off. The widget is now 10 rows by default and at least 10 (`status_strip` defaultSize, and `PRESET_ROWS.strip` in packages/config); a saved layout lower than that is raised when it loads.
- `PRIVACY_UPDATED` moves to Nov 30, 2026, because the cookie list gained `fm_skin` (coordinating session).

## Decisions
### Stored with the person's preferences, not a new table
- A skin is a per-person preference like the text size, so it is a column on `account_preferences` and travels on the same query, host, cookie and head-script path. A new table would have duplicated all of that.

### Signed-in paths only, by path and by host
- The coordinator asked that public pages never wear a visitor's skin. The head script tests the same path set as `isSignedInPath`, and a unit test holds the two equal. The host's unmount removes the attribute when a link leaves the signed-in layouts.

### A business's brand on a light canvas
- `kitStyle` writes the brand ramp inline on the shell root for a dark canvas, and its lift is light (OKLCH L 0.79 to 0.9).
- On Pastel, one token-layer rule (`[style*="--kit-lift"]`) points the lift at the brand's own `--kit-lo`, resolved on that element. Brand lines and words then keep their contrast without any component knowing the skin. The top bar keeps the brand's color.

### Status colors deepened, not pastel
- Pastel's softness comes from the canvas, the surfaces, the 16 % fills, the department dots and the chart series.
- The status, gold and rating words are deepened until they reach 4.5 : 1 on every surface. That is the floor the founder's rules set, and it keeps good, warn, bad and info distinct.

### Type families unchanged
- Nunito 600 (OFL) was tried as Pastel's display face. It is much wider than Barlow Semi Condensed and cut the "Today" title to "Tod..." at 390 px.
- A skin must not change structure, so it was removed. Pastel changes color, depth and corners only.

### The avatar over the wordmark is not in the product
- The black "N" circle over the FOUNDMILL wordmark in the first screenshots is Next.js's dev-tools badge (`<nextjs-portal>`, checked in the browser). It shows only under `next dev`; a production build has none.
- No component changes for it. The screenshots hide it so they show what a founder sees.

## Not done
- Classic keeps `--white` in its highlight mixes (the panel edge gradient and sheen). On Pastel those read as soft white light, which is the intent.
- Merging waits for the launch gate's last round. The pull request is a draft with auto-merge off.
