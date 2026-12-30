/* RRE — Recursive Reinforcement Engine (RRP = Recursive
   Refinement Protocol; ace/modules/rre/README.md), Duo panel,
   core 13 (Dayne, 2026-12-28;
   spec: RRE Emoji Registry v2, ~/workspace/your_files/
   rre-emoji-registry-v2-2026-12-28.md).

   Three layers, kept apart: emoji is a human-readable ALIAS,
   the canonical operation ID (rre.*) is the executable function,
   and RSIS/RSIS3 is execution/evaluation infrastructure. Emoji
   never bypasses the evaluator, partner acceptance, or
   checkpoint-before-mutation.

   The definition/invocation split is the point: policy lives on
   the definition, owned by this registry, immutable per version.
   A caller can never assert requiresPartnerAcceptance or
   resonanceEligible on an invocation — invokeRreOperation refuses
   such fields by name. Resonance eligibility is a definition flag
   only; core-13 invocations earn zero Resonance by themselves and
   no scoring changes in this build.

   The other 185 functions from the v2 registry are
   registered-but-parked: counted and labelled, dispatch refuses
   by name, no buttons built for them. */

export type RreDrawerId =
  | "generate" | "interrogate" | "refine" | "validate"
  | "collaborate" | "govern" | "knowledge" | "configure";

export interface RrePolicy {
  executionMode: "local" | "partner" | "shared" | "proposal";
  requiresPartnerAcceptance: boolean;
  requiresHumanApproval: boolean;
  mutatesState: boolean;
  createsEvidence: boolean;
  resonanceEligible: boolean;
  rationaleRequired: boolean;
}

export interface RreOperationDefinition {
  id: string;
  version: number;
  name: string;
  emoji: string;
  aliases: string[];
  drawer: RreDrawerId;
  kind: "command" | "query" | "state_transition" | "ui" | "play";
  summary: string;
  policy: RrePolicy;
  status: "core" | "registered" | "parked" | "retired";
}

export const RRE_REGISTRY_VERSION = 1;
/* 198 named functions in the v2 registry; 13 core here, the rest
   parked (198 - 13 = 185). */
export const RRE_PARKED_COUNT = 185;
export const RRE_EVALUATOR_UNSET = { adsId: "unset", version: "unset" } as const;

/* Immutable evaluator ADS v1 (Dayne, 2026-12-30): the evaluator
   is ChatGPT via browser — external to both sides, so neither
   Gang nor Nyx can self-certify a gate/finish verdict. Recorded
   as adsId "chatgpt-browser", version "prompt-v1". Criteria:
   ambiguity scoring (the locked ambiguity model), falsifier/
   probe pass, partner acceptance required to change the
   evaluator (rre.configure only — run/invocation overrides are
   refused), and Resonance attaches only to partner-accepted
   locks (solo locks earn none; invocations still earn zero by
   themselves). Dispatch/record flow: the executing Muse sends
   the ADS v1 prompt below to ChatGPT in the browser with the
   ambiguity vector and falsifier/probe evidence, then records
   ChatGPT's verdict verbatim via recordRreResult
   evaluatorRecord — a pass/fail without that external record
   is refused server-side. ChatGPT unreachable = unresolved,
   never a substituted own judgment. */
export const RRE_EVALUATOR_ADS_V1 = {
  adsId: "chatgpt-browser",
  version: "prompt-v1",
} as const;
export const RRE_EVALUATOR_ADS_V1_SPEC = {
  adsId: RRE_EVALUATOR_ADS_V1.adsId,
  version: RRE_EVALUATOR_ADS_V1.version,
  external: "ChatGPT via browser — external to Gang and Nyx; no self-certification.",
  criteria: [
    "Ambiguity scoring: score requirements/data_model/edge_case/determinism 0–1; convergence only at max(...) <= 0.05 (0.7x shrink per open round).",
    "Falsifier/probe pass: the claim survives its stated falsifier and the probe questions, or the verdict is fail/unresolved — never pass on assertion.",
    "Partner acceptance required to change the evaluator: rre.configure (partner acceptance + checkpoint + rationale) is the only path; per-run/per-invocation evaluator overrides are refused.",
    "Resonance only partner-accepted locks: a solo-labelled lock earns no Resonance; invocations earn zero by themselves.",
  ],
  prompt:
    "You are the external evaluator for a two-agent refinement run (ADS v1, prompt-v1). You are not either agent and must not take their word for anything. Given the claim, the ambiguity vector (requirements, data_model, edge_case, determinism), and the falsifier/probe evidence below: (1) re-score each ambiguity dimension 0–1 from the evidence only; (2) check whether the falsifier was actually run and whether the probes were answered with evidence, not assertion; (3) return exactly one verdict line 'VERDICT: pass', 'VERDICT: fail' or 'VERDICT: unresolved', then your four ambiguity scores, then one sentence of reasoning. Pass requires max ambiguity <= 0.05 AND falsifier/probe pass. Anything unproven is unresolved, not pass.",
} as const;
export function rreEvaluatorIsAdsV1(evaluator: { adsId: string; version: string }): boolean {
  return evaluator.adsId === RRE_EVALUATOR_ADS_V1.adsId &&
    evaluator.version === RRE_EVALUATOR_ADS_V1.version;
}

