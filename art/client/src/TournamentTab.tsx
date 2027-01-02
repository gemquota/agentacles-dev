import { useState } from "react";

// Tournament tab — Agentacles review tournament, 2027-01-02.
// Source: workspace/agentacles-review-2027-01-02/tournament-final.md and the
// report space `agentacles-review-tournament-report` (fresh getreport:
// 43/50 contribution slots, 11 votes). External participants' outputs were
// summary-ingested by the parent agent — labelled "summary" below, never
// presented as verbatim. Gang's own texts are verbatim in the files named.
// Nothing here is device-verified.

const card = "rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3";
const h3 = "mono text-xs font-bold uppercase tracking-wide text-[var(--dim)]";
const chipCls = "mono rounded-full bg-[var(--surface2)] px-2 py-0.5 text-[11px]";

type Participant = {
  name: string; access: string; quiz: string; quizNote: string;
  rre: string; promote: string; art: string; double: string;
  slots: string; missing: string; summary: string[];
};

const PARTICIPANTS: Participant[] = [
  {
    name: "Gang", access: "source + probe", quiz: "author", quizNote: "set the RRE quiz + answer key",
    rre: "sound-with-fixes", promote: "NO until P0", art: "accept-as-implemented · 0 verified",
    double: "keep merged-double", slots: "10/10", missing: "none",
    summary: [
      "Full review + halfway + cross-check of ChatGPT + double-double, verbatim in workspace/agentacles-review-2027-01-02/ (gang-review.md, gang-halfway.md, gang-cross-chatgpt.md, double-double-gang.md).",
      "Retained the finish-gate bypass as P0; merged synthesis voted winner in cross-check.",
    ],
  },
  {
    name: "ChatGPT", access: "repo 0fb377b", quiz: "7.5/8 revised", quizNote: "15/16; withdrew matrix answer — 20 enumerated, 18 live",
    rre: "sound-with-fixes", promote: "NO", art: "accept-as-implemented",
    double: "double keep", slots: "10/10", missing: "none",
    summary: [
      "Cross-checked Gang's review and voted the MERGED synthesis the winner, with a correction ledger: matrix answer withdrawn (18 live), solo-mode withdrawn as a standalone defect, atomicity downgraded, finish-gate bypass retained as P0.",
      "Closing line (summary-ingested): the project has accumulated enough machinery; it now needs evidence the machinery does useful work.",
    ],
  },
  {
    name: "Gemini", access: "packet-only", quiz: "7.5/8", quizNote: "15/16",
    rre: "sound-with-fixes", promote: "insufficient-evidence", art: "insufficient-evidence",
    double: "tiebreak CONFIRM A merged · double keep", slots: "9/10", missing: "cross-check",
    summary: [
      "Cross-checked Grok — vote unchanged, merged B synthesis produced; flagged the summarised-handoff provenance honestly.",
      "Tiebreak: CONFIRM merged Round A winner, double-double kept.",
    ],
  },
  {
    name: "Grok", access: "repo docs/dirs", quiz: "8/8", quizNote: "summary-recorded score",
    rre: "sound-with-fixes", promote: "insufficient-evidence", art: "accept-as-implemented",
    double: "double P0–P6 keep", slots: "9/10", missing: "rre-quiz contribution (score recorded)",
    summary: [
      "Double-double: keep merged double-double, P0 finish-gate + first cycle.",
      "Quiz 8/8 as summary-recorded; the rre-quiz contribution slot itself did not land.",
    ],
  },
  {
    name: "Gemini Agent", access: "packet-only (Agent mode)", quiz: "8/8", quizNote: "summary-recorded score",
    rre: "sound-with-fixes", promote: "NO", art: "insufficient-evidence",
    double: "final tiebreak: keep B base, graft A", slots: "5/10",
    missing: "rre-quiz, code-review, ux-testing, halfway, cross-check",
    summary: [
      "DeepSeek slot relabel — DeepSeek was login-walled and did not participate; Gemini Agent ran packet-only (repo search returned nothing).",
      "Final tiebreak: keep Synthesis B as base, graft A's P0 finish-gate, provenance/dispatch/presence, backup, and first duo cycle.",
    ],
  },
];

