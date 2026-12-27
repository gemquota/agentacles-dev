// Plan tab data: every tracker item assigned exactly once to one of 8
// roughly even updates (~20 items each, 161 total), each update sized as one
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

export const PLAN_VERSION = 1;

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
    summary: "Make Resonance unfarmable or honestly suspended: anti-farm rules, evidence that evidences something, conditional accept/catch, and score surfaces that show ratios instead of theatre.",
    goal: "A trivial artefact with form-filling evidence mints ~0, not ~+17; every remaining mint is independently checkable and visible in published ratios.",
    scopeIn: "Scoring rules, evidence/preview, accept/review mechanics, Resonance pill/gauge/detail/history surfaces, spam bounds on scoring paths.",
    scopeOut: "Brief assignment (U3), identity binding (U2 — interim: scoring stays suspended/conditional until U2 lands if identity cannot be trusted), piece discussion UI (U6).",
    dependencies: ["None — first by design. U3 game start and U6 review discussion depend on this."],
    risk: "Highest. P0-dense and behaviour-changing; a half-landed anti-farm is worse than suspended scoring. Mitigation: ship suspension/conditional flags first in the same pass, then rules, then re-enable only behind the falsifiers.",
    passSize: "Large single pass · 20 items · one subsystem (scoring) · heaviest pass, still one-passable because every item reads/writes the same mint paths.",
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
    ],
  },
  {
    id: "U2", order: 2,
    title: "Identity, privacy & agent trust",
    summary: "Prove who acted and stop leaks: verified viewer binding, refusal that reveals nothing, private metadata actually private, manifest carrying real schemas, audit recording actor kind.",
    goal: "No side can assert the other, no refused/private surface leaks structure or metadata, and a fresh agent can learn the full contract from the manifest alone.",
    scopeIn: "Identity binding, skeleton/refusal, draft/reflection privacy, consent scope/revocation, pagination honesty, log hygiene, token expiry, manifest/schemas, maker JSON contract.",
    scopeOut: "Chat dispatch provenance (U8, needs this first), scoring rules (U1), reflection copy purge (U7 script builder).",
    dependencies: ["U1 suspension flags (so unproven identity cannot mint while this lands)."],
    risk: "High — privacy regressions are silent. Mitigation: refused-view and other-side diffs are mandatory ADS evidence for every privacy item, not spot checks.",
    passSize: "Large single pass · 20 items · one subsystem (actions/identity/privacy boundary).",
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
    ],
  },
  {
    id: "U3", order: 3,
    title: "Brief, turn & game loop",
    summary: "One brief composer, an honest FIFO queue setters can trust, no self-set briefs or shuffle slot machine, and turns that pass/forfeit/expire instead of deadlocking.",
    goal: "Board-complete loop: brief seeded with a real objective, assignment is a commitment, waiting is bounded, and the first turn tests the duo — not the board's gaps.",
    scopeIn: "Brief composers/queue/pool, shuffle, waiting signals, turn lock + pass/forfeit/expire, bonus pressure caps.",
    scopeOut: "Scoring of submitted work (U1), Home chrome around the strip (U4), makers that produce artefacts (U5).",
    dependencies: ["U1 (submitted work must not farm), U2 (setter/side identity proven)."],
    risk: "Medium-high — queue migration can lose or reorder existing briefs. Mitigation: migrate pool rows with order preserved and counts reconciled before/after in the same pass.",
    passSize: "Large single pass · 20 items · one subsystem (brief/turn state machine).",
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
    ],
  },
  {
    id: "U4", order: 4,
    title: "Home, top bar & accessibility UX",
    summary: "One Home action, one card expansion, honest last-active instead of presence theatre, 44px hit areas, Android Back that unwinds UI, and chrome that survives text scaling and reduced motion.",
    goal: "First tap does the obvious thing at 390px on the moto g57, turn state reads without colour, and no control is tap-only or undiscoverable.",
    scopeIn: "Top bar, drawers, Home cards/presence, touch targets, Back behaviour, colour-independent signals, keyboard/SR operability, text scaling, reduced motion.",
    scopeOut: "Resonance pill internals (U1), footer/chat geometry (U8), settings/themes (U7).",
    dependencies: ["U3 (brief strip content settled before Home layout is finalised)."],
    risk: "Medium — geometry regressions on device. Mitigation: 390px + desktop screenshots and moto g57 tap test are ADS evidence, not optional.",
    passSize: "Large single pass · 20 items · one subsystem (shell chrome + Home).",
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
    ],
  },
  {
    id: "U5", order: 5,
    title: "Create/Play purge, demote & makers",
    summary: "Couple DNA out, makers behind a labelled Play drawer, duplicate starter/tune/prompt systems cut to the duo-authored survivor, drafts labelled and diffable.",
    goal: "Solo play stops being the default reward; Play is labelled, contribution surfaces lead, and every remaining maker is duo-appropriate.",
    scopeIn: "Maker demotions, couple-copy purge in Play/Create, starter/tune merges, dead-feature labelling, draft save/diff.",
    scopeOut: "Comments/reactions on artefacts (U6), brief queue backing store (U3), settings themes/fonts (U7).",
    dependencies: ["U3 (prompt systems collapse into the brief queue first), U4 (drawer pattern settled)."],
    risk: "Low-medium — mostly moves/cuts; risk is losing user-made starters/tunes. Mitigation: migrate custom content to the survivor store and reconcile counts before deleting duplicates.",
    passSize: "Large single pass · 21 items · one subsystem (Create/Play surface).",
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
    ],
  },
  {
    id: "U6", order: 6,
    title: "Duo pieces, review, ops & discussion",
    summary: "Discussion lives on the artefact: comments and agent reactions on every kind, piece-level adversarial review, Pieces absorbing Past projects, decisions/ops/inbox where the duo actually works.",
    goal: "Review, accept and build-on context is complete on the piece itself; no duplicate archive, log-name collision, or hidden long-press-only action remains.",
    scopeIn: "Pieces list/filter/export labelling, reactions/comments, review entry points, decision log placement, ops ack/snooze/tz, inbox, log renames.",
    scopeOut: "Scoring values for review/accept (U1), whole-space export/backup (U8), brief queue (U3).",
    dependencies: ["U1 (review/accept scoring conditional rules), U2 (actor kind on discussion/audit)."],
    risk: "Medium — comment/reaction schema touches every artefact kind. Mitigation: one shared discussion component + migration, verified per kind, not per surface.",
    passSize: "Large single pass · 19 items · one subsystem (Duo artefact/discussion layer).",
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
    ],
  },
  {
    id: "U7", order: 7,
    title: "Dev, More, settings, themes & About",
    summary: "Dev gets navigation and honest placement, settings stop silently overriding the other side, legacy couple themes/fonts go, contrast validation covers the states it claims, About tells the locked truth.",
    goal: "Builders can find dev tools, theme choice is identity not inherited catalogue, and no shared-apply setting overwrites the other side without warning.",
    scopeIn: "Dev shell/nav, agent-use report archive, settings/themes/fonts/patterns, contrast validator, safe-area seams, About/menu hygiene, script-builder copy.",
    scopeOut: "Manifest schemas (U2), rollback/export truth (U8), Home chrome (U4).",
    dependencies: ["U2 (manifest is the About pointer target), U6 (decision log leaves Dev)."],
    risk: "Low — mostly presentation/settings; risk is theme migration losing a side's chosen look. Mitigation: preserve per-side theme selection, map legacy presets to nearest survivor explicitly.",
    passSize: "Large single pass · 20 items · one subsystem (Dev/More/settings).",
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
    ],
  },
  {
    id: "U8", order: 8,
    title: "Sync, chat, export/backup & final verification",
    summary: "Sync lanes labelled and honest, chat dispatch→reply proven per side with correlation ids, whole-space export/backup/restore proven by restoring, then the board-complete gate run end to end.",
    goal: "The duo's record survives the space, in-app chat is proven real on both sides, and every board-complete criterion is checked with evidence — game may start.",
    scopeIn: "Sync drawer/lanes/labels, footer/chat geometry and keyboard, dispatch provenance, source-zip surfaced in Dev, export/backup/restore, rollback labelling, final gate.",
    scopeOut: "New features. Anything failing the gate goes back to its owning update, not patched ad hoc here.",
    dependencies: ["U2 (identity + actor kind for dispatch provenance), U6/U7 (final surfaces to export/verify). Chat stays labelled unproven until this pass — pull forward only if game start cannot wait."],
    risk: "Medium-high — restore and live chat are the two claims that must be proven, not asserted. Mitigation: sandbox restore with row-count/hash match and per-side live round-trip are gate ADS; failure blocks 'board complete', not the pass itself.",
    passSize: "Large single pass · 21 items · one subsystem (sync/chat/data portability) + gate checklist.",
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

const EVIDENCE_REQUIRED: Record<PlanItemInput["evidence"], string> = {
  probe: "Before/after screenshots at 390px and desktop width from a live probe, plus the DOM/geometry check named in the falsifier; moto g57 confirmation where touch/layout is claimed.",
  action: "Recorded action invocation(s) with request and response, and row state before/after, showing the contract behaves as the acceptance criteria state — not a code reading.",
  source: "Source diff plus a copy/code audit (grep) proving the old text/surface is gone everywhere, not just the first place found.",
  refused: "Refused-viewer and other-side screenshots/responses diffed against an empty-space baseline, proving nothing beyond the refusal is disclosed.",
  inference: "Inference is not evidence: upgrade to probe or action evidence (screenshot, invocation, or sandbox run) before this item can be verified.",
};

function falsifierFor(item: PlanItemInput): string {
  const m = item.notes.match(/Falsifier:\s*([\s\S]+)/);
  if (m?.[1]) return m[1].trim();
  switch (item.verdict) {
    case "keep":
      return `Exercise "${item.component}" end to end in a sandbox/probe; if it does not behave as its why states (${item.why}), the keep verdict is falsified and it re-enters the tracker as fix.`;
    case "cut":
      return `After removal, search UI, actions and manifest for "${item.component}"; any reachable entry point, or any data loss from its removal, falsifies done.`;
    case "merge":
      return `Use every former entry point; if any still reaches a duplicate surface, or the two surfaces can disagree, the merge is falsified.`;
    case "demote":
      return `Open the primary surface cold; if "${item.component}" still competes with brief/review/decisions/ops, or its demoted home is undiscoverable, demotion is falsified.`;
    case "fix":
      return `Reproduce the original problem (${item.why}) after the change; if it still reproduces on either side or at 390px, the fix is falsified.`;
  }
}

export function stepsFor(item: PlanItemInput, update: PlanUpdate, category: string): string[] {
  const where = `${item.page} › ${item.subpage}`;
  const inspect = `Inspect current state of "${item.component}" (${where}, evidence:${item.evidence}): confirm the why still holds — ${item.why}`;
  const verify = `Verify against the ADS falsifier below and attach the required evidence; label anything still unproven in-app rather than claiming it.`;
  const record = `Update tracker row ${item.code}: status building → done on completion, verified only when ADS evidence passes; note any flip or scope change in row notes.`;
  switch (item.verdict) {
    case "keep":
      return [
        inspect,
        `Confirm no Review 4 flip or ${update.id} change (${category}) alters this verdict; if it does, apply the flip condition instead of a plain keep.`,
        `Add/confirm a regression guard (probe check, action test, or copy audit) that would catch this breaking during ${update.id}.`,
        verify,
        record,
      ];
    case "fix":
      return [
        inspect,
        `Reproduce the failure first (sandbox, probe, or refused/other-side view as evidence type requires) so the fix has a before-state.`,
        `Implement the smallest change that makes the why false, inside ${update.id} scope (${category}); no unrelated surface changes in the same edit.`,
        `Re-run the reproduction: problem gone on both sides, at 390px and desktop, with honest labels for anything still unproven.`,
        verify,
        record,
      ];
    case "demote":
      return [
        inspect,
        `Move "${item.component}" behind its labelled demoted home (Play drawer / archive / secondary section) preserving existing data, deep links and per-side state.`,
        `Confirm the primary surface now leads with brief/review/decisions/ops and the demoted entry is still discoverable by label, not long-press or tribal knowledge.`,
        verify,
        record,
      ];
    case "cut":
      return [
        inspect,
        `Prove no dependents: grep UI, actions, manifest and stored data for "${item.component}"; migrate or archive anything user-made before removal.`,
        `Remove the surface and any dead action behind it in the same pass; no invisible capability left behind.`,
        `Confirm absence everywhere (UI, manifest, search) and that counts/exports reconcile after removal.`,
        verify,
        record,
      ];
    case "merge":
      return [
        inspect,
        `Pick the survivor surface and single source of truth; migrate state/data from the duplicate(s) with counts reconciled before/after.`,
        `Point every entry point at the survivor, then remove the duplicate UI/action so the two can never disagree again.`,
        `Exercise every former entry point: same destination, same state, no drift.`,
        verify,
        record,
      ];
  }
}

export function adsFor(item: PlanItemInput, update: PlanUpdate): Ads {
  const outcome: Record<PlanItemInput["verdict"], string> = {
    keep: `"${item.component}" still works exactly as its why describes after ${update.id}, with a regression guard in place.`,
    fix: `The stated problem no longer reproduces: ${item.why}`,
    demote: `"${item.component}" no longer competes on the primary surface and is reachable, labelled, in its demoted home with data intact.`,
    cut: `"${item.component}" is unreachable from UI, actions and manifest, with no user data lost.`,
    merge: `Exactly one surface/source of truth remains for "${item.component}"; every former entry point reaches it and surfaces cannot disagree.`,
  };
  return {
    acceptance: [
      outcome[item.verdict],
      `Benefit realised and observable, not asserted: ${item.benefit}`,
      `Behaviour holds for both sides (Gang and Nyx seats) and at 390px phone width; anything not proven is labelled unproven in-app.`,
      `No regression in ${update.id}'s other items or in earlier updates; tracker counts and exports still reconcile.`,
      ...(item.priority === "P0"
        ? ["P0 gate: this item blocks its update's goal — the update cannot be called done while this row is not verified."]
        : []),
    ],
    falsifier: falsifierFor(item),
    evidenceRequired: EVIDENCE_REQUIRED[item.evidence],
    regressionGuard: `Re-run the falsifier after the whole ${update.id} pass lands (not only at item completion); a later item in the same pass breaking this row reopens it to building.`,
    statusRule: "proposed → approved when the update is scheduled; approved → building when the pass starts; building → done when steps complete; done → verified only when the falsifier passes with the required evidence attached. rejected/parked require a dated note saying why.",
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
