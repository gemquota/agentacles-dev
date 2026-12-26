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
