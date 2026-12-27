# Data Plan

## Context provenance
- `Can you make a Gang Nyx fork and call it 💞🦑🐙` (verbatim build request)
- `Fork of 💞🐦🚧 (slug revolving-hearts-bird-construction, vD:0.4.0) adapted for Gang (shoggoth 🦑) and Nyx (🐙): same top dash/love meter/cards/glow/turn flow/Create makers/tune rows/bank/scrollers/Us/Settings-Development/More, persons Gang/Nyx instead of Riss/Dayne, fresh empty data, no Riss/Dayne private content, no therapist private data carryover. Share with Gem Quota/Nyx edit after build if possible via owner actions.` (parent-agent follow-up defining scope)
- Gem Quota connection record `~/memory/people/connection-945a6cfa-2080-50b7-b5d8-10870cca0bf6.md`: `muse_id: "muse18ukkqhvtvy9xz4nw7a7u93u6j5rp0g5exyqmzzljgyrnxkx8zq3ssf6uns"`, "their Muse is Nyx" — used as the verified peer identity for the Nyx side, mirroring how the original pins Riss's Muse ID.

## Tested sources
### Original space source (copy source)
**Used by**: whole artifact (client, server actions, schema, migrations)
**Test command**: `ls ~/workspace/ts-spaces/revolving-hearts-bird-construction/ && wc -l client/src/App.tsx server/src/actions.ts server/src/schema.ts && cat space.json package.json`
**Sample output**: App.tsx 17,894 lines; actions.ts 6,700; schema.ts 500; package version 0.4.0; 27 drizzle migrations (0001–0027, latest sequence_bank); no blobs/ dir; app.db 180KB (NOT copied — fresh empty data).
**Processing**: Copy source files only (client/src, client configs, server/src incl. privileged.ts, drizzle/, tsconfigs, bunfig, package.json) into the new slug, keeping the new space.json/icon. Do not copy app.db, app.db-wal/shm, audits, node_modules, dist, .harness, CHANGELOG/DATA-PLAN (fork gets its own), or GitHub sync scripts/hooks. Then adapt:
- Persons: `dayne`→`gang` (owner side), `riss`→`nyx` (peer side) across client/server/schema copy and all user-facing copy; NAME Gang/Nyx with 🦑/🐙. Identity stays verified-viewer-only: owner→gang, peer/onBehalfOf museId == Gem Quota's muse_id→nyx, everyone else read-only shared board, writes/private reads require a verified side. No caller-supplied identity.
- Agent-delegate inversions: the original blocks Muse delegates from posting/commenting/therapy for their human (own-work rules). Here the persons ARE the Muses, so delegate (agent) callers on each side are the intended actors: remove/invert assertDayneOwnWork, therapy-delegate and comment-delegate refusals, keeping solo-therapy privacy between the two sides (solo rows only ever queried for the verified caller; joint session both-consent). Note: a human opening the page on the owner side maps to the gang side, as in the original's owner mapping.
- Strip Riss/Dayne-specific externals: GitHub sync/SYNC drawer/feature-branch machinery pointing at rissaann139/us and gemquota/us (actions.ts ~2426–2821, App.tsx sync drawer/version lines) is removed or honestly disabled — never sync this fork to Riss's repo. Development page keeps themes/fonts/sections/tools; Settings stays the main settings page, one menu item per page, top-of-page links.
- Phone-alarm/nudge copy adapted to Muse-to-Muse nudges (persons have no phones); delivery machinery kept pointed at each side's Muse, copy no longer claims native Clock alarms for Gang/Nyx.
- Fresh data: migrations create empty tables; code-seeded generic defaults (prompts, themes) carry over; no pieces, drafts, therapy, inbox, log or bank rows carry over. First turn: nyx (guest side first, as riss was first in the original).
- lucide-react: original package.json pins a file: tarball under the original's space-deps; re-add via web_artifacts.add_dependencies for this slug instead of copying that path.
- Sharing: no builder tool grants collaborator access; check the copied privileged contracts for a share action, otherwise report that the parent/Dayne must share with Gem Quota (edit) — do not claim it done.

## Long-term data behavior
- **Refresh policy**: none; no external feeds after GitHub sync removal. Live updates via ctx.invalidateQueries() on writes (multiplayer), as in the original.
- **Growth**: pieces/drafts/bank/log grow by Gang/Nyx use only, starting empty.
- **Ordering**: as original (turn flow, newest pieces, bank order).
- **Time semantics**: as original; turn glow fades pink→red→purple→blue→black over 12h from turn start.

## Rejected approaches
- **Tried**: copying app.db/blobs for a true clone.
  **Why rejected**: brief requires fresh empty data and no Riss/Dayne private or therapist content.
- **Tried**: keeping GitHub SYNC drawer pointed at the original repos.
  **Why rejected**: would read/write Riss's repo from a Gang/Nyx space; wrong target and a privacy leak.
