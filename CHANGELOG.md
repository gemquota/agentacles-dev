# 🐦 Agentacles changelog

## Sync run #3 — 2026-12-29 · dev snapshot

Sync run #3 comparison (2026-12-29): base 💞🐦🚧 gemquota/us HEAD
36ecd7089e829443ac95f2a3e7850f6ab1ea3c85 ("Keyboard 2 octaves, rests,
piano roll") is exactly the last-pulled baseline 36ecd70. Commits
between: 0. Files changed: none; line stats: empty diff (git
rev-list/diff verified on a fresh clone). Nothing new to pull, so
nothing conflicts with this fork's identity model (Dayne/Gang act as
Gang, Gem/Nyx act as Nyx, both sides full owner), its locks
(identity/post-as, take-turns, solo privacy) or the SYNC overlay —
all untouched, no version bump for a pull. Live 🐦 Agentacles
changelog head is vD:0.9.1 (DEV_VERSION_CORE in server source still
reads 0.9.0 — flagged, not changed by this sync) while
gemquota/agentacles-dev root still holds the vD:0.6.16 snapshot from
sync run #2 (d8e3abe) plus art/ Review Tracker commits (HEAD
833d8a0), so this run's write is a fresh source-only snapshot of the
current canary source to dev, preserving art/. Private solo
reflection, drafts and inboxes were not read or synced. Base and pub
💎 gemquota/agentacles (still no commits) untouched.

## vD:0.9.1 — 2026-12-29

Phase 1.5 config corrected to source (Dayne, verified straight
from gemquota/ace cbe9e25 and gemquota/cosmos 51cd501). Canary
only; 💎 stable untouched; no schema change; Resonance unchanged.

- Naming/provenance: RRE = Recursive Reinforcement Engine,
  RRP = Recursive Refinement Protocol (ace/modules/rre/README.md).
  ace (Apr 2026, v1.2.4) is the earlier prototype, reference
  only — bin/ace-rrp is a thin CLI/FastAPI wrapper, not ported.
  cosmos (live through 28 Dec) is the real stack
  (components/rsis3, components/mykb, components/space), so
  cosmos defaults are canonical. Still absent publicly: no
  RSIRRP/project-lineage paths in cosmos's tree, and neither
  repo contains the 198-op / 8-drawer registry or vD:0.7.0.
- Invented 0–1 dial definitions removed. Source config:
  U Use Case/mindset (1 Alignment · 2 Ideation · 3 Convergence ·
  4 Stress Testing · 5 Data Mapping · 6 Determinism) default 4
  (ace 3); M Execution Mode/pacing (1 Hybrid · 2 Batch · 3 Pulse)
  default 1 (both); X open questions/round 1–10 default 3
  (ace 2); Y MCQs 0–5 default 3 (ace per open question, cosmos
  per answer); Z rounds 3–5 default 3 (ace 5); depth integer
  default 2 Standard (ace "STANDARD"). U/M are enumerated
  selectors with named options; X/Y/Z/depth integer ranges;
  every field tooltip records the ace↔cosmos drift and SHAs.
- Ambiguity model locked constants from
  cosmos/components/rsis3/rack/rrp_engine.py: 0.7× shrink per
  open round, convergence max(requirements, data_model,
  edge_case, determinism) ≤ 0.05, checkpoint auto-save every
  even round, token budget warn past 85% of 32,000.
  ambiguityThreshold is fixed at 0.05; the server refuses any
  other value (and any invented-dial value) by name.
- Legacy honesty: run snapshots / config history / remembered
  drafts written under the invented dials read as legacy /
  superseded or reset to the config in force — never clamped
  or mapped onto source values. Budget stays an explicitly
  Agentacles-local operation cap; evaluator unset/unset
  unchanged.

## vD:0.9.0 — 2026-12-29

