import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { syncStageTransition, validateRreResult, validateSyncConfirmation } from "../server/src/execution-contract";
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const doneStages = ["base","diff","comparison","pull","push","overlay"].map((key) => ({
  key, status: "done", sha: key === "base" ? "aaaaaaa1" : key === "pull" ? "bbbbbbb2" : null, detail: "evidence",
}));
describe("card 07 SYNC wiring contract", () => {
  test("false synced claim with open stages is refused", () => {
    const stages = doneStages.map((s) => s.key === "pull" ? { ...s, status: "active" } : s);
    expect(validateSyncConfirmation(stages, { baseSha: "aaaaaaa1", pulledSha: "bbbbbbb2" }).ok).toBe(false);
  });
  test("synced requires matching SHAs, booleans alone insufficient", () => {
    expect(validateSyncConfirmation(doneStages, {}).ok).toBe(false);
    expect(validateSyncConfirmation(doneStages, { baseSha: "ccccccc3", pulledSha: "bbbbbbb2" }).ok).toBe(false);
    expect(validateSyncConfirmation(doneStages, { baseSha: "aaaaaaa1", pulledSha: "bbbbbbb2" }).ok).toBe(true);
  });
  test("stage transitions: done needs evidence/SHA, terminal states hold", () => {
    expect(syncStageTransition("active", "done", {}, "diff").ok).toBe(false);
    expect(syncStageTransition("active", "done", { detail: "x" }, "pull").ok).toBe(false);
    expect(syncStageTransition("active", "done", { sha: "abc1234" }, "pull").ok).toBe(true);
    expect(syncStageTransition("done", "active", {}, "pull").ok).toBe(false);
    expect(syncStageTransition("done", "done", { sha: "abc1234" }, "pull").ok).toBe(false);
    expect(syncStageTransition("failed", "active", {}, "pull").ok).toBe(true);
    expect(syncStageTransition("skipped", "active", {}, "pull").ok).toBe(false);
  });
  test("handlers actually call the contract", () => {
    const a = read("server/src/actions.ts");
    expect(a).toContain("validateSyncConfirmation(stages");
    expect(a).toContain("syncStageTransition(stage.status");
    expect(a).toContain("validateRreResult({");
    expect(a).not.toContain('const outcome = args.outcome ?? "completed"');
  });
});
describe("card 07 RRE contract", () => {
  test("missing outcome is unresolved, never completed", () => {
    const r = validateRreResult({ invocationId: "i1", actor: "gang" });
    expect(r.ok && r.outcome).toBe("unresolved");
  });
  test("validation pass needs bound independent evaluator receipt", () => {
    const base = { invocationId: "i1", actor: "gang", outcome: "completed", validationOutcome: "pass", evidenceRefs: ["e"] };
    expect(validateRreResult(base).ok).toBe(false);
    expect(validateRreResult({ ...base, evaluatorReceipt: { invocationId: "other", evidenceRef: "e", evaluator: "nyx" } }).ok).toBe(false);
    expect(validateRreResult({ ...base, evaluatorReceipt: { invocationId: "i1", evidenceRef: "e", evaluator: "gang" } }).ok).toBe(false);
    expect(validateRreResult({ ...base, evaluatorReceipt: { invocationId: "i1", evidenceRef: "e", evaluator: "nyx" } }).ok).toBe(true);
  });
});
describe("card 06 snapshot privacy/state + race", () => {
  test("DATA-PLAN excluded and deny-listed", () => {
    const priv = read("server/src/privileged.ts");
    expect(priv).not.toContain('  "DATA-PLAN.md",');
    expect(priv).toContain("SNAPSHOT_DENY");
  });
  test("snapshot failure state explicit, reason preserved", () => {
    const a = read("server/src/actions.ts");
    expect(a).toContain('snapshotState: z.enum(["completed", "failed", "unavailable"])');
    expect(a).toContain("snapshotError = err instanceof Error");
  });
  test("RRE race winner ownership checked", () => {
    expect(read("server/src/actions.ts")).toContain("winner.asker !== args.asker");
  });
});
describe("card 23 UX source fixes", () => {
  test("shim fails loudly, no false ok ack", async () => {
    const shim = read("docs/pages-shim.js");
    expect(shim).toContain("unsupported_action");
    expect(shim).not.toContain('"__default": {"ok": true}');
    const win: any = { fetch: async () => new Response("{}") };
    new Function("window", shim)(win);
    const res = await win.fetch("https://x/actions", { body: JSON.stringify({ action: "addPiece", args: {} }) });
    expect(res.status).toBe(501);
    const body = await res.json();
    expect(body.error.code).toBe("unsupported_action");
    const seeded = await win.fetch("https://x/actions", { body: JSON.stringify({ action: "getBoard", args: {} }) });
    expect(seeded.status).toBe(200);
  });
  test("zoom allowed in source, topbar targets 44px in source", () => {
    expect(read("client/index.html")).not.toContain("user-scalable=no");
    const app = read("client/src/App.tsx");
    expect(app).toContain("flex h-11 min-h-11");
    expect(app).not.toMatch(/\$\{TOPBAR_BTN_CLASS\}[^`]*w-8/);
  });
});
