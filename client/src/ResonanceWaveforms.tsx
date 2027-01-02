import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type ApiResponse } from "./api";

/* Resonance-bar waveforms (Dayne, 2026-12-29; live tuning
   picked 2026-12-30). The resonance BAR is the only waveform
   surface (yin-yang disc canned 2026-12-29). State is derived
   only from recorded RRE events (listRreInvocations +
   listRreRuns); no actions/tables of its own.
   - Honest resonance: BOTH agents share ONE carrier
     frequency — different frequencies can only interfere,
     never resonate. Default phase difference is pi (exact
     opposites), so equal waves cancel to flat until partner
     acceptance/lock pulls them into phase. Contribution
     events raise that agent's amplitude (decaying impulses,
     tau = 3x median inter-event gap, clamped 2min-6h) and,
     through both amplitudes, the shared carrier cycles:
     equal contribution raises frequency most. Equal
     amplitude + phase lock = combined peak 2x each agent.
     A silent partner leaves the other's wave at full
     amplitude in the sum — never halved.
   - Bar: edge-to-edge under the bar buttons/centre pill.
     Solo waveforms 50% transparent; combined 10%
     transparent, coloured the exact average (50/50 mix)
     of the two solo colours but much more saturated
     (saturation x3 baked into the stroke colour in JS —
     blue+yellow averages to pale sage, so a slight boost
     barely reads; Dayne, 2026-12-30; NO CSS filter on
     the animated paths, the filter version froze load
     on Dayne's moto),
     slight glow in the same colour; faint ambiguity halo band
     around the combined line. Phase difference dPhi and
     coupling K move ONLY on events (accept x0.75/K+0.15,
     partner-accepted lock x0.4/K+0.35, rejection/falsifier
     kicks toward pi and weakens K; K 3-day half-life).
     Ambiguity starts at 1, x0.7 per completed round, x1.25
     on rejection; <= 0.05 converged clean. Shown as phase
     jitter +-(ambiguity x jitterDeg) plus the halo. A
     stalled run flatlines the awaited side's solo line in
     amber.
   - Wave window: ONE contiguous centred region carries the
     wave, flattened to the centre line outside it. The
     partial-to-full spread happens EARLY and is the
     SHORT-TIMEFRAME aspect: coverage = sqrt(K / 0.25)
     capped at 1, floored at 12.5%, full length by K 0.25;
     beyond that coupling reads in dPhi/peak/carrier.
   - Live tuning = Maintenance fortress C · bastion
     (Dayne, 2026-12-30: "I pick maintenance fortress c now
     archive the demo bar"). Every slider value of that
     preset that has a live meaning is now the live
     constant in LIVE_PARAMS below: carrier 0.5-12 cycles
     (was 1-24), phase speed 0.225Hz (was 0.5), combined
     gain 17 / solo gain 8 (was 11 / 5.5), jitter +-40deg
     per ambiguity (was 30), halo 1.8x ambiguity (was 1.2),
     window feather 4% (was 3%), endpoint taper 6%
     (unchanged), and the values the preset inherited
     unchanged (amp cap 4, coverage floor 12.5%, window
     full by K 0.25, converge threshold 0.05). The DEMO
     dev tab — showcase, situations, 21 preset variants,
     grouped sliders, event matrices, all-21 rows — is
     archived/removed with this pick; nothing of it renders
     any more. Its demo-only parameters archive with it
     rather than being invented live: the maintenance
     sub-effects (decay x8, phase pull 100%, K retention
     100% at maintenance = max) and the tau time-lapse
     scale (8000ms) only ever acted on the demo's
     hand-dialled maintenance slider / time-lapsed decay,
     which have no live source — live tau stays 3x median
     inter-event gap and live phase/K stay event-earned,
     exactly as the matrix always stated. Two all-21 VIEW
     rules likewise do not transfer: full-length rows and
     the shared 0.25Hz phase clock were how the variants
     were compared, not preset parameters, so the live bar
     keeps its K window and runs at C's own 0.225Hz. */

type Person = "gang" | "nyx";
type Inv = ApiResponse<typeof api, "listRreInvocations">["invocations"][number];
type Run = ApiResponse<typeof api, "listRreRuns">["runs"][number];

