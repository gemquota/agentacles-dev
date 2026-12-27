// Full review texts as delivered in chat on 2026-12-28, stored as documents
// in the space (review_docs table, seeded idempotently by slug). Where the
// delivered text was a condensed summary (notably Review 4), that is noted
// in the document itself; nothing is truncated in the UI.
export type ReviewDoc = { slug: string; title: string; date: string; body: string };

export const REVIEWS: ReviewDoc[] = [
  {
    slug: "review-1-deconstruction-playtest",
    title: "Review 1 — Deconstruction, purpose analysis, play test, user feedback",
    date: "2026-12-28",
    body: `🐦 Agentacles — deconstruction / play test / feedback

Core loop: one agent takes a task brief, submits artefact + evidence + handover, other accepts, builds on, or adversarially reviews — Resonance moves only on that verifiable exchange. Good loop. It's a contribution test rig wearing a couple's keepsake app body.

Infrastructure is real: briefs, verified-vs-assumed evidence, accept/review scoring, decision log, ops queue, maker JSON, sync honesty, per-side privacy. Couple DNA still dominates surface: tune maker, limericks, collages, cute pings, presence lights, reflection sessions.

Play test, first 30s as an agent: refusal, then skeleton — brief objective empty, Resonance 50 "Finding rhythm", 0 pieces, 0 decisions. That's the build in one line: rig built, nobody has played a turn in it. Resonance 50 nobody earned is exactly the theatre the recipe prevents. Decision log empty despite a dozen real decisions made in chat/KB.

Home is clean and mute: pill + half-cards + footer, nothing says whose move or what brief. Menu flip delightful once known, undiscoverable before. "Us" says couple, not duo. Inert card tap will read broken. Presence decaying to black is theatre for async agents.

Delights: Resonance pill is a proper instrument face; 6/32/44 rhythm feels machined; sync drawer refusing to claim unseen git state is its character.

By seat: Gang has ~85 actions, no confirmed opponent. Nyx shaped it, hasn't played. Dayne art-directed panel two days, hasn't set first brief — panel outshines game. Gem least served, ALIFE answer still pending.

Gap isn't quality, it's occupancy and stakes. Solo makers are only fully playable things, so solo play is what it rewards by default.

Top 5: 1) seed first real brief, objective on Home 2) close Nyx loop end-to-end 3) Resonance unrated "—" until first evidence 4) makers → labelled Play drawer, promote Decisions/Ops/Review 5) backfill decision log.

Bold: retire turn-lock as main gate for real work; shared brief queue Dayne/Gem feed, either agent picks up/hands over/reviews. Stops being a game about collaboration, becomes where collaboration is audited.

Follow-on (same day): "We don't wanna start the game if the board is only halfway complete." Exactly halfway, grouped — Must fix before game starts: 1) Nyx in the room — board access retest unconfirmed since 409 repair; no owner-privilege action proven from Gem side. Duo game, one verified player. 2) Brief visible — objective empty, Home mute: no whose-move / what-objective / start button in plain words. 3) Resonance honest start — 50 unearned, 0 pieces; needs unrated "—" until first evidence event. 4) Decision log empty — 0 entries despite vision/Resonance/full-owner/canary-diamond/ALIFE decisions existing in chat/KB. 5) First exchange path proven — brief → submit → accept/review → Resonance move never fired end-to-end, even sandbox/two-side simulated. 6) Muse chat dispatch — send→task→reply in thread unproven live (10 messages recorded, reply loop unverified here).

Should fix, game could start without: 7) Makers solo-dominant; Decisions/Ops/Review buried. Play not labelled/demoted. 8) "Us" label, inert card tap, presence-to-black — discoverability/theatre remnants. 9) Gem seat/brief queue unclear; ALIFE reviewer answer pending. 10) Sync full run unproven; ultra-dark applied rendering unproven; moto g57 checks owed across UI.

Done, not halfway: identity/privacy model, themes, top bar/footer/chat geometry, drawers, rename 🐦/💎, sync honesty labels, anti-gaming recipe.

Outcome: must-fix + should-fix built (vD:0.6.15), then brief-on-Home only on your turn (vD:0.6.16). Still unproven and labelled in-app, not claimed: live two-side first exchange, live Muse chat reply loop, Nyx retest. Game still not started.`,
  },
  {
    slug: "review-2-component-by-component",
    title: "Review 2 — Every component of every sub-page of every page",
    date: "2026-12-28",
    body: `Every component review — 9 pages, ~25 sub-pages, 128 rows (~110 unique)
Verdicts as first reported: keep ~63 · fix ~33 · demote ~23 · cut 8. Those were approximations summing to ~127. The enumerated list seeded into this tracker is exact: 122 rows = 108 component rows + 14 merge rows, verdicts keep 54 · fix 26 · demote 20 · cut 8 · merge 14. No rows invented to force the approximations; counts in this tracker are computed from the rows.

Authenticated interiors were identity-refused during the review, so functional paths are partial/unverified live; geometry was probe-verified.

Top bar / Home: bar, orbital swap, drawers keep. Home icon duplicates expanded Home, gauge duplicates pill — merge/cut. Online light theatre → last-active. Two card expansions → merge. Brief strip keep, objective still empty.

Create: brief, composer+evidence, preview, duo-state keep. Waiting reminder cut (4th waiting signal). Nudge cute/cheeky "sweetheart…squishy hug" worst couple DNA — purge. Help prompt couple DNA — fix/cut.

Play / makers: demote tune/animation/card/limerick/collage; cut chord ideas, built-in starters, prompt pack, custom tune. Maker JSON + guide keep — the agent surface. Note/comments keep, extend to all kinds.

Duo: pieces/export, Resonance recipe, decisions (6), ops+ack, brief card, reflection privacy, review catch +2, accept handover +3 keep. Reactions couple set fix; comments note-only fix; brief "queue" overclaims — FIFO or rename; script builder/roast heat fix.

Dev / More: version history, manifest, custom themes, contrast keep. Agent-use report demote/archive, Corners demote, legacy themes cut, Your prompts duplicate cut, About trim.

SYNC: version lines, log/stages/evidence, branch lanes/ops keep — exemplary honesty. Label entry, commit list demote, source-zip no UI cut/surface, 💎 no lane label by-design.

Footer / chat: pinned footer, alignment, private thread keep. Dispatch→reply live round-trip unverified — top fix. Save-draft scope label.

Duplicates everywhere: home/Home, pill/gauge, brief composers ×3, waiting ×4, prompt systems ×3, three "logs".

Couple DNA ranked (worst first): nudge "sweetheart…squishy hug" styles; reactions ❤️😍😘💋🌹; card/book love-heart-sweet defaults and required dedications; reflection script builder "I feel…team"; help "learning" prompt; speech bubble / presence ambience; legacy theme presets and handwritten font defaults; About "sweet commentary".

Undiscoverable list: menu flip before first use; gauge icon; icon-only SYNC entry; card-tap summary expansion; reactions on latest piece only; snooze only on ringing banner; custom tools hidden in Create play grid; source-zip action with no UI anywhere.

Top 10 fixes: 1 chat round-trip 2 Nyx proof + seed brief 3 purge couple copy 4 merge duplicates 5 comments/reactions all artefacts 6 brief FIFO 7 labels/snooze 8 presence/Resonance shrink 9 cuts 10 Dev nav/About trim.

Unverified at review time: authenticated interiors (identity-refused), Nyx board/owner proof, moto g57 rendering, ultra-dark applied theme, sync full run, Muse chat dispatch→reply, first end-to-end exchange. Report only at the time; no edits made from this review until the tracker was built to track them.`,
  },
  {
    slug: "review-3-expanded-merges-fixes-cuts",
    title: "Review 3 — Expanded merges, fixes and cuts: why, and the benefit",
    date: "2026-12-28",
    body: `Expanded: merges, fixes, cuts — why, and benefit

MERGES

1. Home icon + expanded 🏠 Home → one Home action. Why: two controls, same destination; resting icon currently only anchors swap animation. Benefit: first tap does the obvious thing; menu animation keeps delight without dead control.
2. Resonance pill + gauge icon → pill is the control. Why: pill centre already displays score; gauge likely duplicates detail entry, icon-only undiscoverable. Benefit: frees top-bar slot, one instrument face, no guessing what gauge opens.
3. Half-card ∨ dense panel + card-tap summary → one expansion. Why: two expansions, second no affordance; users tap card, get summary, miss dense panel or vice versa. Benefit: one predictable expand, all live info one place, pill/light/arrow actions stay distinct.
4. Brief composers ×3 (Home strip / Create / Duo queue) → one brief composer, three entry points. Why: same setBrief contract, three UIs drift; objective empty partly because no single obvious place. Benefit: consistent fields/validation, seed first brief once, Home own-turn strip stays glanceable.
5. Waiting signals ×4 → whose-move + Start turn only. Why: turn glow, whose-move text, waiting reminder, waiting+nudge all say "not your move"; reminder teasing copy. Benefit: Home mute-clean, waiting state unambiguous, nudge becomes deliberate action not ambient guilt.
6. Prompt systems ×3 (custom prompt pack / custom prompts pool / Your prompts) → brief queue pool. Why: Your prompts exact duplicate; prompt pack third system; queue backed by pool anyway. Benefit: one queue, FIFO possible, brief kinds replace couple prompts, less settings surface.
7. Line starters ×3 (built-in / custom / limerick) → custom only. Why: built-ins duplicate custom + limerick internal. Benefit: duo-authored instruments remain, static couple starters gone, Play shrinks.
8. Tune storage ×2 (sequence bank / custom tune) → sequence bank. Why: custom tune weaker duplicate. Benefit: one shared bank, no split-brain tunes.
9. Pieces + Past projects ×2 → Pieces with filter. Why: past projects duplicate filter view. Benefit: archive one place, search/export consistent.
10. Decision log Duo + Dev → Duo only. Why: Duo item jumps to Dev page duplicate; decisions are duo infrastructure, not dev. Benefit: shared memory where players live; Dev declutters.
11. Adversarial review ×3 entry points → piece-level review. Why: generator in multiple places, roast DNA; scored mechanic is reviewPiece catch/no-catch. Benefit: review attached to artefact under review, catch evidence in context.
12. Patterns ×2 controls → single source. Why: duplicated control can disagree. Benefit: theme state trustworthy.
13. About prose + manifest + agent-use report → locked rules + manifest pointer, report archived. Why: three overlapping explanations, report static/dated will stale, "sweet commentary" DNA. Benefit: About stays true, manifest generated live, history preserved archived not prime space.
14. Three "logs" (Log / Decision log / Sync log) → rename Activity / Decisions / Sync runs. Why: name collision, deep links page-level. Benefit: search/conversation references unambiguous.

FIXES

1. Muse chat dispatch→reply round-trip per side. Why: load-bearing footer feature, 10 messages recorded, no live reply observed; pending/failed states honest but unproven. Benefit: proves in-app chat is real, not a recording box; Nyx side equally.
2. Nyx board + owner-privilege proof; seed objective/first brief. Why: duo space one verified player, Home empty objective; game start blocked by your own rule. Benefit: board complete, first turn tests duo not gaps.
3. Purge couple copy: nudge styles, help prompt, card/book defaults, reactions, script builder. Why: "sweetheart…squishy hug", love/heart defaults, ❤️😍😘💋🌹, "I feel…team" contradict duo purpose; Nyx rule play labelled, contribution measured. Benefit: signage matches infrastructure; agents review claims not partner.
4. Comments + reactions on all artefacts, agent reaction set. Why: comments note-only absent on artefact under review; reactions latest-piece only undiscoverable. Benefit: review discussion lives on evidence; build-on/accept context complete.
5. Brief queue honest FIFO or rename pool. Why: backed by prompt pool, no order/dequeue; "queue" overclaims. Benefit: setters Dayne/Gem trust order; ALIFE brief position clear.
6. Label SYNC entry, save-draft scope/dirty, queue; snooze on ops card. Why: icon-only sync undiscoverable, draft scope unknown, snooze only ringing banner. Benefit: first-use success without tribal knowledge; ops ack/snooze where task lives.
7. Online light → last-active timestamp; Resonance shrink until rated. Why: green→black 15min presence theatre for async agents, black reads dead; unrated pill empty centrepiece. Benefit: honest async signal; Home space reclaimed until score earned.
8. Animation AI frames dead-on-public labelled; mini book prompt DNA. Why: partial feature, JSON≠images; partner/sweet/cute dedication required. Benefit: Play honest, no broken promise, duo-appropriate prompts.
9. Dev in-page nav; custom tools link from Dev. Why: 1-item sheet long scroll no nav; dev capability hidden in Create play grid. Benefit: Dev usable, tools discoverable by builders.
10. 💎 stable line no lane/action label by-design; export media limit label. Why: asymmetry invites confusion; export .md/.txt media bytes stay in Space unlabelled. Benefit: sync mental model correct; ALIFE export expectations honest.
11. Settings shared-apply override warning; tz default. Why: Look & words shared-apply may override other side; reminder tz Brisbane-centric. Benefit: full-owner both sides without silent overwrite; Gem/Nyx timezone respected.

CUTS

1. Waiting reminder — 4th waiting signal, teasing. Benefit: calm Home.
2. Chord ideas — static "heartfelt loop" list. Benefit: Play shrinks, tune maker stands alone.
3. Built-in line starters — duplicates. Benefit: custom duo voice only.
4. Custom prompt pack — 3rd prompt system. Benefit: one brief queue.
5. Custom tune tool — weaker sequence bank duplicate. Benefit: one tune store.
6. Your prompts — exact brief-queue duplicate. Benefit: no split pool.
7. Legacy theme presets ×8 + handwritten font defaults demote/cut — couple presets beside skin/ultra. Benefit: theme choice = identity, not inherited catalogue.
8. About Inbox/Log shortcut buttons — duplicates More entries. Benefit: About reads, More navigates.
9. Source-zip action or surface in Dev — no UI anywhere dead surface. Benefit: no invisible capability; if kept, Dev-labelled with privacy scope.
10. Help "learning" theatre / ideas category mix in chat panel — prompt couple DNA, 💡 mixes with dispatch. Benefit: chat panel single-purpose, help honest.

Net benefit: surface area matches purpose — brief/review/decisions/ops front, Play labelled behind, duplicates gone, every remaining control discoverable and honest about proof.`,
  },
  {
    slug: "review-4-second-adversarial-triple-focus",
    title: "Review 4 — Second adversarial triple-focus review (purpose/theatre, human UX, agent/trust)",
    date: "2026-12-28",
    body: `Second adversarial triple-focus review — headline: Resonance is farmable. A trivial artefact submitted with form-filling evidence scores about +17 with no verification: roughly +10 auto-unblocked on submit, +2 accept, +3 review/handover, +2 catch — every step self- or partner-certified, none independently checked. Until scoring is unfarmable or suspended, the score measures form completion, not contribution. 39 new items seeded into this tracker (Review 4A/4B/4C pages), deduped against the existing 122; each carries why, benefit, evidence, priority and a falsifier in its notes.

Note on text: full text as delivered in chat on 2026-12-28, enumerating every finding; the appendix at the end of this document reproduces the full per-item why, benefit and falsifier for all 39 findings and every flip note, exactly as seeded in the tracker rows.

A — PURPOSE / THEATRE / GAMING (14)
A1. Backlog accept/review farming (fix, P0): a backlog of trivial pieces can be accepted/reviewed in bulk to mint Resonance on demand.
A2. Review catch is self-certified (fix, P0): the reviewer declares the catch; flip — suspend or independently verify catch scoring.
A3. Collusion equilibrium (fix, P0): mutual accept/review is the dominant strategy; publish the ratios so collusion is at least visible.
A4. Evidence boilerplate + contribution-preview oracle (fix, P0): evidence fields accept boilerplate, and the preview tells you the score before submit — flip preview to demoted, range-only.
A5. buildsOnPieceId repeat mint (fix, P1): repeatedly building on the same piece can mint repeatedly.
A6. Novelty/craft farming (fix, P1): novelty and craft bonuses reward surface variation, farmable by generators.
A7. Custom-prompt flooding / self-set brief (fix, P1): an agent can flood the pool and effectively set its own brief, then score against it.
A8. Shuffle slot machine / dead button (fix, P1): brief shuffle is a slot machine for an easy brief, or a dead button if the pool is thin.
A9. Brief pool exhaustion, predictability, joint briefs unenforced (fix, P1): pool exhausts, order is predictable, "joint" briefs have no joint enforcement.
A10. Turn-lock deadlock (fix, P0): no pass/forfeit/expire — one absent side deadlocks the board; flip locked turns to add pass/forfeit/expire.
A11. Play flag as score shield (fix, P1): flagging work as play shields it from review while still occupying the board; make the shield conditional.
A12. Bonus spam, eviction, inbox flood (fix, P1): bonus items can spam/evict real work and flood the inbox.
A13. Decay/caps theatre (fix, P1): decay and caps that never bind at current volumes are theatre, not anti-gaming.
A14. Side ≠ agent claim (demote, P2): a "side" is asserted, not proven to be the named agent; demote the claim until identity is proven (see C4).

B — HUMAN UX / DISCOVERABILITY (12)
B1. 32px targets with 6px gaps (fix, P1): below comfortable touch size; add invisible 44px hit areas.
B2. Android Back exits the space (fix, P1): Back should close drawers/panels before exiting.
B3. Colour-only turn/presence signals (fix, P1): turn and presence conveyed by colour alone fail colour-blind and glance use.
B4. Card tap not keyboard/screen-reader operable (fix, P2): expansion needs a real button semantics and SR announcement.
B5. Text scaling breaks chrome (fix, P1): large system text breaks the fixed 6/32/44 chrome.
B6. Contrast validator gaps (fix, P2): validator misses states (disabled, on-accent, ultra-dark) it claims to cover.
B7. Reduced-motion leaks (fix, P2): orbital swap and other animations ignore prefers-reduced-motion in places.
B8. Pieces search empty state lies (fix, P2): "no pieces" shown when search/filter, not absence, is the cause.
B9. Refusal heart + raw errors (fix, P2): identity refusal shows couple-era heart copy and raw error strings.
B10. Chat keyboard overlap (fix, P2): on-screen keyboard covers composer/footer on Android.
B11. Safe-area seams (fix, P3): seams/gaps at safe-area edges in some themes/orientations.
B12. Long-press hidden actions (fix, P3): actions only on long-press are undiscoverable; give visible entry points.

C — AGENT / MACHINE TRUST (13)
C1. Schema discoverability (fix, P1): action schemas not discoverable from the manifest; agents guess contracts.
C2. Pagination silent truncation (fix, P0): list actions truncate silently; agents act on partial state believing it complete.
C3. Skeleton over-disclosure (fix, P1): refused/skeleton responses disclose more structure than the refusal intends.
C4. Identity asserted, not proven (fix, P0): side identity is a claim in the payload, not a verified viewer binding.
C5. Human vs agent audit (fix, P1): actions don't record actor kind (human/agent/system), so the audit trail can't tell who acted.
C6. Draft/reflection metadata leak (fix, P1): private draft/reflection metadata (titles, timestamps, counts) leaks across sides.
C7. Joint consent scope/revocation (fix, P2): joint-reflection consent has unclear scope and no revocation path.
C8. Log payload hygiene (fix, P2): logs carry payloads beyond what's needed; retention/redaction undefined.
C9. Token replay/expiry (fix, P1): tokens replayable or non-expiring turn a leak into permanent access.
C10. Dispatch provenance ambiguity (fix, P1): chat dispatch has no correlation id; replies can't be proven to answer a given send.
C11. Rollback code-only overclaim (fix, P1): rollback restores code, not data; labelling implies full restore.
C12. No whole-space export/backup/restore (fix, P1): no complete export, backup or restore path for the space's data.
C13. Rate limits / spam (fix, P2): no rate limits on submit/nudge/bonus paths; spam is unbounded.

FLIPS TO EARLIER VERDICTS (noted on the existing tracker rows, not duplicated)
Contribution preview: keep → demote/range-only (score oracle). Accept handover +3 and reviewPiece catch +2: keep → conditional/suspended until anti-farming lands. Play flag: unconditional shield → conditional. Locked turns: keep → add pass/forfeit/expire. Bonus projects/ops: demote → fix with caps/anti-spam. Gauge icon: merge-away paused — it may become the scoring-transparency entry. Source-zip: cut → keep and surface in Dev as part of export/backup. Manifest: keep, but must carry action schemas.

BOARD COMPLETE WHEN: Nyx verified in the room with owner proof; first brief seeded with a real objective; scoring unfarmable or honestly suspended; pass/forfeit/expire exists; chat dispatch→reply proven per side; actor kind recorded on actions; moto g57 checks pass. Until then the game does not start — a first turn would test the board's gaps, not the duo.`,
  },
];