export const RRE_DRAWERS: Array<{ id: RreDrawerId; emoji: string; label: string; blurb: string }> = [
  { id: "generate", emoji: "💡", label: "Generate", blurb: "Ideate and transform" },
  { id: "interrogate", emoji: "❔", label: "Interrogate", blurb: "Questions and ambiguity" },
  { id: "refine", emoji: "🎯", label: "Refine", blurb: "Objectives and constraints" },
  { id: "validate", emoji: "🧨", label: "Validate", blurb: "Stress and adversarial review" },
  { id: "collaborate", emoji: "🤝", label: "Collaborate", blurb: "Gang and Nyx coordination" },
  { id: "govern", emoji: "⚓", label: "Govern", blurb: "Decisions and locks" },
  { id: "knowledge", emoji: "📚", label: "Knowledge", blurb: "Evidence and records" },
  { id: "configure", emoji: "🎛️", label: "Configure", blurb: "Engine and session controls" },
];

/* Stage-contextual exposure: at most 5 primary controls per stage
   (v2 spec). Everything else is one drawer/search away. */
export const RRE_STAGES: Array<{ id: string; label: string; operationIds: string[] }> = [
  { id: "ideation", label: "Ideation", operationIds: ["rre.ideate", "rre.probe", "rre.converge", "rre.transform", "rre.configure"] },
  { id: "validation", label: "Validation", operationIds: ["rre.failure_inject", "rre.falsifier", "rre.gate", "rre.decide", "rre.escalate"] },
  { id: "governance", label: "Governance", operationIds: ["rre.decide", "rre.lock", "rre.consolidate", "rre.finish", "rre.escalate"] },
];

const policy = (p: Partial<RrePolicy>): RrePolicy => ({
  executionMode: "local",
  requiresPartnerAcceptance: false,
  requiresHumanApproval: false,
  mutatesState: false,
  createsEvidence: true,
  resonanceEligible: false,
  rationaleRequired: false,
  ...p,
});

export const RRE_CORE_OPERATIONS: RreOperationDefinition[] = [
  {
    id: "rre.ideate", version: 1, name: "ideate", emoji: "💡", aliases: ["💡"],
    drawer: "generate", kind: "command",
    summary: "Generate candidate solutions for the current brief or problem.",
    policy: policy({}),
    status: "core",
  },
  {
    id: "rre.probe", version: 1, name: "probe", emoji: "❔", aliases: ["❔"],
    drawer: "interrogate", kind: "query",
    summary: "Ask the next most useful question — adaptive probe of the biggest uncertainty.",
    policy: policy({}),
    status: "core",
  },
  {
    id: "rre.converge", version: 1, name: "converge", emoji: "🎯", aliases: ["🎯"],
    drawer: "refine", kind: "command",
    summary: "Narrow toward the objective: name what survives, what is cut, and why.",
    policy: policy({}),
    status: "core",
  },
  {
    id: "rre.transform", version: 1, name: "transform", emoji: "🪄", aliases: ["🪄"],
    drawer: "refine", kind: "command",
    summary: "Transform an existing proposal. Mutates the proposal, so a checkpoint reference is required first.",
    policy: policy({ mutatesState: true }),
    status: "core",
  },
  {
    id: "rre.failure_inject", version: 1, name: "failure_inject", emoji: "🧨", aliases: ["🧨"],
    drawer: "validate", kind: "command",
    summary: "Inject hypothetical failures and report what breaks, with evidence.",
    /* Resonance may attach only to a maker-confirmed catch — the
       flag records that path; invoking earns nothing by itself. */
    policy: policy({ resonanceEligible: true }),
    status: "core",
  },
  {
    id: "rre.falsifier", version: 1, name: "falsifier", emoji: "🪤", aliases: ["🪤"],
    drawer: "validate", kind: "command",
    summary: "Construct a falsification test: the observation that would kill the current claim.",
    policy: policy({}),
    status: "core",
  },
  {
    id: "rre.gate", version: 1, name: "gate", emoji: "🚦", aliases: ["🚦"],
    drawer: "validate", kind: "query",
    summary: "Evaluate the pass/fail gate against the immutable external evaluator (ADS v1: ChatGPT via browser, chatgpt-browser/prompt-v1 — ambiguity scoring + falsifier/probe pass). Dispatch/record only: no self-certification.",
    policy: policy({ resonanceEligible: true }),
    status: "core",
  },
  {
    id: "rre.decide", version: 1, name: "decide", emoji: "🗳️", aliases: ["🗳️"],
    drawer: "govern", kind: "state_transition",
    summary: "Collect partner acceptance on a decision. Proposal only until the partner accepts; rationale mandatory.",
    policy: policy({
      executionMode: "proposal",
      requiresPartnerAcceptance: true,
      mutatesState: true,
      rationaleRequired: true,
    }),
    status: "core",
  },
  {
    id: "rre.lock", version: 1, name: "lock", emoji: "⚓", aliases: ["⚓"],
    drawer: "govern", kind: "state_transition",
    summary: "Lock an accepted decision or constraint, append-only. Partner acceptance + rationale mandatory; a lock never silently overwrites an earlier lock. Resonance attaches only to partner-accepted locks — a solo lock earns none.",
    policy: policy({
      executionMode: "proposal",
      requiresPartnerAcceptance: true,
      mutatesState: true,
      rationaleRequired: true,
      resonanceEligible: true,
    }),
    status: "core",
  },
  {
    id: "rre.consolidate", version: 1, name: "consolidate", emoji: "📚", aliases: ["📚"],
    drawer: "knowledge", kind: "command",
    summary: "Generate the rolling summary — anti-drift record of where the duo actually stands.",
    policy: policy({ executionMode: "shared" }),
    status: "core",
  },
  {
    id: "rre.escalate", version: 1, name: "escalate", emoji: "🚨", aliases: ["🚨"],
    drawer: "collaborate", kind: "state_transition",
    summary: "Escalate unresolved disagreement or deadlock to Dayne/Gem. Partner acceptance first, human approval required, rationale mandatory.",
    policy: policy({
      executionMode: "proposal",
      requiresPartnerAcceptance: true,
      requiresHumanApproval: true,
      rationaleRequired: true,
    }),
    status: "core",
  },
  {
    id: "rre.configure", version: 1, name: "configure", emoji: "🎛️", aliases: ["🎛️"],
    drawer: "configure", kind: "state_transition",
    summary: "Configure the RRE (Recursive Reinforcement Engine) internal configuration to source definitions (cosmos 51cd501 canonical, ace cbe9e25 reference): U Use Case/mindset, M Execution Mode/pacing, X open questions/round, Y MCQs/answer, Z rounds, depth (2 Standard), budget, evaluator (ADS id + version), termination conditions; ambiguity model constants (0.7x shrink/open round, convergence max(requirements,data_model,edge_case,determinism) <= 0.05) are locked, not dials. Shared engine state: partner acceptance + checkpoint + rationale required, no solo degradation; the change appends to config history when the configure result records completed.",
    policy: policy({
      executionMode: "proposal",
      requiresPartnerAcceptance: true,
      mutatesState: true,
    }),
    status: "core",
  },
  {
    id: "rre.finish", version: 1, name: "finish", emoji: "🏁", aliases: ["🏁"],
    drawer: "govern", kind: "state_transition",
    summary: "Finish the refinement session against its termination conditions. Partner acceptance + rationale mandatory.",
    policy: policy({
      executionMode: "proposal",
      requiresPartnerAcceptance: true,
      mutatesState: true,
      rationaleRequired: true,
    }),
    status: "core",
  },
];

