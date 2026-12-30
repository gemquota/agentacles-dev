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

## RRE core 13 (2026-12-28, Dayne)

- Source/spec: RRE Emoji Registry v2
  (`~/workspace/your_files/rre-emoji-registry-v2-2026-12-28.md`),
  accepted by Dayne tapping "Build core 13 into 🐦 Agentacles
  canary". Canary only; 💎 stable untouched; no game/turn started.
- Registry data in `server/src/rre.ts` (13 canonical operations,
  definition-owned policy, 8 drawers, stage sets, parked count
  185 = 198 v2 functions − 13 core). Invocations append-only in
  `rre_invocations` (migration 0033); dispatch to actor's own
  Muse via spawnTask + token-guarded recordRreResult, mirroring
  sendMuseChat/replyMuseChat. Partner-acceptance ops park at
  awaiting_partner with partner inbox notice (category system).
- No Resonance scoring change (invocations earn 0), no turn/brief
  change, no existing data rewritten. Evaluator ref defaults
  unset/unset until an ADS is recorded. vD:0.7.0.

## RRE runs Phase 1 — Duo-Duo matrix (2026-12-29, Dayne)

- Source/spec: presentation + investigative report
  `~/workspace/your_files/rre-agentacles-presentation-report-2026-12-29.md`
  (Part III Duo-Duo amendment supersedes §7.1), confirmed by
  Dayne: "Confirmed with Duo-Duo matrix — begin Phase 1".
  Canary only; 💎 stable untouched; no external source.
- Matrix generated in `server/src/rre.ts` from duo pairs
  (Dayne+Gang A+1, Gem+Nyx B+2), 20 states; Phase 1 live
  solo/direct 1,4,7,9,11,14,17,19 + co-answer 3,13; wraps
  represented, refused by name as Phase 3. Runs in `rre_runs`
  (migration 0034); invocations gain run_id + acceptance_mode
  (partner/solo/none). Asker derived from verified viewer
  side+delegate. Solo governance ops labelled solo, zero duo
  Resonance; Resonance scoring unchanged. Live status derived
  on read (queued/dispatched/awaiting/stalled/unresolved/
  completed/failed), polling-labelled ~10s. Rerun verbatim or
  edited fork with lineage + prompt diff. vD:0.8.0.

## RRE mode names + inline detail (2026-12-29, Dayne)

