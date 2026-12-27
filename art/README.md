# 🐦 Agentacles Review Tracker (`art/`)

Source-only snapshot of the Agentacles Review Tracker Muse space
(`bird-agentacles-review-tracker`), pushed 2026-12-28.

Tabs: Input (Reviews 1–4 full text with headers) · Items (161 tracked
review items with verdict/status/priority/evidence) · Plan (8 one-pass
updates, atomic steps, ADS per item) · Data (node map, graphs,
status history, plan outcomes).

Included: client + server source, Drizzle migrations, `space.json`,
`package.json`, `DATA-PLAN.md`.

Excluded: the live database (`app.db` — statuses, notes, history,
outcomes), build output (`dist/`, `.space-build*`), audits, caches,
`node_modules`, and the binary space icon. Seed/review text in
`server/src/seed.ts` and `server/src/reviews.ts` is source and is
included; the tracker re-seeds its rows from those files on first load.

Note: `package.json` references the Muse space SDK by local path
(`@hatch/space-sdk`), so this snapshot does not build standalone
outside that runtime as-is.

Updated 2026-12-28: item-specific why/benefit for all 161 items (no
templated benefit fallback), concise item-specific plan steps/ADS, and
decorative UI emoji removed (functional icons only).