const AMBER = "#d9a441";
/* Combined-wave colour: the exact 50/50 average of the two
   solo colours, saturation boosted x3 (Dayne, 2026-12-30).
   Computed in JS from the worn theme's fill colours and
   painted as a plain stroke — deliberately NO CSS filter
   on the animated path: vD:0.9.33 drew it with
   `filter: drop-shadow(...) saturate(3)` repainted every
   frame, and the Space then wouldn't load on Dayne's moto
   (low-end Android WebViews rasterise SVG filters on CPU;
   the audit never mounts this component — refused viewer —
   so it passed there and froze on device). The glow is a
   wider, fainter under-stroke in the same colour instead.
   Grey themes stay grey — saturating invents no hue. */
const COMBINED_COLOUR_FALLBACK =
  "color-mix(in srgb, var(--gang-fill) 50%, var(--nyx-fill) 50%)";

function parseColour(colour: string): [number, number, number] | null {
  const hex = colour.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex?.[1]) {
    const h = hex[1].length === 3
      ? hex[1].split("").map((c) => c + c).join("")
      : hex[1];
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  const rgb = colour.trim().match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}

/* 50/50 sRGB average of the two fills, then the CSS
   saturate(3) filter matrix applied in JS — byte-identical
   colour to the vD:0.9.33 filter version, baked into the
   stroke instead of repainted as a filter every frame.
   Null when either fill isn't a parseable colour; the
   caller falls back to the color-mix average
   (unsaturated, still filter-free). */
