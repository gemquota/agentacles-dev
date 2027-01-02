import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";

type Plan = ApiResponse<typeof api, "listPlan">;
type Update = Plan["updates"][number];
type PlanItem = Update["items"][number];
type Status = PlanItem["status"];
type Verdict = PlanItem["verdict"];

const STATUSES: Status[] = ["proposed", "approved", "building", "done", "verified", "rejected", "parked", "archived"];
const VCOLOR: Record<Verdict, string> = {
  keep: "var(--keep)", fix: "var(--fix)", demote: "var(--demote)", cut: "var(--cut)", merge: "var(--merge)",
};
const VERDICTS: Verdict[] = ["keep", "fix", "demote", "cut", "merge"];
const OHEX: Record<string, string> = {
  success: "#059669", failure: "#dc2626", blocked: "#ea580c", stalled: "#9333ea", "in-progress": "#2563eb",
};

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function itemMd(i: PlanItem): string {
  return [
    `#### ${i.code} ${i.component}`,
    `- ${i.page} › ${i.subpage} · category: ${i.category} · verdict: ${i.verdict} · priority: ${i.priority} · evidence: ${i.evidence} · status: ${i.status}`,
    `- Why: ${i.why}`,
    `- Benefit: ${i.benefit}`,
    ...(i.notes ? [`- Notes/flips: ${i.notes}`] : []),
    `- Atomic steps:`,
    ...i.steps.map((s, n) => `  ${n + 1}. ${s}`),
    `- ADS — Acceptance Definitions:`,
    ...i.ads.acceptance.map((a) => `  - Accept when: ${a}`),
    `  - Falsifier/test: ${i.ads.falsifier}`,
    `  - Evidence required: ${i.ads.evidenceRequired}`,
    `  - Regression guard: ${i.ads.regressionGuard}`,
    `  - Status transition: ${i.ads.statusRule}`,
  ].join("\n");
}

function updateMd(u: Update): string {
  const cats = [...new Set(u.items.map((i) => i.category))];
  return [
    `## ${u.id} — ${u.title} (${u.items.length} items)`,
    ``,
    u.summary,
    ``,
    `- Goal: ${u.goal}`,
    `- Scope in: ${u.scopeIn}`,
    `- Scope out: ${u.scopeOut}`,
    `- Dependencies: ${u.dependencies.join(" ")}`,
    `- Risk: ${u.risk}`,
    `- Pass size: ${u.passSize}`,
    ``,
    ...cats.flatMap((c) => [
      `### ${c} (${u.items.filter((i) => i.category === c).length})`,
      ``,
      ...u.items.filter((i) => i.category === c).map(itemMd),
      ``,
    ]),
  ].join("\n");
}

export function planMd(plan: Plan): string {
  return [
    `# Agentacles — Plan roadmap (${plan.totals.total} items, ${plan.totals.assigned} assigned, ${plan.totals.unassigned} unassigned)`,
    ``,
    `8 roughly even updates, each one large inference pass / one builder edit, in dependency order. Every tracker item appears exactly once, with atomically decomposed steps and full ADS (Acceptance Definitions).`,
    ``,
    `| Update | Items | Summary |`,
    `|---|---|---|`,
    ...plan.updates.map((u) => `| ${u.id} ${u.title} | ${u.items.length} | ${u.summary} |`),
    ``,
    ...plan.updates.map(updateMd),
  ].join("\n");
}

const chip = (active: boolean) =>
  `mono rounded-full border px-3 py-1 text-xs ${active ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] font-bold" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`;

