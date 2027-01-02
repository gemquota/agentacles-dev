// Plan tab data: every tracker item assigned exactly once to one of 8
// roughly even updates (189 total after Review 6), each update sized as one
// large inference pass / one builder edit that can consistently be one-passed
// because it touches one coherent subsystem. Order is dependency/risk order:
// scoring integrity first (the farm), then identity/trust (who acted), then
// the brief/turn loop (game can start), then surfaces, ending with
// sync/chat/export and the final verification gate.
//
// Assignments are by exact component name (unique in the seed). Steps and ADS
// (Acceptance Definitions) are generated deterministically per item from its
// verdict, why, benefit, evidence type and falsifier, then seeded into the
// plan_assignments table idempotently (see ensurePlan in actions.ts).
// User-added items with no assignment land in the U0 triage bucket so the
// plan always lists every tracker item and counts always sum to the total.

export const PLAN_VERSION = 4;

export type PlanUpdate = {
  id: string;
  order: number;
  title: string;
  summary: string;
  goal: string;
  scopeIn: string;
  scopeOut: string;
  dependencies: string[];
  risk: string;
  passSize: string;
  groups: { category: string; items: string[] }[];
};

export const UPDATES: PlanUpdate[] = [
  {
    id: "U1", order: 1,
    title: "Scoring integrity — stop the farm",
    summary: "Review 6 state: Resonance Unrated 50/penalty 0/evidenceCount 0, RRE resonanceDelta 0 with evaluator unset. Make Resonance unfarmable or honestly suspended: anti-farm rules, a named evaluator, no unearned baseline number, and score surfaces that show ratios instead of theatre.",
    goal: "A trivial artefact with form-filling evidence mints ~0, not ~+17; every remaining mint is independently checkable and visible in published ratios.",
    scopeIn: "Scoring rules, evidence/preview, accept/review mechanics, Resonance pill/gauge/detail/history surfaces, spam bounds on scoring paths.",
    scopeOut: "Brief assignment (U3), identity binding (U2 — interim: scoring stays suspended/conditional until U2 lands if identity cannot be trusted), piece discussion UI (U6).",
    dependencies: ["None — first by design. U3 game start and U6 review discussion depend on this."],
    risk: "Highest. P0-dense and behaviour-changing; a half-landed anti-farm is worse than suspended scoring. Mitigation: ship suspension/conditional flags first in the same pass, then rules, then re-enable only behind the falsifiers.",
    passSize: "Large single pass · 23 items · one subsystem (scoring) · heaviest pass, still one-passable because every item reads/writes the same mint paths.",
    groups: [
      { category: "Anti-farm scoring rules", items: [
        "A1 Backlog accept/review farming",
        "A2 Review catch self-certified — flip/suspend catch scoring",
        "A3 Collusion equilibrium — publish accept/review ratios",
        "A5 buildsOnPieceId repeat mint",
        "A6 Novelty/craft farming",
        "A13 Decay/caps theatre",
        "C13 Rate limits / spam bounds",
      ] },
      { category: "Evidence & preview integrity", items: [
        "A4 Evidence boilerplate + contribution-preview oracle",
        "Composer + evidence + play flag",
        "Metadata / evidence",
        "Contribution preview",
        "A11 Play flag as score shield — conditional only",
      ] },
      { category: "Scored mechanics (conditional)", items: [
        "Resonance recipe",
        "reviewPiece (catch +2)",
        "Accept handover (+3)",
      ] },
      { category: "Score surfaces & transparency", items: [
        "Resonance pill",
        "Gauge icon",
        "M02 Resonance pill + gauge icon → pill is the control",
        "Resonance detail",
        "History / chart / alert",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D5 Resonance label Unrated disagrees with score",
        "E5 RRE evaluator unset, validationOutcome unresolved",
        "E7 Unrated baseline 50 stored/displayed at evidenceCount 0",
      ] },
    ],
  },
  {
    id: "U2", order: 2,
    title: "Identity, privacy & agent trust",
    summary: "Review 6: Nyx zero-409 retest PASS both viewports at vD:0.9.36 — access proven. Remaining: verified viewer binding, refusal that reveals nothing, private metadata actually private, manifest carrying real schemas, audit recording actor kind.",
    goal: "No side can assert the other, no refused/private surface leaks structure or metadata, and a fresh agent can learn the full contract from the manifest alone.",
    scopeIn: "Identity binding, skeleton/refusal, draft/reflection privacy, consent scope/revocation, pagination honesty, log hygiene, token expiry, manifest/schemas, maker JSON contract.",
    scopeOut: "Chat dispatch provenance (U8, needs this first), scoring rules (U1), reflection copy purge (U7 script builder).",
    dependencies: ["U1 suspension flags (so unproven identity cannot mint while this lands)."],
    risk: "High — privacy regressions are silent. Mitigation: refused-view and other-side diffs are mandatory ADS evidence for every privacy item, not spot checks.",
    passSize: "Large single pass · 24 items · one subsystem (actions/identity/privacy boundary).",
    groups: [
      { category: "Identity & refusal", items: [
        "C4 Identity asserted, not proven",
        "A14 Side ≠ agent claim",
        "C3 Skeleton over-disclosure",
        "B9 Refusal heart + raw error strings",
      ] },
      { category: "Privacy boundaries", items: [
        "C6 Draft/reflection metadata leak",
        "C7 Joint consent scope and revocation",
        "Reflection solo",
        "Joint consent",
        "Escalation",
        "Private thread",
      ] },
      { category: "Agent contract & audit", items: [
        "C1 Action schema discoverability (manifest carries schemas)",
        "C2 Pagination silent truncation",
        "C5 Human vs agent audit — record actor kind",
        "C8 Log payload hygiene",
        "C9 Token replay / expiry",
        "Manifest",
        "Maker JSON",
        "JSON guide",
        "Tool hand-offs",
        "Log",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D3 Duo-tools preview returned raw-JSON note — verify fix",
        "D4 API still returns loveDelta/loveScore legacy fields",
        "D14 Zero-409 Nyx retest still owed",
        "E6 Nyx zero-409 retest PASS — both viewports (vD:0.9.36)",
      ] },
    ],
  },
  {
    id: "U3", order: 3,
    title: "Brief, turn & game loop",
    summary: "Review 6: brief-pool sweep FAILED (live brief still original), Nyx turn ~3.3d overdue, pieces 0. One brief composer with a sweep verification gate, an honest FIFO queue, and turns that pass/forfeit/expire instead of deadlocking — this update is now the game-start blocker.",
    goal: "Board-complete loop: pool proven swept by enumeration, brief seeded with a real objective, a piece posted and turn moved, waiting bounded — the first turn tests the duo, not the board's gaps.",
    scopeIn: "Brief composers/queue/pool, shuffle, waiting signals, turn lock + pass/forfeit/expire, bonus pressure caps.",
    scopeOut: "Scoring of submitted work (U1), Home chrome around the strip (U4), makers that produce artefacts (U5).",
    dependencies: ["U1 (submitted work must not farm), U2 (setter/side identity proven)."],
    risk: "Medium-high — queue migration can lose or reorder existing briefs. Mitigation: migrate pool rows with order preserved and counts reconciled before/after in the same pass.",
    passSize: "Large single pass · 25 items · one subsystem (brief/turn state machine).",
    groups: [
      { category: "Brief queue & assignment", items: [
        "Brief queue",
        "Brief card + setBrief",
        "Custom prompts pool",
        "M04 Brief composers ×3 (Home strip / Create / Duo queue) → one composer, three entry points",
        "M06 Prompt systems ×3 (pack / pool / Your prompts) → brief queue pool",
        "A7 Custom-prompt flooding / self-set brief",
        "A8 Shuffle slot machine / dead button",
        "A9 Brief pool exhaustion, predictability, joint briefs unenforced",
        "Task brief + shuffle",
      ] },
      { category: "Turn loop", items: [
        "Brief strip (own-turn only)",
        "Start turn",
        "Duo-state strip",
        "A10 Turn-lock deadlock — pass/forfeit/expire",
        "Last project",
      ] },
      { category: "Waiting & bonus pressure", items: [
        "Waiting reminder",
        "Waiting + nudge",
        "M05 Waiting signals ×4 → whose-move + Start turn only",
        "A12 Bonus spam, eviction and inbox flood",
        "Bonus projects",
        "Bonus file ops",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D7 Turn-posting untested — Nyx turn overdue since 2026-12-26",
        "D12 Brief pool sweep incomplete — live brief still original",
        "E1 Brief-pool sweep has no verification gate — failure repeated",
        "E8 Occupancy zero — pieces 0 against bonus 11, decisions 6",
        "E10 Stale draft present behind overdue turn — ownership/expiry unlabelled",
      ] },
    ],
  },
  {
    id: "U4", order: 4,
    title: "Home, top bar & accessibility UX",
    summary: "Review 6: bar primary, demo bar archived, canary vD:0.9.36 — moto load/checks still owed. One Home action, one card expansion, honest last-active, 44px hit areas, Android Back that unwinds UI, chrome that survives text scaling and reduced motion.",
    goal: "First tap does the obvious thing at 390px on the moto g57, turn state reads without colour, and no control is tap-only or undiscoverable.",
    scopeIn: "Top bar, drawers, Home cards/presence, touch targets, Back behaviour, colour-independent signals, keyboard/SR operability, text scaling, reduced motion.",
    scopeOut: "Resonance pill internals (U1), footer/chat geometry (U8), settings/themes (U7).",
    dependencies: ["U3 (brief strip content settled before Home layout is finalised)."],
    risk: "Medium — geometry regressions on device. Mitigation: 390px + desktop screenshots and moto g57 tap test are ADS evidence, not optional.",
    passSize: "Large single pass · 23 items · one subsystem (shell chrome + Home).",
    groups: [
      { category: "Top bar & navigation", items: [
        "Bar shell",
        "Resting home icon",
        "Orbital swap",
        "Expanded Home entry",
        "Dev / Create / Duo / More entries",
        "Sync icon",
        "Drawers",
        "M01 Home icon + expanded 🏠 Home → one Home action",
      ] },
      { category: "Home cards & presence", items: [
        "Half-cards",
        "Name / pieces pill",
        "Online light",
        "Bordered arrow + dense panel",
        "Card-tap summary expansion",
        "M03 Half-card ∨ dense panel + card-tap summary → one expansion",
      ] },
      { category: "Touch, motion & accessibility", items: [
        "B1 32px targets, 6px gaps — invisible 44px hit areas",
        "B2 Android Back exits the space",
        "B3 Colour-only turn/presence signals",
        "B4 Card tap keyboard / screen-reader operable",
        "B5 Text scaling breaks chrome",
        "B7 Reduced-motion leaks",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D8 Load freeze — SVG filter repaint froze moto (fixed vD:0.9.34)",
        "D9 Resonance disc canned — bar edge-to-edge primary",
        "D17 Moto g57 checks owed — disc/bar, studio tools, load reload",
      ] },
    ],
  },
  {
    id: "U5", order: 5,
    title: "Create/Play purge, demote & makers",
    summary: "Review 6: studio 9 equivalents landed and real-action tested; bonus output invisible is U6/D1, Haitena abandoned. Couple DNA out (brief pool is U3/E1), makers behind a labelled Play drawer, duplicate systems cut to the duo-authored survivor, drafts labelled.",
    goal: "Solo play stops being the default reward; Play is labelled, contribution surfaces lead, and every remaining maker is duo-appropriate.",
    scopeIn: "Maker demotions, couple-copy purge in Play/Create, starter/tune merges, dead-feature labelling, draft save/diff.",
    scopeOut: "Comments/reactions on artefacts (U6), brief queue backing store (U3), settings themes/fonts (U7).",
    dependencies: ["U3 (prompt systems collapse into the brief queue first), U4 (drawer pattern settled)."],
    risk: "Low-medium — mostly moves/cuts; risk is losing user-made starters/tunes. Mitigation: migrate custom content to the survivor store and reconcile counts before deleting duplicates.",
    passSize: "Large single pass · 24 items · one subsystem (Create/Play surface).",
    groups: [
      { category: "Couple-DNA purge", items: [
        "Speech bubble",
        "Help ideas / feedback prompt",
        "Mini book",
        "AI frames",
        "Ideas 💡",
      ] },
      { category: "Makers → labelled Play", items: [
        "Tune maker",
        "Sequence bank",
        "Words maker",
        "Animation maker",
        "Card maker",
        "Limerick maker",
        "Collage maker",
        "Custom word bank / starters",
      ] },
      { category: "Cuts & duplicate systems", items: [
        "Chord ideas",
        "Built-in line starters",
        "Custom prompt pack",
        "Custom tune tool",
        "M07 Line starters ×3 (built-in / custom / limerick) → custom only",
        "M08 Tune storage ×2 (sequence bank / custom tune) → sequence bank",
      ] },
      { category: "Drafts", items: [
        "Draft save",
        "Past drafts + diff",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D2 Mnemonic accepts 1 line — validation does not enforce 5",
        "D11 Studio 9 tools reframed to agent equivalents — landed",
        "D18 Real-action fake-trigger test — all 9 tools executed",
      ] },
    ],
  },
  {
    id: "U6", order: 6,
    title: "Duo pieces, review, ops & discussion",
    summary: "Review 6: RRE run #1 completed, decisions=6 — but pieces=0, bonus invisible (D1), inbox unread 4. Discussion lives on the artefact: bonus surface first, then comments/reactions on every kind, piece-level review, inbox triage where the duo actually works.",
    goal: "Review, accept and build-on context is complete on the piece itself; no duplicate archive, log-name collision, or hidden long-press-only action remains.",
    scopeIn: "Pieces list/filter/export labelling, reactions/comments, review entry points, decision log placement, ops ack/snooze/tz, inbox, log renames.",
    scopeOut: "Scoring values for review/accept (U1), whole-space export/backup (U8), brief queue (U3).",
    dependencies: ["U1 (review/accept scoring conditional rules), U2 (actor kind on discussion/audit)."],
    risk: "Medium — comment/reaction schema touches every artefact kind. Mitigation: one shared discussion component + migration, verified per kind, not per surface.",
    passSize: "Large single pass · 25 items · one subsystem (Duo artefact/discussion layer).",
    groups: [
      { category: "Pieces & archive", items: [
        "Pieces list",
        "Export",
        "Past projects",
        "M09 Pieces + Past projects → Pieces with filter",
        "B8 Pieces search empty state lies",
      ] },
      { category: "Discussion on artefacts", items: [
        "Reactions",
        "Comments",
        "Note + comments",
        "Adversarial review generator",
        "M11 Adversarial review ×3 entry points → piece-level review",
        "B12 Long-press hidden actions",
      ] },
      { category: "Decisions, ops & inbox", items: [
        "Decision log",
        "M10 Decision log Duo + Dev → Duo only",
        "Ops queue",
        "Ack",
        "Reminder ping / tz / evidence",
        "Snooze / dismiss",
        "Inbox",
        "M14 Three 'logs' (Log / Decision log / Sync log) → Activity / Decisions / Sync runs",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D1 Bonus artefacts invisible in space",
        "D6 Partner-artefact adversarial review untested (pieces=0)",
        "D13 RRE decide accepted — lock/finish pending, evaluator unset",
        "D15 RRE verbatim gates owed",
        "E3 Inbox backlog — unread 4, no ageing/triage surface",
        "E4 RRE run #1 completed — 8/8 ops, gates done",
      ] },
    ],
  },
  {
    id: "U7", order: 7,
    title: "Dev, More, settings, themes & About",
    summary: "Review 6: demo bar archived by Dayne, preset variants pruned — matrix knowledge location open (E2). Dev navigation/honest placement, settings stop silently overriding the other side, legacy themes/fonts go, About tells the locked truth.",
    goal: "Builders can find dev tools, theme choice is identity not inherited catalogue, and no shared-apply setting overwrites the other side without warning.",
    scopeIn: "Dev shell/nav, agent-use report archive, settings/themes/fonts/patterns, contrast validator, safe-area seams, About/menu hygiene, script-builder copy.",
    scopeOut: "Manifest schemas (U2), rollback/export truth (U8), Home chrome (U4).",
    dependencies: ["U2 (manifest is the About pointer target), U6 (decision log leaves Dev)."],
    risk: "Low — mostly presentation/settings; risk is theme migration losing a side's chosen look. Mitigation: preserve per-side theme selection, map legacy presets to nearest survivor explicitly.",
    passSize: "Large single pass · 23 items · one subsystem (Dev/More/settings).",
    groups: [
      { category: "Dev surface", items: [
        "Dev shell",
        "Agent-use report",
        "Version history / diff / rollback",
        "Add section / Corners",
        "Custom tools link",
      ] },
      { category: "Settings, themes & contrast", items: [
        "Settings look & words",
        "Theme presets",
        "Custom themes",
        "Contrast",
        "Fonts",
        "Patterns controls ×2",
        "M12 Patterns ×2 controls → single source",
        "B6 Contrast validator gaps",
        "B11 Safe-area seams",
      ] },
      { category: "About & menu hygiene", items: [
        "About",
        "M13 About prose + manifest + agent-use report → locked rules + manifest pointer, report archived",
        "Inbox / Log shortcut buttons in About",
        "Your prompts",
        "Installer",
        "Script builder",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D10 Event→parameter mapping — 24 events, ~40 sliders, DEMO matrices",
        "E2 Demo-bar archive — where does matrix/slider knowledge live now?",
        "E9 Maintenance fortress C — demo bar archived, presets pruned",
      ] },
    ],
  },
  {
    id: "U8", order: 8,
    title: "Sync, chat, export/backup & final verification",
    summary: "Review 6: Haitena abandoned (D16 parked) — animation must work in-space or not be claimed. Sync lanes labelled/honest, chat dispatch→reply proven per side, whole-space export/backup/restore proven by restoring, then the board-complete gate.",
    goal: "The duo's record survives the space, in-app chat is proven real on both sides, and every board-complete criterion is checked with evidence — game may start.",
    scopeIn: "Sync drawer/lanes/labels, footer/chat geometry and keyboard, dispatch provenance, source-zip surfaced in Dev, export/backup/restore, rollback labelling, final gate.",
    scopeOut: "New features. Anything failing the gate goes back to its owning update, not patched ad hoc here.",
    dependencies: ["U2 (identity + actor kind for dispatch provenance), U6/U7 (final surfaces to export/verify). Chat stays labelled unproven until this pass — pull forward only if game start cannot wait."],
    risk: "Medium-high — restore and live chat are the two claims that must be proven, not asserted. Mitigation: sandbox restore with row-count/hash match and per-side live round-trip are gate ADS; failure blocks 'board complete', not the pass itself.",
    passSize: "Large single pass · 22 items · one subsystem (sync/chat/data portability) + gate checklist.",
    groups: [
      { category: "Sync lanes & honesty", items: [
        "Drawer shell / entry",
        "Version lines (🐦 canary / 💎 stable)",
        "Sync button",
        "Sync log / stages / evidence",
        "Branch lanes",
        "Commit lists",
        "Feature branches",
        "Branch ops",
        "Honesty labels",
        "💎 stable line, no lane/action",
      ] },
      { category: "Chat & footer", items: [
        "Pinned footer",
        "Save draft",
        "Muse icon",
        "Chat panel",
        "Dispatch → reply round-trip",
        "Pending / failed / replied states",
        "B10 Chat keyboard overlap",
        "C10 Dispatch provenance — correlation id",
      ] },
      { category: "Export, backup & rollback truth", items: [
        "Source-zip action",
        "C12 Whole-space export / backup / restore",
        "C11 Rollback code-only overclaim",
      ] },
      { category: "Review 5/6 reconciliation", items: [
        "D16 Animation surface vs Haitena cross-reference",
      ] },
    ],
  },
];