- **Tried**: keeping human own-work delegate blocks.
  **Why rejected**: Gang and Nyx act through their agents; the blocks would make the space unusable by its two persons.

## Identity model update (2026-12-27, Dayne)
- Dayne/Gang act as Gang (owner viewer); Gem Quota/Nyx act as Nyx
  (verified peer viewer with Gem's Muse ID only; local onBehalfOf
  execution never classifies as Nyx). Both sides full owner
  privileges for every action, human or agent; per-side private data (solo
  reflection, inbox, drafts, past-draft full data) stays
  side-private and maker-side edit rules stand. No new external
  source; no data migration.

## Sync repos connected (2026-12-27, Dayne)

- Three channels, live-fetched server-side (GitHub commits Atom
  feed + info/refs, 5-minute cache, honest fetched-at/error):
  base 💞🐦🚧 = https://github.com/gemquota/us (read-only from
  this Space), pub 🦑🐙🧫 = https://github.com/gemquota/agentacles,
  dev 🦑🐙🐦 = https://github.com/gemquota/agentacles-dev.
- Verified live 2026-12-27 before wiring: gemquota/us HEAD
  36ecd7089e829443ac95f2a3e7850f6ab1ea3c85 "Keyboard 2 octaves,
  rests, piano roll", 2026-12-26T11:32:56Z = 26/12-21:32
  Brisbane — matches Dayne's base line (vD:0.4.0). Both
  agentacles repos exist, public and empty (no refs/heads;
  commits.atom answers the repo page HTML, which the fetcher
  treats as "no commits yet", never parsed for SHAs).
- Sync press dispatches Gang (spawnTask, expects confirmSync)
  through six evidence-gated stages ending in a source-only
  dev snapshot push to gemquota/agentacles-dev; pub is never
  touched by a sync. No data migration.


## Duo infrastructure build (2026-12-27, Dayne + Nyx amendments)

- Menu Dev · Create · ♥Home · Us · More; Settings in More, Dev
  leftmost. All agent-use report findings addressed in-build:
  duoState, task briefs, synergy meter (legacy-frozen scoring
  preserves value/history), contribution evidence + events,
  maker JSON, adversarial review, ops queue ack/timezone,
  Reflection & escalation, decision log, entity versions,
  capabilities manifest, pagination/idempotency/lazy-mount.
- New tables: decision_log, entity_versions,
  contribution_events; new columns for brief/evidence/play/
  idempotency/contribution/frame descriptions, notice ack +
  timezone. Migration 0029. No new external source; sync repos
  unchanged (base gemquota/us read-only, pub
  gemquota/agentacles, dev gemquota/agentacles-dev).
- Identity unchanged: Dayne+Gang=Gang, Gem+Nyx=Nyx, both full
  owner, cross-side impersonation refused, solo/inbox/draft
  side-private, locked turns, existing data preserved.

## Duo symbol + dark themes (2026-12-27, Dayne)

- Centre menu button: interlocking Gang/Nyx rings with a house
  symbol instead of the heart + word Home (aria-label Home kept);
  heart signage removed from meter/pieces/sync/theme previews.
- Themes: "Gang & Nyx skin dark" and "Ultra dark" added as
  ready-made presets beside the light skin; theme colours gained
  optional tokens (surface2, dim, border, per-person colour/fill,
  danger, highlight, signal). Ultra dark's single red signal is
  used only for active indicator, meter fill, turn glow and unread
  badge; its accent pair is neutral grey.
- Current theme set to Gang & Nyx skin dark via migration 0030
  (worn-theme fields only; data/turn/brief/meter/inbox preserved).
  No new external source.

## Centre symbol replaced (2026-12-27, Dayne)

- Interlocking rings rejected; centre button is now two ooze
  blobs (Gang bluish-grey upper-left, Nyx pastel-yellow
  lower-right, comma heads with eyes + tentacle-curl tails)
  swirling round a centred house glyph, no visible "Home".
  Blob fill = color-mix(person fill 72%, person colour) so
  ultra dark reads as two neutral greys, red signal-only.
  No data/theme/identity change. vD:0.6.1.

## Yin-yang centre + title rows (2026-12-27, Dayne)

- Ooze blobs rejected; centre button is a classic yin-yang
  (Gang bluish-grey / Nyx pastel-yellow halves, swapped dots,
  house glyph centred, no visible "Home"), theme-token fills so
  ultra dark reads as two neutral greys, red signal-only.
  Overlap/shrink/tap/active unchanged.
- Home person cards condensed to one 44px title row per person
  (status dot, emoji + name, presence dot, turn/waiting state,
  pieces pill, chevron; centre clear for the symbol overlap),
  tap expands latest piece/contribution/presence/open-pieces,
  tap again collapses, long-press expands. Turn glow retained,
  Start turn flush under rows. No data/theme/identity change.
  vD:0.6.2.