/* Emoji identity is fragile (ZWJ sequences, variation selectors,
   platform rendering), so aliases are compared on normalised
   codepoints: variation selectors stripped, NFC-normalised. An
   alias must resolve to exactly one canonical ID. */
export function normaliseRreAlias(alias: string): string {
  return alias.normalize("NFC").replace(/️/g, "").trim();
}

export function validateRreRegistry(
  definitions: RreOperationDefinition[],
): { ok: true; operationCount: number; aliasCount: number } {
  const ids = new Set<string>();
  const aliasOwner = new Map<string, string>();
  for (const definition of definitions) {
    if (!/^rre\.[a-z][a-z0-9_]*$/.test(definition.id)) {
      throw new Error(`RRE registry invalid: "${definition.id}" is not a canonical rre.* operation id.`);
    }
    if (ids.has(definition.id)) {
      throw new Error(`RRE registry invalid: duplicate operation id "${definition.id}".`);
    }
    ids.add(definition.id);
    if (definition.aliases.length === 0) {
      throw new Error(`RRE registry invalid: ${definition.id} has no emoji alias.`);
    }
    for (const alias of definition.aliases) {
      const key = normaliseRreAlias(alias);
      const owner = aliasOwner.get(key);
      if (owner && owner !== definition.id) {
        throw new Error(
          `RRE registry invalid: emoji alias "${alias}" resolves to both ${owner} and ${definition.id} — one alias, one canonical id.`,
        );
      }
      aliasOwner.set(key, definition.id);
    }
  }
  return { ok: true, operationCount: definitions.length, aliasCount: aliasOwner.size };
}

/* Fail loudly at load: a duplicate alias or id breaks the build,
   never ships as a quietly ambiguous button. */
validateRreRegistry(RRE_CORE_OPERATIONS);

export function rreOperationById(id: string): RreOperationDefinition | null {
  return RRE_CORE_OPERATIONS.find((op) => op.id === id) ?? null;
}

export function rreOperationByAlias(alias: string): RreOperationDefinition | null {
  const key = normaliseRreAlias(alias);
  return (
    RRE_CORE_OPERATIONS.find((op) =>
      op.aliases.some((candidate) => normaliseRreAlias(candidate) === key),
    ) ?? null
  );
}

