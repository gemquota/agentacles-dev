import { describe, expect, test } from "bun:test";
import { classifySnapshot, transition } from "../server/src/execution-contract";
const receipt = { runId: "run-1", stage: "rre.finish", headSha: "b7d8674", evidenceRef: "tests/execution-contract.test.ts", verifiedBy: "nyx" };
describe("snapshot states", () => {
  test("null/absent is unavailable, never completed", () => {
    expect(classifySnapshot(null)).toBe("unavailable");
    expect(classifySnapshot(undefined)).toBe("unavailable");
    expect(classifySnapshot({})).toBe("unavailable");
    expect(classifySnapshot({ status: "mystery" })).toBe("unavailable");
  });
  test("pending/failed/completed are distinct", () => {
    expect(classifySnapshot({ status: "pending" })).toBe("pending");
    expect(classifySnapshot({ status: "running" })).toBe("pending");
    expect(classifySnapshot({ status: "failed" })).toBe("failed");
    expect(classifySnapshot({ status: "unresolved" })).toBe("failed");
    expect(classifySnapshot({ status: "synced" })).toBe("completed");
  });
});
describe("execution transitions", () => {
  test("happy path to implemented", () => {
    expect(transition("proposed", "authorised").ok).toBe(true);
    expect(transition("executing", "implemented").ok).toBe(true);
  });
  test("skipped, reversed and duplicate transitions rejected", () => {
    expect(transition("proposed", "implemented").ok).toBe(false);
    expect(transition("implemented", "executing").ok).toBe(false);
    expect(transition("executing", "executing").ok).toBe(false);
    expect(transition("verified", "executing").ok).toBe(false);
  });
  test("verified requires independent receipt with evidence", () => {
    expect(transition("implemented", "verified").ok).toBe(false);
    expect(transition("implemented", "verified", { claimedBy: "gang", receipt: { ...receipt, evidenceRef: "" } }).ok).toBe(false);
    expect(transition("implemented", "verified", { claimedBy: "gang", receipt: { ...receipt, headSha: "not-a-sha" } }).ok).toBe(false);
    expect(transition("implemented", "verified", { claimedBy: "gang", receipt: { ...receipt, verifiedBy: "gang" } }).ok).toBe(false);
    expect(transition("implemented", "verified", { claimedBy: "gang", receipt }).ok).toBe(true);
  });
});
