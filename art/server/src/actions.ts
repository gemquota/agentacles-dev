import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, eq, inArray } from "drizzle-orm";
import * as schema from "./schema";
import { SEED, FLIP_NOTES, REVIEW5_NOTES, REVIEW6_NOTES, STATUS_MOVES, STATUS_MOVES6, benefitFor } from "./seed";
import { REVIEWS, REVIEW_HEADERS } from "./reviews";
import { UPDATES, TRIAGE, ASSIGNMENTS, PLAN_VERSION, stepsFor, adsFor, type PlanUpdate } from "./plan";

const verdict = z.enum(["keep", "fix", "demote", "cut", "merge"]);
const status = z.enum(["proposed", "approved", "building", "done", "verified", "rejected", "parked", "archived"]);
const priority = z.enum(["P0", "P1", "P2", "P3"]);
const evidence = z.enum(["probe", "action", "source", "refused", "inference"]);

const itemSchema = z.object({
  id: z.number(),
  code: z.string(),
  page: z.string(),
  subpage: z.string(),
  component: z.string(),
  verdict,
  status,
  priority,
  evidence,
  why: z.string(),
  benefit: z.string(),
  notes: z.string(),
  updated_at: z.string(),
});

type Row = typeof schema.reviewItems.$inferSelect;
const toItem = (r: Row) => ({
  id: r.id, code: r.code, page: r.page, subpage: r.subpage, component: r.component,
  verdict: r.verdict, status: r.status, priority: r.priority, evidence: r.evidence,
  why: r.why, benefit: r.benefit, notes: r.notes, updated_at: r.updatedAt.toISOString(),
});

// Bump when SEED gains rows: reconcile runs once per version (marker row in
// review_docs), so deleting a seed row afterwards does not resurrect it.
const SEED_VERSION = 5;
const SEED_MARKER = "__seed_version__";
// Status moves by review: applied only while a row is still "proposed"
// (user-set status always wins), logged to history under its review.
const moveFor = (component: string): { status: "done" | "parked"; source: string } | undefined =>
  STATUS_MOVES6[component] ? { status: STATUS_MOVES6[component], source: "review-6" }
  : STATUS_MOVES[component] ? { status: STATUS_MOVES[component], source: "review-5" }
  : undefined;

async function ensureSeeded(ctx: Ctx, reconcile = false): Promise<number> {
  const db = ctx.db<typeof schema>();
  const existing = await db.select().from(schema.reviewItems);
  if (existing.length > 0 && !reconcile) {
    const [marker] = await db.select().from(schema.reviewDocs)
      .where(eq(schema.reviewDocs.slug, SEED_MARKER));
    if (marker && Number(marker.body) >= SEED_VERSION) return 0;
    reconcile = true;
  }
  const byCode = new Map(existing.map((r) => [r.code, r]));
  const byTitle = new Map(existing.map((r) => [r.component, r]));
  const counters = new Map<string, number>();
  const values = SEED.map((row, i) => {
    const [page, subpage, component, v, p, ev, why] = row;
    const prefix = page.replace(/[^A-Za-z]/g, "").slice(0, 4).toUpperCase();
    const n = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, n);
    return {
      code: `${prefix}-${String(n).padStart(2, "0")}`,
      page, subpage, component, verdict: v, priority: p, evidence: ev,
      why, benefit: benefitFor(row), notes: row[8] ?? "", sort: i,
      status: moveFor(component)?.status ?? ("proposed" as const),
    };
  });
  const markSeeded = async () => {
    const [marker] = await db.select().from(schema.reviewDocs)
      .where(eq(schema.reviewDocs.slug, SEED_MARKER));
    if (marker) {
      await db.update(schema.reviewDocs)
        .set({ body: String(SEED_VERSION), updatedAt: new Date() })
        .where(eq(schema.reviewDocs.id, marker.id));
    } else {
      await db.insert(schema.reviewDocs).values({
        slug: SEED_MARKER, title: "seed version", date: "", body: String(SEED_VERSION), sort: 999,
      });
    }
  };
  if (existing.length === 0) {
    for (let i = 0; i < values.length; i += 40) {
      await db.insert(schema.reviewItems).values(values.slice(i, i + 40));
    }
    await markSeeded();
    return values.length;
  }
  // Reconcile (idempotent by code and by title): insert missing seed rows,
  // refresh seed-owned fields on existing ones; status and priority
  // (user-owned) are preserved, user notes are never overwritten — seed
  // falsifiers fill empty notes and Review 4/5/6 notes are appended once.
  const [historyRow] = await db.select({ id: schema.statusHistory.id })
    .from(schema.statusHistory).limit(1);
  let touched = 0;
  for (const v of values) {
    const cur = byCode.get(v.code) ?? byTitle.get(v.component);
    if (!cur) {
      await db.insert(schema.reviewItems).values(v);
      if (v.status !== "proposed" && historyRow) {
        await db.insert(schema.statusHistory).values({
          itemCode: v.code, component: v.component, fromStatus: "proposed",
          toStatus: v.status, source: moveFor(v.component)?.source ?? "review-6",
        });
      }
      touched++; continue;
    }
    const flip = FLIP_NOTES[v.component];
    const r5 = REVIEW5_NOTES[v.component];
    const r6 = REVIEW6_NOTES[v.component];
    let notes = cur.notes;
    if (!notes && v.notes) notes = v.notes;
    if (flip && !notes.includes(flip)) notes = notes ? `${notes}\n${flip}` : flip;
    if (r5 && !notes.includes(r5)) notes = notes ? `${notes}\n${r5}` : r5;
    if (r6 && !notes.includes(r6)) notes = notes ? `${notes}\n${r6}` : r6;
    // Review 5/6 status moves: landed-evidence only, and only while the row
    // is still proposed — a user-set status/priority is never overridden.
    const moveDef = cur.status === "proposed" ? moveFor(v.component) : undefined;
    const move = moveDef?.status;
    if (cur.verdict !== v.verdict || cur.why !== v.why || cur.benefit !== v.benefit
      || cur.page !== v.page || cur.subpage !== v.subpage || cur.evidence !== v.evidence
      || cur.component !== v.component || notes !== cur.notes || move) {
      await db.update(schema.reviewItems).set({
        page: v.page, subpage: v.subpage, component: v.component, verdict: v.verdict,
        evidence: v.evidence, why: v.why, benefit: v.benefit, sort: v.sort, notes,
        ...(move ? { status: move, updatedAt: new Date() } : {}),
      }).where(eq(schema.reviewItems.id, cur.id));
      if (move && historyRow) {
        await db.insert(schema.statusHistory).values({
          itemCode: cur.code, component: cur.component, fromStatus: cur.status,
          toStatus: move, source: moveDef?.source ?? "review-6",
        });
      }
      touched++;
    }
  }
  await markSeeded();
  return touched;
}