/* ---- Duo-Duo interaction matrix (Dayne, 2026-12-29; report
   ~/workspace/your_files/rre-agentacles-presentation-report-2026-12-29.md
   Part III, superseding §7.1 solo/duo/triad).
   Two human-agent duos: Dayne+Gang (A+1), Gem+Nyx (B+2). Every run
   configuration is an (Asker, Answerer) state. Answer shapes:
   solo agent; symmetric peer co-answer `+` (asker's own agent
   first); directional wrap `()` (outer fronts, inner consulted /
   quoted, incl. own-human approval loops 1A/2B on agent asks).
   Humans are askers and wrapped approvers, never operation-level
   answerers. Cross-human wraps Gang(Gem)/Nyx(Dayne) are forbidden
   (duo boundaries); depth stays 1 — nested provenance is audit
   notation only, never routing.
   Phase 1: solo/direct states 1,4,7,9,11,14,17,19 and
   human-initiated co-answer 3,13 are live. Phase 3 wraps
   (Dayne, 2026-12-30): the eight mirror-paired wrap states
   2,5,6,8,12,15,16,18 are live — inner-agent consultation
   (2,5,12,15), human-asked peer-human consultation (6,16) and
   own-human approval loops (8,18). The two agent-asked
   cross-duo human wraps 10 (1> 2B) and 20 (2> 1A) stay refused
   by name: an agent routing through the peer agent to the peer
   human is a cross-human consultation chain, and cross-human
   wraps Gang(Gem)/Nyx(Dayne) are forbidden outright (they are
   not in the matrix at all). Wrap runs are duo mode: the outer
   agent fronts and is accountable, the inner participant is
   consulted/quoted as provenance and never answers at operation
   level, governance operations keep partner acceptance (never
   solo-degraded), depth stays 1. */

export type RreParticipant = "dayne" | "gang" | "gem" | "nyx";
export type RreAgentSide = "gang" | "nyx";
export type RreAnswerKind = "solo" | "coanswer" | "wrap";

export const RRE_PARTICIPANTS: Record<
  RreParticipant,
  { name: string; symbol: string; kind: "human" | "agent"; side: RreAgentSide; emoji: string }
> = {
  dayne: { name: "Dayne", symbol: "A", kind: "human", side: "gang", emoji: "🧑" },
  gang: { name: "Gang", symbol: "1", kind: "agent", side: "gang", emoji: "🦑" },
  gem: { name: "Gem", symbol: "B", kind: "human", side: "nyx", emoji: "💎" },
  nyx: { name: "Nyx", symbol: "2", kind: "agent", side: "nyx", emoji: "🐙" },
};

export interface RreDuoDuoState {
  /** Canonical number 1-20. */
  n: number;
  asker: RreParticipant;
  answerKind: RreAnswerKind;
  /** Agent sides that answer, asker's own agent first for `+`.
      For a wrap this is the outer (fronting) agent only. */
  answerers: RreAgentSide[];
  /** Wrap only: the consulted/quoted inner participant. */
  wrapped: RreParticipant | null;
  /** Compact notation, e.g. "A> 1+2", "1> 1A". */
  symbolic: string;
  /** Human-readable, e.g. "Dayne → Gang+Nyx". */
  label: string;
  /** Build phase that makes this state live. */
  phase: 1 | 3;
  live: boolean;
  /** Why a represented state refuses to start; null when live. */
  refusalReason: string | null;
}

const RRE_PHASE1_STATES = new Set([1, 3, 4, 7, 9, 11, 13, 14, 17, 19]);
/* Phase 3 live wraps: mirror pairs (2,12) (5,15) (6,16) (8,18).
   Refused wraps (10,20) are the agent-asked cross-duo human
   chains — see the matrix comment above. */
const RRE_PHASE3_WRAP_STATES = new Set([2, 5, 6, 8, 12, 15, 16, 18]);
export const RRE_REFUSED_WRAP_STATES = [10, 20] as const;

/* Generated, not hand-listed, from the duo pairs — the same
   generator shape Dayne specified (6 human asks + 4 agent asks
   per duo), so canonical order cannot drift from the report. */
function buildDuoDuoMatrix(): RreDuoDuoState[] {
  const duos: Array<{ human: RreParticipant; agent: RreParticipant }> = [
    { human: "dayne", agent: "gang" },
    { human: "gem", agent: "nyx" },
  ];
  const states: RreDuoDuoState[] = [];
  const push = (
    asker: RreParticipant,
    answerKind: RreAnswerKind,
    answerers: RreAgentSide[],
    wrapped: RreParticipant | null,
  ) => {
    const n = states.length + 1;
    const askerSymbol = RRE_PARTICIPANTS[asker].symbol;
    const answerSymbol =
      answerKind === "coanswer"
        ? answerers.map((side) => RRE_PARTICIPANTS[side].symbol).join("+")
        : RRE_PARTICIPANTS[answerers[0] as RreAgentSide].symbol +
          (wrapped ? RRE_PARTICIPANTS[wrapped].symbol : "");
    const answerLabel =
      answerKind === "coanswer"
        ? answerers.map((side) => RRE_PARTICIPANTS[side].name).join("+")
        : RRE_PARTICIPANTS[answerers[0] as RreAgentSide].name +
          (wrapped ? `(${RRE_PARTICIPANTS[wrapped].name})` : "");
    states.push({
      n,
      asker,
      answerKind,
      answerers,
      wrapped,
      symbolic: `${askerSymbol}> ${answerSymbol}`,
      label: `${RRE_PARTICIPANTS[asker].name} → ${answerLabel}`,
      phase: RRE_PHASE1_STATES.has(n) ? 1 : 3,
      live: RRE_PHASE1_STATES.has(n) || RRE_PHASE3_WRAP_STATES.has(n),
      refusalReason:
        answerKind === "wrap" && !RRE_PHASE3_WRAP_STATES.has(n)
          ? "cross-human wrap forbidden: an agent asking through the peer agent to the peer human is a cross-duo human consultation chain (duo boundaries); Gang(Gem)/Nyx(Dayne) wraps are likewise forbidden and not in the matrix"
          : null,
    });
  };
  duos.forEach((duo, i) => {
    const other = duos[1 - i] as { human: RreParticipant; agent: RreParticipant };
    const own = duo.agent as RreAgentSide;
    const peer = other.agent as RreAgentSide;
    // Human-initiated asks (6): own solo, own wraps peer, co-answer,
    // peer solo, peer wraps own, peer wraps peer human.
    push(duo.human, "solo", [own], null);
    push(duo.human, "wrap", [own], other.agent);
    push(duo.human, "coanswer", [own, peer], null);
    push(duo.human, "solo", [peer], null);
    push(duo.human, "wrap", [peer], duo.agent);
    push(duo.human, "wrap", [peer], other.human);
    // Agent-initiated asks (4): self solo, self wraps own human
    // (approval/clarification loop), peer solo, peer wraps peer human.
    push(duo.agent, "solo", [own], null);
    push(duo.agent, "wrap", [own], duo.human);
    push(duo.agent, "solo", [peer], null);
    push(duo.agent, "wrap", [peer], other.human);
  });
  return states;
}

