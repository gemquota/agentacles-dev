# Data Plan

No external data sources. Content is the Agentacles review corpus delivered
in chat on 2026-12-28 and handed to this tracker by the parent agent:

- Reviews 1–3 (deconstruction/playtest; component-by-component; expanded
  merges/fixes/cuts) seeded as 122 tracker rows (108 components + 14 merges).
- Review 4 (second adversarial triple-focus: A purpose/theatre 14, B UX 12,
  C agent/trust 13) seeded as 39 further rows, deduped against the 122,
  each with why/benefit/evidence/priority and a falsifier in notes; verdict
  flips appended as notes on the existing rows they reverse.
- Full text of all 4 reviews stored as documents in the `review_docs`
  table (seeded idempotently by slug from `server/src/reviews.ts`), shown
  untruncated in the Reviews tab. Review 4's delivered text was condensed;
  its document notes that and enumerates every finding.

Seeding is idempotent: items by code/title with a one-shot seed-version
marker (deleting a seed row does not resurrect it), review docs by slug.
User status/priority/notes are preserved across reconciles.

Plan tab (added 2026-12-28): all 161 items assigned exactly once to 8
roughly even one-pass updates (U1 scoring integrity 20 · U2 identity/trust
20 · U3 brief/turn loop 20 · U4 Home/accessibility 20 · U5 Play purge 21 ·
U6 Duo discussion/ops 19 · U7 Dev/settings 20 · U8 sync/chat/export 21),
defined in `server/src/plan.ts`, seeded idempotently into
`plan_assignments` with per-item atomic steps and ADS (Acceptance
Definitions) generated from verdict/why/benefit/evidence/falsifier.
Unassigned/new items surface in a U0 triage bucket so counts always sum.

Review headers (added 2026-12-28): each review carries approach, overall
outcome, most significant findings and a paraphrased all-findings list
before its full text (`REVIEW_HEADERS` in `server/src/reviews.ts`;
Reviews 2/4 findings generated from the seed rows they produced so they
cannot drift from the tracker). Search and .md export include headers.

Analyze tab (added 2026-12-28): node map (items clustered by update/page/
verdict/status, fill=verdict, ring=status), Recharts graphs (verdict/status
donuts, priority/evidence/page bars, plan stacked progress, review findings,
cumulative history + outcome lines) — every number computed live from rows
with named denominators. Historical tracking: `status_history` logs every
status change (single, bulk, add, delete) with timestamp from this edit on;
first read seeds a labelled initial snapshot (one row per item at its
then-current status, source `initial-snapshot`) — no past transitions are
invented. Plan outcomes: `outcome_records` (scope item/update, outcome
success/failure/blocked/stalled/in-progress, follow-up benefit + issue +
note, editable/deletable), recorded by the user in Analyze; success rates
define formulas in-app (resolved = success/(success+failure), pursuit =
success/all records, completion = (done+verified)/total, etc.).

Description cleanup (2026-12-28): the 74 rows whose benefit fell back to one
of 5 identical verdict templates now carry item-specific benefits (all 161
why and benefit texts unique; benefit is a required seed field, no fallback).
Plan steps/ADS generation rewritten concise and item-specific: every line
names the item's code/component/why/benefit, 161 unique step sets and ADS,
zero identical lines shared between items. Decorative UI emoji/glyphs
removed (review/plan medallions are now R1–R4 / U1–U8 text, chips and
headings plain); functional single icons remain (?, search, export, close,
disclosure, verdict/status colour dots). Emoji inside reviewed subject
matter (canary/stable lane names, the couple reaction set) and the quoted
full review texts are preserved as data. SEED_VERSION 3 + PLAN_VERSION 2
reconcile live rows/assignments; status, priority and user notes untouched.

UI polish patch (2026-12-28, user-supplied art-ui-polish patch, applied
exactly; reverse-check clean except bulk bar also shows in select mode
before first tick): viewport zoom re-enabled; header = summary strip +
segmented tabs + context toolbar (filters+Select on Items only, shared
status filter with Plan); count card pill rows; item rows dot+pill status,
checkboxes gated by Select; node map 860x720, labels below clusters,
verdict colours via theme vars, Fill/Ring legend panel; dark accent blue,
tab-active tokens, 44px min touch height.