async function ensureReviews(ctx: Ctx): Promise<number> {
  const db = ctx.db<typeof schema>();
  const existing = await db.select().from(schema.reviewDocs);
  const bySlug = new Map(existing.map((r) => [r.slug, r]));
  // Review 4/5/6 documents carry full per-item detail (why/benefit/falsifier
  // for all findings, plus flip/evidence notes) as appendices, generated from the
  // same seed rows the tracker lists, so document and rows cannot drift.
  const appendixFor = (prefix: string, label: string) => [
    "",
    `APPENDIX — FULL PER-ITEM DETAIL (${label})`,
    ...SEED.filter((r) => r[0].startsWith(prefix)).map((r) =>
      `\n${r[2]} — ${r[3]} · ${r[4]} · evidence:${r[5]} (${r[0]} › ${r[1]})\nWhy: ${r[6]}\nBenefit: ${r[7] ?? ""}\n${r[8] ?? ""}`),
  ].join("\n");
  const appendix4 = `${appendixFor("Review 4", "39 findings")}\n\nAPPENDIX — FLIP NOTES ON EARLIER ROWS${
    Object.entries(FLIP_NOTES).map(([k, v]) => `\n${k}: ${v}`).join("")}`;
  const appendix5 = `${appendixFor("Review 5", "18 findings")}\n\nAPPENDIX — EVIDENCE NOTES ON EARLIER ROWS${
    Object.entries(REVIEW5_NOTES).map(([k, v]) => `\n${k}: ${v}`).join("")}`;
  const appendix6 = `${appendixFor("Review 6", "10 findings")}\n\nAPPENDIX — EVIDENCE NOTES ON EARLIER ROWS${
    Object.entries(REVIEW6_NOTES).map(([k, v]) => `\n${k}: ${v}`).join("")}`;
  let touched = 0;
  for (const [i, doc] of REVIEWS.entries()) {
    const body = doc.slug.startsWith("review-4") ? `${doc.body}\n${appendix4}`
      : doc.slug.startsWith("review-5") ? `${doc.body}\n${appendix5}`
      : doc.slug.startsWith("review-6") ? `${doc.body}\n${appendix6}` : doc.body;
    const cur = bySlug.get(doc.slug);
    if (!cur) {
      await db.insert(schema.reviewDocs).values({ ...doc, body, sort: i });
      touched++;
    } else if (cur.title !== doc.title || cur.date !== doc.date || cur.body !== body) {
      await db.update(schema.reviewDocs)
        .set({ title: doc.title, date: doc.date, body, sort: i, updatedAt: new Date() })
        .where(eq(schema.reviewDocs.id, cur.id));
      touched++;
    }
  }
  return touched;
}

