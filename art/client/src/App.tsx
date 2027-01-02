import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { PlanTab, planMd } from "./PlanTab";
import { AnalyzeTab } from "./AnalyzeTab";
import { TournamentTab, tournamentMd } from "./TournamentTab";

const FIELDS = actionFields<typeof Actions>();

type Item = ApiResponse<typeof api, "listItems">["items"][number];
type ReviewDoc = ApiResponse<typeof api, "listReviews">["reviews"][number];
type Verdict = Item["verdict"];
type Status = Item["status"];

const VERDICTS: Verdict[] = ["keep", "fix", "demote", "cut", "merge"];
const STATUSES: Status[] = ["proposed", "approved", "building", "done", "verified", "rejected", "parked", "archived"];
const PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
const VCOLOR: Record<Verdict, string> = {
  keep: "var(--keep)", fix: "var(--fix)", demote: "var(--demote)", cut: "var(--cut)", merge: "var(--merge)",
};

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
const csvCell = (s: string) => `"${s.replace(/"/g, '""')}"`;

export function App() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["items"], queryFn: () => api.listItems({}) });
  const qReviews = useQuery({ queryKey: ["reviews"], queryFn: () => api.listReviews({}) });
  const [tab, setTab] = useState<"reviews" | "tracker" | "plan" | "analyze" | "tournament">("reviews");
  const [helpOpen, setHelpOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);
  const [popout, setPopout] = useState<null | "type" | "status" | "page" | "search" | "export">(null);
  const [planSearch, setPlanSearch] = useState("");
  const qPlan = useQuery({ queryKey: ["plan"], queryFn: () => api.listPlan({}), enabled: countOpen || (popout === "export" && tab === "plan") });
  const [reviewSearch, setReviewSearch] = useState("");
  const [analyzeSearch, setAnalyzeSearch] = useState("");
  const [tournamentSearch, setTournamentSearch] = useState("");
  const [openReviews, setOpenReviews] = useState<Set<string>>(new Set());
  const [openFindings, setOpenFindings] = useState<Set<string>>(new Set());
  const invalidate = () => qc.invalidateQueries({ queryKey: ["items"] });
  const [notice, setNotice] = useState("");
  const update = useMutation({
    mutationFn: (a: { id: number; status?: Status; priority?: Item["priority"]; notes?: string }) => api.updateItem(a),
    onSuccess: () => setNotice("Saved."),
    onError: (e) => setNotice(`Save failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: invalidate,
  });
  const bulk = useMutation({
    mutationFn: (a: { ids: number[]; status: Status }) => api.bulkStatus(a),
    onSuccess: (r, a) => setNotice(`${r.updated} item(s) → ${a.status}.`),
    onError: (e) => setNotice(`Bulk failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: invalidate,
  });
  const del = useMutation({
    mutationFn: (id: number) => api.deleteItem({ id }),
    onSuccess: () => setNotice("Deleted."),
    onError: (e) => setNotice(`Delete failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: invalidate,
  });

  const [search, setSearch] = useState("");
  const [verdictSel, setVerdictSel] = useState<Set<Verdict>>(new Set());
  const [statusSel, setStatusSel] = useState<Set<Status>>(new Set());
  const [pageSel, setPageSel] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<number | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<Status>("approved");
  const [draftNotes, setDraftNotes] = useState<Record<number, string>>({});

  const items = useMemo(() => q.data?.items ?? [], [q.data]);
  const pages = useMemo(() => [...new Set(items.map((i) => i.page))], [items]);
  const counts = useMemo(() => {
    const v = Object.fromEntries(VERDICTS.map((x) => [x, 0])) as Record<Verdict, number>;
    const s = Object.fromEntries(STATUSES.map((x) => [x, 0])) as Record<Status, number>;
    for (const i of items) { v[i.verdict]++; s[i.status]++; }
    return { v, s };
  }, [items]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((i) =>
      (verdictSel.size === 0 || verdictSel.has(i.verdict)) &&
      (statusSel.size === 0 ? i.status !== "archived" : statusSel.has(i.status)) &&
      (pageSel.size === 0 || pageSel.has(i.page)) &&
      (!needle || [i.code, i.page, i.subpage, i.component, i.why, i.benefit, i.notes, i.evidence, i.priority]
        .join(" ").toLowerCase().includes(needle)));
  }, [items, search, verdictSel, statusSel, pageSel]);

  // Escape closes the help menu and the filter popout.
  useEffect(() => {
    if (!helpOpen && !popout) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setHelpOpen(false); setPopout(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [helpOpen, popout]);

  const toggleSel = <T,>(set: Set<T>, value: T, apply: (s: Set<T>) => void) => {
    const n = new Set(set);
    if (n.has(value)) n.delete(value); else n.add(value);
    apply(n);
  };

  const groups = useMemo(() => {
    const m = new Map<string, Item[]>();
    for (const i of filtered) m.set(i.page, [...(m.get(i.page) ?? []), i]);
    // Latest review first so current findings lead the Items tab.
    const rank = (page: string) => page.startsWith("Review 6") ? 0
      : page.startsWith("Review 5") ? 1 : page.startsWith("Review 4") ? 2 : 3;
    return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [filtered]);

  const decided = items.length - counts.s.proposed;
  const pct = items.length ? Math.round((decided / items.length) * 100) : 0;

  const exportMd = () => download("agentacles-review.md",
    [`# Agentacles component review — ${items.length} items`, "",
     ...VERDICTS.map((v) => `- ${v}: ${counts.v[v]}`), "",
     ...items.map((i) => `- [${i.status}] **${i.code} ${i.component}** (${i.page} › ${i.subpage}) — ${i.verdict} · ${i.priority} · evidence:${i.evidence}\n  - Why: ${i.why}\n  - Benefit: ${i.benefit}${i.notes ? `\n  - Notes: ${i.notes}` : ""}`),
    ].join("\n"), "text/markdown");
  const exportCsv = () => download("agentacles-review.csv",
    [["code", "page", "subpage", "component", "verdict", "status", "priority", "evidence", "why", "benefit", "notes"].join(","),
     ...items.map((i) => [i.code, i.page, i.subpage, i.component, i.verdict, i.status, i.priority, i.evidence, i.why, i.benefit, i.notes].map(csvCell).join(",")),
    ].join("\n"), "text/csv");
  const exportJson = () => download("agentacles-review.json", JSON.stringify(items, null, 2), "application/json");

  const reviews: ReviewDoc[] = qReviews.data?.reviews ?? [];
  const reviewNeedle = reviewSearch.trim().toLowerCase();
  const headerText = (r: ReviewDoc) => r.header
    ? `${r.header.approach} ${r.header.outcome} ${r.header.significant.join(" ")} ${r.header.findings.join(" ")}` : "";
  const shownReviews = reviews.filter((r) =>
    !reviewNeedle || `${r.title} ${r.date} ${headerText(r)} ${r.body}`.toLowerCase().includes(reviewNeedle))
    .slice().reverse(); // newest review first; export stays chronological
  const latestReview = reviews[reviews.length - 1];
  useEffect(() => {
    if (latestReview) setOpenReviews((prev) => (prev.size ? prev : new Set([latestReview.slug])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestReview?.slug]);
  const matchCount = (r: ReviewDoc) => reviewNeedle
    ? `${r.title} ${headerText(r)} ${r.body}`.toLowerCase().split(reviewNeedle).length - 1 : 0;
  const reviewMd = (r: ReviewDoc) => [
    `# ${r.title}`, ``, r.date, ``,
    ...(r.header ? [
      `## Header`, ``,
      `**Approach:** ${r.header.approach}`, ``,
      `**Overall outcome:** ${r.header.outcome}`, ``,
      `**Most significant findings:**`,
      ...r.header.significant.map((s) => `- ${s}`), ``,
      `**All findings (paraphrased, ${r.header.findings.length}):**`,
      ...r.header.findings.map((f, n) => `${n + 1}. ${f}`), ``,
      `## Full text`, ``,
    ] : []),
    r.body,
  ].join("\n");
  const exportReviews = () => download("agentacles-reviews-full-text.md",
    reviews.map(reviewMd).join("\n\n---\n\n"), "text/markdown");

  const chip = (active: boolean) =>
    `mono rounded-full border px-3 py-1 text-xs ${active ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] font-bold" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`;

  return (
    <div className="flex h-dvh-safe flex-col bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className={`mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-1.5 pt-0 sm:px-3 ${tab === "tracker" && (selectMode || selected.size > 0) ? "pb-28" : "pb-6"}`}>
        {/* Clean separated header: summary + help strip, soft segmented tabs, context-aware toolbar */}
        <div className="relative pt-1.5">
          <div className="relative z-30 flex items-center gap-1.5 px-0.5">
            <button type="button" aria-expanded={countOpen}
              aria-label={`${items.length} review items, ${decided} decided. Tap for detailed breakdown`}
              onClick={() => setCountOpen(!countOpen)}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-left">
              <span className="flex items-baseline gap-1.5 min-w-0">
                <span className="mono text-base font-bold leading-none">{items.length}</span>
                <span className="mono text-xs text-[var(--dim)]">items</span>
                <span className="mono text-xs text-[var(--dim)]">· {pct}% decided{counts.s.archived > 0 ? ` · ${items.length - counts.s.archived} active · ${counts.s.archived} archived` : ""}</span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-[var(--surface2)] sm:block" aria-hidden>
                  <span className="block h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                </span>
                <span className="mono text-xs text-[var(--dim)]">{countOpen ? "▴" : "▾"}</span>
              </span>
            </button>
            <button type="button" aria-label="Open help" aria-expanded={helpOpen}
              onClick={() => setHelpOpen(true)}
              className="mono flex w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--text)]">?</button>
          </div>

          <nav aria-label="Sections" role="tablist"
            className="relative z-30 mt-1.5 grid grid-cols-5 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1">
            {([["reviews", "Input"], ["tracker", "Items"], ["plan", "Plan"], ["analyze", "Data"], ["tournament", "Tourney"]] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} aria-label={`${key === "tournament" ? "Tournament" : label} tab`}
                onClick={() => setTab(key)}
                className={`mono min-w-0 whitespace-nowrap rounded-lg border px-1 py-2 text-[14px] tracking-tight transition-colors ${tab === key ? "border-[var(--tab-active-border)] bg-[var(--tab-active-bg)] font-bold text-[var(--tab-active-text)] shadow-sm" : "border-transparent text-[var(--dim)] hover:text-[var(--text)]"}`}>
                {label}
              </button>
            ))}
          </nav>

          {/* Context-aware toolbar: full filters on Items only; slim Search + Export strip on Input / Plan / Data */}
          <div className="relative z-30 mt-1.5 flex items-stretch gap-1.5">
            {tab === "tracker" ? (
              <>
                <div className="flex min-w-0 flex-1 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]" role="group" aria-label="Filters">
                  {([
                    ["type", "◆", "Type", verdictSel.size],
                    ["status", "◐", "Stat", statusSel.size],
                    ["page", "▤", "Page", pageSel.size],
                  ] as const).map(([key, icon, label, active], idx) => (
                    <button key={key} type="button" aria-expanded={popout === key}
                      aria-label={`${key === "status" ? "Status" : label} filters${active ? `, ${active} active` : ""}`}
                      onClick={() => setPopout(popout === key ? null : key)}
                      className={`relative flex min-w-0 flex-1 items-center justify-center gap-1 px-1 py-1.5 ${idx > 0 ? "border-l border-[var(--border)]" : ""} ${popout === key ? "bg-[var(--tab-active-bg)] font-bold text-[var(--tab-active-text)]" : ""}`}>
                      <span aria-hidden className="text-xs leading-none">{icon}</span>
                      <span className="mono whitespace-nowrap text-xs leading-tight tracking-tight">{label}▾</span>
                      {active > 0 && (
                        <span aria-hidden className="mono flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cut)] px-1 text-[10px] font-bold text-white">{active}</span>
                      )}
                    </button>
                  ))}
                </div>
                <button type="button" aria-pressed={selectMode || selected.size > 0} aria-label="Toggle multi-select"
                  onClick={() => {
                    if (selectMode || selected.size > 0) { setSelectMode(false); setSelected(new Set()); }
                    else setSelectMode(true);
                  }}
                  className={`mono flex shrink-0 items-center justify-center rounded-lg border px-2.5 text-xs ${selectMode || selected.size > 0 ? "border-[var(--tab-active-border)] bg-[var(--tab-active-bg)] font-bold text-[var(--tab-active-text)]" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`}>
                  {selected.size > 0 ? `✓ ${selected.size}` : "Select"}
                </button>
              </>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-1.5 px-1 text-xs text-[var(--dim)]">
                <span className="mono truncate">
                  {tab === "reviews" ? `${reviews.length} reviews · latest ${latestReview ? latestReview.title.split(" — ")[0] : ""} ${latestReview?.date ?? ""}` : tab === "plan" ? `8 updates · ${statusSel.size ? `${statusSel.size} status filter` : "all statuses"}` : tab === "tournament" ? "2027-01-02 · 43/50 slots · 11 votes" : `${items.length} items · live`}
                </span>
              </div>
            )}
            <button type="button" aria-expanded={popout === "search"} aria-label="Search"
              onClick={() => setPopout(popout === "search" ? null : "search")}
              className={`relative flex w-11 shrink-0 items-center justify-center rounded-lg border text-lg ${popout === "search" ? "border-[var(--tab-active-border)] bg-[var(--tab-active-bg)] font-bold text-[var(--tab-active-text)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <span aria-hidden>⌕</span>
              {(tab === "tracker" ? search : tab === "plan" ? planSearch : tab === "analyze" ? analyzeSearch : tab === "tournament" ? tournamentSearch : reviewSearch) && (
                <span aria-hidden className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[var(--cut)]" />
              )}
            </button>
            <button type="button" aria-expanded={popout === "export"} aria-label="Export"
              onClick={() => setPopout(popout === "export" ? null : "export")}
              className={`flex w-11 shrink-0 items-center justify-center rounded-lg border text-lg ${popout === "export" ? "border-[var(--tab-active-border)] bg-[var(--tab-active-bg)] font-bold text-[var(--tab-active-text)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <span aria-hidden>⤓</span>
            </button>
          </div>

          {/* Popouts: close on tap anywhere else / Escape */}
          {popout && (
            <>
              <div aria-hidden className="fixed inset-0 z-20 cursor-default" onClick={() => setPopout(null)} />
              <div className="absolute inset-x-0 top-full z-30 mt-1.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg"
                role="group" aria-label={`${popout} options`}>
                {(popout === "type" || popout === "status" || popout === "page") && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="mono text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
                        {popout === "type" ? "Filter by type — pick any"
                          : popout === "status" ? "Filter by status — pick any"
                          : "Filter by page — pick any"}
                      </h3>
                      <span className="flex gap-1.5">
                        <button type="button" className={chip(false)}
                          aria-label={`Clear ${popout} filters`}
                          onClick={() => (popout === "type" ? setVerdictSel(new Set())
                            : popout === "status" ? setStatusSel(new Set()) : setPageSel(new Set()))}>All</button>
                        <button type="button" className={chip(true)} aria-label="Done filtering"
                          onClick={() => setPopout(null)}>Done</button>
                      </span>
                    </div>
                    <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {popout === "type"
                        ? VERDICTS.map((v) => (
                            <li key={v}>
                              <label className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border px-2.5 py-2 text-sm ${verdictSel.has(v) ? "border-[var(--accent)] bg-[var(--surface2)] font-bold" : "border-[var(--border)]"}`}>
                                <input type="checkbox" className="h-5 w-5 shrink-0" checked={verdictSel.has(v)}
                                  aria-label={`Filter type ${v}`}
                                  onChange={() => toggleSel(verdictSel, v, setVerdictSel)} />
                                <span aria-hidden style={{ color: VCOLOR[v] }}>●</span>
                                <span className="mono">{v} {counts.v[v]}</span>
                              </label>
                            </li>
                          ))
                        : popout === "status"
                        ? STATUSES.map((st) => (
                            <li key={st}>
                              <label className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border px-2.5 py-2 text-sm ${statusSel.has(st) ? "border-[var(--accent)] bg-[var(--surface2)] font-bold" : "border-[var(--border)]"}`}>
                                <input type="checkbox" className="h-5 w-5 shrink-0" checked={statusSel.has(st)}
                                  aria-label={`Filter status ${st}`}
                                  onChange={() => toggleSel(statusSel, st, setStatusSel)} />
                                <span className="mono">{st} {counts.s[st]}</span>
                              </label>
                            </li>
                          ))
                        : pages.map((pg) => (
                            <li key={pg}>
                              <label className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius)] border px-2.5 py-2 text-sm ${pageSel.has(pg) ? "border-[var(--accent)] bg-[var(--surface2)] font-bold" : "border-[var(--border)]"}`}>
                                <input type="checkbox" className="h-5 w-5 shrink-0" checked={pageSel.has(pg)}
                                  aria-label={`Filter page ${pg}`}
                                  onChange={() => toggleSel(pageSel, pg, setPageSel)} />
                                <span className="mono min-w-0 truncate">{pg} {items.filter((i) => i.page === pg).length}</span>
                              </label>
                            </li>
                          ))}
                    </ul>
                    <p className="mt-2 text-xs text-[var(--dim)]">{popout === "status" ? "Nothing ticked = active items only (archived hidden). Tick archived to inspect archived items. " : "Nothing ticked = everything shown. "}Segments combine. Tap outside to close.</p>
                  </>
                )}
                {popout === "search" && (
                  <div className="flex gap-2">
                    <input autoFocus
                      aria-label={tab === "reviews" ? "Search reviews" : tab === "plan" ? "Search plan items" : tab === "analyze" ? "Search node map" : tab === "tournament" ? "Search tournament" : "Search items"}
                      placeholder={tab === "reviews" ? `Search all ${reviews.length} reviews…` : tab === "plan" ? "Search code, item, category, why…" : tab === "analyze" ? "Highlight nodes: code, component, verdict…" : tab === "tournament" ? "Search participant, section, vote…" : "Search component, why, code…"}
                      value={tab === "reviews" ? reviewSearch : tab === "plan" ? planSearch : tab === "analyze" ? analyzeSearch : tab === "tournament" ? tournamentSearch : search}
                      onChange={(e) => (tab === "reviews" ? setReviewSearch(e.target.value)
                        : tab === "plan" ? setPlanSearch(e.target.value)
                        : tab === "analyze" ? setAnalyzeSearch(e.target.value)
                        : tab === "tournament" ? setTournamentSearch(e.target.value) : setSearch(e.target.value))}
                      className="min-w-0 flex-1 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm" />
                    <button type="button" className={chip(false)} aria-label="Clear search"
                      onClick={() => { setSearch(""); setPlanSearch(""); setReviewSearch(""); setAnalyzeSearch(""); setTournamentSearch(""); }}>Clear</button>
                    <button type="button" className={chip(true)} aria-label="Done searching"
                      onClick={() => setPopout(null)}>Done</button>
                  </div>
                )}
                {popout === "export" && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mono text-xs font-bold uppercase tracking-wide text-[var(--dim)]">Export {tab}</span>
                    {tab === "tracker" && (<>
                      <button type="button" className={chip(false)} onClick={() => { exportMd(); setPopout(null); }}>Export .md</button>
                      <button type="button" className={chip(false)} onClick={() => { exportCsv(); setPopout(null); }}>.csv</button>
                      <button type="button" className={chip(false)} onClick={() => { exportJson(); setPopout(null); }}>.json</button>
                    </>)}
                    {tab === "reviews" && (
                      <button type="button" className={chip(false)} onClick={() => { exportReviews(); setPopout(null); }}>Export all .md</button>
                    )}
                    {tab === "analyze" && (
                      <button type="button" className={chip(false)}
                        onClick={() => {
                          download("agentacles-analyze-summary.md", [
                            `# Data summary — ${items.length} items`, "",
                            ...VERDICTS.map((v) => `- ${v}: ${counts.v[v]} (${items.length ? Math.round((counts.v[v] / items.length) * 1000) / 10 : 0}%)`),
                            "",
                            ...STATUSES.map((st) => `- ${st}: ${counts.s[st]} (${items.length ? Math.round((counts.s[st] / items.length) * 1000) / 10 : 0}%)`),
                            "",
                            "Full percentages, outcomes and history: Export analysis .md at the bottom of the Data tab.",
                          ].join("\n"), "text/markdown");
                          setPopout(null);
                        }}>Export summary .md</button>
                    )}
                    {tab === "tournament" && (
                      <button type="button" className={chip(false)} onClick={() => { download("agentacles-tournament-2027-01-02.md", tournamentMd(), "text/markdown"); setPopout(null); }}>Export tournament .md</button>
                    )}
                    {tab === "plan" && (
                      <button type="button" className={chip(false)} disabled={!qPlan.data}
                        onClick={() => { if (qPlan.data) download("agentacles-plan.md", planMd(qPlan.data), "text/markdown"); setPopout(null); }}>
                        {qPlan.data ? "Export full plan .md" : "Loading plan…"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="mt-1.5 px-1.5">
        {/* Compact detailed count card */}
        {countOpen && (
          <section aria-label="Detailed counts" className="mb-2 grid gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3 text-xs shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="mono text-xs text-[var(--dim)]">
                <strong className="text-sm text-[var(--text)]">{items.length} items</strong> · {pages.length} pages · {decided} decided ({pct}%) · {counts.s.proposed} proposed
              </p>
              <button type="button" className="mono rounded-md px-2 text-[var(--dim)]" aria-label="Collapse detailed counts"
                onClick={() => setCountOpen(false)}>▴</button>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Decided progress">
              <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
            </div>
            <div className="grid gap-1.5">
              <div className="flex flex-wrap items-center gap-1">
                <span className="mono w-16 shrink-0 text-[11px] font-bold uppercase text-[var(--dim)]">Verdict</span>
                {VERDICTS.map((v) => (
                  <span key={v} className="mono inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface2)]/60 px-2 py-0.5 text-[11px]">
                    <span aria-hidden style={{ color: VCOLOR[v] }}>●</span>{v} <strong>{counts.v[v]}</strong>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="mono w-16 shrink-0 text-[11px] font-bold uppercase text-[var(--dim)]">Status</span>
                {STATUSES.map((st) => (
                  <span key={st} className="mono inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface2)]/60 px-2 py-0.5 text-[11px] text-[var(--dim)]">
                    {st} <strong className="text-[var(--text)]">{counts.s[st]}</strong>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="mono w-16 shrink-0 text-[11px] font-bold uppercase text-[var(--dim)]">Pages</span>
                {pages.map((pg) => (
                  <span key={pg} className="mono inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface2)]/60 px-2 py-0.5 text-[11px] text-[var(--dim)]">
                    {pg} <strong className="text-[var(--text)]">{items.filter((i) => i.page === pg).length}</strong>
                  </span>
                ))}
              </div>
              {qPlan.data && (
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mono w-16 shrink-0 text-[11px] font-bold uppercase text-[var(--dim)]">Plan</span>
                  {qPlan.data.updates.map((u) => {
                    const uDone = u.items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length;
                    return (
                      <span key={u.id} className="mono inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface2)]/60 px-2 py-0.5 text-[11px] text-[var(--dim)]">
                        <strong className="text-[var(--text)]">{u.id}</strong> {uDone}/{u.items.length}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Help menu — the details, larger and formatted */}
        {helpOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Help">
            <button type="button" aria-label="Close help" className="absolute inset-0 bg-black/50"
              onClick={() => setHelpOpen(false)} />
            <div className="relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] p-5 pb-safe sm:rounded-2xl">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl font-bold">Agentacles Review Tracker — help</h2>
                <button type="button" aria-label="Close help menu" onClick={() => setHelpOpen(false)}
                  className="mono flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-base">✕</button>
              </div>

              <h3 className="mt-5 text-base font-bold">What this is</h3>
              <p className="mt-1 text-sm leading-relaxed">
                Every component of every sub-page of the Agentacles duo space, reviewed and tracked:
                each item carries a verdict, priority, evidence class, why, and benefit, and moves
                through a status lifecycle as decisions are made and work lands.
              </p>

              <h3 className="mt-5 text-base font-bold">The five tabs</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                <li><strong>Input</strong> — full text of all {reviews.length} reviews, each with a header (approach, overall outcome, most significant findings, paraphrased all-findings list) before the untruncated text.</li>
                <li><strong>Items</strong> — all {items.length} items grouped by page. Tap an item to expand why/benefit/notes; set status per item, or tap Select, tick checkboxes and use the selection bar that appears at the bottom.</li>
                <li><strong>Plan</strong> — the same items grouped into 8 roughly even updates, each sized as one large inference pass, with atomic steps and ADS (Acceptance Definitions) per item.</li>
                <li><strong>Tourney</strong> — the 2027-01-02 five-reviewer tournament (Gang, ChatGPT, Gemini, Grok, Gemini Agent): vote tally, RRE quiz, kept double-double synthesis, tiebreaks, and contributions by agent/section (43/50 slots). External outputs are summary-ingested and labelled summary, not verbatim; full report lives in the agentacles-review-tournament-report space.</li>
                <li><strong>Data</strong> — node map of all items (group by update/page/verdict/status, tap hubs/nodes, zoom/pan), graphs and percentages for every tab, historical status tracking from an initial snapshot, and plan outcome records (success/failure/blocked/stalled) with follow-up benefits and issues.</li>
              </ul>

              <h3 className="mt-5 text-base font-bold">Count card &amp; filters</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                <li>Tap the summary strip (top) for the detailed breakdown by type, status, page and plan update; ? opens this help.</li>
                <li>Under the Input/Items/Plan/Data/Tourney tabs is a context toolbar: on Items it holds Type, Stat (status) and Page filters plus Select; on other tabs a slim context label. Search ⌕ and export ⤓ sit at its right on every tab.</li>
                <li>Type and status filters are multi-select — tick several; nothing ticked means “all”. Red badges show how many are active. Page is multi-select too.</li>
                <li>Search and export open popouts for the current tab. Tap anywhere outside a popout (or press Escape) to close it.</li>
              </ul>

              <h3 className="mt-5 text-base font-bold">Verdicts &amp; statuses</h3>
              <ul className="mt-1 space-y-1 text-sm leading-relaxed">
                {VERDICTS.map((v) => (
                  <li key={v}><span aria-hidden style={{ color: VCOLOR[v] }}>●</span> <strong className="mono">{v}</strong> — {counts.v[v]} item(s)</li>
                ))}
              </ul>
              <p className="mt-2 text-sm leading-relaxed">
                Status lifecycle: <span className="mono">proposed → approved → building → done → verified → archived</span>,
                with <span className="mono">rejected</span> and <span className="mono">parked</span> as exits.
                Archived items are completed work put away: hidden from the default active Items/Plan lists,
                inspectable any time by ticking <span className="mono">archived</span> in the status filter, and
                counted separately in the count card and Data tab so totals always reconcile.
                “Decided” in the count card means any status other than proposed ({decided} of {items.length}, {pct}%).
              </p>

              <h3 className="mt-5 text-base font-bold">How the totals reconcile</h3>
              <div className="mt-2 grid gap-1.5 text-sm">
                <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3">
                  <p className="mono text-xs font-bold text-[var(--dim)]">FIRST REPORT (APPROXIMATE)</p>
                  <p className="mt-0.5">128 rows / ~110 unique; verdicts keep ~63 · fix ~33 · demote ~23 · cut 8. These were review approximations, not an enumerated list.</p>
                </div>
                <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3">
                  <p className="mono text-xs font-bold text-[var(--dim)]">ENUMERATED SEED — 122</p>
                  <p className="mt-0.5">108 component rows + 14 merge rows = 122 (keep 54 · fix 26 · demote 20 · cut 8 · merge 14). No rows were invented to force the approximate numbers.</p>
                </div>
                <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3">
                  <p className="mono text-xs font-bold text-[var(--dim)]">REVIEW 4 — +39 → 161</p>
                  <p className="mt-0.5">Second adversarial triple-focus review (2026-12-28) added 39 new rows — A purpose/theatre 14 · B UX 12 · C agent/trust 13 — deduped against the 122, plus flip notes on the rows it reversed. Totals: keep 54 · fix 64 · demote 21 · cut 8 · merge 14.</p>
                </div>
                <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3">
                  <p className="mono text-xs font-bold text-[var(--dim)]">REVIEW 5 — +{items.filter((i) => i.page.startsWith("Review 5")).length} CANARY RECONCILIATION (2026-12-30, at the time)</p>
                  <p className="mt-0.5">Canary vD:0.9.34 evidence reconciled: studio 9 reframed + fake-trigger test, disc canned/bar primary, load freeze fixed, RRE decide accepted. 8 rows moved proposed → done on landed evidence (none verified — moto proof owed); new defects D1–D18 include invisible bonus artefacts, overdue Nyx turn and zero-409 retest owed.</p>
                </div>
                <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3">
                  <p className="mono text-xs font-bold text-[var(--dim)]">REVIEW 6 — +{items.filter((i) => i.page.startsWith("Review 6")).length} FRESH REVIEW (2026-12-30, canary vD:0.9.36)</p>
                  <p className="mt-0.5">Haitena abandoned by Dayne (D16 parked, not recommended). Nyx zero-409 PASS both viewports (D14/E6 done), RRE run #1 completed 8/8 (E4 done, evaluator unset E5), demo bar archived/presets pruned (E9 done). Still open: bonus invisible (D1 P0), brief sweep failed — live brief still original (D12/E1), turn ~3.3d overdue + pieces 0 (D7/E8), inbox unread 4 (E3), moto load owed (D17). None verified.</p>
                </div>
                <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3">
                  <p className="mono text-xs font-bold text-[var(--dim)]">NOW — COMPUTED LIVE</p>
                  <p className="mt-0.5">{items.length} items across {pages.length} pages. Every count in this space is computed from the rows, so header, detailed card and list always agree. Full text of all {reviews.length} reviews is in the Input tab.</p>
                </div>
              </div>

              <h3 className="mt-5 text-base font-bold">Exports</h3>
              <p className="mt-1 text-sm leading-relaxed">
                Items exports .md / .csv / .json; Plan exports the full roadmap (or one update) as .md;
                Input exports headers + full text as .md; Data exports percentages, outcomes and the
                full history log as .md. Exports reflect current statuses and notes.
              </p>
            </div>
          </div>
        )}

        {tab === "plan" && <PlanTab search={planSearch} statusSel={statusSel} setStatusSel={setStatusSel} />}
        {tab === "analyze" && <AnalyzeTab search={analyzeSearch} />}
        {tab === "tournament" && <TournamentTab search={tournamentSearch} />}

        {tab === "reviews" && (
          <section aria-label="Full-text reviews" className="grid gap-2">
            <p className="text-xs text-[var(--dim)]">
              Newest first. Each review opens with a header — approach, overall outcome, most significant findings,
              and a paraphrased list of all findings — then the full text as delivered in chat (Reviews 1–4 on 2026-12-28;
              Review 5 reconciliation and Review 6 fresh review, canary vD:0.9.36, on 2026-12-30).
              Reviews 4, 5 and 6 include full per-item why/benefit/falsifier appendices. Nothing truncated;
              search and export cover headers too. Colour encodes verdict/status only (bars and chips in
              Items/Plan/Data) — reviews and plan updates have no colour identity, so a matching colour
              never implies a relation.
              {reviewNeedle && ` ${shownReviews.length} of ${reviews.length} reviews match.`}
            </p>
            {qReviews.isPending && <p className="py-10 text-center text-[var(--dim)]">Loading reviews…</p>}
            {qReviews.error && <p className="py-10 text-center">Couldn't load reviews: {qReviews.error instanceof Error ? qReviews.error.message : String(qReviews.error)}</p>}
            {!qReviews.isPending && shownReviews.length === 0 && (
              <p className="py-10 text-center text-[var(--dim)]">No review matches that search.</p>
            )}
            {shownReviews.map((r) => {
              const open = openReviews.has(r.slug) || !!reviewNeedle;
              const findingsOpen = openFindings.has(r.slug) || !!reviewNeedle;
              return (
                <article key={r.slug} className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
                  <button type="button" aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} ${r.title}`}
                    className="w-full p-3 text-left"
                    onClick={() => setOpenReviews((prev) => {
                      const n = new Set(prev);
                      if (n.has(r.slug)) n.delete(r.slug); else n.add(r.slug);
                      return n;
                    })}>
                    <span className="flex items-start gap-2.5">
                      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface2)] text-lg font-bold text-[var(--dim)]">{`R${r.slug.match(/review-(\d+)/)?.[1] ?? "?"}`}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold">{open ? "▾" : "▸"} {r.title}</span>
                        <span className="mono mt-1 flex flex-wrap gap-1 text-[11px]">
                          <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5">{r.date}</span>
                          {r.header && <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5 font-bold">{r.header.findings.length} findings</span>}
                          {r.header && <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5">{r.header.significant.length} significant</span>}
                          <span className="rounded-full bg-[var(--surface2)] px-2 py-0.5">{r.body.length.toLocaleString()} chars</span>
                          {reviewNeedle ? <span className="rounded-full bg-[var(--cut)] px-2 py-0.5 font-bold text-white">{matchCount(r)} match(es)</span> : null}
                        </span>
                      </span>
                    </span>
                  </button>
                  {open && (
                    <div className="grid gap-2 border-t border-[var(--border)] p-3">
                      {r.header && (
                        <>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3 text-sm">
                              <h3 className="mono text-xs font-bold text-[var(--dim)]">APPROACH</h3>
                              <p className="mt-1 leading-relaxed">{r.header.approach}</p>
                            </div>
                            <div className="rounded-[var(--radius)] bg-[var(--surface2)] p-3 text-sm">
                              <h3 className="mono text-xs font-bold text-[var(--dim)]">OVERALL OUTCOME</h3>
                              <p className="mt-1 leading-relaxed">{r.header.outcome}</p>
                            </div>
                          </div>
                          <div className="rounded-[var(--radius)] border border-[var(--border)] p-3 text-sm">
                            <h3 className="mono text-xs font-bold text-[var(--dim)]">MOST SIGNIFICANT FINDINGS ({r.header.significant.length})</h3>
                            <ul className="mt-2 grid gap-1.5">
                              {r.header.significant.map((sig, n) => (
                                <li key={n} className="flex gap-2 rounded bg-[var(--surface2)] px-2.5 py-2 leading-relaxed">
                                  <span aria-hidden className="mono font-bold text-[var(--dim)]">{n + 1}</span>
                                  <span>{sig}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="rounded-[var(--radius)] border border-[var(--border)] p-3 text-sm">
                            <button type="button" className={chip(findingsOpen)}
                              aria-expanded={findingsOpen}
                              aria-label={`${openFindings.has(r.slug) ? "Collapse" : "Expand"} all findings for ${r.title}`}
                              onClick={() => setOpenFindings((prev) => {
                                const n = new Set(prev);
                                if (n.has(r.slug)) n.delete(r.slug); else n.add(r.slug);
                                return n;
                              })}>
                              All findings, paraphrased ({r.header.findings.length}) {findingsOpen ? "▾" : "▸"}
                            </button>
                            {findingsOpen && (
                              <ol className="mt-2 grid gap-1">
                                {r.header.findings.map((f, n) => (
                                  <li key={n} className={`flex gap-2 rounded px-2.5 py-1.5 leading-relaxed ${n % 2 ? "bg-[var(--surface2)]" : ""}`}>
                                    <span aria-hidden className="mono shrink-0 text-xs font-bold text-[var(--dim)]">{n + 1}.</span>
                                    <span>{f}</span>
                                  </li>
                                ))}
                              </ol>
                            )}
                          </div>
                        </>
                      )}
                      <div className="rounded-[var(--radius)] border border-[var(--border)] p-3">
                        <h3 className="mono mb-1 text-xs font-bold text-[var(--dim)]">FULL TEXT</h3>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">{r.body}</p>
                        <button type="button" className={`${chip(false)} mt-3`}
                          aria-label={`Download ${r.title}`}
                          onClick={() => download(`${r.slug}.md`, reviewMd(r), "text/markdown")}>
                          ⤓ Download .md (header + full text)
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {tab === "tracker" && (<>
        {notice && <p role="status" className="text-sm text-[var(--dim)]">{notice}</p>}

        {q.isPending && <p className="py-10 text-center text-[var(--dim)]">Loading review items…</p>}
        {q.error && <p className="py-10 text-center">Couldn't load: {q.error instanceof Error ? q.error.message : String(q.error)}</p>}
        {!q.isPending && filtered.length === 0 && (
          <p className="py-10 text-center text-[var(--dim)]">No active items match. Clear search/filters{counts.s.archived > 0 ? `, or tick archived in the status filter to inspect the ${counts.s.archived} archived item(s)` : ""}.</p>
        )}

        {groups.map(([page, rows], gi) => (
          <section key={page} aria-label={page} className={gi === 0 ? "mt-1" : "mt-5"}>
            <h2 className="mono text-xs font-bold uppercase tracking-wide text-[var(--dim)]">
              {page} <span className="font-normal">· {rows.length}</span>
            </h2>
            <ul className="mt-2 grid gap-1.5">
              {rows.map((i) => {
                const open = openId === i.id;
                const showCheckbox = selectMode || selected.size > 0;
                return (
                  <li key={i.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
                    <div className="flex items-center gap-2 px-2.5 py-2">
                      {showCheckbox && (
                        <label className="flex items-center" aria-label={`Select ${i.code} for bulk status`}>
                          <input type="checkbox" className="h-5 w-5" checked={selected.has(i.id)}
                            onChange={(e) => setSelected((prev) => {
                              const n = new Set(prev);
                              if (e.target.checked) n.add(i.id); else n.delete(i.id);
                              return n;
                            })} />
                        </label>
                      )}
                      <button type="button" aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} ${i.component}`}
                        className="min-w-0 flex-1 text-left" onClick={() => setOpenId(open ? null : i.id)}>
                        <span className="block text-sm font-medium leading-snug">{i.component}</span>
                        <span className="mono mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-[var(--dim)]">
                          <span aria-hidden className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: VCOLOR[i.verdict] }} />
                          <span>{i.code}</span>
                          <span>· {i.subpage}</span>
                          <span style={{ color: VCOLOR[i.verdict] }}>{i.verdict}</span>
                          <span>· {i.priority}</span>
                          <span>· {i.evidence}</span>
                        </span>
                      </button>
                      <select aria-label={`Status for ${i.component}`} value={i.status}
                        onChange={(e) => update.mutate({ id: i.id, status: e.target.value as Status })}
                        className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-xs">
                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    {open && (
                      <div className="grid gap-2 border-t border-[var(--border)] p-3 text-sm">
                        <p><span className="mono text-xs text-[var(--dim)]">WHY </span>{i.why}</p>
                        <p><span className="mono text-xs text-[var(--dim)]">BENEFIT </span>{i.benefit}</p>
                        <p className="mono text-xs text-[var(--dim)]">
                          {i.page} › {i.subpage} · verdict {i.verdict} · evidence {i.evidence} · updated {new Date(i.updated_at).toLocaleString()}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="text-xs text-[var(--dim)]">Priority
                            <select aria-label={`Priority for ${i.component}`} value={i.priority}
                              onChange={(e) => update.mutate({ id: i.id, priority: e.target.value as Item["priority"] })}
                              className="ml-1 rounded border border-[var(--border)] bg-[var(--bg)] px-1 py-1 text-xs text-[var(--text)]">
                              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                            </select>
                          </label>
                          <span className="flex-1" />
                          <button type="button" className="mono text-xs text-[var(--cut)]"
                            aria-label={`Delete ${i.component}`}
                            onClick={() => { if (openId === i.id) setOpenId(null); del.mutate(i.id); }}>delete</button>
                        </div>
                        <label className="grid gap-1 text-xs text-[var(--dim)]">Notes
                          <textarea {...FIELDS.updateItem.notes} aria-label={`Notes for ${i.component}`} rows={2}
                            value={draftNotes[i.id] ?? i.notes}
                            onChange={(e) => setDraftNotes({ ...draftNotes, [i.id]: e.target.value })}
                            className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
                        </label>
                        <button type="button" disabled={update.isPending || (draftNotes[i.id] ?? i.notes) === i.notes}
                          onClick={() => update.mutate({ id: i.id, notes: draftNotes[i.id] ?? i.notes })}
                          className="justify-self-start rounded-[var(--radius)] bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
                          Save notes
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        </>)}
        </div>
      </main>

      {/* Bulk bar: hidden until select mode / a selection exists */}
      {tab === "tracker" && (selectMode || selected.size > 0) && (
      <div className="fixed inset-x-0 bottom-0 border-t border-[var(--border)] bg-[var(--surface)] pb-safe">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-3 py-2">
          <span className="mono text-xs">{selected.size} selected</span>
          <button type="button" className={chip(false)} onClick={() => setSelected(new Set(filtered.map((i) => i.id)))}>
            Select filtered ({filtered.length})
          </button>
          <button type="button" className={chip(false)} onClick={() => { setSelected(new Set()); setSelectMode(false); }}>Clear</button>
          <span className="flex-1" />
          <select aria-label="Bulk status" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as Status)}
            className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-sm">
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="button" disabled={selected.size === 0 || bulk.isPending}
            onClick={() => { bulk.mutate({ ids: [...selected], status: bulkStatus }); setSelected(new Set()); setSelectMode(false); }}
            className="rounded-[var(--radius)] bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
            Apply to selected
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
