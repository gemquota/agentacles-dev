# Demo-bar archive — event matrices + preset definitions (REVI-59)

Exported 2027-01-01 (Dayne: "Export matrices to KB, close
REVI-59"). Source of truth for what survives:
`client/src/ResonanceWaveforms.tsx` at vD:0.9.44 (live bar),
plus CHANGELOG.md / DATA-PLAN.md history for the archived
DEMO. This file is the export payload for the Gang KB record
`agentacles-demo-bar-matrices-archive` — if you are reading
it in the repo, the KB upsert is the same text.

## Completeness — read this first

NOT a complete export of the demo bar. Recoverable and
included below: the full live event→parameter matrix
(EVENT_VECTORS, 23 named vectors + 2 derivation
variants), the live instrument parameters (Maintenance
fortress C, the picked preset), derivation rules, demo-only
parameters named in the archive header, and the preset/
variant family structure with names, ranks and intensity
scores from the changelog.

LOST (removed with the DEMO in vD:0.9.32, 2026-12-30, not
present in current source): the exact slider override sets
for the 21 preset variants (and the earlier 15 presets),
the 37 grouped slider definitions with ranges/steps, the
situation emulations, the 9 showcase scenes, Matrix B
expression-flare values per event, and the all-21 row
rendering rules beyond the two named in the header. Those
values cannot be reconstructed from what remains; anyone
retuning starts from Maintenance fortress C below.

## Event → parameter matrix (live, exact)

Fields: impulseActor / impulsePartner (live units, op=1.0,
tanh-scaled into amplitude, cap 4/agent), dPhiFactor
(phase difference multiplied toward 0°), dPhiPullToPi
(fraction pulled toward 180°), kDelta / kFactor (coupling
K), ambiguityFactor, roundsDelta, impulseSettleFactor.

| Event | Vector |
|---|---|
| op | impulseActor: 1, impulsePartner: 0 |
| accept | impulseActor: 0.8, impulsePartner: 0, dPhiFactor: 0.75, kDelta: 0.15 |
| rejection | impulseActor: 0.8, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.7, ambiguityFactor: 1.25 |
| ideate | impulseActor: 0.4, impulsePartner: 0, ambiguityFactor: 1.1 |
| probe | impulseActor: 0.3, impulsePartner: 0, ambiguityFactor: 1.18 |
| converge | impulseActor: 0.4, impulsePartner: 0, dPhiFactor: 0.92, ambiguityFactor: 0.7, roundsDelta: 1 |
| transform | impulseActor: 0.4, impulsePartner: 0.25, dPhiFactor: 0.9, kDelta: 0.03, ambiguityFactor: 0.85 |
| testArmed | impulseActor: 0.4, impulsePartner: 0, dPhiPullToPi: 0.15, kFactor: 0.95, ambiguityFactor: 0.9 |
| falsifierCatch | impulseActor: 0.8, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.7, ambiguityFactor: 0.7, roundsDelta: 1 |
| failureSurvived | impulseActor: 0.5, impulsePartner: 0, dPhiFactor: 0.9, kDelta: 0.05, ambiguityFactor: 0.85, roundsDelta: 1 |
| gatePass | impulseActor: 0.5, impulsePartner: 0, dPhiFactor: 0.85, kDelta: 0.1, ambiguityFactor: 0.8, roundsDelta: 1 |
| gateFail | impulseActor: 0.3, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.7, ambiguityFactor: 1.1, roundsDelta: 1 |
| decide | impulseActor: 0.4, impulsePartner: 0.4, dPhiFactor: 0.6, kDelta: 0.25, ambiguityFactor: 0.85, roundsDelta: 1 |
| lock | impulseActor: 1, impulsePartner: 0, dPhiFactor: 0.4, kDelta: 0.35, ambiguityFactor: 0.7, roundsDelta: 1 |
| consolidate | impulseActor: 0.3, impulsePartner: 0.3, kDelta: 0.05, ambiguityFactor: 0.85 |
| escalate | impulseActor: 0.3, impulsePartner: 0, dPhiPullToPi: 0.5, kFactor: 0.6, ambiguityFactor: 0.9, roundsDelta: 1 |
| configure | impulseActor: 0.2, impulsePartner: 0.2, dPhiFactor: 0.85, kDelta: 0.1 |
| finish | impulseActor: 0.3, impulsePartner: 0.3, kDelta: 0.1, ambiguityFactor: 0.5, roundsDelta: 1, impulseSettleFactor: 0.5 |
| solo | impulseActor: 1, impulsePartner: 0, ambiguityFactor: 0.95 |
| coAnswer | impulseActor: 0.6, impulsePartner: 0.6, dPhiFactor: 0.9, kDelta: 0.05, ambiguityFactor: 0.95 |
| runStart | impulseActor: 0.6, impulsePartner: 0 |
| rerunFork | impulseActor: 0.6, impulsePartner: 0, dPhiPullToPi: 0.25, kFactor: 0.9, ambiguityFactor: 1.15 |
| failed | impulseActor: 0, impulsePartner: 0, dPhiPullToPi: 0.25, kFactor: 0.9, ambiguityFactor: 1.1 |

Derivation variants merged over a base vector:
- soloCompletion (decide/lock/finish without partner
  acceptance): id=solo, impulseActor 0, ambiguityFactor
  0.9, roundsDelta 1 — solo work never aligns phase.
- unresolved gate: id=probe, impulseActor 0.2,
  ambiguityFactor 1.05.

Event derivation: run created = runStart (rerunFork if
parentRunId); second side joining a run = coAnswer;
invocation created = op (solo if acceptanceMode solo);
partner response = accept / rejection; completion maps by
operation (ideate/probe/converge/transform/consolidate/
escalate/configure direct; falsifier+failure_inject by
validationOutcome → falsifierCatch / failureSurvived /
testArmed; gate → gatePass / gateFail / probe-variant;
decide/lock partner-only else soloCompletion; finish solo
→ soloCompletion); failed/unresolved = failed; executing
30min+ without acknowledgement derives failed at
dispatchedAt+30min. Stall is derived state (awaited side
flatlines amber, amplitude 0), not an event.

State rules: impulses decay exp(-dt/tau), tau = 3× median
inter-event gap clamped [2min, 6h]; dPhi starts at pi;
K starts 0, clamped [0,1], 3-day half-life; ambiguity
starts 1, clamped [0,1], converged-clean at <=0.05 (jitter
and halo exactly zero); amplitude = 4×tanh(impulse);
shared carrier cycles = 0.5 + 11.5×((ampG+ampN)/2 +
sqrt(ampG×ampN))/8 (idle 0.5, solo max 3.375, equal max
12); coverage = sqrt(K/0.25) capped 1, floored 12.5%.

## Live instrument = Maintenance fortress C · bastion

The picked preset (Dayne, 2026-12-30), exact live constants:

```ts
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
```

Pre-pick reference values it replaced: carrier 1–24 cycles,
phase speed 0.5Hz, combined gain 11 / solo 5.5, jitter
±30°/ambiguity, halo 1.2×, feather 3%, taper 6%.

Demo-only parameters archived with the DEMO (named in the
source header, no live source): maintenance sub-effects at
maintenance=max — decay ×8, phase pull 100%, K retention
100%; tau time-lapse scale 8000ms; 3 master sliders (Gang
contribution, Nyx contribution, maintenance benefit);
all-21 view rules — full-length rows, shared 0.25Hz phase
clock (live bar keeps K window at 0.225Hz).

## Preset / variant families (structure recoverable, values lost)

Original 15 slider presets (vD:0.9.21): Live instrument
(reference), Hairline glass, Neon overdrive, Deep swell,
Oscilloscope needle, Cathedral window, Hair-trigger
window, Ambiguity storm, Crystal lock, Brutal falsifier,
Rapid repair, Maintenance fortress, Ephemeral, Solos
forward, Sum only. Intensity (0–100, vD:0.9.25): Hairline
glass 23 (least) … Neon overdrive 72 (most); named scores:
Deep swell 32, Cathedral window 33, Maintenance fortress
44, Crystal lock 41.

21 variants (vD:0.9.28): 3 variants (A softer, B original
exact, C harder) of ranks #1 Hairline glass
(whisper/original/bright edge), #3 Cathedral window
(cloister/original/rose window), #5 Maintenance fortress
(keep/original/bastion), #9 Solos forward (duet
thread/original/crossfire), favs #12 Hair-trigger window
(safety catch/original/dead-man switch), #13 Ephemeral
(mayfly/original/blink), #14 Ambiguity storm
(squall/original/whiteout). B-anchor intensity scores
23/33/44/49/53/55/67; Hairline A 17 least, Ambiguity
storm C whiteout 75 most. vD:0.9.30 halved every variant's
carrier cycles + phase speed. Maintenance fortress C
(bastion) was picked live; the other 20 variants' exact
slider sets are the lost part above.

## Provenance

ResonanceWaveforms.tsx header + EVENT_VECTORS + LIVE_PARAMS
(vD:0.9.44); CHANGELOG vD:0.9.20–0.9.32; DATA-PLAN demo
entries 2026-12-29/30. Exported for REVI-59, 2027-01-01.