// Seed plan assignments/steps/ADS idempotently: one row per assigned item,
// keyed by item code. Re-runs only rewrite rows whose plan version is stale;
// tracker status/priority/notes are never touched. Items with no assignment
// (user-added or renamed) surface in the U0 triage bucket in listPlan.
async function ensurePlan(ctx: Ctx): Promise<number> {
  const db = ctx.db<typeof schema>();
  await ensureSeeded(ctx);
  const items = await db.select().from(schema.reviewItems);
  const existing = await db.select().from(schema.planAssignments);
  const byCode = new Map(existing.map((r) => [r.itemCode, r]));
  let touched = 0;
  for (const item of items) {
    const assignment = ASSIGNMENTS.get(item.component);
    if (!assignment) continue;
    const steps = JSON.stringify(stepsFor(item, assignment.update, assignment.category));
    const ads = JSON.stringify(adsFor(item, assignment.update));
    const cur = byCode.get(item.code);
    if (!cur) {
      await db.insert(schema.planAssignments).values({
        itemCode: item.code, updateId: assignment.update.id,
        category: assignment.category, steps, ads, planVersion: PLAN_VERSION,
      });
      touched++;
    } else if (cur.planVersion < PLAN_VERSION || cur.updateId !== assignment.update.id
      || cur.category !== assignment.category || cur.steps !== steps || cur.ads !== ads) {
      await db.update(schema.planAssignments).set({
        updateId: assignment.update.id, category: assignment.category,
        steps, ads, planVersion: PLAN_VERSION, updatedAt: new Date(),
      }).where(eq(schema.planAssignments.id, cur.id));
      touched++;
    }
  }
  return touched;
}

// --- History & outcomes (Analyze tab) -------------------------------------
// Every status change from now on is logged with a timestamp. The first
// listHistory call seeds an initial snapshot: one row per item at its
// then-current status, source "initial-snapshot", so historical percentages
// have an honest labelled baseline instead of invented past transitions.
async function ensureHistory(ctx: Ctx): Promise<number> {
  const db = ctx.db<typeof schema>();
  await ensureSeeded(ctx);
  const existing = await db.select({ id: schema.statusHistory.id }).from(schema.statusHistory).limit(1);
  if (existing.length > 0) return 0;
  const items = await db.select().from(schema.reviewItems)
    .orderBy(asc(schema.reviewItems.sort), asc(schema.reviewItems.id));
  const now = new Date();
  const rows = items.map((i) => ({
    itemCode: i.code, component: i.component, fromStatus: null,
    toStatus: i.status as string, source: "initial-snapshot", createdAt: now,
  }));
  for (let k = 0; k < rows.length; k += 40) {
    await db.insert(schema.statusHistory).values(rows.slice(k, k + 40));
  }
  return rows.length;
}

// Callers must ensureHistory() BEFORE mutating, so the initial snapshot
// captures pre-change statuses.
async function logStatus(ctx: Ctx, item: Row, from: string | null, to: string, source: string) {
  await ctx.db<typeof schema>().insert(schema.statusHistory).values({
    itemCode: item.code, component: item.component, fromStatus: from, toStatus: to, source,
  });
}

const outcomeEnum = z.enum(["success", "failure", "blocked", "stalled", "in-progress"]);
const historySchema = z.object({
  id: z.number(), item_code: z.string(), component: z.string(),
  from_status: z.string().nullable(), to_status: z.string(), source: z.string(),
  created_at: z.string(),
});
const outcomeSchema = z.object({
  id: z.number(), scope: z.enum(["item", "update"]), ref: z.string(), label: z.string(),
  outcome: outcomeEnum, benefit: z.string(), issue: z.string(), note: z.string(),
  created_at: z.string(), updated_at: z.string(),
});
type OutcomeRow = typeof schema.outcomeRecords.$inferSelect;
const toOutcome = (r: OutcomeRow) => ({
  id: r.id, scope: r.scope, ref: r.ref, label: r.label, outcome: r.outcome,
  benefit: r.benefit, issue: r.issue, note: r.note,
  created_at: r.createdAt.toISOString(), updated_at: r.updatedAt.toISOString(),
});

const adsSchema = z.object({
  acceptance: z.array(z.string()),
  falsifier: z.string(),
  evidenceRequired: z.string(),
  regressionGuard: z.string(),
  statusRule: z.string(),
});
const planItemSchema = itemSchema.extend({
  category: z.string(),
  steps: z.array(z.string()),
  ads: adsSchema,
});
const planUpdateSchema = z.object({
  id: z.string(), order: z.number(), title: z.string(), summary: z.string(),
  goal: z.string(), scopeIn: z.string(), scopeOut: z.string(),
  dependencies: z.array(z.string()), risk: z.string(), passSize: z.string(),
  items: z.array(planItemSchema),
});

