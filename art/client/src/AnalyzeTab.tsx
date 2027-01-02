import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type Item = ApiResponse<typeof api, "listItems">["items"][number];
type Outcome = ApiResponse<typeof api, "listHistory">["outcomes"][number];
type OutcomeKind = Outcome["outcome"];

const VERDICTS = ["keep", "fix", "demote", "cut", "merge"] as const;
const STATUSES = ["proposed", "approved", "building", "done", "verified", "rejected", "parked", "archived"] as const;
const OUTCOMES: OutcomeKind[] = ["success", "failure", "blocked", "stalled", "in-progress"];
const VHEX: Record<string, string> = {
  keep: "var(--keep)", fix: "var(--fix)", demote: "var(--demote)", cut: "var(--cut)", merge: "var(--merge)",
};
const SHEX: Record<string, string> = {
  proposed: "#64748b", approved: "#2563eb", building: "#d97706", done: "#0d9488",
  verified: "#65a30d", rejected: "#dc2626", parked: "#9333ea", archived: "#78716c", deleted: "#111827",
};
const OHEX: Record<OutcomeKind, string> = {
  success: "#059669", failure: "#dc2626", blocked: "#ea580c", stalled: "#9333ea", "in-progress": "#2563eb",
};
const PHEX: Record<string, string> = { P0: "#dc2626", P1: "#ea580c", P2: "#2563eb", P3: "#64748b" };

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);
const chip = (active: boolean) =>
  `mono rounded-full border px-3 py-1 text-xs ${active ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)] font-bold" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"}`;
const card = "rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3";
const h3 = "text-sm font-bold";

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function CountLegend({ rows, total }: { rows: { name: string; value: number; fill: string }[]; total: number }) {
  return (
    <ul className="mono mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
      {rows.map((r) => (
        <li key={r.name}>
          <span aria-hidden style={{ color: r.fill }}>●</span> {r.name} <strong>{r.value}</strong>
          <span className="text-[var(--dim)]"> ({pct(r.value, total)}%)</span>
        </li>
      ))}
    </ul>
  );
}

function Donut({ title, rows }: { title: string; rows: { name: string; value: number; fill: string }[] }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <div className={card}>
      <h3 className={h3}>{title} <span className="mono text-xs font-normal text-[var(--dim)]">n={total}</span></h3>
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie data={rows.filter((r) => r.value > 0)} dataKey="value" nameKey="name"
            innerRadius={52} outerRadius={82} paddingAngle={1} stroke="var(--surface)">
            {rows.filter((r) => r.value > 0).map((r) => <Cell key={r.name} fill={r.fill} />)}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <CountLegend rows={rows} total={total} />
    </div>
  );
}