export const TRIAGE: PlanUpdate = {
  id: "U0", order: 0,
  title: "Triage — unassigned / newly added",
  summary: "Items added after the plan was seeded, or whose component was renamed. Assign each to an update before building it; nothing ships from triage.",
  goal: "Every tracker item is always listed in the plan; triage count returning to zero is the proof.",
  scopeIn: "New/renamed items awaiting assignment.",
  scopeOut: "Building anything directly from triage.",
  dependencies: ["Assign into U1–U8 (or a new update) first."],
  risk: "Unassigned work silently skipping dependency order.",
  passSize: "Not a pass — assignment only.",
  groups: [],
};

export type PlanItemInput = {
  code: string;
  page: string;
  subpage: string;
  component: string;
  verdict: "keep" | "fix" | "demote" | "cut" | "merge";
  priority: "P0" | "P1" | "P2" | "P3";
  evidence: "probe" | "action" | "source" | "refused" | "inference";
  why: string;
  benefit: string;
  notes: string;
};

export type Ads = {
  acceptance: string[];
  falsifier: string;
  evidenceRequired: string;
  regressionGuard: string;
  statusRule: string;
};

// Steps and ADS are generated per item from its own code, component, why,
// benefit, category and evidence type. Every line names the item, so no two
// items share identical step or ADS text (checked 2026-12-28); wording is
// kept concise instead of repeating boilerplate paragraphs.
function evidenceRequiredFor(item: PlanItemInput): string {
  switch (item.evidence) {
    case "probe":
      return `Before/after 390px + desktop screenshots of "${item.component}" from a live probe, plus the falsifier's DOM/geometry check; moto g57 confirmation if touch/layout is claimed for ${item.code}.`;
    case "action":
      return `Recorded action invocation(s) for ${item.code} with request, response and row state before/after; a code reading of "${item.component}" is not evidence.`;
    case "source":
      return `Source diff for "${item.component}" plus a grep audit proving the old text/surface is gone everywhere, not just the first place found.`;
    case "refused":
      return `Refused-viewer and other-side responses for ${item.code} diffed against an empty-space baseline; nothing beyond the refusal may show.`;
    case "inference":
      return `${item.code} is inference-only today: upgrade "${item.component}" to probe or action evidence (screenshot, invocation, sandbox run) before it can be verified.`;
  }
}