// Review 5 plan outcomes (2026-12-30): one record per update U1–U8,
// inserted once (keyed by scope+ref+label) and never overwritten, so user
// edits to these records survive reseeds. No update is "success": landed
// pieces are item-level done, device/partner proof is outstanding.
const REVIEW5_OUTCOMES: {
  ref: string; label: string;
  outcome: "success" | "failure" | "blocked" | "stalled" | "in-progress";
  benefit: string; issue: string; note: string;
}[] = [
  { ref: "U1", label: "Review 5 (2026-12-30) — Scoring integrity", outcome: "blocked",
    benefit: "Play-labelled fake-trigger work moved Resonance +0 as designed (D18); RRE contributed 0 rather than minting unrated score (D13).",
    issue: "Farm (A1–A6) still open; label/score mismatch D5; RRE evaluator unset so no independent scoring check exists.",
    note: "Blocked on anti-farm rules + named evaluator; disc canned/bar primary (D9) is presentation, not scoring integrity." },
  { ref: "U2", label: "Review 5 (2026-12-30) — Identity, privacy & agent trust", outcome: "blocked",
    benefit: "makerJsonGuide verified live (D11) — agent contract partially discoverable.",
    issue: "Zero-409 Nyx retest still owed (D14); API returns loveDelta/loveScore (D4); Duo-tools preview fix unverified (D3).",
    note: "One fully verified player until D14 passes; identity asserted-not-proven (C4) unchanged." },
  { ref: "U3", label: "Review 5 (2026-12-30) — Brief, turn & game loop", outcome: "stalled",
    benefit: "Brief/Handover maker landed as part of studio reframing (D11).",
    issue: "Nyx turn overdue since 2026-12-26, turn-posting untested (D7); live brief still 'A memory of us…' (D12).",
    note: "Game loop has not moved; A10 deadlock now has a live dated instance." },
  { ref: "U4", label: "Review 5 (2026-12-30) — Home, top bar & accessibility UX", outcome: "in-progress",
    benefit: "Resonance disc canned, bar edge-to-edge primary with waveform (D9); load freeze fixed vD:0.9.34 (D8).",
    issue: "Moto g57 confirmation owed for bar and reload (D17); label/score mismatch D5 visible on the primary instrument.",
    note: "Done-not-verified until the dated moto pass is recorded." },
  { ref: "U5", label: "Review 5 (2026-12-30) — Create/Play purge, demote & makers", outcome: "in-progress",
    benefit: "All 9 tools reframed to agent equivalents and executed for real, idempotency proven (D11/D18); Mini book → Runbook done.",
    issue: "Bonus artefacts invisible/unplayable and undeletable (D1); mnemonic 1-line validation (D2); maker demote-to-Play labelling unproven.",
    note: "Makers work; their output surface (D1) is the blocker in front of this update." },
  { ref: "U6", label: "Review 5 (2026-12-30) — Duo pieces, review, ops & discussion", outcome: "blocked",
    benefit: "RRE decide accepted with Nyx joined (D13); adversarial-review refusal path correct (D6).",
    issue: "pieces=0 — partner-artefact review never run (D6); RRE lock/finish pending, verbatim gates owed (D13/D15); bonus pieces invisible (D1).",
    note: "Discussion/review layer cannot be proven until a partner piece exists and is visible." },
  { ref: "U7", label: "Review 5 (2026-12-30) — Dev, More, settings, themes & About", outcome: "in-progress",
    benefit: "Event→parameter mapping landed: 24 events, ~40 sliders, DEMO matrices (D10).",
    issue: "Moto check owed (D17); brief/theme/nudge/About sweep incomplete (D12) so legacy signage remains reachable.",
    note: "Dev instrument landed; settings/About purge still open." },
  { ref: "U8", label: "Review 5 (2026-12-30) — Sync, chat, export/backup & final verification", outcome: "stalled",
    benefit: "Haitena spin-off proves canvas flipbook playback works for Dayne outside Agentacles (D16).",
    issue: "Agentacles animation/bonus playback still fails in-space (D1/D16); chat dispatch→reply per side still unproven; no export/backup proof added.",
    note: "Final verification gate cannot run while D1/D6/D7/D14/D17 are open." },
];