export function PlanTab({
  search,
  statusSel,
  setStatusSel,
}: {
  search: string;
  statusSel: Set<Status>;
  setStatusSel: (s: Set<Status>) => void;
}) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["plan"], queryFn: () => api.listPlan({}) });
  const qHist = useQuery({ queryKey: ["history"], queryFn: () => api.listHistory({}) });
  const outcomes = qHist.data?.outcomes ?? [];
  const [openUpdates, setOpenUpdates] = useState<Set<string>>(new Set(["U1"]));
  const [openItems, setOpenItems] = useState<Set<number>>(new Set());
  const [notice, setNotice] = useState("");
  const update = useMutation({
    mutationFn: (a: { id: number; status: Status }) => api.updateItem(a),
    onSuccess: () => setNotice("Saved."),
    onError: (e) => setNotice(`Save failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["plan"] });
      qc.invalidateQueries({ queryKey: ["items"] });
      qc.invalidateQueries({ queryKey: ["history"] });
    },
  });

  const plan = q.data;
  const needle = search.trim().toLowerCase();
  const match = (i: PlanItem) =>
    (statusSel.size === 0 ? i.status !== "archived" : statusSel.has(i.status)) &&
    (!needle || [i.code, i.component, i.category, i.page, i.subpage, i.verdict, i.priority, i.why]
      .join(" ").toLowerCase().includes(needle));

  const shown = useMemo(() => (plan?.updates ?? []).map((u) => ({
    ...u, shownItems: u.items.filter(match),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [plan, needle, statusSel]);

  if (q.isPending) return <p className="py-10 text-center text-[var(--dim)]">Loading plan…</p>;
  if (q.error || !plan) {
    return <p className="py-10 text-center">Couldn't load plan: {q.error instanceof Error ? q.error.message : "no data"}</p>;
  }

  const sizes = plan.updates.filter((u) => u.id !== "U0").map((u) => `${u.id}:${u.items.length}`).join(" · ");
  const toggle = (set: Set<string>, id: string, apply: (s: Set<string>) => void) => {
    const n = new Set(set);
    if (n.has(id)) n.delete(id); else n.add(id);
    apply(n);
  };

  return (
    <section aria-label="Plan roadmap" className="grid gap-3">
      <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
        <p className="text-sm">
          <strong>{plan.totals.assigned}/{plan.totals.total} items assigned</strong>
          {plan.totals.unassigned > 0 && <> · {plan.totals.unassigned} in triage</>} · 8 updates, each one
          large inference pass, in dependency order. Sizes {sizes} (sum {plan.totals.assigned}).
          Every item appears exactly once with atomic steps + full ADS. Colour encodes verdict/status/outcome
          only — updates are neutral, so no colour here matches a review by relation.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button type="button" className={chip(false)}
            onClick={() => setOpenUpdates(new Set(plan.updates.map((u) => u.id)))}>Expand all updates</button>
          <button type="button" className={chip(false)} onClick={() => setOpenUpdates(new Set())}>Collapse all</button>
          <select aria-label="Filter plan by status"
            value={statusSel.size === 1 ? [...statusSel][0] : "all"}
            onChange={(e) => {
              const v = e.target.value;
              setStatusSel(v === "all" ? new Set() : new Set([v as Status]));
            }}
            className="ml-auto rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs">
            <option value="all">{statusSel.size > 1 ? `${statusSel.size} statuses` : "Any status"}</option>
            {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>
        {notice && <p role="status" className="mt-1 text-sm text-[var(--dim)]">{notice}</p>}
      </div>

      {/* Roadmap overview */}
      <div className="grid gap-2 sm:grid-cols-2" aria-label="Roadmap overview">
        {plan.updates.map((u) => {
          const done = u.items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length;
          const archived = u.items.filter((i) => i.status === "archived").length;
          const verified = u.items.filter((i) => i.status === "verified").length;
          const pct = u.items.length ? Math.round((done / u.items.length) * 100) : 0;
          const p0 = u.items.filter((i) => i.priority === "P0").length;
          return (
            <article key={u.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
              <button type="button" className="w-full text-left" aria-expanded={openUpdates.has(u.id)}
                aria-label={`${openUpdates.has(u.id) ? "Collapse" : "Expand"} ${u.id} ${u.title}`}
                onClick={() => toggle(openUpdates, u.id, setOpenUpdates)}>
                <span className="flex items-start gap-2.5">
                  <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface2)] text-base font-bold text-[var(--dim)]">{u.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="mono block text-xs text-[var(--dim)]">
                      {u.id} · {u.items.length} items · {p0}×P0 · {done} done · {verified} verified{archived > 0 ? ` · ${archived} archived` : ""} · {pct}% complete
                    </span>
                    <span className="block text-sm font-bold">{openUpdates.has(u.id) ? "▾" : "▸"} {u.title}</span>
                  </span>
                </span>
              </button>
              <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="img"
                aria-label={`${u.id} verdict mix: ${VERDICTS.map((v) => `${v} ${u.items.filter((i) => i.verdict === v).length}`).join(", ")}`}>
                {VERDICTS.map((v) => {
                  const n = u.items.filter((i) => i.verdict === v).length;
                  return n > 0 ? (
                    <span key={v} style={{ width: `${(n / Math.max(1, u.items.length)) * 100}%`, background: VCOLOR[v] }} />
                  ) : null;
                })}
              </div>
              <p className="mono mt-1 flex flex-wrap gap-x-2 text-[11px] text-[var(--dim)]">
                {VERDICTS.map((v) => {
                  const n = u.items.filter((i) => i.verdict === v).length;
                  return n > 0 ? <span key={v}><span aria-hidden style={{ color: VCOLOR[v] }}>●</span>{v} {n}</span> : null;
                })}
              </p>
              {outcomes.filter((o) => o.scope === "update" && o.ref === u.id).length > 0 && (
                <>
                  <p className="mono mt-1 flex flex-wrap gap-1 text-[11px]">
                    {outcomes.filter((o) => o.scope === "update" && o.ref === u.id).map((o) => (
                      <span key={o.id} className="rounded-full px-2 py-0.5 font-bold text-white"
                        style={{ background: OHEX[o.outcome] ?? "#64748b" }}>
                        {o.label.match(/Review (\d+)/) ? `R${o.label.match(/Review (\d+)/)?.[1]} ` : ""}{o.outcome}
                      </span>
                    ))}
                  </p>
                  {(() => {
                    const recs = outcomes.filter((o) => o.scope === "update" && o.ref === u.id);
                    const latest = recs[recs.length - 1];
                    return latest ? (
                      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                        <strong className="text-[var(--text)]">Latest ({latest.label.split(" — ")[0]}):</strong>{" "}
                        {latest.benefit} <em>Issue:</em> {latest.issue}
                      </p>
                    ) : null;
                  })()}
                </>
              )}
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar"
                aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${u.id} progress`}>
                <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">{u.summary}</p>
              <p className="mono mt-1 text-xs text-[var(--dim)]">{u.passSize}</p>
            </article>
          );
        })}
      </div>

      {/* Update detail */}
      {shown.map((u) => {
        const open = openUpdates.has(u.id) || !!needle || statusSel.size > 0;
        if (!open) return null;
        const cats = [...new Set(u.shownItems.map((i) => i.category))];
        return (
          <article key={u.id} className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
            <div className="p-3">
              <h2 className="flex items-center gap-2.5 text-base font-bold">
                <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface2)] text-sm font-bold text-[var(--dim)]">{u.id}</span>
                <span>{u.id} — {u.title} <span className="mono text-xs font-normal text-[var(--dim)]">({u.shownItems.length}/{u.items.length} shown)</span></span>
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed">{u.summary}</p>
              <dl className="mt-2 grid gap-1.5 text-xs leading-relaxed sm:grid-cols-2">
                {([
                  ["GOAL", u.goal],
                  ["IN SCOPE", u.scopeIn],
                  ["OUT OF SCOPE", u.scopeOut],
                  ["DEPENDS ON", u.dependencies.join(" ")],
                  ["RISK", u.risk],
                  ["PASS SIZE", u.passSize],
                ] as const).map(([label, text]) => (
                  <div key={label} className="rounded-[var(--radius)] bg-[var(--surface2)] p-2.5">
                    <dt className="mono font-bold text-[var(--dim)]">{label}</dt>
                    <dd className="mt-0.5">{text}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className={`${chip(false)} mt-2`}
                aria-label={`Export ${u.id} plan markdown`}
                onClick={() => download(`agentacles-plan-${u.id.toLowerCase()}.md`, updateMd(u))}>
                Export {u.id} .md
              </button>
            </div>
            {u.shownItems.length === 0 && (
              <p className="border-t border-[var(--border)] p-3 text-sm text-[var(--dim)]">No items in {u.id} match the current search/filter.</p>
            )}
            {cats.map((cat) => (
              <div key={cat} className="border-t border-[var(--border)] p-3">
                <h3 className="mono flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                  <span aria-hidden className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface2)] text-[11px] font-bold text-[var(--dim)]">{u.id}</span>
                  {cat}
                  <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5 font-normal normal-case text-[var(--dim)]">
                    {u.shownItems.filter((i) => i.category === cat).length} item(s)
                  </span>
                </h3>
                <ul className="mt-2 grid gap-1.5">
                  {u.shownItems.filter((i) => i.category === cat).map((i) => {
                    const itemOpen = openItems.has(i.id);
                    return (
                      <li key={i.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)]"
                        style={{ borderLeft: `4px solid ${VCOLOR[i.verdict]}` }}>
                        <div className="flex items-stretch gap-1 p-2">
                          <button type="button" aria-expanded={itemOpen}
                            aria-label={`${itemOpen ? "Collapse" : "Expand"} plan for ${i.component}`}
                            className="min-w-0 flex-1 text-left"
                            onClick={() => setOpenItems((prev) => {
                              const n = new Set(prev);
                              if (n.has(i.id)) n.delete(i.id); else n.add(i.id);
                              return n;
                            })}>
                            <span className="block text-sm font-medium">{itemOpen ? "▾" : "▸"} {i.component}</span>
                            <span className="mono block text-xs text-[var(--dim)]">
                              {i.code} · {i.page} › {i.subpage} · <span className="font-bold" style={{ color: VCOLOR[i.verdict] }}>{i.verdict}</span> · <span className="font-bold" style={{ color: i.priority === "P0" ? "var(--cut)" : i.priority === "P1" ? "var(--fix)" : undefined }}>{i.priority}</span> · {i.evidence} · {i.status} · {i.steps.length} steps + ADS
                            </span>
                          </button>
                          <select aria-label={`Plan status for ${i.component}`} value={i.status}
                            onChange={(e) => update.mutate({ id: i.id, status: e.target.value as Status })}
                            className="max-w-[34%] shrink-0 rounded border border-[var(--border)] bg-[var(--surface)] px-1 py-1 text-xs">
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                        {itemOpen && (
                          <div className="grid gap-2 border-t border-[var(--border)] p-3 text-sm">
                            <p><span className="mono text-xs text-[var(--dim)]">WHY </span>{i.why}</p>
                            <p><span className="mono text-xs text-[var(--dim)]">BENEFIT </span>{i.benefit}</p>
                            {i.notes && <p className="whitespace-pre-wrap"><span className="mono text-xs text-[var(--dim)]">NOTES/FLIPS </span>{i.notes}</p>}
                            <div>
                              <h4 className="mono text-xs font-bold text-[var(--dim)]">ATOMIC STEPS</h4>
                              <ol className="mt-1 list-decimal space-y-1 pl-5">
                                {i.steps.map((s, n) => <li key={n}>{s}</li>)}
                              </ol>
                            </div>
                            <div>
                              <h4 className="mono text-xs font-bold text-[var(--dim)]">ADS — ACCEPTANCE DEFINITIONS</h4>
                              <ul className="mt-1 list-disc space-y-1 pl-5">
                                {i.ads.acceptance.map((a, n) => <li key={n}><strong>Accept when:</strong> {a}</li>)}
                                <li><strong>Falsifier/test:</strong> {i.ads.falsifier}</li>
                                <li><strong>Evidence required:</strong> {i.ads.evidenceRequired}</li>
                                <li><strong>Regression guard:</strong> {i.ads.regressionGuard}</li>
                                <li><strong>Status transition:</strong> {i.ads.statusRule}</li>
                              </ul>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </article>
        );
      })}
    </section>
  );
}
