# Reproducibility status (2026-12-30)

Honest limits of a clean external checkout of this snapshot:

- `package.json` contains two machine-local `file:` dependencies
  (`@hatch/space-sdk` and a `lucide-react` tarball under a local workspace
  path). A clean checkout elsewhere cannot install them; no portable
  registry substitute is claimed here.
- Per `AGENTS.md`, this is a web-artifact (Space) directory: build/ship
  only through the web-artifact tools. A local `bun run build` does not
  publish the artifact and is not verification of the live Space.
- What does run locally without those dependencies:
  `node scripts/check-version.mjs` (version consistency) and
  `bun test tests/` (pure execution-contract tests).
- Version alignment 2026-12-30: CHANGELOG head was vD:0.9.1 while
  `DEV_VERSION_CORE` still read 0.9.0 (flagged in the sync-run #3 entry).
  Source and `package.json` were aligned to 0.9.1 locally; this is not a
  build, publish, or live verification.

## Whole-card pass 2026-12-30 (cards 06+07+23)

Implemented locally: execution contract wired into advanceSyncStage /
confirmSync / recordRreResult (false synced claims refused, stage
evidence + matching SHAs required, missing RRE outcome = unresolved,
validation pass requires bound independent evaluator receipt);
DATA-PLAN.md removed from snapshot allowlist + deny-listed; explicit
snapshotState/snapshotError; RRE idempotency race winner ownership
check; Pages shim typed `unsupported_action` (HTTP 501) instead of
false `ok:true`; source viewport zoom re-enabled; top-bar targets
h-11/w-11 (44px) in source.

Still BLOCKED, exact remainders:
- Portable deps + lockfile + frozen install: `@hatch/space-sdk` is a
  machine-local `file:` tarball with no portable registry source in
  this clone; substituting a guessed lucide-react version would be
  unverified. Needs Dayne/artifact-route provisioning.
- CI workflow: not created — workflow creation was explicitly out of
  scope for this pass; needs Dayne go-ahead in the real repo.
- Typecheck/build/live bundle: artifact route only (AGENTS.md); the
  built `docs/assets/*` bundle and `docs/index.html` viewport were
  NOT hand-edited, so source UX fixes are not in the deployed bundle
  until an artifact rebuild/publish.
- RRE atomicity: no transaction API is evidenced in this clone
  (deps absent, no `transaction` usage); completion + config-history
  remain sequential with idempotent history insert. Needs SDK
  transaction support confirmed via artifact route before wiring.
- Browser 390px render + moto g57: owed, not claimed.