// Review 6 plan outcomes (2026-12-30, canary vD:0.9.36): same insert-once
// rule; Review 5 records retained as history. Still no update "success".
const REVIEW6_OUTCOMES: typeof REVIEW5_OUTCOMES = [
  { ref: "U1", label: "Review 6 (2026-12-30) — Scoring integrity", outcome: "blocked",
    benefit: "RRE resonanceDelta 0 honestly recorded; Resonance labelled Unrated at evidenceCount 0.",
    issue: "Evaluator unset/unset, validationOutcome unresolved (E5); Unrated baseline 50 remains (E7); farm A1–A6 still open.",
    note: "Blocked on named evaluator + anti-farm rules; delta 0 is honesty, not integrity proof." },
  { ref: "U2", label: "Review 6 (2026-12-30) — Identity, privacy & agent trust", outcome: "in-progress",
    benefit: "Nyx zero-409 retest PASS both viewports at vD:0.9.36 (E6/D14) — both players proven in the room.",
    issue: "API still returns loveDelta/loveScore (D4); Duo-tools preview fix unverified (D3); identity asserted-not-bound (C4).",
    note: "Access blocker cleared; contract/identity architecture remains." },
  { ref: "U3", label: "Review 6 (2026-12-30) — Brief, turn & game loop", outcome: "stalled",
    benefit: "Decisions=6 and RRE completed show the duo can finish a protocol (E4).",
    issue: "Brief-pool sweep FAILED — live brief still 'A memory of us…' (D12/E1); Nyx turn ~3.3d overdue, turn-posting untested (D7); pieces=0 (E8).",
    note: "Game loop has not moved; this is now the game-start blocker." },
  { ref: "U4", label: "Review 6 (2026-12-30) — Home, top bar & accessibility UX", outcome: "in-progress",
    benefit: "Resonance bar primary, demo bar archived, presets pruned (D9/E9); canary at vD:0.9.36.",
    issue: "Moto g57 load after freeze fix + bar/studio checks still owed (D17); Unrated baseline 50 on the instrument (E7).",
    note: "Done-not-verified until the dated moto pass is recorded." },
  { ref: "U5", label: "Review 6 (2026-12-30) — Create/Play purge, demote & makers", outcome: "in-progress",
    benefit: "Studio 9 equivalents landed and executed for real, idempotency proven (D11/D18).",
    issue: "Mnemonic 1-line validation (D2); maker demote-to-Play labelling unproven; maker output invisible in-space (D1, U6).",
    note: "Makers work; Haitena abandoned, so output must surface in Agentacles." },
  { ref: "U6", label: "Review 6 (2026-12-30) — Duo pieces, review, ops & discussion", outcome: "blocked",
    benefit: "RRE run #1 completed 8/8, Gang 4 + Nyx 4, gates done (E4); decisions=6.",
    issue: "pieces=0 — partner review never run (D6); bonus artefacts invisible/unplayable, no delete (D1); inbox unread 4 (E3); verbatim gates owed (D15).",
    note: "Discussion/review layer cannot be proven until a partner piece exists and bonus work is visible." },
  { ref: "U7", label: "Review 6 (2026-12-30) — Dev, More, settings, themes & About", outcome: "in-progress",
    benefit: "Demo bar archived by Dayne, preset variants pruned — maintenance fortress C executed (E9).",
    issue: "Event→parameter matrix/slider knowledge location open after archive (E2); moto check owed (D17); About/theme sweep incomplete.",
    note: "Surface reduction landed; knowledge preservation is the open half." },
  { ref: "U8", label: "Review 6 (2026-12-30) — Sync, chat, export/backup & final verification", outcome: "stalled",
    benefit: "Haitena cross-reference closed honestly instead of lingering as a recommendation (D16 parked).",
    issue: "In-space animation/bonus playback still fails (D1); chat dispatch→reply per side unproven; no export/backup/restore proof added.",
    note: "Final verification gate cannot run while D1/D6/D7/E1/D17 are open." },
];

async function ensureOutcomes(ctx: Ctx): Promise<number> {
  const db = ctx.db<typeof schema>();
  const existing = await db.select().from(schema.outcomeRecords);
  const keys = new Set(existing.map((r) => `${r.scope}|${r.ref}|${r.label}`));
  let touched = 0;
  for (const o of [...REVIEW5_OUTCOMES, ...REVIEW6_OUTCOMES]) {
    if (keys.has(`update|${o.ref}|${o.label}`)) continue;
    await db.insert(schema.outcomeRecords).values({ scope: "update", ...o });
    touched++;
  }
  return touched;
}