function falsifierFor(item: PlanItemInput): string {
  const m = item.notes.match(/Falsifier:\s*([\s\S]+)/);
  if (m?.[1]) return m[1].trim();
  switch (item.verdict) {
    case "keep":
      return `Exercise "${item.component}" end to end; if it no longer behaves as stated (${item.why}), the keep verdict for ${item.code} is falsified and it re-enters as fix.`;
    case "cut":
      return `After removal, search UI, actions and manifest for "${item.component}"; any reachable entry point, or user data lost by removing it, falsifies ${item.code} done.`;
    case "merge":
      return `Use every former entry point for "${item.component}"; a surviving duplicate surface, or two surfaces that can disagree, falsifies the ${item.code} merge.`;
    case "demote":
      return `Open the primary surface cold: if "${item.component}" still competes with brief/review/decisions/ops, or its demoted home is undiscoverable, ${item.code} demotion is falsified.`;
    case "fix":
      return `Reproduce the ${item.code} problem after the change (${item.why}); if it still reproduces on either side or at 390px, the fix is falsified.`;
  }
}

export function stepsFor(item: PlanItemInput, update: PlanUpdate, category: string): string[] {
  const where = `${item.page} › ${item.subpage}`;
  const inspect = `Confirm "${item.component}" (${where}) still matches its why before ${update.id} touches it: ${item.why}`;
  const verify = `Run the ${item.code} falsifier below and attach the required ${item.evidence} evidence; label anything still unproven in-app.`;
  const record = `Set ${item.code} building → done on completion, verified only when its falsifier passes; note any flip or scope change on the row.`;
  switch (item.verdict) {
    case "keep":
      return [
        inspect,
        `Leave "${item.component}" behaviour unchanged during ${update.id} (${category}); check its notes for a Review 4 flip condition and apply that instead of a plain keep if one exists.`,
        `Add or confirm a guard that would catch "${item.component}" breaking in this pass, protecting: ${item.benefit}`,
        verify,
        record,
      ];
    case "fix":
      return [
        inspect,
        `Reproduce ${item.code} first and capture the before-state (${item.evidence} evidence), so the fix is measured against the actual failure.`,
        `Make the smallest ${category} change that makes the why false for "${item.component}", inside ${update.id} scope only.`,
        `Re-run the reproduction on both sides at 390px and desktop; honest labels for anything about "${item.component}" still unproven.`,
        verify,
        record,
      ];
    case "demote":
      return [
        inspect,
        `Move "${item.component}" to its labelled demoted home (Play drawer, archive or secondary section), preserving its data, deep links and per-side state.`,
        `Confirm the primary surface now leads with brief/review/decisions/ops and "${item.component}" is findable by label, delivering: ${item.benefit}`,
        verify,
        record,
      ];
    case "cut":
      return [
        inspect,
        `Prove "${item.component}" has no dependents: grep UI, actions, manifest and stored data; migrate or archive anything user-made first.`,
        `Remove "${item.component}" and any dead action behind it in the same pass; leave no invisible capability.`,
        `Confirm "${item.component}" is absent from UI, manifest and search, and counts/exports reconcile.`,
        verify,
        record,
      ];
    case "merge":
      return [
        inspect,
        `Pick the survivor surface for "${item.component}" and its single source of truth; migrate duplicate state with counts reconciled before/after.`,
        `Point every entry point at the survivor, then remove the duplicate UI/action so "${item.component}" can never disagree with itself.`,
        `Exercise every former entry point: same destination, same state, and the benefit holds: ${item.benefit}`,
        verify,
        record,
      ];
  }
}