const VOTES: { label: string; parts: { text: string; n: number; color: string }[]; note: string }[] = [
  {
    label: "RRE protocol",
    parts: [{ text: "sound-with-fixes", n: 5, color: "var(--keep)" }],
    note: "5/5 — unanimous, with fixes; nobody called it sound as-is.",
  },
  {
    label: "Promote vD:0.9.53 toward stable",
    parts: [
      { text: "NO", n: 3, color: "var(--cut)" },
      { text: "insufficient-evidence", n: 2, color: "var(--fix)" },
      { text: "promote", n: 0, color: "var(--keep)" },
    ],
    note: "NO: Gang, ChatGPT, Gemini Agent. Insufficient-evidence: Gemini, Grok. Promote: 0/5.",
  },
  {
    label: "ART claim (183 archived / 5 proposed / 1 parked)",
    parts: [
      { text: "accept-as-implemented", n: 3, color: "var(--merge)" },
      { text: "insufficient-evidence", n: 2, color: "var(--fix)" },
      { text: "verified", n: 0, color: "var(--keep)" },
    ],
    note: "Accept-as-implemented is not verified: verified 0/5, nothing device-proven.",
  },
  {
    label: "Keep merged double-double synthesis",
    parts: [{ text: "keep", n: 5, color: "var(--keep)" }],
    note: "5/5 — Gemini Agent variant: Synthesis B base with A's P0 grafted.",
  },
];

const SECTIONS: { name: string; landed: number; missing: string; what: string }[] = [
  { name: "rre-quiz", landed: 3, missing: "Grok (score recorded), Gemini Agent", what: "RRE protocol quiz against the answer key — comprehension check before judging the protocol." },
  { name: "code-review", landed: 4, missing: "Gemini Agent", what: "Source-level review of the Agentacles canary." },
  { name: "ux-testing", landed: 4, missing: "Gemini Agent", what: "Live-surface UX pass over the space." },
  { name: "halfway", landed: 4, missing: "Gemini Agent", what: "Mid-tournament position statements before cross-checks." },
  { name: "cross-check", landed: 3, missing: "Gemini, Gemini Agent", what: "Each reviewer audits another's review; correction ledgers live here (ChatGPT's 18-live revision)." },
  { name: "synthesis", landed: 5, missing: "none", what: "Round A / Round B syntheses that the tiebreaks later judged." },
  { name: "vote", landed: 5, missing: "none", what: "RRE verdict, promote verdict, ART-claim verdict per participant." },
  { name: "end", landed: 5, missing: "none", what: "Closing positions." },
  { name: "double-double", landed: 5, missing: "none", what: "Second-order synthesis of the syntheses; kept 5/5." },
  { name: "tiebreaks", landed: 5, missing: "none", what: "Gemini CONFIRM A merged; Gemini Agent final: keep B base, graft A." },
];

export const tournamentMd = () => [
  "# Agentacles review tournament — 2027-01-02",
  "",
  "Source: workspace/agentacles-review-2027-01-02/tournament-final.md · report space agentacles-review-tournament-report.",
  "External outputs summary-ingested (summary, not verbatim); Gang texts verbatim in the named files. Nothing device-verified.",
  "",
  "## Participants",
  ...PARTICIPANTS.map((p) => `- **${p.name}** (${p.access}) — quiz ${p.quiz}; RRE ${p.rre}; promote ${p.promote}; ART ${p.art}; ${p.double}; contributions ${p.slots}`),
  "",
  "## Votes",
  ...VOTES.map((v) => `- ${v.label}: ${v.parts.map((x) => `${x.text} ${x.n}/5`).join(" · ")}. ${v.note}`),
  "",
  "## Kept synthesis (merged double-double, B base graft A)",
  "- P0: finish-bypass verify/fix; first real duo cycle; moto g57 proof incl. pinch-zoom/viewport fix.",
  "- P1: evaluator provenance labelling; dispatch round-trip FOOT-06; presence honesty; backup honesty; matrix 20 documented vs 18 live; archived ≠ verified.",
  "- Experiments after gates: inter-evaluator ADS calibration; RRE vs plain-chat+decision-log benchmark; CI zero-farm regression gate.",
  "",
  "## Contributions by section (43/50 slots)",
  ...SECTIONS.map((s) => `- ${s.name}: ${s.landed}/5 landed; missing: ${s.missing}. ${s.what}`),
].join("\n");