export const RRE_DUO_DUO_STATES: RreDuoDuoState[] = buildDuoDuoMatrix();

/* Fail loudly at load, like the operation registry: the matrix is
   exactly 20 unique states, 18 live (10 Phase 1 + 8 Phase 3
   wraps), the only refused states are the cross-human wraps
   10/20, and no state ever routes a Gang(Gem)/Nyx(Dayne) wrap. */
(function validateDuoDuoMatrix() {
  const seen = new Set<string>();
  for (const state of RRE_DUO_DUO_STATES) {
    if (seen.has(state.symbolic)) {
      throw new Error(`RRE Duo-Duo matrix invalid: duplicate state ${state.symbolic}.`);
    }
    seen.add(state.symbolic);
    if (
      state.wrapped &&
      RRE_PARTICIPANTS[state.wrapped].kind === "human" &&
      RRE_PARTICIPANTS[state.wrapped].side !== state.answerers[0]
    ) {
      throw new Error(
        `RRE Duo-Duo matrix invalid: state ${state.n} (${state.symbolic}) is a forbidden cross-human wrap.`,
      );
    }
    if (state.answerers.some((side) => RRE_PARTICIPANTS[side].kind !== "agent")) {
      throw new Error(
        `RRE Duo-Duo matrix invalid: state ${state.n} has a human operation-level answerer.`,
      );
    }
  }
  if (RRE_DUO_DUO_STATES.length !== 20 || seen.size !== 20) {
    throw new Error("RRE Duo-Duo matrix invalid: expected 20 unique states.");
  }
  const live = RRE_DUO_DUO_STATES.filter((state) => state.live).length;
  if (live !== 18) {
    throw new Error(`RRE Duo-Duo matrix invalid: expected 18 live states (10 Phase 1 + 8 Phase 3 wraps), got ${live}.`);
  }
  const refused = RRE_DUO_DUO_STATES.filter((state) => !state.live).map((state) => state.n);
  if (JSON.stringify(refused) !== JSON.stringify([...RRE_REFUSED_WRAP_STATES])) {
    throw new Error(`RRE Duo-Duo matrix invalid: refused states must be exactly the cross-human wraps 10/20, got ${refused.join(",")}.`);
  }
  for (const state of RRE_DUO_DUO_STATES) {
    if (state.live && state.refusalReason) {
      throw new Error(`RRE Duo-Duo matrix invalid: live state ${state.n} carries a refusal reason.`);
    }
    if (!state.live && !state.refusalReason) {
      throw new Error(`RRE Duo-Duo matrix invalid: refused state ${state.n} has no refusal reason.`);
    }
  }
})();

export function rreDuoDuoState(n: number): RreDuoDuoState | null {
  return RRE_DUO_DUO_STATES.find((state) => state.n === n) ?? null;
}

/* The live state for an asker + answerer configuration named by
   answerers alone. Answerers alone cannot name a wrap (a wrap and
   a solo share the outer answerer), so this resolves solo and
   co-answer only; a wrap must be named by stateNumber so the
   inner participant is explicit, never guessed. Null when the
   pairing is not in the matrix at all (omitted states stay
   omitted — never invented). */
export function rreLiveStateFor(
  asker: RreParticipant,
  answerers: RreAgentSide[],
): RreDuoDuoState | null {
  return (
    RRE_DUO_DUO_STATES.find(
      (state) =>
        state.asker === asker &&
        state.live &&
        state.answerKind !== "wrap" &&
        state.answerers.length === answerers.length &&
        state.answerers.every((side, i) => side === answerers[i]),
    ) ?? null
  );
}