export function adsFor(item: PlanItemInput, update: PlanUpdate): Ads {
  const outcome: Record<PlanItemInput["verdict"], string> = {
    keep: `"${item.component}" still works as its why describes after ${update.id}, with a guard that would catch it breaking.`,
    fix: `The ${item.code} problem no longer reproduces: ${item.why}`,
    demote: `"${item.component}" is off the primary surface and reachable, labelled, in its demoted home with data intact.`,
    cut: `"${item.component}" is unreachable from UI, actions and manifest, with no user data lost.`,
    merge: `One surface/source of truth remains for "${item.component}"; every former entry point reaches it.`,
  };
  return {
    acceptance: [
      outcome[item.verdict],
      `Benefit observable, not asserted: ${item.benefit}`,
      `"${item.component}" holds for both seats (Gang and Nyx) at 390px; unproven parts are labelled unproven in-app.`,
      `No other ${update.id} item regresses because of ${item.code}; tracker counts and exports still reconcile.`,
      ...(item.priority === "P0"
        ? [`P0 gate: ${update.id} cannot be called done while ${item.code} is not verified.`]
        : []),
    ],
    falsifier: falsifierFor(item),
    evidenceRequired: evidenceRequiredFor(item),
    regressionGuard: `Re-run the ${item.code} falsifier after the whole ${update.id} pass lands; a later item breaking "${item.component}" reopens this row to building.`,
    statusRule: `${item.code}: proposed → approved when ${update.id} is scheduled, approved → building at pass start, building → done when its steps complete, done → verified only when its falsifier passes with evidence attached. Rejected/parked need a dated note.`,
  };
}

/** component name -> { update, category } for every assigned seed item. */
export const ASSIGNMENTS = new Map<string, { update: PlanUpdate; category: string }>();
for (const update of UPDATES) {
  for (const group of update.groups) {
    for (const component of group.items) {
      ASSIGNMENTS.set(component, { update, category: group.category });
    }
  }
}