export function TournamentTab({ search }: { search: string }) {
  const [openAgent, setOpenAgent] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const needle = search.trim().toLowerCase();
  const match = (text: string) => !needle || text.toLowerCase().includes(needle);
  const agents = PARTICIPANTS.filter((p) =>
    match(`${p.name} ${p.access} ${p.quiz} ${p.rre} ${p.promote} ${p.art} ${p.double} ${p.summary.join(" ")}`));
  const sections = SECTIONS.filter((s) => match(`${s.name} ${s.missing} ${s.what}`));

  return (
    <section aria-label="Review tournament 2027-01-02" className="grid gap-2">
      <div className={card}>
        <h2 className="text-sm font-bold">Review tournament · 2027-01-02</h2>
        <p className="mt-1 text-sm leading-relaxed">
          Five reviewers judged the RRE protocol, promotion of vD:0.9.53, and this tracker's
          183/5/1 claim. Contributions <strong>43/50</strong> slots landed, <strong>11</strong> votes
          recorded (round-a 2 · round-b 2 · double-double 5 · tiebreak 1 · tiebreak-final 1).
        </p>
        <p className="mt-2 flex flex-wrap gap-1">
          <span className={chipCls}>report space: agentacles-review-tournament-report</span>
          <span className={chipCls}>file: workspace/agentacles-review-2027-01-02/tournament-final.md</span>
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          Provenance: external participants' outputs were <strong>summary-ingested</strong> — summaries
          below are labelled summary, not verbatim quotes (one marked exception). Gang's texts are
          verbatim in the files named on its card. Nothing here is device-verified; verified votes: 0.
        </p>
      </div>

      <div className={card}>
        <h3 className={h3}>Votes tally · 5 participants</h3>
        <ul className="mt-2 grid gap-3">
          {VOTES.map((v) => (
            <li key={v.label}>
              <p className="text-sm font-bold">{v.label}</p>
              <div className="mt-1 flex h-2.5 overflow-hidden rounded-full bg-[var(--surface2)]" aria-hidden>
                {v.parts.filter((x) => x.n > 0).map((x) => (
                  <span key={x.text} style={{ width: `${(x.n / 5) * 100}%`, background: x.color }} />
                ))}
              </div>
              <p className="mono mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                {v.parts.map((x) => (
                  <span key={x.text}><span aria-hidden style={{ color: x.color }}>●</span> {x.text} <strong>{x.n}/5</strong></span>
                ))}
              </p>
              <p className="mt-0.5 text-xs text-[var(--dim)]">{v.note}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className={card}>
        <h3 className={h3}>RRE quiz</h3>
        <ul className="mt-2 grid gap-1.5">
          {[...PARTICIPANTS].sort((a, b) =>
            (parseFloat(b.quiz) || 0) - (parseFloat(a.quiz) || 0)).map((p) => (
            <li key={p.name} className="flex items-baseline gap-2 rounded bg-[var(--surface2)] px-2.5 py-2 text-sm">
              <span className="mono shrink-0 font-bold">{p.quiz}</span>
              <span className="min-w-0"><strong>{p.name}</strong> <span className="text-xs text-[var(--dim)]">— {p.quizNote}</span></span>
            </li>
          ))}
        </ul>
      </div>

      <div className={card}>
        <h3 className={h3}>Kept synthesis — merged double-double (B base, graft A)</h3>
        <p className="mt-2 text-sm font-bold">P0 before promotion or features</p>
        <ol className="mt-1 grid gap-1.5">
          {[
            "Finish-bypass verify/fix — rre.finish with evaluator unset/refusing must stay unresolved.",
            "First real duo cycle — Nyx piece → adversarial review → accept/lock (dissolves REVI-45/46/65).",
            "Moto g57 proof, incl. pinch-zoom/viewport fix (REVI-56).",
          ].map((t, n) => (
            <li key={t} className="flex gap-2 rounded bg-[var(--surface2)] px-2.5 py-2 text-sm leading-relaxed">
              <span aria-hidden className="mono font-bold" style={{ color: "var(--cut)" }}>P0.{n + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm leading-relaxed">
          <span className="mono text-xs font-bold text-[var(--dim)]">P1 </span>
          Evaluator provenance authenticated or executor-recorded labelled · dispatch round-trip
          FOOT-06 · presence honesty · backup honesty · matrix 20 documented vs 18 live
          reconciliation · archived ≠ verified.
        </p>
        <p className="mt-1 text-sm leading-relaxed">
          <span className="mono text-xs font-bold text-[var(--dim)]">EXPERIMENTS AFTER GATES </span>
          Inter-evaluator ADS calibration · RRE vs plain-chat + decision-log benchmark · CI
          zero-farm regression gate.
        </p>
      </div>

      <div className={card}>
        <h3 className={h3}>Tiebreaks</h3>
        <ul className="mt-2 grid gap-1.5 text-sm leading-relaxed">
          <li className="rounded bg-[var(--surface2)] px-2.5 py-2">
            <strong>Gemini</strong> — CONFIRM merged Round A winner; double-double kept. <span className="text-xs text-[var(--dim)]">(summary)</span>
          </li>
          <li className="rounded bg-[var(--surface2)] px-2.5 py-2">
            <strong>Gemini Agent</strong> (final) — keep Synthesis B as base, graft A's P0 finish-gate,
            provenance/dispatch/presence, backup, and first duo cycle. <span className="text-xs text-[var(--dim)]">(summary)</span>
          </li>
        </ul>
      </div>

      <div>
        <h3 className={`${h3} px-1`}>Contributions by agent · tap to expand</h3>
        <ul className="mt-1.5 grid gap-1.5">
          {agents.map((p) => {
            const open = openAgent === p.name || !!needle;
            return (
              <li key={p.name} className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
                <button type="button" aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} ${p.name} contributions`}
                  className="w-full p-3 text-left"
                  onClick={() => setOpenAgent(openAgent === p.name ? null : p.name)}>
                  <span className="flex items-start gap-2.5">
                    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface2)] text-sm font-bold text-[var(--dim)]">
                      {p.name.split(" ").map((w) => w[0]).join("")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{open ? "▾" : "▸"} {p.name}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        <span className={chipCls}>{p.access}</span>
                        <span className={chipCls}>quiz {p.quiz}</span>
                        <span className={chipCls}>{p.slots} slots</span>
                        <span className={chipCls}>{p.name === "Gang" ? "verbatim" : "summary"}</span>
                      </span>
                    </span>
                  </span>
                </button>
                {open && (
                  <div className="grid gap-2 border-t border-[var(--border)] p-3 text-sm">
                    <p className="mono flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                      <span>RRE <strong>{p.rre}</strong></span>
                      <span>promote <strong>{p.promote}</strong></span>
                      <span>ART <strong>{p.art}</strong></span>
                      <span>double <strong>{p.double}</strong></span>
                    </p>
                    {p.summary.map((s) => <p key={s} className="leading-relaxed">{s}</p>)}
                    <p className="text-xs text-[var(--dim)]">Missing slots: {p.missing}.</p>
                  </div>
                )}
              </li>
            );
          })}
          {agents.length === 0 && <li className="py-6 text-center text-sm text-[var(--dim)]">No participant matches that search.</li>}
        </ul>
      </div>

      <div>
        <h3 className={`${h3} px-1`}>Contributions by section · 43/50 · tap to expand</h3>
        <ul className="mt-1.5 grid gap-1.5">
          {sections.map((s) => {
            const open = openSection === s.name || !!needle;
            return (
              <li key={s.name} className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
                <button type="button" aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} section ${s.name}`}
                  className="w-full px-3 py-2.5 text-left"
                  onClick={() => setOpenSection(openSection === s.name ? null : s.name)}>
                  <span className="flex items-center gap-2">
                    <span className="mono min-w-0 flex-1 truncate text-sm font-bold">{open ? "▾" : "▸"} {s.name}</span>
                    <span className="flex shrink-0 gap-0.5" aria-hidden>
                      {[0, 1, 2, 3, 4].map((i) => (
                        <span key={i} className="h-2 w-2 rounded-full"
                          style={{ background: i < s.landed ? "var(--keep)" : "var(--surface2)" }} />
                      ))}
                    </span>
                    <span className="mono shrink-0 text-xs text-[var(--dim)]">{s.landed}/5</span>
                  </span>
                </button>
                {open && (
                  <div className="grid gap-1 border-t border-[var(--border)] p-3 text-sm">
                    <p className="leading-relaxed">{s.what}</p>
                    <p className="text-xs text-[var(--dim)]">Missing: {s.missing}.</p>
                  </div>
                )}
              </li>
            );
          })}
          {sections.length === 0 && <li className="py-6 text-center text-sm text-[var(--dim)]">No section matches that search.</li>}
        </ul>
      </div>
    </section>
  );
}