function HBars({ title, rows, note }: {
  title: string; note?: string;
  rows: { name: string; value: number; fill: string }[];
}) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  const data = rows.map((r) => ({ ...r, label: `${r.value} · ${pct(r.value, total)}%` }));
  return (
    <div className={card}>
      <h3 className={h3}>{title} <span className="mono text-xs font-normal text-[var(--dim)]">n={total}</span></h3>
      {note && <p className="text-xs text-[var(--dim)]">{note}</p>}
      <ResponsiveContainer width="100%" height={Math.max(120, rows.length * 30 + 24)}>
        <BarChart data={data} layout="vertical" margin={{ left: 4, right: 64, top: 4, bottom: 4 }}>
          <XAxis type="number" domain={[0, "dataMax"]} tick={{ fontSize: 11 }} allowDecimals={false} />
          <YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="value" name="items" radius={[0, 4, 4, 0]}>
            {data.map((r) => <Cell key={r.name} fill={r.fill} />)}
            <LabelList dataKey="label" position="right" fontSize={11} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

type GroupBy = "update" | "page" | "verdict" | "status";

export function AnalyzeTab({ search }: { search: string }) {
  const qc = useQueryClient();
  const qItems = useQuery({ queryKey: ["items"], queryFn: () => api.listItems({}) });
  const qPlan = useQuery({ queryKey: ["plan"], queryFn: () => api.listPlan({}) });
  const qReviews = useQuery({ queryKey: ["reviews"], queryFn: () => api.listReviews({}) });
  const qHist = useQuery({ queryKey: ["history"], queryFn: () => api.listHistory({}) });

  const [groupBy, setGroupBy] = useState<GroupBy>("update");
  const [focus, setFocus] = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [notice, setNotice] = useState("");
  const [showAllHistory, setShowAllHistory] = useState(false);

  const [oScope, setOScope] = useState<"update" | "item">("update");
  const [oRef, setORef] = useState("U1");
  const [oKind, setOKind] = useState<OutcomeKind>("success");
  const [oBenefit, setOBenefit] = useState("");
  const [oIssue, setOIssue] = useState("");
  const [oNote, setONote] = useState("");
  const [drafts, setDrafts] = useState<Record<number, { benefit: string; issue: string; note: string }>>({});

  const invalidateHist = () => qc.invalidateQueries({ queryKey: ["history"] });
  const addOutcome = useMutation({
    mutationFn: (a: Parameters<typeof api.addOutcome>[0]) => api.addOutcome(a),
    onSuccess: () => { setNotice("Outcome recorded."); setOBenefit(""); setOIssue(""); setONote(""); },
    onError: (e) => setNotice(`Save failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: invalidateHist,
  });
  const updateOutcome = useMutation({
    mutationFn: (a: Parameters<typeof api.updateOutcome>[0]) => api.updateOutcome(a),
    onSuccess: () => setNotice("Outcome updated."),
    onError: (e) => setNotice(`Save failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: invalidateHist,
  });
  const deleteOutcome = useMutation({
    mutationFn: (id: number) => api.deleteOutcome({ id }),
    onSuccess: () => setNotice("Outcome deleted."),
    onError: (e) => setNotice(`Delete failed: ${e instanceof Error ? e.message : String(e)}`),
    onSettled: invalidateHist,
  });

  const items = useMemo(() => qItems.data?.items ?? [], [qItems.data]);
  const updates = useMemo(() => qPlan.data?.updates ?? [], [qPlan.data]);
  const reviews = useMemo(() => qReviews.data?.reviews ?? [], [qReviews.data]);
  const history = useMemo(() => qHist.data?.history ?? [], [qHist.data]);
  const outcomes = useMemo(() => qHist.data?.outcomes ?? [], [qHist.data]);
  const total = items.length;

  const updateOf = useMemo(() => {
    const m = new Map<string, { id: string; title: string; category: string }>();
    for (const u of updates) for (const i of u.items) m.set(i.code, { id: u.id, title: u.title, category: i.category });
    return m;
  }, [updates]);

  const countBy = (key: (i: Item) => string, keys: readonly string[]) =>
    keys.map((k) => ({ name: k, value: items.filter((i) => key(i) === k).length }));
  const verdictRows = countBy((i) => i.verdict, VERDICTS).map((r) => ({ ...r, fill: VHEX[r.name] ?? "#888" }));
  const statusRows = countBy((i) => i.status, STATUSES).map((r) => ({ ...r, fill: SHEX[r.name] ?? "#888" }));
  const priorityRows = countBy((i) => i.priority, ["P0", "P1", "P2", "P3"]).map((r) => ({ ...r, fill: PHEX[r.name] ?? "#888" }));
  const evidenceKeys = [...new Set(items.map((i) => i.evidence))];
  const evidenceRows = countBy((i) => i.evidence, evidenceKeys)
    .map((r) => ({ ...r, fill: "#64748b" }));
  const pageKeys = [...new Set(items.map((i) => i.page))];
  const pageRows = countBy((i) => i.page, pageKeys)
    .map((r) => ({ ...r, fill: "#64748b" }));

  const decided = items.filter((i) => i.status !== "proposed").length;
  const doneish = items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length;
  const archivedCount = items.filter((i) => i.status === "archived").length;
  const verified = items.filter((i) => i.status === "verified").length;
  const attemptedCodes = useMemo(() => new Set([
    ...history.filter((h) => ["building", "done", "verified", "archived"].includes(h.to_status)).map((h) => h.item_code),
    ...items.filter((i) => ["building", "done", "verified", "archived"].includes(i.status)).map((i) => i.code),
  ]), [history, items]);
  const outcomeCounts = OUTCOMES.map((o) => ({
    name: o, value: outcomes.filter((x) => x.outcome === o).length, fill: OHEX[o],
  }));
  const oSuccess = outcomeCounts.find((r) => r.name === "success")?.value ?? 0;
  const oFailure = outcomeCounts.find((r) => r.name === "failure")?.value ?? 0;
  const oBlockedStalled = outcomes.filter((x) => x.outcome === "blocked" || x.outcome === "stalled").length;

  // --- Node map geometry -------------------------------------------------
  const clusters = useMemo(() => {
    const keyOf = (i: Item) => groupBy === "update" ? (updateOf.get(i.code)?.id ?? "U0")
      : groupBy === "page" ? i.page : groupBy === "verdict" ? i.verdict : i.status;
    const labelOf = (k: string) => groupBy === "update"
      ? `${k} ${updates.find((u) => u.id === k)?.title ?? ""}` : k;
    const shortOf = (k: string) => (groupBy === "update" ? k : k.length > 18 ? `${k.slice(0, 17)}…` : k);
    const colorOf = (k: string) => groupBy === "verdict" ? (VHEX[k] ?? "#888")
      : groupBy === "status" ? (SHEX[k] ?? "#888")
      : "#64748b";
    const m = new Map<string, Item[]>();
    for (const i of items) m.set(keyOf(i), [...(m.get(keyOf(i)) ?? []), i]);
    const keys = [...m.keys()].sort();
    const W = 860, H = 720;
    const cols = Math.max(1, Math.ceil(Math.sqrt(keys.length * (W / (H - 80)))));
    const rows = Math.max(1, Math.ceil(keys.length / cols));
    const cellW = W / cols;
    const cellH = H / rows;
    return keys.map((k, idx) => {
      const cx = ((idx % cols) + 0.5) * cellW;
      const cy = (Math.floor(idx / cols) + 0.5) * cellH - 22;
      const list = m.get(k) ?? [];
      const maxR = Math.min(cellW, cellH - 54) / 2 - 18;
      const nodes = list.map((item, n) => {
        const r = maxR * Math.sqrt((n + 1) / Math.max(1, list.length)) * 0.92;
        const a = n * 2.399963;
        return { item, x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
      });
      return { key: k, label: labelOf(k), short: shortOf(k), color: colorOf(k), cx, cy, maxR, nodes, count: list.length };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, groupBy, updateOf, updates]);

  const needle = search.trim().toLowerCase();
  const matches = (i: Item) => !needle
    || [i.code, i.component, i.page, i.subpage, i.verdict, i.status].join(" ").toLowerCase().includes(needle);
  const selected = items.find((i) => i.code === selectedCode) ?? null;
  const focusCluster = clusters.find((c) => c.key === focus) ?? null;

  // --- History replay: cumulative state over time ------------------------
  const timeline = useMemo(() => {
    const state = new Map<string, string>();
    const points: { label: string; decided: number; done: number; verified: number }[] = [];
    const snapshot = history.filter((h) => h.source === "initial-snapshot");
    const rest = history.filter((h) => h.source !== "initial-snapshot");
    const push = (label: string) => {
      const vals = [...state.values()];
      points.push({
        label,
        decided: vals.filter((s) => s !== "proposed" && s !== "deleted").length,
        done: vals.filter((s) => s === "done" || s === "verified" || s === "archived").length,
        verified: vals.filter((s) => s === "verified").length,
      });
    };
    if (snapshot.length) {
      for (const h of snapshot) state.set(h.item_code, h.to_status);
      push(`snapshot ${new Date(snapshot[0]?.created_at ?? "").toLocaleDateString()}`);
    }
    for (const h of rest) {
      if (h.to_status === "deleted") state.delete(h.item_code); else state.set(h.item_code, h.to_status);
      push(new Date(h.created_at).toLocaleDateString());
    }
    return points;
  }, [history]);

  const transitions = history.filter((h) => h.source !== "initial-snapshot");
  const transitionRows = [...STATUSES, "deleted"].map((s) => ({
    name: s, value: transitions.filter((h) => h.to_status === s).length, fill: SHEX[s] ?? "#888",
  }));
  const everRows = STATUSES.map((s) => ({
    name: s, fill: SHEX[s] ?? "#888",
    value: new Set([
      ...history.filter((h) => h.to_status === s).map((h) => h.item_code),
      ...items.filter((i) => i.status === s).map((i) => i.code),
    ]).size,
  }));

  const outcomeTimeline = useMemo(() => {
    const cum: Record<string, number> = Object.fromEntries(OUTCOMES.map((o) => [o, 0]));
    return outcomes.map((o, idx) => {
      cum[o.outcome] = (cum[o.outcome] ?? 0) + 1;
      return { label: `#${idx + 1} ${o.ref}`, ...cum };
    });
  }, [outcomes]);

  const planStack = updates.map((u) => ({
    name: u.id,
    ...Object.fromEntries(STATUSES.map((s) => [s, u.items.filter((i) => i.status === s).length])),
    donePct: pct(u.items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length, u.items.length),
    totalItems: u.items.length,
  }));

  const reviewRows = reviews.map((r) => ({
    name: r.slug.replace("review-", "R").split("-")[0]?.toUpperCase() ?? r.slug,
    findings: r.header?.findings.length ?? 0,
    significant: r.header?.significant.length ?? 0,
    chars: r.body.length,
    title: r.title,
  }));

  const exportMd = () => download("agentacles-analyze.md", [
    `# Agentacles — Data (${total} items)`, ``,
    `## Current percentages`,
    `- Decided (not proposed): ${decided}/${total} = ${pct(decided, total)}%`,
    `- Completion (done+verified+archived): ${doneish}/${total} = ${pct(doneish, total)}% (${archivedCount} archived, ${total - archivedCount} active)`,
    `- Verified: ${verified}/${total} = ${pct(verified, total)}% · verified of done+verified+archived: ${pct(verified, doneish)}%`,
    `- Attempted (ever building/done/verified/archived): ${attemptedCodes.size} · verified of attempted: ${pct(verified, attemptedCodes.size)}%`,
    ``, `## By verdict`, ...verdictRows.map((r) => `- ${r.name}: ${r.value} (${pct(r.value, total)}%)`),
    ``, `## By status`, ...statusRows.map((r) => `- ${r.name}: ${r.value} (${pct(r.value, total)}%)`),
    ``, `## By page`, ...pageRows.map((r) => `- ${r.name}: ${r.value} (${pct(r.value, total)}%)`),
    ``, `## Plan updates`,
    ...updates.map((u) => `- ${u.id} ${u.title}: ${u.items.length} items, ${u.items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length} done/verified/archived (${pct(u.items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length, u.items.length)}%), ${u.items.filter((i) => i.status === "archived").length} archived`),
    ``, `## Outcomes (${outcomes.length} records)`,
    ...outcomeCounts.map((r) => `- ${r.name}: ${r.value} (${pct(r.value, outcomes.length)}%)`),
    `- Resolved success rate success/(success+failure): ${pct(oSuccess, oSuccess + oFailure)}%`,
    ...outcomes.map((o) => `- [${o.outcome}] ${o.scope} ${o.ref} ${o.label} — benefit: ${o.benefit || "—"} · issue: ${o.issue || "—"} · ${o.note}`),
    ``, `## History (${history.length} events, ${transitions.length} transitions after initial snapshot)`,
    ...[...history].reverse().map((h) => `- ${h.created_at} ${h.item_code} ${h.component}: ${h.from_status ?? "∅"} → ${h.to_status} (${h.source})`),
  ].join("\n"));

  if (qItems.isPending || qHist.isPending) return <p className="py-10 text-center text-[var(--dim)]">Loading analysis…</p>;
  const err = qItems.error ?? qHist.error;
  if (err) return <p className="py-10 text-center">Couldn't load analysis: {err instanceof Error ? err.message : String(err)}</p>;

  const kpis: { label: string; value: string; sub: string }[] = [
    { label: "Items", value: String(total), sub: `${pageKeys.length} pages · ${updates.length} updates` },
    { label: "Decided", value: `${pct(decided, total)}%`, sub: `${decided}/${total} not proposed` },
    { label: "Completion", value: `${pct(doneish, total)}%`, sub: `${doneish}/${total} done+verified+archived (${archivedCount} archived)` },
    { label: "Verified", value: `${pct(verified, total)}%`, sub: `${verified}/${total} · ${pct(verified, doneish)}% of done` },
    { label: "Outcome success", value: outcomes.length ? `${pct(oSuccess, oSuccess + oFailure)}%` : "—", sub: outcomes.length ? `${oSuccess} success / ${oFailure} failure resolved` : "no outcome records yet" },
    { label: "Blocked+stalled", value: outcomes.length ? `${pct(oBlockedStalled, outcomes.length)}%` : "—", sub: `${oBlockedStalled}/${outcomes.length} outcome records` },
  ];

  return (
    <section aria-label="Data" className="grid gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className={card}>
            <p className="mono text-[11px] uppercase tracking-wide text-[var(--dim)]">{k.label}</p>
            <p className="mono text-2xl font-bold leading-tight">{k.value}</p>
            <p className="text-xs text-[var(--dim)]">{k.sub}</p>
          </div>
        ))}
      </div>
      {notice && <p role="status" className="text-sm text-[var(--dim)]">{notice}</p>}

      {/* Top open items — computed live from rows */}
      <div className={card}>
        <h3 className={h3}>Top open fix items <span className="mono text-xs font-normal text-[var(--dim)]">P0/P1 fix verdict, newest review first · live</span></h3>
        <ol className="mt-1 grid gap-1 text-sm">
          {items
            .filter((i) => i.verdict === "fix" && (i.priority === "P0" || i.priority === "P1")
              && !["done", "verified", "parked", "rejected", "archived"].includes(i.status))
            .sort((a, b) => a.priority.localeCompare(b.priority)
              || (b.page.startsWith("Review 6") ? 1 : 0) - (a.page.startsWith("Review 6") ? 1 : 0)
              || (b.page.startsWith("Review 5") ? 1 : 0) - (a.page.startsWith("Review 5") ? 1 : 0)
              || a.code.localeCompare(b.code))
            .slice(0, 8)
            .map((i, n) => (
              <li key={i.id} className="flex gap-2 rounded bg-[var(--surface2)] px-2.5 py-1.5">
                <span aria-hidden className="mono font-bold text-[var(--dim)]">{n + 1}</span>
                <span className="min-w-0">
                  <strong className="mono text-xs" style={{ color: i.priority === "P0" ? "var(--cut)" : "var(--fix)" }}>{i.priority}</strong>{" "}
                  <span className="mono text-xs text-[var(--dim)]">{i.code} · {updateOf.get(i.code)?.id ?? "U0"} · {i.status}</span>{" "}
                  {i.component}
                </span>
              </li>
            ))}
        </ol>
        <p className="mono mt-1 text-xs text-[var(--dim)]">
          {items.filter((i) => i.verdict === "fix" && i.priority === "P0" && !["done", "verified", "parked", "rejected", "archived"].includes(i.status)).length} open P0 fix of{" "}
          {items.filter((i) => i.priority === "P0").length} P0 total · {total} items
        </p>
      </div>

      {/* Node map */}
      <div className={card}>
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className={`${h3} mr-1`}>Node map</h3>
          {(["update", "page", "verdict", "status"] as GroupBy[]).map((g) => (
            <button key={g} type="button" className={chip(groupBy === g)} aria-pressed={groupBy === g}
              aria-label={`Group node map by ${g}`}
              onClick={() => { setGroupBy(g); setFocus(null); }}>by {g}</button>
          ))}
          <span className="flex-1" />
          <button type="button" className={chip(false)} aria-label="Zoom node map out"
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}>−</button>
          <span className="mono text-xs">{Math.round(zoom * 100)}%</span>
          <button type="button" className={chip(false)} aria-label="Zoom node map in"
            onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100))}>+</button>
          <button type="button" className={chip(false)} aria-label="Reset node map view"
            onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); setFocus(null); setSelectedCode(null); }}>reset</button>
        </div>
        <p className="mt-1 text-xs text-[var(--dim)]">
          {total} item nodes clustered by {groupBy}; each node links to its {groupBy} hub.
          Fill = verdict, ring = status; hubs are neutral. Tap a hub to focus its cluster, tap a node for detail, drag to pan.
          {needle && ` Search “${search}” highlights ${items.filter(matches).length} node(s).`}
        </p>
        <svg viewBox="0 0 860 720" className="mt-1 w-full touch-none select-none rounded-[var(--radius)] bg-[var(--bg)]"
          role="img" aria-label={`Node map of ${total} tracked items grouped by ${groupBy}`}
          onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x, dy = e.clientY - d.y;
            if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
            if (d.moved) { setPan((p) => ({ x: p.x + dx * 2, y: p.y + dy * 2 })); drag.current = { x: e.clientX, y: e.clientY, moved: true }; }
          }}
          onPointerUp={() => { setTimeout(() => { drag.current = null; }, 0); }}
          onPointerLeave={() => { drag.current = null; }}>
          <g transform={`translate(${430 + pan.x} ${360 + pan.y}) scale(${zoom}) translate(-430 -360)`}>
            {clusters.map((c) => {
              const dim = (focus !== null && focus !== c.key);
              return (
                <g key={c.key} opacity={dim ? 0.18 : 1}>
                  {c.nodes.map(({ item, x, y }) => (
                    <line key={`e-${item.code}`} x1={c.cx} y1={c.cy} x2={x} y2={y}
                      stroke={c.color} strokeWidth={focus === c.key ? 1.4 : 0.7}
                      opacity={matches(item) ? 0.35 : 0.05} />
                  ))}
                  {c.nodes.map(({ item, x, y }) => (
                    <circle key={item.code} cx={x} cy={y}
                      r={selectedCode === item.code ? 9 : 5.5}
                      fill={VHEX[item.verdict]} stroke={SHEX[item.status]}
                      strokeWidth={selectedCode === item.code ? 3.5 : 2}
                      opacity={matches(item) ? 1 : 0.15}
                      style={{ cursor: "pointer" }}
                      onClick={() => { if (!drag.current?.moved) setSelectedCode(selectedCode === item.code ? null : item.code); }}>
                      <title>{item.code} {item.component} — {item.verdict} · {item.status} · {updateOf.get(item.code)?.id ?? "U0"}</title>
                    </circle>
                  ))}
                  <circle cx={c.cx} cy={c.cy} r={focus === c.key ? 17 : 14} fill={c.color}
                    stroke="var(--surface)" strokeWidth={2.5} style={{ cursor: "pointer" }}
                    onClick={() => { if (!drag.current?.moved) setFocus(focus === c.key ? null : c.key); }}>
                    <title>{c.label}: {c.count} items ({pct(c.count, total)}%)</title>
                  </circle>
                  <text x={c.cx} y={c.cy + 4} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#fff"
                    style={{ pointerEvents: "none" }}>{c.count}</text>
                  <text x={c.cx} y={c.cy + c.maxR + 16} textAnchor="middle" fontSize={14} fontWeight="bold"
                    fill="var(--text)" stroke="var(--bg)" strokeWidth={4} paintOrder="stroke"
                    style={{ pointerEvents: "none" }}>{c.short}</text>
                  <text x={c.cx} y={c.cy + c.maxR + 31} textAnchor="middle" fontSize={11}
                    fill="var(--dim)" stroke="var(--bg)" strokeWidth={3} paintOrder="stroke"
                    style={{ pointerEvents: "none" }}>{pct(c.count, total)}% of {total}</text>
                </g>
              );
            })}
          </g>
        </svg>
        <div className="mono mt-2 grid gap-1.5 rounded-[var(--radius)] bg-[var(--surface2)]/60 p-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="w-24 shrink-0 font-bold text-[var(--dim)]">Fill (verdict)</span>
            {VERDICTS.map((v) => <span key={v} className="inline-flex items-center gap-1"><span aria-hidden style={{ color: VHEX[v] }}>●</span>{v}</span>)}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="w-24 shrink-0 font-bold text-[var(--dim)]">Ring (status)</span>
            {STATUSES.map((s) => <span key={s} className="inline-flex items-center gap-1"><span aria-hidden style={{ color: SHEX[s] }}>◎</span>{s}</span>)}
          </div>
        </div>
        {focusCluster && (
          <div className="mt-2 rounded-[var(--radius)] bg-[var(--surface2)] p-2.5 text-sm">
            <strong>{focusCluster.label}</strong> — {focusCluster.count} items ({pct(focusCluster.count, total)}%)
            <CountLegend total={focusCluster.count} rows={VERDICTS.map((v) => ({
              name: v, fill: VHEX[v] ?? "#888",
              value: focusCluster.nodes.filter((n) => n.item.verdict === v).length,
            }))} />
            <CountLegend total={focusCluster.count} rows={STATUSES.map((s) => ({
              name: s, fill: SHEX[s] ?? "#888",
              value: focusCluster.nodes.filter((n) => n.item.status === s).length,
            })).filter((r) => r.value > 0)} />
          </div>
        )}
        {selected && (
          <div className="mt-2 rounded-[var(--radius)] border p-2.5 text-sm"
            style={{ borderColor: VHEX[selected.verdict], borderLeftWidth: 5 }}>
            <p><strong>{selected.code} {selected.component}</strong></p>
            <p className="mono text-xs text-[var(--dim)]">
              {selected.page} › {selected.subpage} · {selected.verdict} · {selected.priority} ·
              evidence:{selected.evidence} · {selected.status} ·
              {updateOf.get(selected.code) ? ` ${updateOf.get(selected.code)?.id} ${updateOf.get(selected.code)?.category}` : " unassigned"}
            </p>
            <p className="mt-1"><span className="mono text-xs text-[var(--dim)]">WHY </span>{selected.why}</p>
            <p className="mt-0.5"><span className="mono text-xs text-[var(--dim)]">BENEFIT </span>{selected.benefit}</p>
          </div>
        )}
      </div>

      {/* Current breakdowns */}
      <div className="grid gap-2 sm:grid-cols-2">
        <Donut title="By verdict (type)" rows={verdictRows} />
        <Donut title="By status" rows={statusRows} />
        <HBars title="By priority" rows={priorityRows} />
        <HBars title="By evidence class" rows={evidenceRows} />
      </div>
      <HBars title="By page" rows={pageRows} note="Tracker pages, including Review 4 A/B/C, Review 5 canary and Review 6 fresh rows as their own pages." />

      {/* Plan progress */}
      <div className={card}>
        <h3 className={h3}>Plan progress by update — stacked by status</h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={planStack} margin={{ left: 0, right: 8, top: 16, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} domain={[0, "dataMax"]} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {STATUSES.map((s, idx) => (
              <Bar key={s} dataKey={s} stackId="status" fill={SHEX[s]}
                radius={idx === STATUSES.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
        <ul className="mono mt-1 grid gap-0.5 text-xs sm:grid-cols-2">
          {updates.map((u) => {
            const d = u.items.filter((i) => i.status === "done" || i.status === "verified" || i.status === "archived").length;
            const v = u.items.filter((i) => i.status === "verified").length;
            return (
              <li key={u.id}>
                <span aria-hidden className="text-[var(--dim)]">●</span> {u.id} {u.items.length} items
                ({pct(u.items.length, total)}% of all) · done+verified+archived {d} ({pct(d, u.items.length)}%) · verified {v}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Reviews extrapolation */}
      <div className={card}>
        <h3 className={h3}>Reviews — findings per review</h3>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={reviewRows} margin={{ left: 0, right: 8, top: 16, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} domain={[0, "dataMax"]} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="findings" name="all findings (paraphrased)" fill="#475569" radius={[4, 4, 0, 0]}>
              <LabelList dataKey="findings" position="top" fontSize={11} />
            </Bar>
            <Bar dataKey="significant" name="most significant" fill="#94a3b8" radius={[4, 4, 0, 0]}>
              <LabelList dataKey="significant" position="top" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <ul className="mt-1 grid gap-0.5 text-xs text-[var(--dim)]">
          {reviewRows.map((r) => (
            <li key={r.name}><span className="mono font-bold text-[var(--text)]">{r.name}</span> {r.title} — {r.findings} findings, {r.significant} significant, {r.chars.toLocaleString()} chars full text</li>
          ))}
        </ul>
      </div>

      {/* Formulas */}
      <div className={card}>
        <h3 className={h3}>Rates — formulas</h3>
        <ul className="mt-1 grid gap-1 text-sm leading-relaxed">
          <li><strong>Decision rate</strong> = decided ÷ total = {decided} ÷ {total} = <strong>{pct(decided, total)}%</strong> (decided = any status except proposed)</li>
          <li><strong>Completion</strong> = (done + verified + archived) ÷ total = {doneish} ÷ {total} = <strong>{pct(doneish, total)}%</strong> ({archivedCount} archived, {total - archivedCount} active; archived counts as completed, put away)</li>
          <li><strong>Verification of completed</strong> = verified ÷ (done + verified + archived) = {verified} ÷ {doneish} = <strong>{pct(verified, doneish)}%</strong></li>
          <li><strong>Attempted</strong> = items ever building/done/verified/archived (history ∪ current) = {attemptedCodes.size}; <strong>verified of attempted</strong> = {verified} ÷ {attemptedCodes.size} = <strong>{pct(verified, attemptedCodes.size)}%</strong></li>
          <li><strong>Outcome resolved success</strong> = success ÷ (success + failure) = {oSuccess} ÷ {oSuccess + oFailure} = <strong>{outcomes.length ? `${pct(oSuccess, oSuccess + oFailure)}%` : "— (no records)"}</strong></li>
          <li><strong>Outcome pursuit success</strong> = success ÷ all outcome records = {oSuccess} ÷ {outcomes.length} = <strong>{pct(oSuccess, outcomes.length)}%</strong>; blocked+stalled share = {oBlockedStalled} ÷ {outcomes.length} = <strong>{pct(oBlockedStalled, outcomes.length)}%</strong></li>
          <li className="text-xs text-[var(--dim)]">Every percentage names its denominator; breakdowns sum to their stated n.</li>
        </ul>
      </div>

      {/* History */}
      <div className={card}>
        <h3 className={h3}>Historical tracking — cumulative status over time</h3>
        <p className="text-xs text-[var(--dim)]">
          {history.length} history events: an initial snapshot of {history.filter((h) => h.source === "initial-snapshot").length} items at their status when
          tracking began (labelled, not invented past; later review rows enter via their logged moves), then every status change since
          ({transitions.length} transition(s) so far), each timestamped.
        </p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={timeline} margin={{ left: 0, right: 12, top: 12, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tick={{ fontSize: 11 }} domain={[0, "dataMax"]} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="stepAfter" dataKey="decided" name="decided (cumulative state)" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="stepAfter" dataKey="done" name="done+verified+archived" stroke="#0d9488" strokeWidth={2} dot={{ r: 3 }} />
            <Line type="stepAfter" dataKey="verified" name="verified" stroke="#65a30d" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <div>
            <h4 className="mono text-xs font-bold text-[var(--dim)]">TRANSITIONS SINCE SNAPSHOT (n={transitions.length})</h4>
            <CountLegend rows={transitionRows} total={transitions.length} />
            {transitions.length === 0 && <p className="text-xs text-[var(--dim)]">No status changes yet — change any status in Items/Plan and it is logged here with a timestamp.</p>}
          </div>
          <div>
            <h4 className="mono text-xs font-bold text-[var(--dim)]">EVER REACHED, CUMULATIVE (of {total} items)</h4>
            <CountLegend rows={everRows} total={total} />
          </div>
        </div>
        <h4 className="mono mt-3 text-xs font-bold text-[var(--dim)]">
          HISTORY LOG — newest first ({showAllHistory ? history.length : Math.min(25, history.length)} of {history.length})
        </h4>
        <ul className="mt-1 grid max-h-72 gap-1 overflow-y-auto text-xs">
          {[...history].reverse().slice(0, showAllHistory ? undefined : 25).map((h) => (
            <li key={h.id} className="rounded bg-[var(--surface2)] px-2 py-1.5">
              <span className="mono">{new Date(h.created_at).toLocaleString()}</span>{" "}
              <strong className="mono">{h.item_code}</strong> {h.component}:{" "}
              <span className="mono">{h.from_status ?? "∅"} → <span style={{ color: SHEX[h.to_status] }}>{h.to_status}</span></span>{" "}
              <span className="mono text-[var(--dim)]">({h.source})</span>
            </li>
          ))}
        </ul>
        {history.length > 25 && (
          <button type="button" className={`${chip(false)} mt-2`} aria-expanded={showAllHistory}
            aria-label={showAllHistory ? "Show fewer history events" : "Show all history events"}
            onClick={() => setShowAllHistory(!showAllHistory)}>
            {showAllHistory ? "Show recent 25" : `Show all ${history.length} events`}
          </button>
        )}
      </div>

      {/* Outcomes */}
      <div className={card}>
        <h3 className={h3}>Plan outcomes &amp; follow-ups</h3>
        <p className="text-xs text-[var(--dim)]">
          Record what happened when a plan update or item was pursued: success, failure, blocked,
          stalled or in-progress, with the follow-up benefit actually seen and issues encountered.
        </p>
        {outcomes.length > 0 ? (
          <>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <Donut title="Outcomes share" rows={outcomeCounts} />
              <div className={card}>
                <h4 className={h3}>Cumulative outcomes over records</h4>
                <ResponsiveContainer width="100%" height={190}>
                  <LineChart data={outcomeTimeline} margin={{ left: 0, right: 12, top: 12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} domain={[0, "dataMax"]} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    {OUTCOMES.map((o) => (
                      <Line key={o} type="stepAfter" dataKey={o} stroke={OHEX[o]} strokeWidth={2} dot={{ r: 3 }} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <ul className="mono mt-2 grid gap-0.5 text-xs sm:grid-cols-2">
              {updates.filter((u) => u.id !== "U0").map((u) => {
                const recs = outcomes.filter((o) => o.scope === "update" && o.ref === u.id);
                return (
                  <li key={u.id}>
                    <span aria-hidden className="text-[var(--dim)]">●</span> {u.id}: {recs.length} record(s)
                    {recs.length > 0 && <> — {OUTCOMES.filter((o) => recs.some((r) => r.outcome === o))
                      .map((o) => `${o} ${recs.filter((r) => r.outcome === o).length} (${pct(recs.filter((r) => r.outcome === o).length, recs.length)}%)`).join(" · ")}</>}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="mt-2 rounded-[var(--radius)] bg-[var(--surface2)] p-2.5 text-sm">
            No outcome records yet — success/failure/blocked/stalled percentages start at the first
            record below. Nothing is back-filled or guessed.
          </p>
        )}

        <form className="mt-3 grid gap-2 rounded-[var(--radius)] border border-[var(--border)] p-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            const label = oScope === "update"
              ? (updates.find((u) => u.id === oRef)?.title ?? "")
              : (items.find((i) => i.code === oRef)?.component ?? "");
            addOutcome.mutate({
              scope: oScope, ref: oRef, label, outcome: oKind,
              benefit: oBenefit, issue: oIssue, note: oNote,
            });
          }}>
          <h4 className="mono text-xs font-bold text-[var(--dim)]">RECORD AN OUTCOME</h4>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Outcome scope">
            {(["update", "item"] as const).map((s) => (
              <button key={s} type="button" className={chip(oScope === s)} aria-pressed={oScope === s}
                aria-label={`Outcome for a plan ${s}`}
                onClick={() => { setOScope(s); setORef(s === "update" ? "U1" : (items[0]?.code ?? "")); }}>
                {s === "update" ? "plan update" : "single item"}
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-xs text-[var(--dim)]">{oScope === "update" ? "Update" : "Item"}
              <select aria-label={oScope === "update" ? "Outcome update" : "Outcome item"} value={oRef}
                onChange={(e) => setORef(e.target.value)}
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]">
                {oScope === "update"
                  ? updates.map((u) => <option key={u.id} value={u.id}>{u.id} — {u.title}</option>)
                  : items.map((i) => <option key={i.code} value={i.code}>{i.code} {i.component}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-xs text-[var(--dim)]">Outcome
              <select aria-label="Outcome kind" value={oKind}
                onChange={(e) => setOKind(e.target.value as OutcomeKind)}
                className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]">
                {OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-xs text-[var(--dim)]">Follow-up benefit seen
            <textarea {...FIELDS.addOutcome.benefit} aria-label="Follow-up benefit" rows={2} value={oBenefit}
              onChange={(e) => setOBenefit(e.target.value)} placeholder="What actually improved, with evidence…"
              className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
          </label>
          <label className="grid gap-1 text-xs text-[var(--dim)]">Issues encountered
            <textarea {...FIELDS.addOutcome.issue} aria-label="Issues encountered" rows={2} value={oIssue}
              onChange={(e) => setOIssue(e.target.value)} placeholder="Blockers, regressions, surprises…"
              className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
          </label>
          <label className="grid gap-1 text-xs text-[var(--dim)]">Note
            <input {...FIELDS.addOutcome.note} aria-label="Outcome note" value={oNote}
              onChange={(e) => setONote(e.target.value)} placeholder="Pass / date / evidence pointer…"
              className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
          </label>
          <button type="submit" disabled={addOutcome.isPending || !oRef}
            className="justify-self-start rounded-[var(--radius)] bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
            Record outcome
          </button>
        </form>

        {outcomes.length > 0 && (
          <ul className="mt-3 grid gap-2">
            {[...outcomes].reverse().map((o) => {
              const draft = drafts[o.id] ?? { benefit: o.benefit, issue: o.issue, note: o.note };
              const dirty = draft.benefit !== o.benefit || draft.issue !== o.issue || draft.note !== o.note;
              return (
                <li key={o.id} className="rounded-[var(--radius)] border border-[var(--border)] p-2.5"
                  style={{ borderLeft: `5px solid ${OHEX[o.outcome]}` }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="mono text-sm" style={{ color: OHEX[o.outcome] }}>{o.outcome}</strong>
                    <span className="text-sm">{o.scope} <strong className="mono">{o.ref}</strong> {o.label}</span>
                    <span className="mono text-xs text-[var(--dim)]">
                      {new Date(o.created_at).toLocaleString()}
                      {o.updated_at !== o.created_at && ` · edited ${new Date(o.updated_at).toLocaleString()}`}
                    </span>
                    <span className="flex-1" />
                    <select aria-label={`Outcome kind for ${o.ref} record ${o.id}`} value={o.outcome}
                      onChange={(e) => updateOutcome.mutate({ id: o.id, outcome: e.target.value as OutcomeKind })}
                      className="rounded border border-[var(--border)] bg-[var(--bg)] px-1 py-1 text-xs">
                      {OUTCOMES.map((k) => <option key={k} value={k}>{k}</option>)}
                    </select>
                    <button type="button" className="mono text-xs text-[var(--cut)]"
                      aria-label={`Delete outcome record for ${o.ref}`}
                      onClick={() => deleteOutcome.mutate(o.id)}>delete</button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <label className="grid gap-1 text-xs text-[var(--dim)]">Follow-up benefit
                      <textarea {...FIELDS.updateOutcome.benefit} aria-label={`Benefit for ${o.ref} outcome`} rows={2}
                        value={draft.benefit}
                        onChange={(e) => setDrafts({ ...drafts, [o.id]: { ...draft, benefit: e.target.value } })}
                        className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
                    </label>
                    <label className="grid gap-1 text-xs text-[var(--dim)]">Issues encountered
                      <textarea {...FIELDS.updateOutcome.issue} aria-label={`Issues for ${o.ref} outcome`} rows={2}
                        value={draft.issue}
                        onChange={(e) => setDrafts({ ...drafts, [o.id]: { ...draft, issue: e.target.value } })}
                        className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
                    </label>
                  </div>
                  <label className="mt-2 grid gap-1 text-xs text-[var(--dim)]">Note
                    <input {...FIELDS.updateOutcome.note} aria-label={`Note for ${o.ref} outcome`} value={draft.note}
                      onChange={(e) => setDrafts({ ...drafts, [o.id]: { ...draft, note: e.target.value } })}
                      className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm text-[var(--text)]" />
                  </label>
                  <button type="button" disabled={!dirty || updateOutcome.isPending}
                    onClick={() => updateOutcome.mutate({ id: o.id, ...draft })}
                    className="mt-2 rounded-[var(--radius)] bg-[var(--accent)] px-3 py-1.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-40">
                    Save follow-up
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <button type="button" className={`${chip(false)} justify-self-start`} onClick={exportMd}>
        ⤓ Export analysis .md (percentages, outcomes, full history)
      </button>
    </section>
  );
}
