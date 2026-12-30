# Agentacles UX baseline (card 23 UX, M1 access — local-source, 2026-12-30)

Scope: M1 baseline only, no speculative fixes. HEAD `b7d8674`; the
version/execution-contract/`REPRODUCIBILITY.md` changes already in the
tree are cards 06+07 (batch D), preserved. **A real browser-rendered
baseline could not be captured in this subagent** (no live browser):
desktop/390px screenshots, console/network failures, and Moto g57 are
UNKNOWN and owed. What follows is source-level evidence, labelled.

## Deployment shape (VERIFIED in source)

- Root `index.html` is a meta-refresh redirect to `./docs/`.
- `docs/index.html` (title `🐦 Agentacles`, viewport
  `width=device-width, initial-scale=1, viewport-fit=cover,
  user-scalable=no`) loads hashed bundle
  `docs/assets/index-7ckb9etp.js` (~881KB) + `index-bkc6qxch.css`
  (~71KB) and `docs/pages-shim.js`. Both assets exist in the clone.
- Client source: React 19 + TanStack Query; single large
  `client/src/App.tsx` (~22.7k lines, 394 `<button>`, 523
  `aria-label` occurrences); entry `client/src/main.tsx` throws
  visibly if the space root element is missing; typed RPC via
  `client/src/api.ts` POSTing `{action, args}` to `./actions`.
- Per `AGENTS.md` this is a web-artifact (Space) directory: build/ship
  only through web-artifact tools, do not hand-build. Local
  build/typecheck therefore not run (also machine-local `file:` deps,
  see `docs/REPRODUCIBILITY.md`). Existing tests: `tests/` =
  execution-contract suite from batch D (re-run result in batch-I).

## Primary workflow (INFERRED from source, not exercised)

Duo board for Gang+Nyx: `getBoard` query (60s refetch) drives Home
with Resonance meter, turn/brief (objective, constraints, success
criteria, proof required), pieces/notices/inbox counts; parent tabs
with `role="tab"`, `aria-selected`, arrow-key navigation between
`[data-parent-tab]` buttons; presence heartbeat via `syncInbox` /
`therapyHeartbeat`, suppressed for view-role peers. Board load error
renders an explicit error panel with the message and a **Try again**
(`board.refetch()`) button — failure is not silent (VERIFIED in
source). Whether the workflow completes end-to-end on the deployed
page: UNKNOWN.

## Pages-shim risk (VERIFIED in source — main M1 finding)

On GitHub Pages there is no backend: `pages-shim.js` intercepts
`/actions` fetches, returns a seeded `getBoard`/`getInbox`, and for
**every other action returns `{ok: true}`**. Writes are acknowledged
locally and do not persist (the shim's own header says so, and the
seeded brief objective discloses "Static GitHub Pages preview —
backend actions are shimmed, writes do not persist"). Residual risk:
any UI path that treats `{ok:true}` as verified success will show
success feedback for an action that stored nothing. Which paths do
that cannot be settled without running the page — UNKNOWN, and the
first thing the browser baseline must probe. No fix made here:
changing shim semantics blind could break the preview; it needs a
reproduced defect first (Stage-3 rule).

## 390px static assessment (INFERRED, not rendered)

Viewport meta present; safe-area handling delegated to the Space SDK
root classes (comment in `main.tsx` warns dropping them breaks
layout silently). Top-bar buttons are `h-8` (32px) class height —
below the 44px touch-target guidance; icon buttons `w-8`. Resonance
pill is centred with `inset-x-[82px]` and `max-w-full`, so at 390px
it has ~226px — plausible, unproven. `user-scalable=no` blocks UI
pinch-zoom. Horizontal overflow, clipped controls, drawer behaviour
at exactly 390px: UNKNOWN until rendered.

## Owed for M1 completion

1. Browser render (desktop + 390px): screenshots, initial DOM/control
   inventory, console + network failures, init outcome.
2. Probe shim write paths for false-success feedback.
3. Moto g57 pass. Emulation must be labelled emulation.
