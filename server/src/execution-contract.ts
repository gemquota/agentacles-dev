/**
 * Execution-vs-verification contract (cards 06/07 milestone).
 * Pure module, no SDK imports. Wired into actions.ts SYNC/RRE handlers
 * (advanceSyncStage, confirmSync, recordRreResult) 2026-12-30.
 * Core rule: an agent assertion is never verification. `verified`
 * requires an independent receipt bound to run + stage + head SHA,
 * with evidence, from someone other than the claimant.
 */
export type SnapshotState = "unavailable" | "pending" | "failed" | "completed";
export type ExecutionState = "proposed" | "authorised" | "executing" | "implemented" | "verified" | "blocked" | "failed";

export interface SnapshotLike { status?: string | null }
export function classifySnapshot(snapshot: SnapshotLike | null | undefined): SnapshotState {
  // Null/absent is unavailable, never success.
  if (!snapshot || snapshot.status == null) return "unavailable";
  if (snapshot.status === "pending" || snapshot.status === "running") return "pending";
  if (snapshot.status === "failed" || snapshot.status === "unresolved") return "failed";
  if (snapshot.status === "synced" || snapshot.status === "completed") return "completed";
  return "unavailable";
}

export interface VerificationReceipt {
  runId: string; stage: string; headSha: string;
  evidenceRef: string; verifiedBy: string;
}
const NEXT: Record<ExecutionState, ExecutionState[]> = {
  proposed: ["authorised", "blocked", "failed"],
  authorised: ["executing", "blocked", "failed"],
  executing: ["implemented", "blocked", "failed"],
  implemented: ["verified", "blocked", "failed"],
  verified: [], blocked: ["executing", "failed"], failed: [],
};
export function transition(
  from: ExecutionState, to: ExecutionState,
  opts: { claimedBy?: string; receipt?: VerificationReceipt } = {},
): { ok: true; state: ExecutionState } | { ok: false; reason: string } {
  if (from === to) return { ok: false, reason: `duplicate transition ${from} -> ${to}` };
  if (!NEXT[from].includes(to)) return { ok: false, reason: `illegal transition ${from} -> ${to}` };
  if (to === "verified") {
    const r = opts.receipt;
    if (!r) return { ok: false, reason: "verified requires an independent receipt" };
    if (!r.runId || !r.stage || !r.evidenceRef) return { ok: false, reason: "receipt missing runId/stage/evidenceRef" };
    if (!/^[0-9a-f]{7,40}$/i.test(r.headSha)) return { ok: false, reason: "receipt headSha is not a git SHA" };
    if (!r.verifiedBy) return { ok: false, reason: "receipt missing verifiedBy" };
    if (opts.claimedBy && r.verifiedBy === opts.claimedBy)
      return { ok: false, reason: "self-certification rejected: verifier equals claimant" };
  }
  return { ok: true, state: to };
}

/* ---- SYNC stage lifecycle (card 07 wiring) ---- */
export type SyncStageStatus = "pending" | "active" | "waiting" | "done" | "failed" | "skipped";
const SYNC_NEXT: Record<SyncStageStatus, SyncStageStatus[]> = {
  pending: ["active", "waiting", "done", "failed", "skipped"],
  active: ["waiting", "done", "failed"],
  waiting: ["active", "done", "failed"],
  done: [],            // terminal: no reversal, no duplicate done
  failed: ["active"],  // explicit retry only
  skipped: [],         // terminal
};
export function syncStageTransition(
  from: SyncStageStatus, to: SyncStageStatus,
  evidence: { detail?: string; sha?: string; comparison?: string } = {},
  stageKey = "",
): { ok: true } | { ok: false; reason: string } {
  if (from === to) return { ok: false, reason: `duplicate sync stage transition ${from} -> ${to}` };
  if (!SYNC_NEXT[from]?.includes(to))
    return { ok: false, reason: `illegal sync stage transition ${from} -> ${to}` };
  if (to === "done") {
    const hasEvidence = Boolean(evidence.detail?.trim() || evidence.sha || evidence.comparison?.trim());
    if (!hasEvidence) return { ok: false, reason: "sync stage done requires evidence (detail, sha or comparison)" };
    if (["base", "pull", "push"].includes(stageKey) && !evidence.sha)
      return { ok: false, reason: `sync stage ${stageKey} done requires the observed commit SHA` };
    if (evidence.sha && !/^[0-9a-f]{7,40}$/i.test(evidence.sha))
      return { ok: false, reason: "sync stage sha is not a git SHA" };
  }
  return { ok: true };
}
export interface SyncStageLike { key: string; status: string; sha?: string | null; detail?: string | null }
/**
 * A synced confirmation is accepted only when every stage was already
 * recorded done/skipped (via advanceSyncStage, with evidence) and the
 * claimed SHAs match the stage evidence. Caller booleans are claims,
 * never proof: they cannot create a done stage here.
 */