- Presentation only, no new external source, no data/schema
  change: six run-mode selections show names only; inline
  display under them + long-press tooltip show the selected
  mode's description, literal and symbolic notation (with
  symbol key), acceptance, Resonance, dispatch, availability
  and good-for, all derived client-side from the existing
  duoDuo registry payload. Selection remembered per side in
  device localStorage; first-time default state 1 on Dayne's
  side (11 on Gem's). Wraps selectable for inspection only;
  Start disabled while selected, server refusal unchanged.
  vD:0.9.0 (with Phase 1.5 below).

## RRE internal configuration Phase 1.5 (2026-12-29, Dayne)

- Source: Dayne approved Phase 1.5 in the same build (parent
  task): config panel + real config state. No new external
  source. U/M/X/Y/Z are undefined in the v2 registry spec
  (checked ~/workspace/your_files/rre-emoji-registry-v2-
  2026-12-28.md — named only), so their meanings are Phase
  1.5 operational definitions defined in server/src/rre.ts
  and labelled as such in UI/changelog, not claimed as spec.
- Storage: migration 0035 append-only rre_config_history
  (current = latest row; none = explicit labelled defaults,
  evaluator unset/unset, never written by reads) and run
  config snapshots (rre_runs.config_json {config, source} +
  config_edited; legacy runs null, labelled, not backfilled).
- Changes only via rre.configure policy: full config,
  partner acceptance + checkpoint + rationale, no solo
  degradation, apply on completed result with stale-base
  guard. Budget hard cap per run (finish allowed); unset
  evaluator warnings on gate/finish. Draft + mode selection
  remembered per side in device localStorage only.
  vD:0.9.0.

## RRE config corrected to source (2026-12-29, Dayne)

- Source: Dayne's verified repo audit in the parent task —
  gemquota/ace cbe9e25 (earlier v1.2.4 prototype, reference
  only; ace/modules/rre/README.md for naming: RRE = Recursive
  Reinforcement Engine, RRP = Recursive Refinement Protocol)
  and gemquota/cosmos 51cd501 (live stack through 28 Dec:
  components/rsis3 incl. rack/rrp_engine.py ambiguity math,
  components/mykb, components/space). Cosmos defaults locked
  canonical: U=4 Stress Testing, M=1 Hybrid, X=3, Y=3, Z=3,
  depth=2 Standard; ace drift (U=3, X=2, Z=5, depth STANDARD,
  Y phrasing) recorded per field in server/src/rre.ts and UI
  tooltips. No new external fetch in this build; values are
  Dayne-supplied from those SHAs.
- Ambiguity model constants (rrp_engine.py): 0.7x shrink per
  open round, convergence max(requirements, data_model,
  edge_case, determinism) <= 0.05, checkpoint every even
  round, token warn past 85% of 32,000. Locked, not dials.
- Open provenance, recorded not resolved: no RSIRRP or
  project-lineage paths in cosmos's tree; neither ace nor
  cosmos contains the 198-op / 8-drawer emoji registry or
  vD:0.7.0. Invented Phase 1.5 dial definitions removed;
  legacy snapshots/drafts under them read superseded, never
  mapped. vD:0.9.1.

## Menu/drawer closing sequence (2026-12-29, Dayne)

- Client-only animation change, no new source, no schema
  change. Main menu stays expanded while a drawer is open;
  selection or cancel runs drawer-collapse into its menu
  option + absorb bounce/swell/glow/rattle on that option +
  overlapping menu retract (WAAPI, live geometry, reduced
  motion instant). vD:0.9.2.

## Yin-yang resonance disc (2026-12-29, Dayne)

- Client-only, one component (`client/src/YinYangResonance.tsx`)
  on Home; no new source, action, table or schema change. Reuses
  `listRreInvocations` (limit 100) + `listRreRuns` (limit 50).
- Model constants are Dayne's spec from this conversation, not
  external data: impulse τ = 3× median inter-event gap clamped
  2min–6h; partner accept Δφ×0.75/K+0.15, partner-accepted lock
  Δφ×0.4/K+0.35, rejection/falsifier kicks Δφ toward π and
  weakens K (3-day half-life); ambiguity ×0.7/completed round,
  pure tone ≤0.05 (cosmos rrp_engine.py constants, as above);
  stalled run = awaited rim flatlines amber. Phase moves only
  on events; sparse data shows near-flat. vD:0.9.3.
- DEMO dev tab (2026-12-29, Dayne): right-edge tab + drawer on
  Home simulating τ/Δφ/K/ambiguity, per-side amplitude/frequency/
  stall, and event triggers with the live constants. Local
  component state only, seeded from live on first touch, DEMO
  badge while active, one-tap reset to live; writes no RRE data,
  no Resonance, nothing persisted. vD:0.9.4.
- Wave window correction + master sliders (2026-12-29, Dayne):
  coverage shows one contiguous centred region of each wave
  (middle 12.5% floor → 100% at K 1), rest omitted, replacing
  the vD:0.9.14 spliced seed intervals; faint lines labelled
  in a disc legend (dashed agent centre lines, ambiguity halo
  with hide toggle). Demo gains exactly 3 master sliders
  (Gang/Nyx contribution worst→best, maintenance benefit
  none→max = decay resistance/phase pull/K retention).
  Client-only, same component; no new source/action/table.
  vD:0.9.15.
- All disc params as grouped DEMO sliders (2026-12-29,
  Dayne): DiscParams in the same component, defaults exactly
  the live constants (amp cap, carrier override/base/max,
  jitter/halo/threshold, coverage floor/feather, phase
  speed, geometry gains, maintenance sub-maxima, τ
  time-lapse scale, event factors); presets/Reset restore
  defaults; live derivation constants stay live-only.
  Client-only; no new source/action/table. vD:0.9.16.
- Event matrices + bar waveforms + content equivalents
  (2026-12-29, Dayne): 24 RRE events mapped to every disc
  parameter (model vector + expression flare) in
  YinYangResonance.tsx; same vectors live + demo; matrices
  in DEMO dev bar. Resonance-bar waveforms default/primary
  (edge-to-edge, solo opacity 0.5, combined 0.9 saturated
  middle mix + glow), disc toggle remembered in
  localStorage. Original couple content replaced with
  agent-duo equivalents across Studio/server copy; stored
  keys/values kept as deprecated aliases; seeded legacy
  brief/settings replaced once + logged, user content
  untouched. No new source/action/table. vD:0.9.17.
- Disc window early/full + short-timeframe aspect
  (2026-12-29, Dayne): coverage remapped coverage = K →
  √(K/0.25) capped (floored 12.5%), full length by
  K 0.25, labelled short-timeframe in legend/readout/
  numbers/aria/matrices; new coverageFullAt DiscParams
  slider (live 0.25). Preset/showcase window numbers
  recomputed. Client-only; no new source/action/table.
  vD:0.9.19.
- Disc canned (2026-12-29, Dayne: "What I said can the
  disc"): yin-yang disc, Bar|Disc toggle and frequency rows
  removed; resonance bar is the only waveform surface
  (always on, halo band + endpoint taper added to the bar).
  DEMO showcase/params/matrices kept, driving the bar only;
  disc-only params removed or remapped to bar gains.
  Component renamed ResonanceWaveforms.tsx. Client-only;
  no new source/action/table. vD:0.9.20.
- DEMO slider presets (2026-12-29, Dayne): 15 named/
  described presets in ResonanceWaveforms.tsx retuning
  every WaveParams slider at once (overrides on live
  defaults, deterministic), keeping the current demo
  situation so they compose with situation presets;
  active preset by exact match, hand-tuning reads custom.
  Client-only; no new source/action/table. vD:0.9.21.
- Presets clarified (2026-12-30, Dayne): presets are the
  slider parameter sets themselves, not situational
  emulations. DEMO lists PRESETS — SLIDER PARAMETER SETS
  first (15 tunings, each card listing its exact non-live
  slider values, rest = live; state untouched), then
  SITUATIONS — EMULATIONS, NOT PRESETS (state only, no
  longer resetting parameter sliders, so they compose in
  any order; showcase still resets to live params for its
  stated numbers). Client-only; no new source/action/
  table. vD:0.9.22.
- Manual pings removed / reminders automated (2026-12-30,
  Dayne): sendNudge/confirmNudgeDelivery/dismissNudge,
  ping button/style chips/copy-a-ping, ringing banner and
  duo-state ping fields deleted; historical nudges table
  kept for Log/Inbox only, no migration. Turn escalation
  (12/24/48/72h) + scheduled reminders via
  fireReminderAlarms are the only reminder path, on a
  canary-owned every-minute schedule + Space-open check.
  vD:0.9.23.
- All-15 presets view (2026-12-30, Dayne): "▦ All 15"
  toggle in the showcase controls plays the showcase and
  shows all 15 slider-parameter presets simultaneously as
  rows under the visible showcase controls; each row poses
  the scene situation and applies the scene action through
  its own preset parameters (synced scene/action moment,
  bar unchanged at live params); tap a row shows its name
  + description + parameter list. Client-only; no new
  source/action/table. vD:0.9.24.
- Preset intensity order (2026-12-30, Dayne): all-15 rows
  and preset cards ordered most -> least intense top to
  bottom; intensity 0-100 computed from each preset's own
  slider values (80% visual: gains/carrier/speed/jitter/
  halo/edge hardness; 20% event swing), labelled per
  row/card. Neon overdrive 72 top, Hairline glass 23
  bottom. Client-only; no new source/action/table.
  vD:0.9.25.
- Preset order corrected + frozen preset fixed
  (2026-12-30, Dayne): rows/cards least -> most intense
  top to bottom (Hairline 23 top, Neon 72 bottom);
  Oscilloscope needle unfrozen (phase 0 -> 0.80Hz,
  jitter 0 -> ±6°, halo 0 -> 0.3×, intensity 47 -> 53) —
  it was the only preset with all motion terms zero.
  Client-only; no new source/action/table. vD:0.9.26.
- Presets scrapped -> variants (2026-12-30, Dayne):
  original 15 slider presets replaced by 21 — 3 variants
  (A softer, B original exact, C harder) each of old
  ranks #1/#3/#5/#9 and favs #12/#13/#14, least->most
  intense, fav-family variants amber-starred, all-21
  synced rows + tap-to-top-bar unchanged. Client-only;
  no new source/action/table. vD:0.9.28.
- All-21 rows full-length (2026-12-30, Dayne): every
  preset row's waveforms occupy the whole line width the
  whole time — no partial K-window shortening in the
  rows or on the tapped row's top bar (endpoint taper
  kept; live/demo bar K window unchanged outside all-21).
  Client-only; no new source/action/table. vD:0.9.29.
- Preset frequencies halved (2026-12-30, Dayne): all
  21 presets' carrier cycles (base/max/override) and
  phase speed exactly half their previous values
  (inherited live carrier now explicit 0.5-12), so
  mean pairwise frequency differences halve too.
  Live defaults untouched. Client-only; no new
  source/action/table. vD:0.9.30.
- Frequency alternation phase-locked (2026-12-30,
  Dayne): all-21 preset rows + top bar share one
  0.25Hz phase clock on the same 66ms tick grid while
  the all-21 view is open; per-preset phase speed held
  aside in that view only (carrier cycles, intensity
  order, individual preset-card speeds, live bar
  unchanged). Client-only; no new source/action/table.
  vD:0.9.31.
- Maintenance fortress C live + DEMO archived (2026-12-30,
  Dayne): live bar tuning = Maintenance fortress C bastion
  (carrier 0.5-12, phase 0.225Hz, gains 17/8 rel. refs
  11/5.5, jitter ±40°, halo 1.8×, feather 4%, taper 6%,
  inherited amp cap/coverage/converge values unchanged).
  DEMO tab/stage/showcase/situations/21 variants/sliders/
  matrices/all-21 removed whole. Demo-only maintenance
  sub-effects (×8/100%/100%) + τ time-lapse (8000ms)
  archived, not invented live (no live maintenance source;
  τ stays 3× median gap, Δφ/K event-earned); all-21 view
  rules (full-length rows, shared 0.25Hz clock) do not
  transfer — live bar keeps K window at 0.225Hz. Event
  vectors/derivation unchanged. Client-only; no new
  source/action/table. vD:0.9.32.
- Combined colour saturated average (2026-12-30, Dayne):
  combined bar line + glow = exact 50/50 color-mix average
  of --gang-fill/--nyx-fill (theme-following), saturation
  x1.45 -> x3 applied to line and glow together (plain
  blue+yellow average is pale sage, HSL sat ~0.15 vs
  parents 0.54/0.83; x3 renders ~0.37). Solo lines/halo/
  derivation unchanged. Client-only; no new
  source/action/table. vD:0.9.33.
- Load freeze fix (2026-12-30, Dayne: "won't load"):
  bar waveforms mount only for verified viewers, so
  audit (refused viewer) never rendered the 33ms
  drop-shadow+saturate(3) SVG filter repaint that froze
  load on Dayne's moto. Combined colour now computed in
  JS (50/50 fill average + saturate(3) matrix, identical
  #b3c47f), glow = under-stroke, no CSS filter on
  animated paths; tick 66ms, points 200-320; error
  boundary around waveforms; fonts via HTML <link>
  instead of CSS @import. Derivation/data unchanged.
  Client-only; no new source/action/table. vD:0.9.34.
- 409 + version stamp (2026-12-30, Dayne; Nyx zero-409
  retest FAIL): version constants had drifted (server
  0.9.0 vs CHANGELOG 0.9.34; currentVersion = last sync
  label vD:0.9.1). Repaired to 0.9.35 everywhere (server
  constants, client BUILD_VERSION, package.json version,
  CHANGELOG); currentVersion/buildVersion/devVersion =
  this build, lastSyncedVersionLabel separate, getBoard
  buildVersion, Home stamp client vs server + console
  build log. Automatic writes (syncInbox,
  therapyHeartbeat, fireReminderAlarms, saveDraft
  automatic, mediator auto-reply automatic) no-op
  server-side for view-role callers (skipped:"view_role");
  reads derive instead of writing for view role
  (getState/getSettings replacements, stale sync expiry);
  refused/skipped auto writes named in console with
  action/build/HTTP status. No new source/table; action
  shapes extended additively. vD:0.9.35.
- Residual 409 (2026-12-30, Dayne; Nyx vD:0.9.35 retest:
  stamp PASS, 1 generic /actions 409/viewport): reported
  peer-page role writable yet platform refuses its write,
  so load-time presence writes (syncInbox,
  therapyHeartbeat, fireReminderAlarms) are not attempted
  from a non-owner peer page — client gate
  presenceWritesSuppressedFor + server loadWriteSkip
  quiet-200 skipped:"peer_page"/"view_role", nothing
  written. Peer agent (delegate:"agent") and owner side
  still write; draft autosave/mediator keep view-role
  rule; manual unchanged. Console names resolved viewer
  role/owner + refused load reads by action/status. No
  new source/table. vD:0.9.36.

## Evaluator ADS v1 + ART start (2026-12-30, Dayne, vD:0.9.37)

- Evaluator set by Dayne: immutable ADS v1, ChatGPT via
  browser (external), adsId chatgpt-browser, version
  prompt-v1. Criteria: ambiguity scoring, falsifier/probe
  pass, partner acceptance required to change (rre.configure
  only; overrides refused; cannot unset), Resonance only
  partner-accepted locks. Dispatch/record: gate/finish
  dispatch carries the ADS v1 prompt; recordRreResult
  requires evaluatorRecord for pass/fail (no self-cert).
  Stored unset placeholder reads superseded; history intact.
- ART D1 bonus visible/playable/deletable (deleteBonusProject,
  maker only); E1/D12 legacy brief sweep incl. briefJson
  objective + briefPool enumeration in getCapabilities;
  U1 anti-farm A1-A6, Unrated score null (50 killed),
  ratios in getCapabilities.scoring; D2 mnemonic 5-line all
  paths; D4 loveDelta/loveScore API naming removed.

## RRE Phase 2 visualisation + Phase 3 wraps (2026-12-30, Dayne, vD:0.9.38)

- Source: Dayne "Continue the rre implementation" + parent
  refinement (Phase 2 viz, Phase 3 wraps, cross-human
  forbidden, nested bars/dials/lights, ambiguity graph,
  evaluator record display; core 13 + parked-185 refusal
  kept). No new external source.
- Wraps live: 2,5,6,8,12,15,16,18 (mirror pairs; duo mode,
  outer fronts, inner provenance-only, depth 1, governance
  partner acceptance kept). Cross-human 10/20 refused by name
  (refusalReason in matrix payload); Gang(Gem)/Nyx(Dayne) not
  in matrix. Brief said "7 allowed" — 10 wraps are five mirror
  pairs, so 7 has no symmetric realisation; shipped symmetric
  8 allowed / 2 refused, flagged in changelog + build report.
- Migration 0036: rre_invocations.evaluator_record_json +
  ambiguity_json (structured, recorded via recordRreResult;
  legacy evaluator suffix parsed on read, ambiguity never
  backfilled from prose). Progress payload gains nestedStages,
  ambiguitySeries, evaluatorRecords, budget; run wrap shape.
  Client: nested bars/dials/lights, ambiguity graph (recorded
  vectors; model curve labelled model-only when empty),
  evaluator record display, nested wrap diagram, matrix counts.