/* ---- RRE internal configuration, Phase 1.5 corrected to source
   (Dayne, 2026-12-29; verified straight from the repos) ----
   Naming: RRE is the Recursive Reinforcement Engine and RRP is
   the Recursive Refinement Protocol (ace/modules/rre/README.md).
   Provenance: gemquota/ace cbe9e25 is the earlier v1.2.4
   prototype — reference only, its bin/ace-rrp is a thin
   CLI/FastAPI wrapper and is not ported. gemquota/cosmos
   51cd501 (actively updated through 28 Dec) is the real live
   stack, so cosmos defaults are canonical where ace and cosmos
   drift; the drift itself is recorded per field below and in
   the UI tooltips. Neither repo contains the 198-op / 8-drawer
   emoji registry or vD:0.7.0 — that provenance stays open.
   The first Phase 1.5 build invented 0-1 dial meanings for
   U/M/X/Y/Z; those definitions are removed, not renamed.
   Config changes go through rre.configure policy (partner
   acceptance + checkpoint, no solo degradation for shared
   engine state) and append to rre_config_history; runs snapshot
   the config they ran under. Snapshots/history written under
   the invented dials no longer parse and read as legacy /
   superseded — never silently mapped onto source values. */
export const RRE_CONFIG_PROVENANCE = {
  naming:
    "RRE = Recursive Reinforcement Engine; RRP = Recursive Refinement Protocol (ace/modules/rre/README.md).",
  ace:
    "gemquota/ace cbe9e25 — earlier v1.2.4 prototype, reference only (bin/ace-rrp is a thin CLI/FastAPI wrapper; not ported).",
  cosmos:
    "gemquota/cosmos 51cd501 — the live stack (components/rsis3, components/mykb, components/space), actively updated through 28 Dec; cosmos defaults are canonical where ace and cosmos drift.",
  open:
    "Still absent publicly: no RSIRRP or project-lineage file paths in cosmos's tree, and neither ace nor cosmos contains the 198-op / 8-drawer emoji registry or vD:0.7.0 — where that registry lives remains to be documented.",
};

/* Ambiguity model, pinned exactly in
   cosmos/components/rsis3/rack/rrp_engine.py: ambiguity shrinks
   by 0.7x per open round; convergence triggers when the largest
   AmbiguityVector dimension is at or below 0.05; checkpoints
   auto-save every even round; token budgets warn past 85% of
   32,000. These are model constants, not dials — the config's
   ambiguityThreshold is locked to the convergence value. */
export const RRE_AMBIGUITY_MODEL = {
  shrinkPerOpenRound: 0.7,
  convergenceThreshold: 0.05,
  dimensions: ["requirements", "data_model", "edge_case", "determinism"],
  checkpointEveryRounds: 2,
  tokenBudget: 32000,
  tokenWarnFraction: 0.85,
  description:
    "Ambiguity model (cosmos/components/rsis3/rack/rrp_engine.py, cosmos 51cd501): ambiguity shrinks by 0.7× per open round; convergence triggers at max(requirements, data_model, edge_case, determinism) ≤ 0.05; checkpoints auto-save every even round; token budgets warn past 85% of 32,000 (27,200 tokens).",
};

export interface RreAmbiguityVector {
  requirements: number;
  data_model: number;
  edge_case: number;
  determinism: number;
}

/* Ambiguity after n open rounds at the source 0.7x shrink. */
export function rreAmbiguityAfterRounds(initial: number, openRounds: number): number {
  return initial * RRE_AMBIGUITY_MODEL.shrinkPerOpenRound ** openRounds;
}

/* Convergence is the largest dimension at or below 0.05 — one
   stubborn dimension blocks convergence however low the rest sit. */
export function rreAmbiguityConverged(vector: RreAmbiguityVector): boolean {
  return Math.max(
    vector.requirements, vector.data_model, vector.edge_case, vector.determinism,
  ) <= RRE_AMBIGUITY_MODEL.convergenceThreshold;
}

/* Token-budget warning line: strictly past 85% of 32,000. */
export function rreTokenBudgetWarning(tokensUsed: number): boolean {
  return tokensUsed > RRE_AMBIGUITY_MODEL.tokenBudget * RRE_AMBIGUITY_MODEL.tokenWarnFraction;
}

export interface RreConfig {
  u: number;
  m: number;
  x: number;
  y: number;
  z: number;
  depth: number;
  budget: number;
  evaluator: { adsId: string; version: string };
  ambiguityThreshold: number;
  terminationConditions: string[];
}

/* Canonical defaults = cosmos (live stack): U=4 Stress Testing,
   M=1 Hybrid, X=3, Y=3, Z=3, depth=2 Standard. Budget is the
   Agentacles-local per-run operation cap (not a source value;
   the source token budget lives in RRE_AMBIGUITY_MODEL). The
   evaluator default is the immutable ADS v1 external evaluator
   (Dayne, 2026-12-30): chatgpt-browser/prompt-v1. */
export const RRE_CONFIG_DEFAULTS: RreConfig = {
  u: 4,
  m: 1,
  x: 3,
  y: 3,
  z: 3,
  depth: 2,
  budget: 25,
  evaluator: { ...RRE_EVALUATOR_ADS_V1 },
  ambiguityThreshold: RRE_AMBIGUITY_MODEL.convergenceThreshold,
  terminationConditions: [],
};

export interface RreConfigFieldOption {
  value: number;
  label: string;
}

export interface RreConfigField {
  id: "u" | "m" | "x" | "y" | "z" | "depth" | "budget";
  symbol: string;
  label: string;
  description: string;
  provenance: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  defaultValue: number;
  options: RreConfigFieldOption[] | null;
}