function saturatedAverageColour(a: string, b: string): string | null {
  const ca = parseColour(a);
  const cb = parseColour(b);
  if (!ca || !cb) return null;
  const avg = ca.map((v, i) => (v + (cb[i] ?? v)) / 2);
  const s = 3;
  const matrix = [
    [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
  ];
  const hex = (v: number) =>
    Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
  return `#${matrix
    .map((row) => hex(row.reduce((sum, coeff, i) => sum + coeff * (avg[i] ?? 0), 0)))
    .join("")}`;
}
const other = (p: Person): Person => (p === "gang" ? "nyx" : "gang");
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/* Amplitude cap 4 per agent (combined peak cap 8). */
const AMP_MAX = 4;
/* Line starts/ends meet (Dayne, 2026-12-29): every drawn
   waveform line tapers to a common endpoint over its first/
   last 6% (smoothstep, zero slope at both ends), so no line
   starts or ends in mid-air: bar lines start and end on
   the centre line at both screen edges. Display only —
   cycles/peak are the untapered model. */
const endTaper = (s: number, frac = 0.06): number => {
  if (frac <= 0) return 1;
  const t = clamp(Math.min(s, 1 - s) / frac, 0, 1);
  return t * t * (3 - 2 * t);
};

/* Wave window / coverage (Dayne, 2026-12-29): each waveform
   line shows ONE contiguous centred region of the wave and
   omits the rest entirely — no dashes, no spliced
   intervals. The region expands outward symmetrically from
   the centre (s = 0.5) on a sqrt curve that saturates
   EARLY: coverage = sqrt(K / fullAt) capped at 1, floored
   at 12.5% so a region always shows at K 0. fullAt = 0.25:
   middle 25% at K 0.016, 50% at K 0.0625, 75% at K 0.14,
   100% full continuous wave already at K 0.25. The window
   is therefore the SHORT-TIMEFRAME aspect — recent coupling
   (a co-answer +0.05, an accept +0.15) opens most of it,
   and live K's 3-day half-life retracts it within days;
   coupling earned beyond K 0.25 no longer lengthens the
   window and reads instead in dPhi, peak and carrier.
   Display only: it windows the drawn lines/halo, never the
   model values. */
const patternCoverage = (
  coupling: number,
  floor: number,
  fullAt: number,
): number =>
  clamp(
    Math.max(Math.sqrt(clamp(coupling, 0, 1) / Math.max(fullAt, 0.01)), floor),
    0, 1,
  );
/* How strongly the bar wave shows at s: fully inside the
   shown region, easing to the flat centre line outside it
   over the feather, so the omitted part of the wave does
   not leak through. */
function windowEnvelope(s: number, coverage: number, feather: number): number {
  if (coverage >= 1) return 1;
  const lo = 0.5 - coverage / 2;
  const hi = 0.5 + coverage / 2;
  const d = s < lo ? lo - s : s > hi ? s - hi : 0;
  if (feather <= 0) return d === 0 ? 1 : 0;
  const t = clamp(1 - d / feather, 0, 1);
  return t * t * (3 - 2 * t);
}

/* Live bar tuning: Maintenance fortress C · bastion
   (Dayne's pick, 2026-12-30 — see header). Gain values are
   drawn relative to the pre-pick reference gains (combined
   11, solo 5.5), exactly as the preset row drew them:
   combined 17/11 and solo 8/5.5 of the old heights. */
const LIVE_PARAMS = {
  ampMax: AMP_MAX,
  /* Earned carrier range, cycles across the bar. */
  cyclesBase: 0.5,
  cyclesMax: 12,
  /* Ambiguity: jitter degrees and halo amplitude per unit
     of ambiguity, and the converged-clean threshold. */
  jitterDeg: 40,
  haloFactor: 1.8,
  convergeThreshold: 0.05,
  /* K/coverage: smallest window shown, K at which the
     short-timeframe window reaches full length, feather. */
  coverageFloor: 0.125,
  coverageFullAt: 0.25,
  windowFeather: 0.04,
  /* Phase: render-clock speed, shared by both agents. */
  phaseSpeedHz: 0.225,
  /* Display geometry: endpoint taper fraction, combined-
     and solo-line gains (relative to the refs below). */
  endTaperFrac: 0.06,
  combinedGain: 17,
  soloGain: 8,
} as const;
const COMBINED_GAIN_REF = 11;
const SOLO_GAIN_REF = 5.5;

/* Honest resonance (Dayne, 2026-12-29): one shared carrier
   for both agents — Gang and Nyx are the SAME sine,
   separated only by amplitude and phase difference dPhi
   (default pi: exact opposites, cancelling). The combined
   wave is their literal sum. No harmonics, no detune.
   Ambiguity touches the wave only as phase jitter
   +-(ambiguity x 40deg) on dPhi (split symmetrically
   between the agents, smoothly resampled, so the combined
   peak fluctuates with it) plus a faint noise halo of
   amplitude 1.8 x ambiguity around the combined wave —
   halo is a magnitude indicator only, never added to the
   sum. Converge x0.7 shrinks both; <= 0.05 both are zero
   and the wave is clean.
   Shared carrier cycles are earned by contribution, not
   dialled: cycles = 0.5 + 11.5 x (mean amplitude +
   geometric-mean amplitude) / 8 with amplitudes 0-4 each
   (the /8 is 2 x AMP_MAX, so the bracket is the
   contribution fraction of its max). Idle 0.5 cycles; solo
   max (4,0) = 3.375; equal max (4,4) = 12 — equality
   raises frequency most, because the geometric term only
   grows when BOTH contribute. Frequency still cannot
   create resonance on its own: at dPhi 180deg equal waves
   cancel at 12 cycles exactly as they did at 3; only phase
   lock makes the peak. */
function sharedCycles(ampGang: number, ampNyx: number): number {
  const { ampMax, cyclesBase, cyclesMax } = LIVE_PARAMS;
  const contribution = (ampGang + ampNyx) / 2 + Math.sqrt(Math.max(0, ampGang * ampNyx));
  return cyclesBase + (cyclesMax - cyclesBase) * (contribution / (2 * ampMax));
}
function agentWave(side: Person, cycles: number, s: number, phase: number, dPhi: number, jitter = 0): number {
  /* Jitter is split symmetrically (-jitter/2 Gang, +jitter/2
     Nyx) so the effective phase difference is dPhi + jitter,
     jitter within +-(ambiguity x 40deg) — never
     double-counted. */
  return Math.sin(2 * Math.PI * cycles * s - phase + (side === "gang" ? -jitter / 2 : dPhi + jitter / 2));
}

/* Ambiguity effect (Dayne, 2026-12-29): at <= 0.05
   converged and clean — jitter and halo are exactly zero,
   not merely small. Above that the full ambiguity drives
   both, so each converge round (x0.7) visibly shrinks
   jitter and halo. */
const ambiguityEffect = (ambiguity: number): number =>
  ambiguity <= LIVE_PARAMS.convergeThreshold ? 0 : clamp(ambiguity, 0, 1);
/* Smooth resampling: a few incommensurate sines, ~[-1, 1],
   wandering on a seconds timescale — timing uncertainty you
   can watch, not per-frame flicker. Deterministic in t. */
function jitterUnit(t: number): number {
  return (Math.sin(t * 0.9) + 0.6 * Math.sin(t * 1.7 + 1.3) + 0.4 * Math.sin(t * 2.9 + 4.1)) / 2;
}
/* Halo noise along the wave: higher spatial frequencies,
   slowly evolving, ~[-1, 1]. Drawn at +-1.8 x ambiguity
   around the combined wave as a faint band. */
function haloNoise(s: number, t: number): number {
  return (Math.sin(2 * Math.PI * 7 * s + t * 3.1)
    + 0.6 * Math.sin(2 * Math.PI * 13 * s - t * 4.7 + 2)
    + 0.4 * Math.sin(2 * Math.PI * 23 * s + t * 6.3 + 5)) / 2;
}

/* ---- Event vectors (Dayne, 2026-12-29) ----
   Recorded RRE events map to these vectors: what the event
   does to the state the bar depicts (impulses, dPhi,
   K/window, ambiguity/jitter/halo, rounds). Impulse weights
   are live units (op = 1.0, tanh-scaled into amplitude).
   Caps, the earned-carrier range, thresholds and geometry
   are the instrument (LIVE_PARAMS) — events fill them,
   never retune them. */
interface EventVector {
  impulseActor: number;
  impulsePartner: number;
  /* dPhi multiplied toward 0deg (alignment), or pulled this
     fraction of the way toward 180deg (apartness). */
  dPhiFactor?: number;
  dPhiPullToPi?: number;
  kDelta?: number;
  kFactor?: number;
  ambiguityFactor?: number;
  roundsDelta?: number;
  /* Settle impulses (session closed, energy banks down). */
  impulseSettleFactor?: number;
}
const EVENT_VECTORS: Record<string, EventVector> = {
  /* Work begins: actor energy up; dPhi untouched, so energy
     alone never fakes alignment. */
  op: { impulseActor: 1, impulsePartner: 0 },
  /* The phase-aligning event: dPhi walks toward 0deg and
     K +0.15 spreads the short-timeframe window most of the
     way to full in one step. */
  accept: { impulseActor: 0.8, impulsePartner: 0, dPhiFactor: 0.75, kDelta: 0.15 },
  /* Apartness declared: dPhi kicked halfway back to
     opposite, K narrows, ambiguity reopens. */
  rejection: { impulseActor: 0.8, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.7, ambiguityFactor: 1.25 },
  /* Candidates multiply: ambiguity opens x1.10. */
  ideate: { impulseActor: 0.4, impulsePartner: 0, ambiguityFactor: 1.1 },
  /* The biggest uncertainty gets named: ambiguity x1.18. */
  probe: { impulseActor: 0.3, impulsePartner: 0, ambiguityFactor: 1.18 },
  /* What survives is named: ambiguity x0.70, rounds +1,
     dPhi eases x0.92. */
  converge: { impulseActor: 0.4, impulsePartner: 0, dPhiFactor: 0.92, ambiguityFactor: 0.7, roundsDelta: 1 },
  /* Reshaped for both: partner shares the impulse,
     ambiguity x0.85, slight alignment. */
  transform: { impulseActor: 0.4, impulsePartner: 0.25, dPhiFactor: 0.9, kDelta: 0.03, ambiguityFactor: 0.85 },
  /* A kill-test exists but hasn't fired: small apartness
     pull, ambiguity x0.90. */
  testArmed: { impulseActor: 0.4, impulsePartner: 0, dPhiPullToPi: 0.15, kFactor: 0.95, ambiguityFactor: 0.9 },
  /* Disagreement that taught something: apart like a
     rejection, but the round completes so ambiguity falls
     x0.70 — apart, yet clearer. */
  falsifierCatch: { impulseActor: 0.8, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.7, ambiguityFactor: 0.7, roundsDelta: 1 },
  /* The claim took the hit and stood: K +0.05, dPhi x0.90,
     ambiguity x0.85. */
  failureSurvived: { impulseActor: 0.5, impulsePartner: 0, dPhiFactor: 0.9, kDelta: 0.05, ambiguityFactor: 0.85, roundsDelta: 1 },
  /* Measured against the evaluator and passed: K +0.10,
     dPhi x0.85, ambiguity x0.80. */
  gatePass: { impulseActor: 0.5, impulsePartner: 0, dPhiFactor: 0.85, kDelta: 0.1, ambiguityFactor: 0.8, roundsDelta: 1 },
  /* Blocked at the gate: apartness, narrowing window,
     ambiguity reopens x1.10; the round still completes. */
  gateFail: { impulseActor: 0.3, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.7, ambiguityFactor: 1.1, roundsDelta: 1 },
  /* A decision both signed: both gain energy, dPhi x0.60,
     K +0.25 — second-strongest alignment, short of a lock. */
  decide: { impulseActor: 0.4, impulsePartner: 0.4, dPhiFactor: 0.6, kDelta: 0.25, ambiguityFactor: 0.85, roundsDelta: 1 },
  /* Resonance proper: dPhi x0.40, K +0.35 (past the
     window's early full-at point on its own), ambiguity
     x0.70 — equal amplitudes now add instead of cancelling. */
  lock: { impulseActor: 1, impulsePartner: 0, dPhiFactor: 0.4, kDelta: 0.35, ambiguityFactor: 0.7, roundsDelta: 1 },
  /* The rolling summary banks what was earned: both sides
     share energy, K +0.05 retention, ambiguity x0.85. */
  consolidate: { impulseActor: 0.3, impulsePartner: 0.3, kDelta: 0.05, ambiguityFactor: 0.85 },
  /* Deadlock declared honestly: dPhi halfway to opposite,
     K x0.60, ambiguity x0.90 falls — naming it is clarity. */
  escalate: { impulseActor: 0.3, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.6, ambiguityFactor: 0.9, roundsDelta: 1 },
  /* Shared engine agreed: slight alignment and window.
     Configure is engine state, not wave state, so it never
     retunes the instrument. */
  configure: { impulseActor: 0.2, impulsePartner: 0.2, dPhiFactor: 0.85, kDelta: 0.1 },
  /* Closed against its termination conditions: ambiguity
     halves, K retains +0.10, impulses settle x0.50 —
     energy banks down, the window stays earned. */
  finish: { impulseActor: 0.3, impulsePartner: 0.3, kDelta: 0.1, ambiguityFactor: 0.5, roundsDelta: 1, impulseSettleFactor: 0.5 },
  /* One side works alone, labelled solo: actor energy, a
     little own-side clarity; dPhi and K explicitly held.
     Solo work never masquerades as alignment. */
  solo: { impulseActor: 1, impulsePartner: 0, ambiguityFactor: 0.95 },
  /* Both answer the same prompt: equal impulses raise the
     carrier most, dPhi eases x0.90, K +0.05. */
  coAnswer: { impulseActor: 0.6, impulsePartner: 0.6, dPhiFactor: 0.9, kDelta: 0.05, ambiguityFactor: 0.95 },
  /* A refinement session opens: asker energy only. */
  runStart: { impulseActor: 0.6, impulsePartner: 0 },
  /* History forks instead of rewriting: ambiguity reopens
     x1.15, dPhi pulled a quarter apart, K x0.90. */
  rerunFork: { impulseActor: 0.6, impulsePartner: 0, dPhiPullToPi: 0.25, kFactor: 0.9, ambiguityFactor: 1.15 },
  /* No acknowledgement, no invention: ambiguity x1.10,
     K x0.90, dPhi a quarter apart. */
  failed: { impulseActor: 0, impulsePartner: 0, dPhiPullToPi: 0.25, kFactor: 0.9, ambiguityFactor: 1.1 },
};

/* Live derivation (Dayne, 2026-12-29): recorded RRE events
   map to EVENT_VECTORS. Creation = op (or solo), partner
   response = accept/rejection, completion = the
   operation-specific event, validation outcome decides
   catch vs survived vs armed, solo completions never align
   phase, both-sides-in-one-run = co-answer, parent run =
   rerun fork, failed/unresolved = signal lost. Stall stays
   derived state from stalled runs: the awaited side's solo
   line flatlines amber at amplitude 0. */
interface Ev {
  t: number;
  side: Person;
  id: string;
  /* Smaller variant of an event (solo completion,
     unresolved gate): merged over the event's vector. */
  vector?: Partial<EventVector>;
}

function completionEventId(inv: Inv): { id: string; vector?: Partial<EventVector> } | null {
  if (inv.status === "failed" || inv.status === "unresolved") return { id: "failed" };
  if (inv.status !== "completed") return null;
  const soloCompletion = {
    id: "solo",
    vector: { impulseActor: 0, ambiguityFactor: 0.9, roundsDelta: 1 },
  };
  switch (inv.operationId) {
    case "rre.ideate": return { id: "ideate" };
    case "rre.probe": return { id: "probe" };
    case "rre.converge": return { id: "converge" };
    case "rre.transform": return { id: "transform" };
    case "rre.falsifier":
    case "rre.failure_inject":
      if (inv.validationOutcome === "fail") return { id: "falsifierCatch" };
      if (inv.validationOutcome === "pass") return { id: "failureSurvived" };
      return { id: "testArmed" };
    case "rre.gate":
      if (inv.validationOutcome === "pass") return { id: "gatePass" };
      if (inv.validationOutcome === "fail") return { id: "gateFail" };
      return { id: "probe", vector: { impulseActor: 0.2, ambiguityFactor: 1.05 } };
    case "rre.decide":
      return inv.acceptanceMode === "partner" ? { id: "decide" } : soloCompletion;
    case "rre.lock":
      return inv.acceptanceMode === "partner" ? { id: "lock" } : soloCompletion;
    case "rre.consolidate": return { id: "consolidate" };
    case "rre.escalate": return { id: "escalate" };
    case "rre.configure": return { id: "configure" };
    case "rre.finish":
      return inv.acceptanceMode === "solo" ? soloCompletion : { id: "finish" };
    default:
      /* Unknown/generic completion: a completed round. A
         recorded validation fail is a catch wherever it lands. */
      if (inv.validationOutcome === "fail") return { id: "falsifierCatch" };
      return { id: "converge" };
  }
}

function deriveEvents(invs: Inv[], runs: Run[]): Ev[] {
  const evs: Ev[] = [];
  for (const run of runs) {
    evs.push({
      t: Date.parse(run.createdAt), side: run.askerSide,
      id: run.parentRunId ? "rerunFork" : "runStart",
    });
  }
  /* Co-answer: both sides invoked inside one run — fires when
     the second side joins, credited to that side. */
  const runActors = new Map<string, Map<Person, number>>();
  for (const inv of invs) {
    if (!inv.runId) continue;
    const bySide = runActors.get(inv.runId) ?? new Map<Person, number>();
    const t = Date.parse(inv.createdAt);
    if (!bySide.has(inv.actor) || t < (bySide.get(inv.actor) ?? Infinity)) {
      bySide.set(inv.actor, t);
    }
    runActors.set(inv.runId, bySide);
  }
  for (const bySide of runActors.values()) {
    if (bySide.size < 2) continue;
    const joined = [...bySide.entries()].sort((a, b) => a[1] - b[1])[1];
    if (joined) evs.push({ t: joined[1], side: joined[0], id: "coAnswer" });
  }
  for (const inv of invs) {
    evs.push({
      t: Date.parse(inv.createdAt), side: inv.actor,
      id: inv.acceptanceMode === "solo" ? "solo" : "op",
    });
    if (inv.partnerRespondedAt && inv.partnerResponseBy) {
      evs.push({
        t: Date.parse(inv.partnerRespondedAt),
        side: inv.partnerResponseBy,
        id: inv.status === "rejected" ? "rejection" : "accept",
      });
    }
    const completion = completionEventId(inv);
    if (completion) {
      evs.push({ t: Date.parse(inv.updatedAt), side: inv.actor, ...completion });
    } else if (inv.effectiveStatus === "unresolved" && inv.dispatchedAt) {
      /* Executing with no acknowledgement for 30min+ reads
         unresolved — derived, never written back. */
      evs.push({ t: Date.parse(inv.dispatchedAt) + 30 * 60_000, side: inv.actor, id: "failed" });
    }
  }
  return evs.filter((e) => Number.isFinite(e.t)).sort((a, b) => a.t - b.t);
}

interface WaveState {
  amp: Record<Person, number>;
  dPhi: number; coupling: number; ambiguity: number;
  stalled: Record<Person, boolean>;
}

function deriveState(invs: Inv[], runs: Run[], now: number): WaveState {
  const evs = deriveEvents(invs, runs);
  const gaps: number[] = [];
  for (let i = 1; i < evs.length; i++) {
    const gap = (evs[i]?.t ?? 0) - (evs[i - 1]?.t ?? 0);
    if (gap > 0) gaps.push(gap);
  }
  gaps.sort((a, b) => a - b);
  const median = gaps.length ? (gaps[Math.floor(gaps.length / 2)] ?? 0) : 0;
  const rawTau = median > 0 ? 3 * median : 6 * 3_600_000;
  const tauMs = clamp(rawTau, 120_000, 6 * 3_600_000);

  /* Sequential impulse accumulation: decay both sides to each
     event, then apply its vector. Equivalent to summing
     decayed weights, and lets finish settle impulses x0.5. */
  const impulse: Record<Person, number> = { gang: 0, nyx: 0 };
  let dPhi = Math.PI; // no lock earned yet: maximally apart, never faked
  let coupling = 0;
  let lastCouplingAt: number | null = null;
  let ambiguity = 1;
  let lastT: number | null = null;
  for (const e of evs) {
    if (lastT !== null) {
      const decay = Math.exp(-Math.max(0, e.t - lastT) / tauMs);
      impulse.gang *= decay;
      impulse.nyx *= decay;
    }
    lastT = e.t;
    const base = EVENT_VECTORS[e.id];
    if (!base) continue;
    const v: EventVector = { ...base, ...e.vector };
    impulse[e.side] += v.impulseActor;
    impulse[other(e.side)] += v.impulsePartner;
    if (v.impulseSettleFactor !== undefined) {
      impulse.gang *= v.impulseSettleFactor;
      impulse.nyx *= v.impulseSettleFactor;
    }
    if (v.dPhiFactor !== undefined) dPhi *= v.dPhiFactor;
    if (v.dPhiPullToPi !== undefined) dPhi += (Math.PI - dPhi) * v.dPhiPullToPi;
    if (v.kDelta !== undefined) {
      coupling = clamp(coupling + v.kDelta, 0, 1);
      lastCouplingAt = e.t;
    }
    if (v.kFactor !== undefined) {
      coupling *= v.kFactor;
      lastCouplingAt = e.t;
    }
    if (v.ambiguityFactor !== undefined) {
      ambiguity = clamp(ambiguity * v.ambiguityFactor, 0, 1);
    }
  }
  if (lastT !== null) {
    const decay = Math.exp(-Math.max(0, now - lastT) / tauMs);
    impulse.gang *= decay;
    impulse.nyx *= decay;
  }
  if (lastCouplingAt !== null) {
    coupling *= Math.pow(0.5, Math.max(0, now - lastCouplingAt) / (3 * 86_400_000));
  }

  const stalled: Record<Person, boolean> = { gang: false, nyx: false };
  for (const run of runs) {
    if (run.effectiveStatus !== "stalled") continue;
    const mine = invs.filter((inv) => inv.runId === run.runId)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    const latest = mine[mine.length - 1];
    const sides: Person[] = !latest
      ? run.answerers
      : latest.status === "awaiting_partner"
        ? [other(latest.actor)]
        : [latest.actor];
    for (const side of sides) stalled[side] = true;
  }

  const amp = (p: Person) => (stalled[p] ? 0 : AMP_MAX * Math.tanh(impulse[p]));
  return {
    amp: { gang: amp("gang"), nyx: amp("nyx") },
    dPhi, coupling, ambiguity, stalled,
  };
}

/* The resonance bar is the ONLY waveform surface: edge-to-edge
   across the screen width, under the bar buttons and centre
   pill. Solo waveforms 50% transparent; combined 10%
   transparent (opacity 0.9), coloured the exact 50/50
   average of the two solo colours with saturation boosted
   x3 (Dayne, 2026-12-30: "average of the 2 colours but
   more saturated"; the plain average of Gang blue and Nyx
   yellow is pale sage at HSL saturation ~0.15 against
   the parents' 0.54/0.83, so x3 lands ~0.37: clearly
   saturated, still below both parents, no neon clip.
   Grey themes stay grey — saturating invents no hue).
   The colour is computed from the worn theme's fills
   (props, so it re-averages when the theme changes) and
   the glow is a wider fainter under-stroke in the same
   colour — no CSS filter anywhere on the animated paths
   (the filter version froze load on Dayne's moto; see
   COMBINED_COLOUR_FALLBACK above). Faint ambiguity halo
   band around the combined line. Shared carrier, dPhi +
   jitter, K window envelope flattening the wave to the
   centre line outside the shown region (the line still
   runs edge to edge), endpoint taper so line starts/ends
   meet at the centre. Live derivation only — there is no
   demo state to show. */
function ResonanceBarWaveformsInner({
  gangFill,
  nyxFill,
}: {
  gangFill: string;
  nyxFill: string;
}) {
  const invs = useQuery({
    queryKey: ["resonanceWaveInvocations"],
    queryFn: () => api.listRreInvocations({ limit: 100 }),
    staleTime: 30_000, refetchInterval: 60_000,
  });
  const runs = useQuery({
    queryKey: ["resonanceWaveRuns"],
    queryFn: () => api.listRreRuns({ limit: 50 }),
    staleTime: 30_000, refetchInterval: 60_000,
  });
  const [tick, setTick] = useState(0);
  const reduced = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let last = 0;
    /* 66ms tick (~15fps): the phase clock is 0.225Hz, so
       this is still smooth, and it halves the repaint work
       of the 33ms tick the load-freezing build used. */
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || t - last < 66) return;
      last = t;
      setTick(Math.floor(t / 66) * 66);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);
  const live = useMemo(
    () => deriveState(invs.data?.invocations ?? [], runs.data?.runs ?? [], Date.now()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [invs.data, runs.data, Math.floor(tick / 5000)],
  );
  if (invs.isError || runs.isError) return null;

  const params = LIVE_PARAMS;
  const cycles = sharedCycles(live.amp.gang, live.amp.nyx);
  const ambEff = ambiguityEffect(live.ambiguity);
  const jitterRad = (ambEff * params.jitterDeg * Math.PI / 180) * jitterUnit(tick / 1000);
  const coverage = patternCoverage(live.coupling, params.coverageFloor, params.coverageFullAt);
  const phase = reduced ? 0 : tick / 1000 * 2 * Math.PI * params.phaseSpeedHz;
  const gangWave = (x: number) => live.amp.gang * agentWave("gang", cycles, x, phase, live.dPhi, jitterRad);
  const nyxWave = (x: number) => live.amp.nyx * agentWave("nyx", cycles, x, phase, live.dPhi, jitterRad);
  const combinedWave = (x: number) => gangWave(x) + nyxWave(x);
  /* Geometry: viewBox 1000x44 stretched edge to edge.
     Amplitude scale: combined cap 8 maps to +-19px, solo cap
     4 to +-9.5px at the reference gains, so the sum can
     never clip there; Maintenance fortress C gains scale
     relative to those refs (17/11 combined, 8/5.5 solo),
     exactly as its preset row drew. */
  const W = 1000, H = 44, MID = H / 2, SCALE = 19 / (2 * params.ampMax);
  const shape = (x: number) =>
    windowEnvelope(x, coverage, params.windowFeather) * endTaper(x, params.endTaperFrac);
  const pts = Math.min(320, Math.max(200, Math.ceil(cycles * 20)));
  const linePts = (wave: (x: number) => number, gain = 1) => {
    const out: string[] = [];
    for (let i = 0; i <= pts; i++) {
      const x = i / pts;
      const y = MID - shape(x) * SCALE * gain * wave(x);
      out.push(`${(x * W).toFixed(1)},${y.toFixed(2)}`);
    }
    return out;
  };
  const line = (wave: (x: number) => number, gain = 1) =>
    `M ${linePts(wave, gain).join(" L ")}`;
  /* Ambiguity halo: faint noise band around the combined
     line, amplitude haloFactor x ambiguity. Indicator only —
     not in the sum or the peak. */
  const haloAmp = params.haloFactor * ambEff;
  const haloBand = haloAmp > 0
    ? `M ${linePts((x) => combinedWave(x) + haloAmp * haloNoise(x, tick / 1000),
        params.combinedGain / COMBINED_GAIN_REF).join(" L ")}`
      + ` L ${linePts((x) => combinedWave(x) - haloAmp * haloNoise(x, tick / 1000),
        params.combinedGain / COMBINED_GAIN_REF).reverse().join(" L ")} Z`
    : null;
  const combinedColour =
    saturatedAverageColour(gangFill, nyxFill) ?? COMBINED_COLOUR_FALLBACK;
  const combinedPath = line(combinedWave, params.combinedGain / COMBINED_GAIN_REF);
  return (
    <svg
      data-bar-waveforms
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {haloBand && <path d={haloBand} fill="var(--text)" opacity="0.08" />}
      <path d={line(gangWave, params.soloGain / SOLO_GAIN_REF)} fill="none"
        stroke={live.stalled.gang ? AMBER : "var(--gang-fill)"}
        strokeWidth="1.6" strokeLinecap="round" opacity="0.5" vectorEffect="non-scaling-stroke" />
      <path d={line(nyxWave, params.soloGain / SOLO_GAIN_REF)} fill="none"
        stroke={live.stalled.nyx ? AMBER : "var(--nyx-fill)"}
        strokeWidth="1.6" strokeLinecap="round" opacity="0.5" vectorEffect="non-scaling-stroke" />
      {/* Glow: wider, fainter under-stroke in the combined
          colour. No CSS filter — see the colour comment. */}
      <path d={combinedPath} fill="none"
        stroke={combinedColour}
        strokeWidth="6" strokeLinecap="round" opacity="0.3" vectorEffect="non-scaling-stroke" />
      <path d={combinedPath} fill="none"
        stroke={combinedColour}
        strokeWidth="2.6" strokeLinecap="round" opacity="0.9" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* The bar must never take the Space down with it: if the
   derivation or drawing throws, the waveforms vanish and
   everything else still loads. (The load freeze this
   guards against was a repaint-cost freeze, not a throw,
   but a blank Space from a decorative bar is the same
   failure from Dayne's side of the screen.) */
class WaveformBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function ResonanceBarWaveforms(props: {
  gangFill: string;
  nyxFill: string;
}) {
  return (
    <WaveformBoundary>
      <ResonanceBarWaveformsInner {...props} />
    </WaveformBoundary>
  );
}