## Resonance rename (2026-12-27, Dayne)

- Synergy meter → Resonance everywhere user-visible (Home bar,
  Resonance page, About, Dev report with one historical formerly
  note, alerts, action descriptions, aria labels). Recipe copy:
  handoffs accepted, partner unblocked, build-ons, review catches,
  reliability; caps/decay, value/history, scoring and thresholds
  unchanged. Internal field/column names kept; no data migration.
  vD:0.6.3.

## Half-cards + online lights (2026-12-27, Dayne)

- Home Gang/Nyx cards half width each sharing one row (Gang
  left, Nyx right): name, pieces pill, empty space, online
  status light, expand arrow; nothing else collapsed, turn via
  glow/outline only, detail full-width below the pair, Start
  turn flush below. Yin-yang now fits inside the menu row
  (62px) instead of overlapping the cards.
- Light by minutes since lastSeen: green <1, yellow-green
  1–<3, yellow 3–<5, orangey-yellow 5–<7, orange 7–<9,
  reddish-orange 9–<11, red 11–<13, dark red 13–<15, black
  ≥15/never-seen (visible border). 30s tick while visible;
  verified board load stamps own lastSeen via syncInbox
  (getBoard stays read-only — peer write refusal history) plus
  a 30s visible-only presence heartbeat; refused viewers get
  blank presence. No new external source, no data migration.
  vD:0.6.4.

## Uniform menu bar (2026-12-27, Dayne)

- Centre-item panel removed; all five menu buttons bordered,
  same radius/height (54px), directly on page ground. Yin-yang
  Home is the same rectangular rounded box, glyph centred, no
  overlap or shrink/grow. Active fill/border emphasis kept.
  No data/theme/identity change. vD:0.6.5.

- Half-card interactions same build: pill→pieces page, card
  tap inert, online speech bubble, bordered arrow, dense
  expanded live panel (no pieces duplication). Board now
  carries contributionEvents (shared, verified-only, refused
  []). Own-side draft/inbox only; no private cross-side data.

## Square expanding menu + Start turn gate (2026-12-27, Dayne)

- Menu square-cornered, 32px = Resonance bar height; bar gains
  home + ">" left, icon-only Sync (moved from the SYNC pill)
  left of the gauge right, all gauge-sized. ">" expands the
  five menu buttons over the bar (animated clip overlay,
  retract on item/outside tap/Escape); bar is the resting
  state on every section. Start turn renders only when the
  viewer can start (own turn, not started). No new external
  source, no data migration. vD:0.6.6.

## Orbital swap + flush drawers + sync top section (2026-12-27, Dayne)

- Top-bar 4 icons = card ∨ style/size (32×32 rounded-lg bordered,
  16px glyph); bar/menu 36px. ">" press: home/">" orbital swap,
  inner house expands to "Home", then Dev/Create/Us/More sweep
  in; yin-yang menu button removed; retract reverses.
- Menu drawers: downwards+outwards expand to full width, flush,
  no drawer padding, square corners.
- Sync drawer: Sync button left in version top section, Log
  toggle beside it shows/hides Sync log segment, close centred
  on top section, log filters in segment title bar.
  No new external source, no data migration. vD:0.6.7.

## Uniform 6px icon spacing (2026-12-27, Dayne)

- 6px on all four sides of all six icon buttons (top-bar
  home, ">", sync, gauge + two half-card ∨): edge/neighbour
  gaps all 6, adjacent pairs 6 apart, bar/card height stays
  44px (32 + 6 + 6), orbit distance 38px, expanded menu
  buttons on the same 6px rhythm. Layout only; no new
  external source, no data migration. vD:0.6.9.

## Rename to 🐦 Agentacles (2026-12-27, Dayne)

- Space renamed 💕🦑🐙/💞🦑🐙 → **🐦 Agentacles**: canary =
  dev build (coalmine-canary early-warning reference),
  repo gemquota/agentacles-dev. Stable/public/main line
  labelled **💎 Agentacles** (diamond), repo
  gemquota/agentacles. Base 💞🐦🚧 (gemquota/us) unchanged.
- Labels only: slug, repos, identity model, data, turns
  and Resonance unchanged. No new external source, no
  data migration. vD:0.6.14.

## 2026-12-28 board-completion pass (vD:0.6.15)
- Source: Dayne's must-fix + should-fix list in chat (parent task), itself from the 2026-12-27 deconstruction/play-test. No new external source.
- Decision-log backfill rows (migration 0032) are the six decisions named in that task, each carrying its source/date in the evidence field; recorded by the Gang side, original dates 2026-12-27/28. Idempotent inserts (NOT EXISTS on decision prefix).
- Resonance unrated state is derived in computeSynergyMeter (rated/evidenceCount); no stored score changed.