RRE run modes by name (Dayne: "The 6 modes or whatever should
just have names and show comprehensive tool tips including
descriptions, the literal and symbolic notation and other
explanations. In fact, have an in line display under the 6
selections that displays whatever is currently selected and
just default to the last remebered state after 1 initially.").
Canary only; 💎 stable untouched; no data/schema change.

- The six mode selections in Duo → RRE → Start a run show
  names only (Gang solo / Gang fronts Nyx / Gang + Nyx duo /
  Nyx solo / Nyx fronts Gang / Nyx fronts Gem; mirrored on
  Gem's side) instead of "#n symbolic / kind" chips.
- Inline display directly under the six selections shows the
  currently selected mode comprehensively: description,
  literal notation (Dayne Ask, Gang(Nyx) Answer), symbolic
  notation (A> 12) with the full symbol key and wrap/co-answer
  operators, asker, answer shape, answerers, wrapped inner,
  mode, acceptance, Resonance, dispatch, availability and
  good-for. Long-press tooltip (and hover title) carries the
  same detail from the same component, so they cannot
  disagree; full-matrix state tooltips upgraded to match.
- Selection defaults to state 1 first time on Dayne's side
  (11, own-agent solo, on Gem's), then the last remembered
  selection per side on that device (localStorage). Wrap
  modes are now selectable for inspection; Start stays
  disabled and labelled Phase 3 while one is selected, and
  the server refusal by name is unchanged.

RRE internal configuration, Phase 1.5 (Dayne approved in the
same build). Canary only; 💎 stable untouched; Resonance
unchanged; no page-load writes.

- Real config state (migration 0035: append-only
  rre_config_history; rre_runs gains config_json snapshot +
  config_edited): U/M/X/Y/Z dials, depth, budget, evaluator
  (ADS id + version), ambiguity threshold, termination
  conditions. U/M/X/Y/Z meanings are Phase 1.5 operational
  definitions, labelled as such (v2 names them undefined).
  Defaults explicit and labelled (dials 0.5, depth 3, budget
  25, ambiguity 0.35, termination none recorded, evaluator
  unset/unset) — no history row means defaults in force, and
  reads never write them as chosen.
- UI: 🎛️ Engine configuration panel in Duo → RRE → Runs
  (run setup) and under the Configure drawer in Operations.
  Named controls with comprehensive tooltips (hover title +
  visible description), current values inline, default and
  current labelled per field, draft remembered per side on
  device, diff-vs-current preview, reset to current/defaults,
  pending proposals with accept/reject/dispatch, append-only
  history with causal diffs. getRreConfig action; registry
  payload carries current config + field definitions.
- Policy: changes only through rre.configure — full config
  (partial refused, never completed from defaults), partner
  acceptance + checkpoint + rationale, never solo-degraded
  even in solo runs. Applies only when the configure result
  records completed, appending history with the causal
  previous config; stale-base proposals record unresolved
  and apply nothing; failed/unresolved applies nothing;
  invocation_id unique prevents double-apply.
- Runs snapshot the config they ran under (current / explicit
  draft / labelled defaults; explicit snapshot never changes
  shared config). Rerun preserves the parent snapshot or
  edits it like the prompt (configEdited). Legacy runs read
  no snapshot, labelled, never backfilled. Budget is a hard
  operation cap per run (finish always allowed); gate/finish
  warn inline, in notes and in dispatch payloads when the
  evaluator is unset, and finish checks recorded termination
  conditions (or says none recorded).


## vD:0.8.0 — 2026-12-29

RRE runs Phase 1 (Dayne: "Confirmed with Duo-Duo matrix — begin
Phase 1"; report ~/workspace/your_files/
rre-agentacles-presentation-report-2026-12-29.md, Part III
supersedes §7.1). Canary only; 💎 stable untouched; Resonance
unchanged (runs/invocations earn zero); no new page-load writes.

- Duo-Duo matrix as data (server/src/rre.ts, generated from the
  duo pairs, validated at load: 20 unique states, no cross-human
  wrap, no human operation-level answerer): Dayne+Gang (A+1),
  Gem+Nyx (B+2); A> 1 12 1+2 2 21 2B · 1> 1 1A 2 2B ·
  B> 2 21 2+1 1 12 1A · 2> 2 2B 1 1A. Phase 1 live: solo/direct
  1,4,7,9,11,14,17,19 + human co-answer 3,13. Wraps
  (2,5,6,8,10,12,15,16,18,20) represented in the data model,
  rendered dashed/labelled Phase 3, refused by name if invoked.
- Run entity (migration 0034: rre_runs; rre_invocations gains
  run_id + acceptance_mode, backfilled partner where a partner
  was recorded): initialization prompt, asker derived from the
  verified viewer (side + delegate — Dayne/Gang, Gem/Nyx; nobody
  asks as someone else), answerers (agent sides only), mode
  solo/duo, evaluator ref, lineage (parent_run_id +
  prompt_edited), idempotency key. Stored status coarse
  (queued/active/completed/failed/unresolved); display status
  derived on read, never written by a read.
- Actions: createRreRun (stateNumber or answerers, wrap/omitted/
  wrong-asker refused by name; queued; inbox to other-side
  answerers), listRreRuns, getRreRun (causal-order invocations,
  parent/children), rerunRreRun (verbatim or edited fork,
  original preserved, answerers preserved and re-resolved to the
  caller's live state), closeRreRun (failed + mandatory reason,
  asker/answerer side only). invokeRreOperation gains runId:
  only an answerer side invokes, dispatch to their own Muse
  only; solo-mode governance ops execute labelled solo
  (acceptanceMode solo, no duo Resonance, supersedeable), duo
  co-answer keeps actor≠acceptor parking. recordRreResult:
  rre.finish closes its run with the recorded outcome.
  listRreOperations now returns the duoDuo matrix; capabilities
  manifest updated. Core-13 policy untouched: definition-owned
  acceptance/Resonance, checkpoint-before-mutation, append-only
  idempotent ledger, timeout=unresolved never auto-retry, 185
  parked refused by name.
- Honest live states, polling-labelled (~10s in UI): queued /
  dispatched / awaiting / stalled (executing 10m, awaiting 2h,
  idle 24h) / unresolved (executing 30m) / completed / failed,
  with awaiting-who named. No invented progress: dial is
  ops-completed/ops-invoked, stage bar is per-stage
  completed/invoked.
- UI: Duo → RRE gains Runs / Operations / Invocation log tabs
  (Runs default). Nested modular, causally ordered
  (init → operations → gates/locks → finish): summary lights,
  start-a-run with answer-shape chips + full 20-state matrix
  diagram (tap/long-press state tooltip), live + history run
  cards (status light, answer diagram, per-answerer lights,
  stage bar, dial), expanded run detail (initialization +
  fork diff + lineage, per-answerer contribution modules,
  causal-chain diagram, gates/locks chips, invocation cards,
  next-operation module ≤5 controls/stage for answerer sides,
  rerun verbatim / edit-and-fork / close). Existing operations
  panel and invocation log preserved under their tabs; log cards
  gain solo-labelled / in-run badges.
- Not proven by this build: a real duo/co-answer run end-to-end
  between Gang and Nyx, Nyx-side asking, and Dayne's moto check
  remain owed. Phase 2 (all-20 visualisation depth) and Phase 3
  (wraps incl. own-human approval loops) not built.

## vD:0.7.0 — 2026-12-28

RRE core 13 built into the canary (Dayne: "Build core 13 into
🐦 Agentacles canary", spec RRE Emoji Registry v2):

- Registry as data (server/src/rre.ts): 💡 rre.ideate, ❔ rre.probe,
  🎯 rre.converge, 🪄 rre.transform, 🧨 rre.failure_inject,
  🪤 rre.falsifier, 🚦 rre.gate, 🗳️ rre.decide, ⚓ rre.lock,
  📚 rre.consolidate, 🚨 rre.escalate, 🎛️ rre.configure,
  🏁 rre.finish — canonical id, version, emoji alias, 8 drawers,
  kind, definition-owned policy. Duplicate alias/id fails
  validation loudly at load. Callers asserting
  requiresPartnerAcceptance/resonanceEligible are refused by name;
  policy is never caller-asserted.
- Append-only invocations (migration 0033): idempotency key
  (retry returns the existing record), session, verified actor
  side, parameters, input hash + context snapshot, checkpointRef
  (required for mutating ops, refused without), evaluatorRef
  (unset until an ADS is recorded, shown plainly), lifecycle
  proposed/awaiting_partner/accepted/rejected/executing/
  completed/failed/unresolved. No-ack reads unresolved, never
  auto-retried.
- Dispatch generalises sendMuseChat: structured payload to the
  tapper's OWN Muse only, reply recorded via token-guarded
  recordRreResult. Partner-acceptance ops (decide/lock/escalate/
  configure/finish) park at awaiting_partner + partner inbox
  notice; only the non-actor side can accept/reject (rationale
  rules enforced); acceptance executes nothing until the actor
  dispatches. Gang cannot spawn Nyx and vice versa.
- UI: Duo → RRE · Duo Refinement. Stage switcher with ≤5 primary
  controls (ideation/validation/governance sets), full core 13 by
  drawer, search by function name, tap-expands detail with policy
  + invoke form, long-press multi-section tooltip, append-only
  invocation log with respond/dispatch controls. The other 185
  v2 functions are registered-but-parked: labelled count, search
  placeholder, dispatch refused by name — no 185 buttons.
- Resonance untouched: invocations earn zero by themselves;
  resonanceEligible is a definition flag on lock/failure_inject/
  gate only. Turns, brief, scoring and existing data unchanged;
  Home layout unchanged; RRE queries lazy-mount on first visit
  (no new page-load writes).

## vD:0.6.17 — 2026-12-28

Nyx retest vD:0.6.16 defects: four unnamed 409s on page load,
presence lastSeen null / online false while Home rendered
"online now".

- Identified the only automatic (no-tap) page-load writes:
  syncInbox + therapyHeartbeat (inbox retention / presence
  stamp), fireReminderAlarms (due alarm / undelivered ping)
  and saveDraft (draft autosave). Reads (getBoard, getDraft,
  getPastDrafts) were already write-free. A view-role peer's
  database writes are refused by the platform (409) while
  reads succeed, so each automatic write is now gated on the
  viewer role, and one refused anyway is silenced for the
  session (syncInbox/heartbeat share one presence key)
  instead of retrying into more 409s. Manual actions still
  try and report their own error.
- Draft autosave no longer writes on load: the resumed draft
  (or untouched composer) is adopted as the autosave
  baseline. Previously canonical serialisation differing
  from the stored draft — or no draft at all — triggered a
  saveDraft ~2.5s after every load.
- Presence reconciled: my light no longer claims "online
  now" while the server holds lastSeen null/stale. When
  presence writes are blocked from this view it reads "here
  now — presence updates blocked from this view" (amber,
  unrecorded). syncInbox and therapyHeartbeat return the
  caller's stamped presence so recording is confirmable.
- Data, turn, Resonance (unrated) and per-side privacy
  unchanged. Inbox list stays on its own page under More
  with the unread badge; Home shows the count only.

## vD:0.6.16 — 2026-12-28

Brief off Home when it isn't your turn (Dayne):

- Home brief strip renders only when it is the viewer's
  side's turn; off-turn Home shows no brief, objective,
  composer or queue — the half-cards/turn glow already
  show whose move it is. The expanded half-card's condensed
  brief is gated the same way. No-brief-set prompting on
  Home likewise only appears on the viewer's turn.
- Duo → Brief queue is now its own page (was: jump to Home
  and open the strip) showing the full brief card plus the
  composer/queue for both sides any time, turn or not.
- About + Dev report copy updated to match. Geometry,
  footer, data and actions unchanged.

## vD:0.6.15 — 2026-12-28

Board completion pass before game start (Dayne: don't start
the game if the board is halfway complete). Must-fix +
should-fix:

- Home brief strip under the half-cards: whose move in plain
  words, current brief objective (or "No brief set yet" +
  composer), expandable brief composer (new setBrief action —
  Dayne/Gang or Gem/Nyx, logged, never moves the turn) and
  brief queue (queued ideas with who queued them), ALIFE
  Nyx-reviewer shown honestly as pending Gem's answer.
- Resonance unrated start: pill, Home cards, duo strip and
  Resonance page show "— / Unrated — no evidence yet" until
  the first verifiable evidence event; the internal baseline
  is not displayed as earned, no alert fires unrated, and
  post/file messages say unrated when it stays unrated.
  History/recipe preserved.
- Decision log backfilled (migration 0032, idempotent):
  duo vision, full-owner both sides, Resonance naming +
  anti-gaming recipe, 🐦 canary / 💎 stable naming, ALIFE
  reviewer pending Gem, board-completion before game start —
  each with source and date.
- Makers demoted to a labelled Play section in Create
  (labelled play, unscored); Decisions, Ops queue,
  Adversarial review and Brief queue promoted in the Duo
  sheet (renamed from Us); review also a duo-work row in
  Create. Half-card body tap expands the summary (pill /
  light / arrow actions unchanged).
- Presence softened: away is slate, labels read "last seen
  … — async, no rush" instead of black/dead theatre.
- Honesty labels: Sync drawer states no full sync run is
  proven end-to-end until a run reads Synced with stage
  evidence; Ultra dark preset notes applied rendering is
  not yet device-verified; Muse chat panel states pending
  = dispatched not answered, and a thread with no reply yet
  is labelled unverified.
- Not proven by this build: a live two-side first exchange
  and the live Muse chat reply loop (sandbox viewer is
  identity-refused by design; Nyx side cannot be
  impersonated). Wiring and guards inspected; see report.

## vD:0.6.14 — 2026-12-27

Renamed 🐦 Agentacles (Dayne).

- This Space is now **🐦 Agentacles** — the canary (dev)
  build, coalmine-canary early-warning line. The
  stable/public/main line is **💎 Agentacles** (diamond:
  polished, valuable release). Base 💞🐦🚧 unchanged.
- Space name/title, SYNC drawer version lines
  (💎 Agentacles stable · gemquota/agentacles;
  🐦 Agentacles canary · gemquota/agentacles-dev),
  branch/commit lanes, feature-branch repo labels,
  About, Dev agent-use report heading, capabilities
  manifest name, source-zip snapshot label, ping/chat
  dispatch headers and action descriptions all carry
  the new names. Slug, Gang/Nyx identity, data, turns
  and Resonance unchanged.
- DEV_VERSION_CORE realigned with the changelog:
  0.6.13 → 0.6.14 (it had lagged at 0.6.7 while the
  changelog moved on), so the canary version line reads
  the real current version.

## vD:0.6.13 — 2026-12-27

Chat panel button column aligned (Dayne).

- Chat panel docks flush to the right edge above the
  footer, so its send button and × close button sit in
  the same right-hand column as the footer Muse icon:
  identical 32×32 top-bar buttons, 6px from the right
  edge, same x and width. Composer input flexes left of
  the send button, 6px gap.
- Ideas is now a 💡 in an identical 32×32 button,
  6px left of the × (was a wide labelled pill); it
  wears the active state while the ideas panel is open.
  Panel header is 44px like the top bar and footer.

## vD:0.6.12 — 2026-12-27

Pinned footer + direct chat with Muse (Dayne).

- Footer pinned to the bottom of the viewport on every
  page (fixed, content scrolls above it; submenu drawers
  z-90 still paint over it). Height lowered to exactly
  the top menu bar's 44px: 32px buttons, 6px above/below
  and at the edges, same shared top-bar button style,
  plus safe-area inset underneath where the phone needs
  it.
- "Draft & ideas" label text removed. Save draft stays,
  icon-only (save/check/spinner states, status in its
  label). Help button replaced by the Muse icon
  (🦑 Gang side / 🐙 Nyx side).
- Muse icon opens a direct chat panel above the footer:
  messages are recorded in a new private per-side thread
  (muse_chat_messages), dispatched to that side's own
  Muse as an agent task, and Muse's reply is recorded
  back through a single-use token (replyMuseChat).
  Pending / dispatch-failed (with retry) / replied shown
  exactly as recorded — no fake instant reply. Help ideas
  moved inside the panel as its Ideas button.

## vD:0.6.11 — 2026-12-27

Resonance pill + footer back on Home (Dayne).

- Resonance bar centre text line replaced with a
  rectangular rounded-corner pill centred in the bar:
  larger percentage (17px) on top, small letter-spaced
  all-caps "R E S O N A N C E" sub-header (8px,
  0.22em tracking) underneath. Equal 3px vertical gaps:
  above the percentage = between percentage and
  RESONANCE = below RESONANCE. Pill is 34px tall inside
  the 44px bar; fill visible around it, icon spacing
  untouched, no duplicate centre label.
- Footer restored to Home below the half-cards / Start
  turn — the same Draft & ideas / Save draft / Help
  footer as every other page.
- Submenu drawers (Dev/Create/Us/More) on top of
  everything: while a sheet is open the sticky top-bar
  layer rises to z-90 (highest in the Space) and the
  sheet itself is z-90, so it paints over half-cards,
  expanded card panel, speech bubble, Start turn and
  footer. Full-width downward/outward animation kept;
  content underneath unmoved.

## vD:0.6.10 — 2026-12-27

Fast flip, matching menu buttons, overlay drawers (Dayne).

- Home/">" orbital flip-switch + house expand to "🏠 Home"
  + menu sweep: ~150ms total sequence (was ~880ms end to
  end: 320ms orbit, then 300ms width expand, then 260ms
  sweep). Transform/opacity/clip-path only — the house
  button is 76px in layout always, collapsed scaleX(32/76)
  with counter-scaled content, no width animation — so it
  stays smooth at 120Hz. Retract equally fast (~150ms).
  Reduced motion still lands instantly in place.
- Dev · Create · Us · More match the Home button exactly:
  one shared style (ground, border, radius, height,
  padding, 13px bold label, 16px icon, signal-border +
  underline active state). Column widths follow label
  length so nothing squeezes.
- Menu drawers expand OVER the half-cards: absolute
  full-width overlay under the bar (downward+outward
  animation, square corners, no padding kept). Opening or
  closing a drawer never moves the cards or page content;
  the sticky bar's padding no longer depends on drawer
  state either.
- Footer unchanged: it was removed from Home in vD:0.6.8
  ("remove the home page's content … down to the foot")
  and still sits on every other page.

## vD:0.6.9 — 2026-12-27

Same spacing on all 4 sides of all six icons (Dayne).

- One spacing value, 6px, on every side of all six icon
  buttons: top-bar home, ">", sync, gauge and the two
  half-card ∨ expand buttons. 6px to the nearest edge or
  neighbour on each side — adjacent icons sit 6px apart
  (not 12), outer edges 6px (was 10), card ∨ 6px left of
  the online light (was 4) and 6px to the card's right edge
  (border 2px + pr-1, was 10). Top/bottom already 6px:
  32px icon + 6 + 6 = 44px bar/card height, preserved.
- Orbital home/">" swap distance follows: 38px (32 + 6 gap).
  Resonance label keeps 6px clear of the inner icons.
- Expanded menu buttons keep the rhythm: 32px tall, 6px
  top/bottom, 6px after the expanded Home button, 6px
  between items, 6px to the right edge.

## vD:0.6.8 — 2026-12-27

Top bar = card height, darker buttons, Home trimmed (Dayne).

- Resonance top bar and expanded menu row are 44px — exactly
  the half-cards row height. The 32px icon buttons sit with
  identical padding to the cards' ∨ button: 6px top/bottom,
  10px at the outer edge.
- All top-bar button backgrounds (home, ">", sync, gauge,
  Dev · Create · Us · More) wear --topbar-btn: the bar ground
  darkened a step, lower contrast, theme-aware (skin dark,
  light, ultra); glyphs/labels in theme text colour, legible.
- Home ends at the half-cards / Start turn: everything from
  the "Only Nyx/Gang can start this one" line down to the
  Draft & ideas footer is removed from Home. Relocated to the
  top of Create (nothing orphaned): Resonance detail, last
  project, brief card, duo-state strip, waiting reminder,
  composer / waiting + nudge. Start turn, tool hand-offs and
  the nudge banner now land on Create. The footer stays on
  every other page. Loading/refused/error states stay on Home.

## vD:0.6.7 — 2026-12-27

Orbital home/">" swap, flush menu drawers, sync drawer top
section (Dayne).

- Top bar icons (home, ">", sync, gauge) identically match the
  half-cards' ∨ button: 32×32px, rounded-lg, bordered,
  transparent, 16px glyph; bar/menu height 36px.
- Pressing ">" rotates home and ">" around each other to switch
  places, the newly-inner house expands to "🏠 Home", then
  Dev · Create · Us · More sweep in. Yin-yang Home menu button
  removed. Retract reverses; reduced motion lands instantly.
- Menu drawers animate downwards and outwards to full width,
  flush edges, no drawer padding, square corners.
- Sync drawer: Sync button left-aligned in the version top
  section with a small Log toggle beside it (shows/hides the
  Sync log accordion segment); close × vertically centred on
  the top section; log filters moved into the Sync log
  accordion title bar. Sync honesty/evidence, version lines,
  branch ops, identity/privacy unchanged.

## vD:0.6.6 — 2026-12-27

Square menu in the Resonance bar + Start turn only when
startable (Dayne).

- Menu borders square (border-radius 0); menu height shrunk
  vertically to the Resonance bar's height exactly (32px).
- Resonance bar gains three new symbols, each the size of the
  existing gauge button (28px box, 32px tap target): home icon
  then ">" on the left; the Sync button moved down into the
  bar on the right, icon-only, to the left of the gauge, which
  stays rightmost. The old SYNC pill above the page is gone.
  The bar is now the resting top bar on every section.
- Tapping ">" expands the five menu buttons out over the
  Resonance bar (animated clip sweep from the ">" side,
  260ms, reduced-motion respected; overlay, no layout push,
  half-cards unaffected; ">" rotates to "<" while open).
  Tapping a menu item opens its sheet / goes Home and the menu
  retracts animated; tapping anywhere else or Escape retracts
  it with no navigation. Menu hidden/collapsed by default.
- Start turn button only displays when the viewer can start
  their turn (their side's turn, not already started);
  otherwise completely hidden, no disabled state, no gap.
  Disabled reasons remain machine-readable in duoState.
- Dev·Create·Home(yin-yang)·Us·More items/drawers, half-card
  interactions, Resonance scoring, themes, data/identity/
  privacy and locked turns unchanged.

## vD:0.6.5 — 2026-12-27

Menu bar uniform (Dayne).

- Panel behind the centre menu items removed: Create/Us no
  longer wear a surface panel behind their icons; all five
  menu buttons sit directly on the page ground.
- All five buttons (Dev · Create · Home · Us · More) carry
  the same visible border and radius, equal height (54px),
  comparable width. The yin-yang Home button is the same
  rectangular rounded box as the others, yin-yang + house
  glyph centred inside it — no overlap, no shrink/grow on
  scroll or sheet open. Active state keeps the gradient
  fill, signal border and inset bar on whichever button is
  active/open.
- Half-card interactions (Dayne, same build): half a space
  before a slightly larger pieces pill, pill tap opens that
  person's pieces page; card-body tap does nothing; online
  light tap expands a speech bubble to its left with time
  since online (closes on any other tap/Escape, one at a
  time); bordered arrow tap expands/collapses the detail.
  Expanded panel is dense condensed live info, no duplicated
  pieces: turn/waiting/deadline, brief summary, Resonance +
  recent-delta bars + turn share, handoffs/unblocked/review
  catches (contribution events now on the board, verified
  sides only), median response/reliability, bonus/reactions/
  ops/decisions/made-for-duo counts, own-side draft/inbox or
  ping cooldown, kind breakdown counts, latest decision,
  presence/last activity/7-day dots. Other side's private
  draft/inbox/solo never shown.
- Resonance, themes/current theme, data and identity
  otherwise unchanged.

## vD:0.6.4 — 2026-12-27

Home cards un-broken (Dayne: stacked full-width title rows
broke them).

- Gang/Nyx cards are half width each again, sharing one row
  (Gang left, Nyx right, matching the yin-yang halves). Each
  half is a single title row: name, pieces number in a pill,
  empty flexible space, online status light, little expand
  arrow. Nothing else collapsed — no turn/waiting text or
  extra dots; turn reads from the glow/outline on the active
  half only. Arrow expands that card's detail (latest piece,
  contribution, presence, open pieces) full-width below the
  pair; arrow again collapses. Start turn flush below.
- Online light by minutes since last seen: green <1m, then
  yellow-green, yellow, orangey-yellow, orange,
  reddish-orange, red, dark red every 2 minutes, black from
  15m (never-seen black, visible border on dark themes).
  Tooltip/aria "online now" / "last online Xm ago". Light
  ages on a 30s tick; verified board load stamps own lastSeen
  (via syncInbox — getBoard stays read-only for peer loads)
  and the open page heartbeats presence every 30s while
  visible. Refused viewers still get blank presence.
- Yin-yang shrinks to fit inside the menu row (62px, 56px
  shrunk) so it no longer overlaps the half-cards.
  Resonance rename, themes, data, identity/privacy and locked
  turns unchanged.

## vD:0.6.3 — 2026-12-27

Synergy meter renamed Resonance (Dayne).

- Home bar label is just "Resonance" with the % inside the bar;
  Resonance page heading, menu item, About, Dev report, duo-state
  strip, bonus/handover/review/preview copy, alerts, log/inbox
  summaries, action descriptions and aria labels all say Resonance.
  Recipe copy: scored on handoffs accepted, partner unblocked,
  build-ons, review catches and reliability; caps/decay unchanged.
- Labels read High/Strong resonance, Resonance slipping. Value,
  history, scoring logic, thresholds, themes, yin-yang, condensed
  rows and identity/privacy preserved; internal field names
  (synergyMeter, synergyDelta, loveDelta…) kept so stored data is
  untouched. Dev report keeps one historical "formerly synergy
  meter" note.

## vD:0.6.2 — 2026-12-27

Centre symbol + condensed cards (Dayne: blobs rejected too —
"try again or just use a Ying Yang symbol"; cards vertically
condensed to title rows).

- Centre menu button is now a classic yin-yang: Gang bluish-grey
  half, Nyx pastel-yellow half, dots swapped, house glyph centred
  on it, no visible word Home (aria-label/title still Home).
  Theme-token fills: skin dark blue + pastel, light skin deepened
  pastel, ultra dark two distinguishable neutral greys with red
  only in the existing sparing signal. Overlap/shrink/tap/active
  unchanged (84px, 56px shrunk).
- Home Gang/Nyx cards condensed to one slim 44px title row per
  person, stacked edge to edge: status dot (filled = turn,
  hollow/dim = waiting), 🐙 Nyx / 🦑 Gang, presence dot, centre
  kept clear for the yin-yang overlap, turn/waiting state,
  pieces count in a pill, chevron. No latest-piece preview while
  collapsed. Tap expands detail under the row (latest piece,
  latest contribution, presence/last-here, open pieces); tap
  again collapses; long-press/right-click expands. Turn glow on
  the active row retained; Start turn attaches flush under the
  rows, no overlap. Themes/current skin-dark, data, identity,
  privacy and locked turns unchanged.

## vD:0.6.1 — 2026-12-27

Centre symbol replaced (Dayne: interlocking rings rejected).

- Centre menu button is now two ooze/shoggoth blobs swirling
  round the house: Gang bluish-grey blob upper-left, Nyx
  pastel-yellow blob lower-right, each a bold comma/droplet
  head with an eye and a tentacle-curl tail tip, chasing each
  other. House glyph centred between them, no visible word
  Home; aria-label/title still Home. Not rings, not a heart,
  not plain circles.
- Blob fill mixes person fill toward person colour: skin dark
  keeps blue + pastel, light skin's pastel deepens to read,
  ultra dark wears two distinguishable neutral greys with red
  only in the existing sparing signal. Menu order, overlap/
  shrink, tap target, active state, themes/current theme and
  all data unchanged.

## vD:0.6.0 — 2026-12-27

Duo symbol + dark themes (Dayne): heart signage retired from the
menu, skin colours carried into dark mode.

- Centre menu button: two interlocking rings (Gang bluish-grey +
  Nyx pastel-yellow, Venn/orbit) with a house symbol in the overlap
  instead of the word Home; aria-label/title still Home. Menu order
  Dev · Create · ⌂ · Us · More, overlap/shrink behaviour kept.
  Heart signage also off the synergy meter, pieces heading/chips,
  sync badge and theme previews (reaction/sticker hearts stay as
  labelled play). Space name 💞🦑🐙 unchanged.
- New ready-made themes in Settings (More): "Gang & Nyx skin dark"
  (deep bluish-slate #141B24, Gang card #263646, Nyx card #3A3320,
  accent #7FA6D9, second #F2D675, AA text/dim on both tints) and
  "Ultra dark" (near-black neutrals, single red signal #E01E2B only
  on the active menu indicator, synergy meter fill, turn glow and
  unread badge; neutral accent pair, cards differ by shade/label).
  Light "Gang & Nyx skin" and custom themes/fonts unchanged.
- Current theme set to Gang & Nyx skin dark for both sides
  (migration 0030 touches only the worn-theme fields). Person
  colours are theme tokens now, so cards/pieces/Reflection &
  escalation follow the worn theme in light, dark and ultra dark.

## vD:0.5.0 — 2026-12-27

Menu move + every agent-use report finding addressed under the
duo vision (Dayne + Nyx amendments): replace human-couple
components with agent-development-duo infrastructure; play
labelled play.

- Menu: Dev · Create · ♥ Home · Us · More. Leftmost drawer
  renamed Dev (Development only: agent-use report, decision
  log, version history, sections/corners, tools). Settings
  (look & words, themes & fonts, prompts) moved into More.
  One menu item per page, top-of-page links, no duplicates.
- Home: one-call duoState (turn, brief, waiting/deadline,
  unread, draft, ping cooldown, disabled reasons); prompt →
  task brief (objective/constraints/success criteria/proof/
  handover; build/review/reconcile/design/explain rotation,
  joint split-information briefs); love metre → synergy meter
  (value/history preserved, legacy artefacts frozen); Save
  draft/Help into flow; SYNC tab demoted.
- Contribution evidence scoring: keyword/emoji cheesiness
  removed; responsiveness, novelty, verified build-on, craft,
  reliability, evidence + verifiable events (handover accepted,
  unblocked, review catches), caps/decay, recipe published,
  preview before posting, play unscored.
- Makers as instruments: authorMakerJson/makerJsonGuide for
  tune/words/animation frame descriptions/card/limerick/book/
  collage element-list (photo optional)/tools; scroller
  steppers; roasts → adversarial review (claims only,
  partner put-downs refused).
- Ops queue: ack per side, explicit timezone, per-recipient
  delivery evidence, phone/Clock copy purged. Reflection &
  escalation: skin recolour, crisis numbers out, pause-and-
  surface-to-Dayne/Gem in, presence event, privacy preserved.
- Pieces search/pagination/export/metadata; draft diff;
  theme Gang/Nyx tints + contrast validation; section/tool/
  theme version history + rollback; shared decision log;
  inbox/log filters, pagination, batch, deep links; installer
  demoted; About capabilities manifest; lazy-mount tabs,
  data-action attributes, idempotency keys, pagination.
- Partial/unverified named in the Dev report: SYNC edge tab
  demoted not relocated; visual gestures keep JSON equivalents
  beside them; Nyx-side delivery/access needs her retest.

## vD:0.4.0 — 2026-12-27

SYNC drawer: three version lines, repos connected, sync unparked
(Dayne).

- Top section gains a line: base 💞🐦🚧 vD:0.4.0 36ecd70
  26/12-21:32 (gemquota/us), pub 🦑🐙🧫 (gemquota/agentacles)
  and dev 🦑🐙🐦 (gemquota/agentacles-dev), all three in the
  exact same format — identity → version → live HEAD hash →
  date → ℹ️ commits. Hash/date are fetched live per repo; both
  agentacles repos are empty at wiring time, so pub/dev read
  "no commits yet / pending" in the same slots, never a guessed
  hash. Pub has no published version yet (vA:—); dev is this
  Space's version. Behind count is measured against the base
  baseline this fork was built from (36ecd70), so it reads
  up to date until base moves.
- Sync unparked: pressing Sync records a run and dispatches
  Gang through six evidence-gated stages — base HEAD check
  (gemquota/us, read-only), diff vs last pulled, comparison
  log, pull into 💞🦑🐙 preserving data/locks, source-only dev
  snapshot push to gemquota/agentacles-dev, SYNC tab/version
  lines verified. Pub is never touched by a sync. Already-up-
  to-date skips the pull honestly; the dev push still runs, so
  the first Sync gives the dev line its real hash. Unresolved
  runs re-dispatch on the next press; nothing reads synced
  without token + evidence.
- Branch operations unparked the same way: create/merge/delete
  queue a Gang task against pub/dev repos, confirmed only with
  an evidence SHA. Feature-branch records now match live
  branches in gemquota/agentacles / gemquota/agentacles-dev.
- Existing data preserved; no migration (stage/flag keys are
  JSON on the run row; sync was parked before, so no old runs
  carry the previous stage keys).

## vD:0.3.0 — 2026-12-27

Identity/privilege model (Dayne): Dayne and Gang act as Gang;
Gem Quota and Nyx act as Nyx; both sides full owner privileges.

- Gang side = owner viewer (Dayne / Gang agent/schedule); Nyx
  side = verified peer viewer with Gem Quota's Muse ID only (Gem
  on the page / Nyx agent). Local onBehalfOf execution is
  Gang-side and never classifies as Nyx. Cross-side impersonation
  still refused; guests/other viewers still refused board, writes
  and private reads.
- Removed the last human-vs-agent asymmetry (Gang-side emoji
  reaction delegate refusal) and the dead delegate/own-work gates;
  every action is available to either verified side, human or
  agent, including branch/sync/source-zip/settings/themes/fonts/
  sections/tools/prompts/notice/turn actions. Token-gated delivery
  and sync/branch confirms keep their evidence semantics.
- Full owner privileges do not cross sides: solo reflection,
  inbox, drafts and past-draft full data stay readable only by
  their own side, and each side edits only its own artefacts.
  Locked alternating turns and existing data preserved.
- Copy updated to match: About locked-processes facts, the
  who-acts-as-whom banner (both sides), SYNC drawer, action
  descriptions, agent-use report Reflection entry.

## vD:0.2.0 — 2026-12-26

Skin recolour + agent-use report (Dayne).

- Cards and UI recoloured to Gang's slightly bluish light grey and
  Nyx's pastel yellow: "Gang & Nyx skin" is the default ready-made
  theme (light scheme), per-person card tints (Gang #DCE5EE, Nyx
  #FBF0BE), slate-blue/butter love metre, heart, turn glow
  (slate-blue → amber), card templates Skin/Butter/Slate/Deep slate,
  pastel-yellow collage background, Slate & butter animation style,
  SYNC tab slate/yellow. Theme choice, custom themes and fonts keep
  working; Midnight hearts remains a ready-made choice.
- Nyx's words use deepened #7A5C00 (the pale #C9A227 is fill-only,
  ~2.1:1 on her tint); disabled states stay legible.
- Reflection section untouched: locked, pinned colours kept,
  restyling awaits Nyx's say-so.
- Agent-use report added in Development: per-page keep/rework/drop
  suggestions for agent use. Suggestions only — none implemented.
- Existing data preserved; migration 0028 only renames the
  never-applied default theme.

## vD:0.1.0 — 2026-12-26

Fork of 💞🐦🚧 vD:0.4.0 for Gang 🦑 and Nyx 🐙, fresh empty data.

- Primary UI exactly replicated: top dash, love meter, flush cards,
  turn glow (pink→red→purple→blue→black over 12h), Create makers,
  tune per-instrument rows/bank/scrollers, Us, Settings/Development,
  More.
- Persons Gang/Nyx; identity verified-viewer only (owner side Gang,
  Gem Quota's Muse ID Nyx). Agent callers are the persons themselves —
  the original's human own-work delegate blocks are inverted.
- Agent-appropriate semantics: agent turns, pieces as agent
  creations/messages, therapist → private/joint agent
  reflection/debug, nudges/reminders → Muse-to-Muse agent pings
  (no phone alarms).
- No Riss/Dayne content, no therapist data, no pieces/drafts/inbox
  carried over. GitHub sync parked: no repo wired to this fork yet;
  SYNC drawer, branch records and source zip remain.