export function validateSyncConfirmation(
  stages: SyncStageLike[],
  claim: { pulledSha?: string; baseSha?: string },
): { ok: true } | { ok: false; reason: string } {
  const open = stages.filter((s) => s.status !== "done" && s.status !== "skipped");
  if (open.length)
    return { ok: false, reason: `synced refused: stage(s) not done with evidence: ${open.map((s) => `${s.key}=${s.status}`).join(", ")}` };
  const base = stages.find((s) => s.key === "base");
  const pull = stages.find((s) => s.key === "pull");
  if (!claim.baseSha || !claim.pulledSha)
    return { ok: false, reason: "synced refused: baseSha and pulledSha are both required" };
  if (base?.status === "done" && base.sha && !claim.baseSha.toLowerCase().startsWith(base.sha.toLowerCase()) && !base.sha.toLowerCase().startsWith(claim.baseSha.toLowerCase()))
    return { ok: false, reason: "synced refused: baseSha does not match base stage evidence" };
  if (pull?.status === "done" && pull.sha && !claim.pulledSha.toLowerCase().startsWith(pull.sha.toLowerCase()) && !pull.sha.toLowerCase().startsWith(claim.pulledSha.toLowerCase()))
    return { ok: false, reason: "synced refused: pulledSha does not match pull stage evidence" };
  if (base?.status === "done" && !base.sha)
    return { ok: false, reason: "synced refused: base stage done without SHA evidence" };
  if (pull?.status === "done" && !pull.sha)
    return { ok: false, reason: "synced refused: pull stage done without SHA evidence" };
  return { ok: true };
}
/* ---- RRE result contract (card 07 wiring) ---- */
export interface EvaluatorReceipt { invocationId: string; evidenceRef: string; evaluator: string }
export function validateRreResult(args: {
  invocationId: string; actor: string;
  outcome?: string; validationOutcome?: string;
  evidenceRefs?: string[]; evaluatorReceipt?: EvaluatorReceipt;
}): { ok: true; outcome: "completed" | "failed" | "unresolved" } | { ok: false; reason: string } {
  // Missing outcome is unresolved, never an implicit completed.
  const outcome = (args.outcome ?? "unresolved") as "completed" | "failed" | "unresolved";
  if (!["completed", "failed", "unresolved"].includes(outcome))
    return { ok: false, reason: `invalid RRE outcome ${outcome}` };
  if (args.validationOutcome === "pass") {
    const r = args.evaluatorReceipt;
    if (!r) return { ok: false, reason: "validation pass requires an evaluator receipt" };
    if (r.invocationId !== args.invocationId)
      return { ok: false, reason: "evaluator receipt is bound to a different invocation" };
    if (!r.evidenceRef?.trim()) return { ok: false, reason: "evaluator receipt missing evidenceRef" };
    if (!r.evaluator?.trim()) return { ok: false, reason: "evaluator receipt missing evaluator" };
    if (r.evaluator === args.actor)
      return { ok: false, reason: "self-certification rejected: evaluator equals actor" };
    if (!args.evidenceRefs?.length)
      return { ok: false, reason: "validation pass requires evidenceRefs" };
  }
  return { ok: true, outcome };
}