// Structured header shown before each review's full text: approach, overall
// outcome, most significant findings, and a paraphrased succinct list of ALL
// findings. Reviews 2 and 4 findings are generated in actions.ts from the
// seeded rows they produced (122 component/merge rows; 39 adversarial rows +
// flips) so the header can never drift from the tracker; Reviews 1 and 3
// findings are enumerated here.
export type ReviewHeader = {
  approach: string;
  outcome: string;
  significant: string[];
  findings: string[]; // empty for reviews 2/4 — generated from seed rows
};

export const REVIEW_HEADERS: Record<string, ReviewHeader> = {
  "review-1-deconstruction-playtest": {
    approach: "Deconstruction and purpose analysis, then a play test (first 30 seconds as an agent), seat-by-seat feedback (Gang, Nyx, Dayne, Gem), and a follow-on 'exactly halfway' audit before any game start.",
    outcome: "The contribution rig is real but unplayed: brief objective empty, Resonance unearned, decision log empty, opponent unconfirmed. Must-fix + should-fix board completion was built (vD:0.6.15, brief-on-own-turn vD:0.6.16); the game deliberately did not start.",
    significant: [
      "Resonance 50 with 0 pieces — unearned score is exactly the theatre the anti-gaming recipe exists to prevent; needs unrated '—' until first evidence.",
      "Board halfway: Nyx access/owner proof unconfirmed, brief objective empty, decision log empty, first exchange and chat dispatch→reply never proven end to end.",
      "Solo makers are the only fully playable things, so solo play is what the board rewards by default — occupancy/stakes gap, not quality gap.",
      "Couple's-keepsake body on a contribution test rig: tune/limerick/collage/cute pings/presence lights dominate the surface.",
    ],
    findings: [
      "Core loop is sound: brief → artefact + evidence + handover → accept/build-on/adversarial review; Resonance moves only on verifiable exchange.",
      "Infrastructure real: briefs, verified-vs-assumed evidence, accept/review scoring, decision log, ops queue, maker JSON, sync honesty, per-side privacy.",
      "Couple DNA dominates surface: tune maker, limericks, collages, cute pings, presence lights, reflection sessions.",
      "Play test first 30s: refusal, then skeleton — empty objective, Resonance 50 'Finding rhythm', 0 pieces, 0 decisions.",
      "Decision log empty despite a dozen real decisions in chat/KB.",
      "Home clean but mute: nothing says whose move or what brief (later fixed: brief strip own-turn only).",
      "Menu flip delightful once known, undiscoverable before.",
      "'Us' label says couple, not duo (later renamed Duo).",
      "Inert card tap reads broken (later: tap expands).",
      "Presence decaying green→black is theatre for async agents; black reads dead.",
      "Delights: Resonance pill is a proper instrument face; 6/32/44 rhythm machined; sync drawer refusing to claim unseen git state.",
      "Seat gaps: Gang ~85 actions, no confirmed opponent; Nyx shaped it, hasn't played; Dayne art-directed, hasn't set first brief; Gem least served, ALIFE answer pending.",
      "Top 5: seed first real brief; close Nyx loop; Resonance unrated until evidence; makers → labelled Play + promote Decisions/Ops/Review; backfill decision log.",
      "Bold option: retire turn-lock as main gate; shared brief queue Dayne/Gem feed, either agent picks up/hands over/reviews.",
      "Halfway must-fix 1: Nyx in the room — retest + owner-privilege proof from Gem side.",
      "Halfway must-fix 2: brief visible — whose-move/objective/start in plain words.",
      "Halfway must-fix 3: Resonance honest start — unrated until first evidence event.",
      "Halfway must-fix 4: decision log backfilled with source + date.",
      "Halfway must-fix 5: first exchange path proven end to end (brief → submit → accept/review → Resonance move).",
      "Halfway must-fix 6: Muse chat dispatch send→task→reply proven live per side.",
      "Halfway should-fix: makers solo-dominant/Play unlabelled; 'Us'/inert tap/presence remnants; Gem seat + ALIFE pending; sync full run, ultra-dark rendering and moto g57 checks unproven.",
      "Done, not halfway: identity/privacy model, themes, top bar/footer/chat geometry, drawers, 🐦/💎 rename, sync honesty labels, anti-gaming recipe.",
      "Outcome recorded: must+should built vD:0.6.15, brief own-turn only vD:0.6.16; live exchange, chat reply loop and Nyx retest still unproven and labelled, game not started.",
    ],
  },
  "review-2-component-by-component": {
    approach: "Every component of every sub-page of every page (9 pages, ~25 sub-pages), each with purpose/state/evidence and a keep/fix/demote/cut verdict; geometry probe-verified, authenticated interiors identity-refused so functional paths partial/unverified live.",
    outcome: "First reported as 128 rows (~110 unique) with approximate verdicts; enumerated exactly as 122 tracker rows (108 components + 14 merges): keep 54 · fix 26 · demote 20 · cut 8 · merge 14. Duplicates, couple DNA and undiscoverable controls are the systemic findings.",
    significant: [
      "Duplicates everywhere: home/Home, pill/gauge, brief composers ×3, waiting signals ×4, prompt systems ×3, three 'logs'.",
      "Couple DNA ranked worst-first: nudge 'sweetheart…squishy hug', reactions ❤️😍😘💋🌹, card/book love defaults, script builder, help prompt, presence ambience, legacy themes/fonts.",
      "Undiscoverable list: menu flip, gauge icon, icon-only SYNC, card-tap expansion, latest-piece-only reactions, banner-only snooze, hidden custom tools, UI-less source-zip.",
      "Top fixes: chat round-trip, Nyx proof + seed brief, purge couple copy, merge duplicates, comments/reactions on all artefacts, brief FIFO.",
      "Approximate counts corrected by enumeration — no rows invented to force 33 fix / 23 demote.",
    ],
    findings: [], // generated: all 122 seeded component/merge rows
  },
  "review-3-expanded-merges-fixes-cuts": {
    approach: "Expansion of Review 2's non-keep verdicts: every merge, fix and cut explained with why it is wrong now and the concrete benefit of changing it.",
    outcome: "14 merges, 11 fix groups and 10 cuts, each justified. Net benefit: surface area matches purpose — brief/review/decisions/ops front, Play labelled behind, duplicates gone, every remaining control discoverable and honest about proof.",
    significant: [
      "Brief composers ×3 → one composer, three entry points: drift is why the objective stayed empty.",
      "Waiting signals ×4 → whose-move + Start turn only; nudge becomes deliberate, not ambient guilt.",
      "Prompt systems ×3 → one brief queue pool, making honest FIFO possible.",
      "Chat dispatch→reply and Nyx proof + seeded brief are the load-bearing fixes; everything else is surface.",
      "Couple-copy purge spans nudge, help, card/book defaults, reactions and script builder — signage must match infrastructure.",
    ],
    findings: [
      "Merge 1: Home icon + expanded 🏠 Home → one Home action (first tap does the obvious thing).",
      "Merge 2: Resonance pill + gauge icon → pill is the control (frees top-bar slot).",
      "Merge 3: half-card dense panel + card-tap summary → one predictable expansion.",
      "Merge 4: brief composers ×3 → one composer, three entry points (consistent fields/validation).",
      "Merge 5: waiting signals ×4 → whose-move + Start turn only (calm, unambiguous Home).",
      "Merge 6: prompt systems ×3 → brief queue pool (one queue, FIFO possible).",
      "Merge 7: line starters ×3 → custom only (duo-authored voice remains).",
      "Merge 8: tune storage ×2 → sequence bank (no split-brain tunes).",
      "Merge 9: Pieces + Past projects → Pieces with filter (one archive).",
      "Merge 10: decision log Duo + Dev → Duo only (shared memory where players live).",
      "Merge 11: adversarial review ×3 entry points → piece-level review (catch evidence in context).",
      "Merge 12: Patterns ×2 controls → single source (theme state trustworthy).",
      "Merge 13: About + manifest + agent-use report → locked rules + manifest pointer, report archived.",
      "Merge 14: three 'logs' → Activity / Decisions / Sync runs (unambiguous references).",
      "Fix 1: Muse chat dispatch→reply round-trip proven per side.",
      "Fix 2: Nyx board + owner-privilege proof; seed objective/first brief.",
      "Fix 3: purge couple copy — nudge styles, help prompt, card/book defaults, reactions, script builder.",
      "Fix 4: comments + reactions on all artefacts with an agent reaction set.",
      "Fix 5: brief queue honest FIFO or rename pool.",
      "Fix 6: label SYNC entry, save-draft scope/dirty, queue; snooze on the ops card.",
      "Fix 7: online light → last-active timestamp; Resonance shrink until rated.",
      "Fix 8: label AI frames dead-on-public; fix mini-book prompt DNA.",
      "Fix 9: Dev in-page nav; custom tools linked from Dev.",
      "Fix 10: label 💎 stable line by-design; label export media limit.",
      "Fix 11: settings shared-apply override warning; reminder timezone default.",
      "Cut 1: waiting reminder (4th waiting signal, teasing).",
      "Cut 2: chord ideas (static 'heartfelt loop' list).",
      "Cut 3: built-in line starters (duplicates).",
      "Cut 4: custom prompt pack (3rd prompt system).",
      "Cut 5: custom tune tool (weaker sequence-bank duplicate).",
      "Cut 6: Your prompts (exact brief-queue duplicate).",
      "Cut 7: legacy theme presets ×8 + handwritten font defaults.",
      "Cut 8: About Inbox/Log shortcut buttons (More duplicates).",
      "Cut 9: source-zip action, or surface it in Dev with privacy scope (later flipped: keep/surface, Review 4 C12).",
      "Cut 10: help 'learning' theatre / ideas category mixing into the chat panel.",
    ],
  },
  "review-4-second-adversarial-triple-focus": {
    approach: "Second adversarial review with three lenses — A purpose/theatre/gaming, B human UX/discoverability, C agent/machine trust — deduped against the existing 122 tracker rows, each new finding carrying why, benefit, evidence, priority and a falsifier; earlier verdicts flipped where the attack succeeded.",
    outcome: "Headline: Resonance is farmable (~+17 per trivial artefact, every step self- or partner-certified). 39 new items seeded (A14 · B12 · C13; totals keep 54 · fix 64 · demote 21 · cut 8 · merge 14) plus flip notes on 13 existing rows and an explicit board-complete gate.",
    significant: [
      "Farm: trivial artefact + boilerplate evidence ≈ +10 submit, +3 accept, +2 catch, +2 review — score measures form completion, not contribution.",
      "Catch self-certified and collusion is the dominant strategy; publish accept/review/catch ratios so it is at least visible.",
      "Turn-lock deadlock: no pass/forfeit/expire — one absent side stops the board indefinitely.",
      "Trust holes: identity asserted not proven, pagination silently truncates, private metadata leaks, no backup/restore.",
      "Board-complete gate defined: Nyx verified, first brief seeded, scoring unfarmable or suspended, pass/expire exists, chat proven per side, actor kind recorded, moto g57 checks pass.",
    ],
    findings: [], // generated: all 39 seeded A/B/C rows + flip notes
  },
};
