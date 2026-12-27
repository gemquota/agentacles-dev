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