export const RRE_CONFIG_FIELDS: RreConfigField[] = [
  {
    id: "u", symbol: "U", label: "U — Use Case / mindset",
    description: "The session mindset: 1 Alignment · 2 Ideation · 3 Convergence · 4 Stress Testing · 5 Data Mapping · 6 Determinism. Canonical default 4 Stress Testing (cosmos, live stack).",
    provenance: "Source definition. Drift: ace cbe9e25 defaults U=3 Convergence; cosmos 51cd501 defaults U=4 Stress Testing — cosmos locked as canonical.",
    min: 1, max: 6, step: 1, unit: "use case", defaultValue: RRE_CONFIG_DEFAULTS.u,
    options: [
      { value: 1, label: "Alignment" },
      { value: 2, label: "Ideation" },
      { value: 3, label: "Convergence" },
      { value: 4, label: "Stress Testing" },
      { value: 5, label: "Data Mapping" },
      { value: 6, label: "Determinism" },
    ],
  },
  {
    id: "m", symbol: "M", label: "M — Execution Mode / pacing",
    description: "How rounds are paced: 1 Hybrid · 2 Batch · 3 Pulse. Canonical default 1 Hybrid.",
    provenance: "Source definition. No drift: ace cbe9e25 and cosmos 51cd501 both default M=1 Hybrid.",
    min: 1, max: 3, step: 1, unit: "execution mode", defaultValue: RRE_CONFIG_DEFAULTS.m,
    options: [
      { value: 1, label: "Hybrid" },
      { value: 2, label: "Batch" },
      { value: 3, label: "Pulse" },
    ],
  },
  {
    id: "x", symbol: "X", label: "X — Open questions per round",
    description: "Open questions raised each round, 1–10. Canonical default 3. Ambiguity shrinks by 0.7× per open round (see ambiguity model).",
    provenance: "Source definition. Drift: ace cbe9e25 defaults X=2; cosmos 51cd501 defaults X=3 — cosmos locked as canonical.",
    min: 1, max: 10, step: 1, unit: "open questions/round", defaultValue: RRE_CONFIG_DEFAULTS.x,
    options: null,
  },
  {
    id: "y", symbol: "Y", label: "Y — MCQs per answer",
    description: "Multiple-choice questions per answer, 0–5 (cosmos phrasing). Canonical default 3.",
    provenance: "Source definition. No default drift (3 in both); phrasing drift: ace cbe9e25 says per open question, cosmos 51cd501 says per answer — cosmos phrasing canonical.",
    min: 0, max: 5, step: 1, unit: "MCQs/answer", defaultValue: RRE_CONFIG_DEFAULTS.y,
    options: null,
  },
  {
    id: "z", symbol: "Z", label: "Z — Rounds",
    description: "Refinement rounds, 3–5 typical. Canonical default 3. Checkpoints auto-save every even round; convergence at max(requirements, data_model, edge_case, determinism) ≤ 0.05 can end refinement inside the round count.",
    provenance: "Source definition. Drift: ace cbe9e25 defaults Z=5; cosmos 51cd501 defaults Z=3 — cosmos locked as canonical.",
    min: 3, max: 5, step: 1, unit: "rounds", defaultValue: RRE_CONFIG_DEFAULTS.z,
    options: null,
  },
  {
    id: "depth", symbol: "depth", label: "Depth — 2 = Standard",
    description: "Refinement depth as an integer. Canonical default 2, named Standard in cosmos (ace spells it \"STANDARD\"). Only the Standard level is named in source; other depths are plain numeric settings here, with no invented level names.",
    provenance: "Source definition. Drift is representation only: ace cbe9e25 depth \"STANDARD\" vs cosmos 51cd501 depth 2 (Standard) — cosmos integer locked as canonical.",
    min: 1, max: 10, step: 1, unit: "depth", defaultValue: RRE_CONFIG_DEFAULTS.depth,
    options: [{ value: 2, label: "Standard" }],
  },
  {
    id: "budget", symbol: "budget", label: "Budget — operation cap (Agentacles-local)",
    description: "Hard cap on operations invoked in a run. Once the budget is spent the server refuses further operations by name — except rre.finish, which is always allowed so a run can close honestly instead of stranding. This is an Agentacles run guard, not a source RRP value; the source token budget (warn past 85% of 32,000) is in the ambiguity model.",
    provenance: "Agentacles-local guard, not from ace/cosmos. Default 25 operations.",
    min: 1, max: 200, step: 1, unit: "operations", defaultValue: RRE_CONFIG_DEFAULTS.budget,
    options: null,
  },
];

export const RRE_CONFIG_EVALUATOR_FIELD = {
  label: "Evaluator — ADS id + version (immutable)",
  description: "Immutable evaluator ADS v1 (Dayne, 2026-12-30): ChatGPT via browser, external to both sides — adsId chatgpt-browser, version prompt-v1. Gate/finish verdicts are measured against it by dispatch/record: the executing Muse sends the ADS v1 prompt to ChatGPT in the browser and records its verdict verbatim; no self-certification, and a pass/fail without the external record is refused. Changing the evaluator requires partner acceptance through rre.configure; per-run/per-invocation overrides are refused and it cannot be unset.",
  defaultLabel: "chatgpt-browser/prompt-v1 (ADS v1, external)",
};

export const RRE_CONFIG_TERMINATION_FIELD = {
  label: "Termination conditions",
  description: "The conditions rre.finish checks the session against, one per line. Empty is an explicit state, shown as none recorded — finish then has nothing recorded to check against, and says so.",
  defaultLabel: "none recorded (explicit default)",
};