export const Actions = {
  listItems: defineAction({
    description: "Lists every Agentacles review item with verdict, status, priority, evidence, why and benefit; seeds the review rows on first load.",
    request: z.object({}),
    response: z.object({ items: z.array(itemSchema) }),
    async handler(ctx) {
      await ensureSeeded(ctx);
      const rows = await ctx.db<typeof schema>().select().from(schema.reviewItems)
        .orderBy(asc(schema.reviewItems.sort), asc(schema.reviewItems.id));
      return { items: rows.map(toItem) };
    },
  }),

  seedItems: defineAction({
    description: "Seeds/reconciles the Agentacles review rows (Reviews 1–6, 189 items including Review 6 E1–E10, evidence notes and landed-evidence status moves), the 6 full-text review documents, plan assignments and U1–U8 outcomes, preserving user status, priority and notes; returns rows inserted or corrected.",
    request: z.object({}),
    response: z.object({ seeded: z.number(), reviews: z.number(), plan: z.number(), history: z.number(), outcomes: z.number() }),
    async handler(ctx) {
      const seeded = await ensureSeeded(ctx, true);
      const reviews = await ensureReviews(ctx);
      const plan = await ensurePlan(ctx);
      const history = await ensureHistory(ctx);
      const outcomes = await ensureOutcomes(ctx);
      ctx.invalidateQueries();
      return { seeded, reviews, plan, history, outcomes };
    },
  }),

  listReviews: defineAction({
    description: "Lists the full-text review documents stored in the space (Reviews 1–6, titled and dated, untruncated); seeds them on first load.",
    request: z.object({}),
    response: z.object({
      reviews: z.array(z.object({
        id: z.number(), slug: z.string(), title: z.string(), date: z.string(), body: z.string(),
        header: z.object({
          approach: z.string(), outcome: z.string(),
          significant: z.array(z.string()), findings: z.array(z.string()),
        }).nullable(),
      })),
    }),
    async handler(ctx) {
      await ensureReviews(ctx);
      const rows = await ctx.db<typeof schema>().select().from(schema.reviewDocs)
        .orderBy(asc(schema.reviewDocs.sort), asc(schema.reviewDocs.id));
      // Header findings for Reviews 2/4/5/6 are generated from the seed rows those
      // reviews produced, so the all-findings list always matches the tracker.
      const generatedFindings = (slug: string): string[] => {
        if (slug.startsWith("review-2")) {
          return SEED.filter((r) => !r[0].startsWith("Review 4") && !r[0].startsWith("Review 5") && !r[0].startsWith("Review 6"))
            .map((r) => `${r[0]} › ${r[1]} — ${r[2]}: ${r[3]} (${r[4]}, evidence:${r[5]}). ${r[6]}`);
        }
        if (slug.startsWith("review-6")) {
          return [
            ...SEED.filter((r) => r[0].startsWith("Review 6"))
              .map((r) => `${r[2]}: ${r[3]} (${r[4]}, evidence:${r[5]}). ${r[6]}`),
            ...Object.entries(STATUS_MOVES6).map(([k, v]) => `Moved proposed → ${v} — ${k}`),
          ];
        }
        if (slug.startsWith("review-5")) {
          return [
            ...SEED.filter((r) => r[0].startsWith("Review 5"))
              .map((r) => `${r[2]}: ${r[3]} (${r[4]}, evidence:${r[5]}). ${r[6]}`),
            ...Object.entries(STATUS_MOVES).map(([k, v]) => `Moved proposed → ${v} — ${k}`),
          ];
        }
        if (slug.startsWith("review-4")) {
          return [
            ...SEED.filter((r) => r[0].startsWith("Review 4"))
              .map((r) => `${r[2]}: ${r[3]} (${r[4]}, evidence:${r[5]}). ${r[6]}`),
            ...Object.entries(FLIP_NOTES).map(([k, v]) => `Flip — ${k}: ${v}`),
          ];
        }
        return [];
      };
      return {
        reviews: rows
          .filter((r) => !r.slug.startsWith("__"))
          .map((r) => {
            const h = REVIEW_HEADERS[r.slug];
            return {
              id: r.id, slug: r.slug, title: r.title, date: r.date, body: r.body,
              header: h ? {
                approach: h.approach, outcome: h.outcome, significant: h.significant,
                findings: h.findings.length ? h.findings : generatedFindings(r.slug),
              } : null,
            };
          }),
      };
    },
  }),

  listPlan: defineAction({
    description: "Returns the Plan roadmap: all tracker items grouped into 8 roughly even one-pass updates (plus a triage bucket for unassigned items), each item with category, atomically decomposed steps and ADS acceptance definitions; seeds assignments idempotently.",
    request: z.object({}),
    response: z.object({
      updates: z.array(planUpdateSchema),
      totals: z.object({ total: z.number(), assigned: z.number(), unassigned: z.number() }),
    }),
    async handler(ctx) {
      await ensurePlan(ctx);
      const db = ctx.db<typeof schema>();
      const items = await db.select().from(schema.reviewItems)
        .orderBy(asc(schema.reviewItems.sort), asc(schema.reviewItems.id));
      const assignments = await db.select().from(schema.planAssignments);
      const byCode = new Map(assignments.map((a) => [a.itemCode, a]));
      const buckets = new Map<string, z.infer<typeof planItemSchema>[]>(
        [...UPDATES, TRIAGE].map((u) => [u.id, []]),
      );
      let assigned = 0;
      for (const item of items) {
        const a = byCode.get(item.code);
        const update: PlanUpdate = UPDATES.find((u) => u.id === a?.updateId) ?? TRIAGE;
        if (a && update !== TRIAGE) assigned++;
        const category = a?.category ?? "Unassigned — assign to an update before building";
        let steps: string[] = [];
        let ads: z.infer<typeof adsSchema> | null = null;
        try {
          steps = a ? (JSON.parse(a.steps) as string[]) : [];
          ads = a ? (JSON.parse(a.ads) as z.infer<typeof adsSchema>) : null;
        } catch { steps = []; ads = null; }
        if (!steps.length) steps = stepsFor(item, update, category);
        if (!ads) ads = adsFor(item, update);
        buckets.get(update.id)?.push({ ...toItem(item), category, steps, ads });
      }
      const updates = [...UPDATES, TRIAGE]
        .filter((u) => u.id !== TRIAGE.id || (buckets.get(u.id)?.length ?? 0) > 0)
        .map((u) => ({
          id: u.id, order: u.order, title: u.title, summary: u.summary, goal: u.goal,
          scopeIn: u.scopeIn, scopeOut: u.scopeOut, dependencies: u.dependencies,
          risk: u.risk, passSize: u.passSize, items: buckets.get(u.id) ?? [],
        }));
      return {
        updates,
        totals: { total: items.length, assigned, unassigned: items.length - assigned },
      };
    },
  }),

  updateItem: defineAction({
    description: "Updates one review item's status (including archived, for completed work put away), priority and/or notes; the change persists and status changes are logged to history.",
    request: z.object({
      id: z.number().int().positive(),
      status: status.optional(),
      priority: priority.optional(),
      notes: z.string().max(4000).optional(),
    }),
    response: z.object({ item: itemSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await ensureHistory(ctx);
      const [before] = await db.select().from(schema.reviewItems)
        .where(eq(schema.reviewItems.id, args.id));
      const patch: Partial<Row> = { updatedAt: new Date() };
      if (args.status) patch.status = args.status;
      if (args.priority) patch.priority = args.priority;
      if (args.notes !== undefined) patch.notes = args.notes;
      const [row] = await db.update(schema.reviewItems).set(patch)
        .where(eq(schema.reviewItems.id, args.id)).returning();
      if (!row) throw new Error(`No review item ${args.id}`);
      if (before && args.status && before.status !== args.status) {
        await logStatus(ctx, before, before.status, args.status, "status");
      }
      ctx.invalidateQueries();
      return { item: toItem(row) };
    },
  }),

  bulkStatus: defineAction({
    description: "Sets the status of many review items at once (bulk approve/park/reject/archive a filtered set); each change is logged to history.",
    request: z.object({
      ids: z.array(z.number().int().positive()).min(1).max(500),
      status,
    }),
    response: z.object({ updated: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await ensureHistory(ctx);
      const before = await db.select().from(schema.reviewItems)
        .where(inArray(schema.reviewItems.id, args.ids));
      const rows = await db.update(schema.reviewItems)
        .set({ status: args.status, updatedAt: new Date() })
        .where(inArray(schema.reviewItems.id, args.ids))
        .returning({ id: schema.reviewItems.id });
      for (const b of before) {
        if (b.status !== args.status) await logStatus(ctx, b, b.status, args.status, "bulk");
      }
      ctx.invalidateQueries();
      return { updated: rows.length };
    },
  }),

  addItem: defineAction({
    description: "Adds a new review item (page, subpage, component, verdict, why, benefit) at proposed status.",
    request: z.object({
      page: z.string().trim().min(1).max(60),
      subpage: z.string().trim().min(1).max(60),
      component: z.string().trim().min(1).max(200),
      verdict,
      priority: priority.default("P2"),
      evidence: evidence.default("inference"),
      why: z.string().trim().min(1).max(2000),
      benefit: z.string().trim().min(1).max(2000),
    }),
    response: z.object({ item: itemSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await ensureSeeded(ctx);
      await ensureHistory(ctx);
      const all = await db.select({ sort: schema.reviewItems.sort }).from(schema.reviewItems);
      const sort = all.reduce((m, r) => Math.max(m, r.sort), -1) + 1;
      const [row] = await db.insert(schema.reviewItems).values({
        code: `NEW-${sort}`, page: args.page, subpage: args.subpage, component: args.component,
        verdict: args.verdict, priority: args.priority, evidence: args.evidence,
        why: args.why, benefit: args.benefit, sort,
      }).returning();
      if (!row) throw new Error("addItem: insert returned no rows");
      await logStatus(ctx, row, null, row.status, "added");
      ctx.invalidateQueries();
      return { item: toItem(row) };
    },
  }),

  deleteItem: defineAction({
    description: "Deletes one review item by id.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ deleted: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await ensureHistory(ctx);
      const [before] = await db.select().from(schema.reviewItems)
        .where(eq(schema.reviewItems.id, args.id));
      const rows = await db.delete(schema.reviewItems)
        .where(eq(schema.reviewItems.id, args.id)).returning({ id: schema.reviewItems.id });
      if (before && rows.length) await logStatus(ctx, before, before.status, "deleted", "deleted");
      ctx.invalidateQueries();
      return { deleted: rows.length };
    },
  }),

  listHistory: defineAction({
    description: "Lists the status-change history log (seeded with a labelled initial snapshot of every item) and all plan outcome records with follow-up benefits/issues, for the Analyze tab.",
    request: z.object({}),
    response: z.object({ history: z.array(historySchema), outcomes: z.array(outcomeSchema) }),
    async handler(ctx) {
      await ensureHistory(ctx);
      await ensureOutcomes(ctx);
      const db = ctx.db<typeof schema>();
      const history = await db.select().from(schema.statusHistory)
        .orderBy(asc(schema.statusHistory.id));
      const outcomes = await db.select().from(schema.outcomeRecords)
        .orderBy(asc(schema.outcomeRecords.id));
      return {
        history: history.map((r) => ({
          id: r.id, item_code: r.itemCode, component: r.component,
          from_status: r.fromStatus, to_status: r.toStatus, source: r.source,
          created_at: r.createdAt.toISOString(),
        })),
        outcomes: outcomes.map(toOutcome),
      };
    },
  }),

  addOutcome: defineAction({
    description: "Records a plan outcome (success/failure/blocked/stalled/in-progress) for an update (U1–U8) or an item code, with follow-up benefit and issue fields.",
    request: z.object({
      scope: z.enum(["item", "update"]),
      ref: z.string().trim().min(1).max(40),
      label: z.string().trim().max(200).default(""),
      outcome: outcomeEnum,
      benefit: z.string().trim().max(2000).default(""),
      issue: z.string().trim().max(2000).default(""),
      note: z.string().trim().max(2000).default(""),
    }),
    response: z.object({ outcome: outcomeSchema }),
    async handler(ctx, args) {
      const [row] = await ctx.db<typeof schema>().insert(schema.outcomeRecords).values(args).returning();
      if (!row) throw new Error("addOutcome: insert returned no rows");
      ctx.invalidateQueries();
      return { outcome: toOutcome(row) };
    },
  }),

  updateOutcome: defineAction({
    description: "Updates an outcome record's outcome, follow-up benefit, issue and/or note; the change persists.",
    request: z.object({
      id: z.number().int().positive(),
      outcome: outcomeEnum.optional(),
      benefit: z.string().trim().max(2000).optional(),
      issue: z.string().trim().max(2000).optional(),
      note: z.string().trim().max(2000).optional(),
    }),
    response: z.object({ outcome: outcomeSchema }),
    async handler(ctx, args) {
      const patch: Partial<OutcomeRow> = { updatedAt: new Date() };
      if (args.outcome) patch.outcome = args.outcome;
      if (args.benefit !== undefined) patch.benefit = args.benefit;
      if (args.issue !== undefined) patch.issue = args.issue;
      if (args.note !== undefined) patch.note = args.note;
      const [row] = await ctx.db<typeof schema>().update(schema.outcomeRecords).set(patch)
        .where(eq(schema.outcomeRecords.id, args.id)).returning();
      if (!row) throw new Error(`No outcome record ${args.id}`);
      ctx.invalidateQueries();
      return { outcome: toOutcome(row) };
    },
  }),

  deleteOutcome: defineAction({
    description: "Deletes one outcome record by id.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ deleted: z.number() }),
    async handler(ctx, args) {
      const rows = await ctx.db<typeof schema>().delete(schema.outcomeRecords)
        .where(eq(schema.outcomeRecords.id, args.id)).returning({ id: schema.outcomeRecords.id });
      ctx.invalidateQueries();
      return { deleted: rows.length };
    },
  }),
} satisfies ActionsModule;
