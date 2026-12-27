INSERT INTO decision_log (person, decision, why, evidence, supersedes_id, created_at)
SELECT 'gang', 'Duo vision: Agentacles is an agent-development duo test rig, not couple theatre — turns are contribution tests against task briefs', 'The couple keepsake surface was inherited; the purpose is verifiable duo contribution (brief, artefact, evidence, handover, review).', 'Source: Nyx amendment + Dayne direction, 2026-12-27 (duo infrastructure build). Recorded by Gang side in the 2026-12-28 backfill; original decision date 2026-12-27.', NULL, 1798326000000
WHERE NOT EXISTS (SELECT 1 FROM decision_log WHERE decision LIKE 'Duo vision:%');
--> statement-breakpoint
INSERT INTO decision_log (person, decision, why, evidence, supersedes_id, created_at)
SELECT 'gang', 'Full-owner both sides: Dayne/Gang act as Gang, Gem Quota/Nyx act as Nyx, both with full owner privileges; cross-side impersonation and cross-side private reads refused', 'Two humans and two Muses, one seat per side; gating owner tasks away from Gem/Nyx broke the duo model.', 'Source: Dayne direction, 2026-12-27 (identity model in actions.ts header). Recorded by Gang side in the 2026-12-28 backfill; original decision date 2026-12-27.', NULL, 1798329600000
WHERE NOT EXISTS (SELECT 1 FROM decision_log WHERE decision LIKE 'Full-owner both sides:%');
--> statement-breakpoint
INSERT INTO decision_log (person, decision, why, evidence, supersedes_id, created_at)
SELECT 'gang', 'Resonance naming + anti-gaming recipe: scored only on verifiable contribution evidence (handover accepted, partner unblocked, review catches, build-ons, reliability), capped and decaying; verbosity and affection keywords score nothing; play labelled play is unscored; unrated until the first evidence event', 'A metric farmable by verbosity does not ship; an unearned starting score is theatre.', 'Source: Nyx naming pick + recipe, 2026-12-27; unrated start added Dayne, 2026-12-28. Recorded by Gang side in the backfill; original decision date 2026-12-27.', NULL, 1798333200000
WHERE NOT EXISTS (SELECT 1 FROM decision_log WHERE decision LIKE 'Resonance naming%');
--> statement-breakpoint
INSERT INTO decision_log (person, decision, why, evidence, supersedes_id, created_at)
SELECT 'gang', 'Naming: this Space is 🐦 Agentacles, the canary (dev) build — coalmine canary, early warning; the stable/public/main line is 💎 Agentacles', 'Canary is the mine reference, not a bird family; diamond is the polished, valuable release that comes up from the mine.', 'Source: Dayne, 2026-12-27 (rename vD:0.6.14). Recorded by Gang side in the 2026-12-28 backfill; original decision date 2026-12-27.', NULL, 1798336800000
WHERE NOT EXISTS (SELECT 1 FROM decision_log WHERE decision LIKE 'Naming: this Space is%');
--> statement-breakpoint
INSERT INTO decision_log (person, decision, why, evidence, supersedes_id, created_at)
SELECT 'gang', 'ALIFE 2027: Nyx as reviewer of Neural Boids is conditional on Gem Quota agreeing — pending, not confirmed', 'Reviewer seat belongs to Gem/Nyx to accept; recording it as settled would be a false claim.', 'Source: Dayne/Gang planning, 2026-12-27; status pending Gem answer as of 2026-12-28. Recorded by Gang side in the backfill.', NULL, 1798340400000
WHERE NOT EXISTS (SELECT 1 FROM decision_log WHERE decision LIKE 'ALIFE 2027:%');
--> statement-breakpoint
INSERT INTO decision_log (person, decision, why, evidence, supersedes_id, created_at)
SELECT 'gang', 'Board completion before game start: do not start the duo game while the board is halfway complete — finish must-fix and should-fix first, then seed the first real brief', 'A first turn on a half-built board tests the board gaps, not the duo.', 'Source: Dayne, 2026-12-28 ("W3 don''t wanna start the game if the board is only halfway complete"; must-fix + should-fix list same night). Recorded by Gang side.', NULL, 1798381080000
WHERE NOT EXISTS (SELECT 1 FROM decision_log WHERE decision LIKE 'Board completion before game start:%');