Review 5 canary reconciliation (2026-12-30, canary vD:0.9.34): 18 new rows
(D1–D18, page "Review 5 · Canary") from evidence handed over by the parent
agent — studio 9 reframed/landed + real-action fake-trigger test, disc
canned/bar primary, load freeze fixed, RRE decide accepted, Haitena
spin-off, and new defects (invisible bonus artefacts, mnemonic validation,
preview raw-JSON verify-owed, loveDelta/loveScore, label/score mismatch,
partner review untested pieces=0, Nyx turn overdue since 2026-12-26,
brief-pool sweep incomplete, zero-409 retest + verbatim gates owed, moto
checks owed). Existing rows get dated evidence notes (REVIEW5_NOTES);
status moves proposed → done only on named landed evidence and only while
still proposed (Mini book, Maker JSON, JSON guide, D8–D11, D18; none
verified, moto proof owed), logged to status_history source "review-5".
Totals 161 → 179 (keep 58 · fix 78 · demote 21 · cut 8 · merge 14), all
assigned U1–U8 (21/23/22/23/24/23/21/22, PLAN_VERSION 3). Review 5
full-text document + header seeded by slug with generated findings/appendix
from the D rows. U1–U8 outcome records seeded once by scope+ref+label
(U4/U5/U7 in-progress, U1/U2/U6 blocked, U3/U8 stalled; none success),
never overwritten on reseed. SEED_VERSION 4.

Review 6 fresh review (2026-12-30 ~17:47 AEST, canary vD:0.9.36): Haitena
import/tween judged "didn't work, forget that" by Dayne — not pursued, D16
parked/abandoned, never recommended as animation surface. Fresh live
evidence handed over by parent agent: Nyx zero-409 retest PASS both
viewports (0.9.35 stamp + 1 residual 409 fixed 0.9.36); RRE run #1
completed 2026-12-29 (8/8 ops Gang 4 + Nyx 4, decide+lock+finish done,
rule status-stratified+flags/Ageneco, resonanceDelta 0, evaluator
unset/unset, validationOutcome unresolved); duo state turn Nyx since
2026-12-26 overdue ~3.3d, pieces 0, bonusProjects 11 invisible to Dayne,
decisions 6, Resonance Unrated 50/penalty 0/evidenceCount 0, inbox
unread 4, draft present; live brief STILL original "A memory of us…"
(brief-pool sweep failed); disc canned/bar primary, demo bar archived by
Dayne ("maintenance fortress C"), preset variants pruned, matrices had
lived in demo bar; moto load after freeze fix still owed. 10 new rows
E1–E10 (brief-sweep gate, demo-archive knowledge location, inbox backlog,
RRE completed, evaluator unset, zero-409 pass, Unrated baseline, occupancy
zero, fortress archive, stale draft). Moves proposed-only: D14→done,
D16→parked, E4/E6/E9 done; none verified; logged source "review-6".
REVIEW6_NOTES appended once to 32 existing rows; key D-row why texts
refreshed to Review 6 state. Totals 179 → 189 (keep 61 · fix 85 · demote
21 · cut 8 · merge 14; done 12 · parked 1 · proposed 176), all assigned
U1–U8 (23/24/25/23/24/25/23/22, PLAN_VERSION 4, summaries re-scoped to
Review 6 state). Review 6 full-text + header seeded by slug, generated
findings/appendix from E rows + moves; Input shows newest first, latest
open. Review 6 U1–U8 outcome records seeded once (U2/U4/U5/U7
in-progress, U1/U6 blocked, U3/U8 stalled; none success), Review 5 records
retained. Data tab: live counts/graphs/history (snapshot 161 + 13
transitions) plus top-open-fix list. SEED_VERSION 5. Idempotent reseed
verified 0/0/0/0/0 in sandbox.

Archived status (2027-01-02): status enum gains `archived` (schema + action
validation + all UI status lists; DB column is unconstrained TEXT, no
migration, no auto-archive in code). Archived = completed work put away:
hidden from the default active Items/Plan lists, inspectable by ticking
`archived` in the status filter, counted separately in summary strip,
count card, Data status breakdown/KPIs and plan overview; completion rates
count done+verified+archived so archiving never drops completion; totals
still reconcile to all rows (189). Transitions to/from archived log to
`status_history` via the existing updateItem/bulkStatus logging. Parent
bulk-archives the 183 done items after build, retaining 5 proposed
(blocked on live evidence) + 1 parked visible; notes/statuses preserved.

Tournament tab (2027-01-02): fifth tab "Tourney" (client/src/TournamentTab.tsx,
static source-labelled content, no schema/item changes — all rows/statuses
preserved). Source: workspace/agentacles-review-2027-01-02/tournament-final.md
+ report space agentacles-review-tournament-report (43/50 contribution slots,
11 votes). Participants Gang/ChatGPT/Gemini/Grok/Gemini Agent; votes RRE
sound-with-fixes 5/5, promote NO 3 / insufficient 2 / promote 0, ART accept 3 /
insufficient 2 / verified 0, keep double-double 5/5; quiz Grok 8/8, Gemini
Agent 8/8, Gemini 7.5/8, ChatGPT 7.5/8 revised (18-live); kept synthesis P0
finish-gate/first duo cycle/moto; tiebreaks Gemini CONFIRM A, Gemini Agent
keep B graft A. External outputs labelled summary (summary-ingested, not
verbatim); Gang verbatim in named files. By-agent/by-section expandable cards
in ART theme; search filters cards; export .md.