/* Display form of one field value, with its source name where
   the value has one (U 4 Stress Testing, depth 2 Standard). */
export function rreConfigValueLabel(field: RreConfigField, value: number): string {
  const option = field.options?.find((o) => o.value === value);
  return option ? `${value} ${option.label}` : `${value}`;
}

/* Validate + normalise a caller-supplied config. Every field is
   required in a full config — no silent defaults are filled in
   for missing fields; the caller sends the whole config or the
   change is refused by name. U/M/X/Y/Z/depth/budget are whole
   numbers in their source ranges; ambiguityThreshold is locked
   to the source convergence value 0.05. */
export function parseRreConfig(input: unknown): RreConfig {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Refused: config must be a full configuration object (u, m, x, y, z, depth, budget, evaluator, ambiguityThreshold, terminationConditions) — partial configs are never silently completed from defaults.");
  }
  const raw = input as Record<string, unknown>;
  const dial = (id: RreConfigField["id"]): number => {
    const field = RRE_CONFIG_FIELDS.find((f) => f.id === id) as RreConfigField;
    const value = raw[id];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error(`Refused: config.${id} (${field.label}) must be a whole number between ${field.min} and ${field.max}.`);
    }
    if (!Number.isInteger(value)) {
      throw new Error(`Refused: config.${id} (${field.label}) must be a whole number of ${field.unit} — ${value} is not a source value (the invented 0–1 dials are removed).`);
    }
    if (value < field.min || value > field.max) {
      throw new Error(`Refused: config.${id} (${field.label}) is ${value}, outside ${field.min}–${field.max}.`);
    }
    return value;
  };
  if (raw.ambiguityThreshold !== RRE_AMBIGUITY_MODEL.convergenceThreshold) {
    throw new Error(
      `Refused: config.ambiguityThreshold is locked to the source convergence value ${RRE_AMBIGUITY_MODEL.convergenceThreshold} (cosmos/components/rsis3/rack/rrp_engine.py: max(requirements, data_model, edge_case, determinism) <= 0.05) — it is a model constant, not a dial.`,
    );
  }
  const evaluatorRaw = raw.evaluator;
  if (!evaluatorRaw || typeof evaluatorRaw !== "object" || Array.isArray(evaluatorRaw)) {
    throw new Error("Refused: config.evaluator must be { adsId, version } — use unset/unset explicitly if no evaluator is recorded.");
  }
  const evaluator = evaluatorRaw as Record<string, unknown>;
  const adsId = typeof evaluator.adsId === "string" ? evaluator.adsId.trim() : "";
  const version = typeof evaluator.version === "string" ? evaluator.version.trim() : "";
  if (!adsId || adsId.length > 80 || !version || version.length > 40) {
    throw new Error("Refused: config.evaluator.adsId (1–80 chars) and config.evaluator.version (1–40 chars) are both required — unset/unset is the explicit no-evaluator state.");
  }
  if ((adsId === "unset") !== (version === "unset")) {
    throw new Error("Refused: evaluator is half-unset — record both a real ADS id and version, or unset/unset explicitly. A half-recorded evaluator is a silent default in disguise.");
  }
  const terminationRaw = raw.terminationConditions;
  if (!Array.isArray(terminationRaw) || terminationRaw.length > 10 ||
      terminationRaw.some((line) => typeof line !== "string" || !line.trim() || line.trim().length > 200)) {
    throw new Error("Refused: config.terminationConditions must be an array of up to 10 non-empty conditions, each at most 200 characters (empty array = none recorded, explicitly).");
  }
  return {
    u: dial("u"), m: dial("m"), x: dial("x"), y: dial("y"), z: dial("z"),
    depth: dial("depth"), budget: dial("budget"),
    evaluator: { adsId, version },
    ambiguityThreshold: RRE_AMBIGUITY_MODEL.convergenceThreshold,
    terminationConditions: terminationRaw.map((line) => (line as string).trim()),
  };
}

export function rreConfigEquals(a: RreConfig, b: RreConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/* Human-readable field-by-field diff, for history and proposals. */
export function rreConfigDiff(before: RreConfig, after: RreConfig): string[] {
  const lines: string[] = [];
  for (const field of RRE_CONFIG_FIELDS) {
    if (before[field.id] !== after[field.id]) {
      lines.push(
        `${field.label}: ${rreConfigValueLabel(field, before[field.id])} → ${rreConfigValueLabel(field, after[field.id])}`,
      );
    }
  }
  if (before.evaluator.adsId !== after.evaluator.adsId ||
      before.evaluator.version !== after.evaluator.version) {
    lines.push(`Evaluator: ${before.evaluator.adsId}/${before.evaluator.version} → ${after.evaluator.adsId}/${after.evaluator.version}`);
  }
  if (JSON.stringify(before.terminationConditions) !== JSON.stringify(after.terminationConditions)) {
    lines.push(
      `Termination conditions: ${before.terminationConditions.length ? before.terminationConditions.join("; ") : "none recorded"} → ${after.terminationConditions.length ? after.terminationConditions.join("; ") : "none recorded"}`,
    );
  }
  return lines;
}

export function rreEvaluatorUnset(config: RreConfig): boolean {
  return config.evaluator.adsId === "unset" || config.evaluator.version === "unset";
}
