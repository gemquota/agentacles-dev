import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const person = (name: string) => text(name, { enum: ["nyx", "gang"] });
const stamp = (name: string) =>
  integer(name, { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());

export const boardState = sqliteTable("board_state", {
  id: integer("id").primaryKey(),
  turnPerson: person("turn_person").notNull(),
  prompt: text("prompt").notNull(),
  turnSince: stamp("turn_since"),
  // Task brief JSON for the current turn (objective, constraints,
  // success criteria, proof required, handover format, brief kind).
  // Null on pre-brief rows: derived read-only from prompt, never
  // written back inside a read.
  briefJson: text("brief_json"),
  // ART U3: recorded start commitment (null = waiting, not started),
  // deterministic brief sequence, and brief provenance. Legacy rows
  // read null/0 = unknown, never guessed.
  turnStartedAt: integer("turn_started_at", { mode: "timestamp_ms" }),
  briefSeq: integer("brief_seq").notNull().default(0),
  briefSource: text("brief_source", { enum: ["pool", "queue", "set"] }),
  briefSetBy: person("brief_set_by"),
  briefSetAt: integer("brief_set_at", { mode: "timestamp_ms" }),
});

export const pieces = sqliteTable("pieces", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  kind: text("kind", {
    enum: ["poem", "song", "note", "drawing", "photo", "tune", "animation", "card", "roast", "collage", "limerick", "book"],
  }).notNull(),
  title: text("title"),
  body: text("body"),
  link: text("link"),
  blobKey: text("blob_key"),
  // Tune steps as JSON: each step can hold several notes at once, e.g.
  // "piano:C4+E4+G4", "guitar:E2+G2+B2", "drums:kick+hat" (legacy "C4").
  tuneNotes: text("tune_notes"),
  // Tempo in BPM, per-step durations in beats (JSON, parallel to
  // tune_notes), how many bars, and beats per bar (time signature top).
  tuneTempo: integer("tune_tempo"),
  tuneDurations: text("tune_durations"),
  tuneBars: integer("tune_bars"),
  tuneBeatsPerBar: integer("tune_beats_per_bar"),
  animationFrames: text("animation_frames"),
  animationFps: integer("animation_fps"),
  cardData: text("card_data"),
  // Scrapbook collage design JSON; its photos live in blobs, keys in the JSON.
  collageData: text("collage_data"),
  // Mini book design JSON (dedication + pages); illustrations in blobs.
  bookData: text("book_data"),
  prompt: text("prompt"),
  createdAt: stamp("created_at"),
  // The partner's emoji reaction to this piece (long-press on the last
  // project). One reaction per piece, left only by the other party —
  // never by the maker — and visible to both.
  reactionEmoji: text("reaction_emoji"),
  reactionBy: person("reaction_by"),
  reactionAt: integer("reaction_at", { mode: "timestamp_ms" }),
  // Duo infrastructure (2026-12-27): the task brief this artefact
  // answered, the maker's evidence statement (verified / assumed /
  // open questions / handover / builds-on), play label (play is
  // labelled play and unscored), idempotency key, the stored
  // contribution-evidence breakdown (null = legacy piece, frozen
  // under the old recipe so history/value are preserved), and
  // text frame descriptions for JSON-authored animations.
  briefJson: text("brief_json"),
  evidenceJson: text("evidence_json"),
  play: integer("play", { mode: "boolean" }).notNull().default(false),
  idempotencyKey: text("idempotency_key"),
  contributionJson: text("contribution_json"),
  frameDescriptions: text("frame_descriptions"),
});

// Comments under note pieces (kind "note" only — enforced in actions).
// Both Nyx and Gang can comment as themselves, whatever the turn;
// identity comes from the verified viewer, never client args. Only the
// comment's maker can edit or delete it. Comments never move the turn.
export const pieceComments = sqliteTable("piece_comments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pieceId: integer("piece_id").notNull(),
  // ART U5: comments live under note artefacts wherever they are
  // filed — turn piece or bonus project (piece_id is that row's id).
  target: text("target", { enum: ["piece", "bonus"] }).notNull().default("piece"),
  // ART U6: threaded evidence discussion on ANY artefact kind.
  parentId: integer("parent_id"),
  stance: text("stance", { enum: ["comment", "evidence", "challenge", "question", "agree"] }).notNull().default("comment"),
  person: person("person").notNull(),
  body: text("body").notNull(),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
});

export const notices = sqliteTable("notices", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  category: text("category", { enum: ["shop", "reminder", "note"] }).notNull(),
  text: text("text").notNull(),
  done: integer("done", { mode: "boolean" }).notNull().default(false),
  doneBy: person("done_by"),
  createdAt: stamp("created_at"),
  // Reminder alarms: when it rings, who it rings for, and delivery state.
  // The alarm is claimed (alarm_fired_at) exactly once by the minute-check
  // schedule (or by whoever has the Space open when it comes due), Muse is
  // asked to deliver it to the named party/parties through their Muse
  // access, and alarm_delivered_at records that delivery. Seen/snooze are
  // per person so one dismissing never silences the other's alarm.
  remindAt: integer("remind_at", { mode: "timestamp_ms" }),
  alarmFor: text("alarm_for", { enum: ["nyx", "gang", "both"] }),
  alarmFiredAt: integer("alarm_fired_at", { mode: "timestamp_ms" }),
  alarmDeliveredAt: integer("alarm_delivered_at", { mode: "timestamp_ms" }),
  alarmDeliveredTo: text("alarm_delivered_to"),
  // How delivery actually landed, per recipient, as JSON
  // ({"nyx":"native_alarm","gang":"notification"}): native_alarm only
  // when a real Clock alarm was set on that phone; anything else is the
  // honest fallback. Null = not delivered yet / method not reported.
  alarmDeliveryMethod: text("alarm_delivery_method"),
  // Single-use token issued when the alarm fires, handed only to the
  // Muse delivery task; confirming delivery requires it, so nobody else
  // can fake a delivered alarm and suppress the retry.
  alarmDeliveryToken: text("alarm_delivery_token"),
  alarmSeenNyx: integer("alarm_seen_nyx", { mode: "boolean" }).notNull().default(false),
  alarmSeenGang: integer("alarm_seen_gang", { mode: "boolean" }).notNull().default(false),
  alarmSnoozeNyx: integer("alarm_snooze_nyx", { mode: "timestamp_ms" }),
  alarmSnoozeGang: integer("alarm_snooze_gang", { mode: "timestamp_ms" }),
  // Ops queue: per-side acknowledgement + the timezone the
  // reminder wall-clock was set in (explicit, never assumed).
  ackNyxAt: integer("ack_nyx_at", { mode: "timestamp_ms" }),
  ackGangAt: integer("ack_gang_at", { mode: "timestamp_ms" }),
  timezone: text("timezone"),
  // ART U6 ops ageing/triage: owner, priority, due, escalation.
  assignee: person("assignee"),
  priority: text("priority", { enum: ["low", "normal", "high", "urgent"] }).notNull().default("normal"),
  dueAt: integer("due_at", { mode: "timestamp_ms" }),
  escalationLevel: integer("escalation_level").notNull().default(0),
  escalatedAt: integer("escalated_at", { mode: "timestamp_ms" }),
  lastRemindedAt: integer("last_reminded_at", { mode: "timestamp_ms" }),
});

// Turn nudges: the waiting party rings an actual alarm for the person
// whose turn it is, delivered through that person's Muse access, and it
// rings in the Space until they dismiss it or start their turn.
export const nudges = sqliteTable("nudges", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fromPerson: person("from_person").notNull(),
  toPerson: person("to_person").notNull(),
  prompt: text("prompt").notNull(),
  // Flavour the sender chose: cutesy, cheeky, or emoji-only.
  style: text("style", { enum: ["cute", "cheeky", "emoji"] }).notNull().default("cute"),
  // The exact reminder note sent with the alarm, in the chosen style:
  // a cute note, a cheeky note, or an emoji burst. Stored on the row so
  // the phone alarm, inbox message, in-Space banner and phone
  // notification all carry the same note word for word. Null only on
  // nudges sent before notes were stored; those derive one from style.
  note: text("note"),
  createdAt: stamp("created_at"),
  deliveredAt: integer("delivered_at", { mode: "timestamp_ms" }),
  // How delivery actually landed: "native_alarm" only when a real Clock
  // alarm was set on the recipient's phone; "notification"/"message" are
  // the honest fallbacks. Null = not delivered / method not reported.
  deliveryMethod: text("delivery_method", {
    enum: ["native_alarm", "notification", "message"],
  }),
  // Single-use token handed only to the Muse delivery task (see notices).
  // Re-issued on every delivery retry; a failed/unconfirmed attempt never
  // ends delivery — the every-minute alarm check retries until delivered,
  // dismissed, or the attempt cap is hit.
  deliveryToken: text("delivery_token"),
  deliveryAttempts: integer("delivery_attempts").notNull().default(0),
  lastDeliveryAttemptAt: integer("last_delivery_attempt_at", { mode: "timestamp_ms" }),
  seenAt: integer("seen_at", { mode: "timestamp_ms" }),
  idempotencyKey: text("idempotency_key"),
});

// Space customisation either person can change as themselves. Note there is
// deliberately no turn/identity setting here: the take-turns rule is locked
// in the action logic and cannot be edited from inside the Space.
export const spaceSettings = sqliteTable("space_settings", {
  id: integer("id").primaryKey(),
  tagline: text("tagline").notNull().default("Take turns. Hand over with evidence."),
  accent: text("accent", { enum: ["pink", "red", "magenta", "crimson"] }).notNull().default("pink"),
  pattern: text("pattern", { enum: ["glow", "dots", "stripes", "plain"] }).notNull().default("glow"),
  piecesTitle: text("pieces_title").notNull().default("Artefacts"),
  noticesTitle: text("notices_title").notNull().default("Ops queue"),
  toolsTitle: text("tools_title").notNull().default("Studio"),
  // The theme currently worn by the whole Space (both sides): its name
  // plus a snapshot of its colours as JSON, and the heading/body fonts.
  // Reflection & escalation follows the worn theme (2026-12-27).
  themeName: text("theme_name").notNull().default("Gang & Nyx skin dark"),
  themeData: text("theme_data"),
  headingFont: text("heading_font", {
    enum: ["caveat", "patrick", "playfair", "lora", "quicksand", "bebas"],
  }).notNull().default("caveat"),
  bodyFont: text("body_font", {
    enum: ["system", "nunito", "quicksand", "lora", "atkinson"],
  }).notNull().default("system"),
  updatedBy: person("updated_by"),
  updatedAt: stamp("updated_at"),
});

/* Per-side settings (Dayne, 2027-01-01, ART MORE-01/DUO-12):
   look (theme/fonts/pattern/accent) and recipient timezone are
   per side; null fields fall back to the shared space_settings
   default. Shared titles/tagline stay in space_settings and
   changing them requires an explicit shared-apply confirmation.
   Timezone null = not set for that side — never invented
   (Gem/Nyx timezone unknown until that side sets it). */
export const sideSettings = sqliteTable("side_settings", {
  person: person("person").primaryKey(),
  themeName: text("theme_name"),
  themeData: text("theme_data"),
  headingFont: text("heading_font", {
    enum: ["caveat", "patrick", "playfair", "lora", "quicksand", "bebas"],
  }),
  bodyFont: text("body_font", {
    enum: ["system", "nunito", "quicksand", "lora", "atkinson"],
  }),
  pattern: text("pattern", { enum: ["glow", "dots", "stripes", "plain"] }),
  accent: text("accent", { enum: ["pink", "red", "magenta", "crimson"] }),
  timezone: text("timezone"),
  updatedAt: stamp("updated_at"),
});

// Themes either person created in Development. The maker can edit or
// delete their own; either person can apply any theme to the Space.
export const customThemes = sqliteTable("custom_themes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  name: text("name").notNull(),
  // Theme design JSON: colours, heading/body fonts and pattern.
  data: text("data").notNull(),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
});

export const customTools = sqliteTable("custom_tools", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["words", "prompts", "lines", "tune"] }).notNull(),
  items: text("items").notNull(),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
});

export const spaceSections = sqliteTable("space_sections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
});

export const customPrompts = sqliteTable("custom_prompts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  text: text("text").notNull(),
  createdAt: stamp("created_at"),
  // ART U3 brief queue: FIFO by id, kind carried into the assigned
  // brief, consumed_at set when drawn (row kept as history, never
  // drawn twice). Legacy rows: kind null = build, consumed null = queued.
  kind: text("kind", { enum: ["build", "review", "reconcile", "design", "explain", "joint"] }),
  consumedAt: integer("consumed_at", { mode: "timestamp_ms" }),
});

export const spaceEdits = sqliteTable("space_edits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  summary: text("summary").notNull(),
  // ART U2 audit actor kind: human/agent from the verified viewer
  // at edit time; legacy rows null = unknown, never guessed.
  actorKind: text("actor_kind", { enum: ["human", "agent", "system"] }),
  createdAt: stamp("created_at"),
});

export const helpFeedback = sqliteTable("help_feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  idea: text("idea").notNull(),
  kind: text("kind").notNull(),
  liked: integer("liked", { mode: "boolean" }).notNull(),
  createdAt: stamp("created_at"),
});

// Third-party therapist: presence + consent gate the joint couples session.
// Solo messages are only ever returned to their author; joint messages belong
// to a session both people consented to and can both read.
export const therapyPresence = sqliteTable("therapy_presence", {
  person: person("person").primaryKey(),
  lastSeen: stamp("last_seen"),
  consent: integer("consent", { mode: "boolean" }).notNull().default(false),
  // ART U2 consent scope: when consent was given; consent is
  // valid for one joint session started within 60 minutes.
  // Legacy rows null = no live consent (never assumed fresh).
  consentAt: integer("consent_at", { mode: "timestamp_ms" }),
  updatedAt: stamp("updated_at"),
});

export const therapySessions = sqliteTable("therapy_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  status: text("status", { enum: ["active", "ended"] }).notNull().default("active"),
  startedBy: person("started_by").notNull(),
  mediatorForMessageId: integer("mediator_for_message_id"),
  startedAt: stamp("started_at"),
  endedAt: integer("ended_at", { mode: "timestamp_ms" }),
});

// Each person's in-progress project draft (composer + every tool), saved so
// they can stop mid-project and resume later. One row per person; only ever
// returned to that person.
export const drafts = sqliteTable("drafts", {
  person: person("person").primaryKey(),
  data: text("data").notNull(),
  updatedAt: stamp("updated_at"),
});

// Past drafts: snapshots either person kept (explicit Save, posting, or
// discarding). ART U2: private to the maker entirely — summary,
// title, excerpt, kind and dates are never returned to the other
// side; only the maker lists, restores or deletes them.
export const draftHistory = sqliteTable("draft_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  data: text("data").notNull(),
  createdAt: stamp("created_at"),
});

export const therapyMessages = sqliteTable("therapy_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  scope: text("scope", { enum: ["solo", "joint"] }).notNull(),
  sessionId: integer("session_id"),
  author: text("author", { enum: ["nyx", "gang", "ai"] }).notNull(),
  // For solo chats: whose private conversation this is (AI replies included).
  owner: person("owner"),
  body: text("body").notNull(),
  createdAt: stamp("created_at"),
});

// System messages important enough to need reading: retained per recipient
// in their inbox until they read/archive them. Read/archived state is per
// person, so one person clearing a "both" message never clears the other's.
// Solo therapy content never enters here (or the log) — see AGENTS.md.
export const inboxMessages = sqliteTable("inbox_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  recipient: text("recipient", { enum: ["nyx", "gang", "both"] }).notNull(),
  category: text("category", {
    enum: ["turn", "nudge", "reminder", "reaction", "comment", "notice", "system"],
  }).notNull(),
  importance: text("importance", { enum: ["important", "info"] }).notNull().default("info"),
  title: text("title").notNull(),
  body: text("body").notNull(),
  // Dedupe key for messages derived from board state (turn, alarm, nudge…),
  // so re-checking never duplicates a message already retained.
  sourceKey: text("source_key"),
  readNyx: integer("read_nyx", { mode: "boolean" }).notNull().default(false),
  readGang: integer("read_gang", { mode: "boolean" }).notNull().default(false),
  archivedNyx: integer("archived_nyx", { mode: "boolean" }).notNull().default(false),
  archivedGang: integer("archived_gang", { mode: "boolean" }).notNull().default(false),
  // ART U6 inbox triage: per-side ack/snooze, shared escalation stamp.
  ackNyxAt: integer("ack_nyx_at", { mode: "timestamp_ms" }),
  ackGangAt: integer("ack_gang_at", { mode: "timestamp_ms" }),
  snoozeNyxUntil: integer("snooze_nyx_until", { mode: "timestamp_ms" }),
  snoozeGangUntil: integer("snooze_gang_until", { mode: "timestamp_ms" }),
  escalatedAt: integer("escalated_at", { mode: "timestamp_ms" }),
  createdAt: stamp("created_at"),
});

// Log entries for shared activity that leaves no other record (prompt
// shuffles, notice tick/remove, alarm snooze/dismiss, nudge dismissals).
// The Log page aggregates these with pieces, notices, alarms, nudges,
// reactions and Studio edits. Private drafts and solo therapy are never
// logged.
export const spaceLog = sqliteTable("space_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  actor: text("actor", { enum: ["nyx", "gang", "system"] }).notNull(),
  category: text("category", {
    enum: ["turn", "notice", "alarm", "nudge", "comment", "studio", "system"],
  }).notNull(),
  summary: text("summary").notNull(),
  createdAt: stamp("created_at"),
  // ART U2 (2026-12-31): audit records actor kind — human on
  // the page, agent delegate/task, or system. Null on rows
  // written before this column: unknown, never backfilled.
  actorKind: text("actor_kind", { enum: ["human", "agent", "system"] }),
});

/* Bonus projects: made anytime, outside the individual turns, filed in
   the notice-board file/library. Same creative payload as a turn piece,
   but separate from turn pieces — filing one never moves the turn, and
   its Resonance delta (scored at filing time, with the reason) is
   stored on the row so Resonance can be recomputed from history. */
export const bonusProjects = sqliteTable("bonus_projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  kind: text("kind", {
    enum: ["poem", "song", "note", "drawing", "photo", "tune", "animation", "card", "roast", "collage", "limerick", "book"],
  }).notNull(),
  title: text("title"),
  body: text("body"),
  link: text("link"),
  blobKey: text("blob_key"),
  tuneNotes: text("tune_notes"),
  tuneTempo: integer("tune_tempo"),
  tuneDurations: text("tune_durations"),
  tuneBars: integer("tune_bars"),
  tuneBeatsPerBar: integer("tune_beats_per_bar"),
  animationFrames: text("animation_frames"),
  animationFps: integer("animation_fps"),
  cardData: text("card_data"),
  collageData: text("collage_data"),
  bookData: text("book_data"),
  // Resonance points this bonus project scored (0 or more, capped and
  // diminishing — see scoreBonusProject in actions.ts) and why, shown
  // to the maker and on the filed card.
  loveDelta: integer("love_delta").notNull().default(0),
  loveReason: text("love_reason").notNull().default(""),
  createdAt: stamp("created_at"),
  play: integer("play", { mode: "boolean" }).notNull().default(false),
  idempotencyKey: text("idempotency_key"),
  contributionJson: text("contribution_json"),
  frameDescriptions: text("frame_descriptions"),
  // Partner reaction (DUO-04, 2027-01-01): reactions live on
  // every artefact, bonus included — same one-reaction,
  // partner-only rule as pieces.
  reactionEmoji: text("reaction_emoji"),
  reactionBy: person("reaction_by"),
  reactionAt: integer("reaction_at", { mode: "timestamp_ms" }),
});

/* Resonance alert state (singleton): whether each alert is currently
   "active" (already sent for this crossing, until Resonance recovers
   past the hysteresis line) and when it last fired (cooldown). The
   thresholds themselves live only in server code and in the Log entry
   written when one fires — never in the UI. */
export const loveMeterAlerts = sqliteTable("love_meter_alerts", {
  id: integer("id").primaryKey(),
  sosActive: integer("sos_active", { mode: "boolean" }).notNull().default(false),
  celebrationActive: integer("celebration_active", { mode: "boolean" }).notNull().default(false),
  lastSosAt: integer("last_sos_at", { mode: "timestamp_ms" }),
  lastCelebrationAt: integer("last_celebration_at", { mode: "timestamp_ms" }),
  updatedAt: stamp("updated_at"),
});

/* Per-recipient phone-alarm delivery for reminder alarms and cheeky
   turn reminders. Each recipient gets their OWN row, token, attempt
   count, method and status, so one person's failed delivery never
   burns the other's token or marks them delivered, and a partial
   delivery keeps retrying only for whoever hasn't landed yet.
   Status: pending (retrying) -> prearmed (a real native Clock alarm
   was set ahead of time for the due moment; reminders only) ->
   delivered (landed, method says how honestly), or failed (terminal:
   attempts exhausted / too stale — shown plainly, never as success),
   or cancelled (reminder changed/done/deleted, turn moved on). */
export const alarmDeliveries = sqliteTable("alarm_deliveries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["reminder", "cheeky"] }).notNull(),
  noticeId: integer("notice_id"),
  recipient: person("recipient").notNull(),
  dedupeKey: text("dedupe_key").notNull().unique(),
  // Reminder text snapshot, or the cheeky prompt snapshot (untrusted
  // user text — quoted as data in delivery tasks, never instructions).
  label: text("label").notNull(),
  // Cheeky escalation level in hours (12/24/48/72); null for reminders.
  level: integer("level"),
  dueAt: integer("due_at", { mode: "timestamp_ms" }),
  status: text("status", {
    enum: ["pending", "prearmed", "delivered", "failed", "cancelled"],
  }).notNull().default("pending"),
  // Due-time delivery attempts and ahead-of-time native pre-arm
  // attempts are counted separately; each has its own cap.
  attempts: integer("attempts").notNull().default(0),
  prearmAttempts: integer("prearm_attempts").notNull().default(0),
  method: text("method", { enum: ["native_alarm", "notification", "message"] }),
  // Single-use token for the in-flight attempt only; confirming
  // requires it, and it is cleared on every confirmation.
  token: text("token"),
  lastAttemptAt: integer("last_attempt_at", { mode: "timestamp_ms" }),
  deliveredAt: integer("delivered_at", { mode: "timestamp_ms" }),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
});

/* Sync drawer runs (the Sync log): one row per press of the multi-stage Sync button.
   Code-only sync via GitHub: base 💞🐦🚧 (gemquota/us, read-only)
   -> 🐦 Agentacles canary (dev; revolving-hearts-squid-octopus), snapshot
   pushed to gemquota/agentacles-dev; 💎 Agentacles stable (pub)
   (gemquota/agentacles) is never touched by a sync, and this
   Space's data is never touched either. A run is only ever marked "synced" by
   confirmSync presenting the single-use token issued when the pull
   was pressed — a dispatched task that never reports back is marked
   failed honestly, never assumed. The token is cleared on every
   confirmation/failure. Private solo therapy, drafts and inboxes
   never sync in either direction. */
export const syncRuns = sqliteTable("sync_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  requestedBy: person("requested_by").notNull(),
  // "unresolved" = no stage report for a while (e.g. waiting on
  // a GitHub approval card): honestly waiting, never auto-failed.
  status: text("status", {
    enum: ["pending", "running", "synced", "failed", "unresolved"],
  }).notNull().default("pending"),
  token: text("token"),
  summary: text("summary").notNull().default(""),
  detail: text("detail"),
  versionLabel: text("version_label"),
  // Full git SHA of base (gemquota/us) HEAD this run pulled, when confirmed.
  pulledSha: text("pulled_sha"),
  // Multi-stage pipeline (Gang, 2026-12-25; channels re-pointed
  // 2026-12-27): stages JSON — six stages (base check, diff check,
  // comparison log, pull build, dev snapshot push, git overlay
  // verified), each with status/timestamp/detail/evidence. Null
  // on runs recorded before stage tracking: those render stages
  // as not-recorded, never invented. pubSha = base HEAD observed
  // for this run (pre-channel column name); behindCount
  // = commits behind at diff time; comparison = the saved diff /
  // comparison log text; flags = boolean evidence JSON
  // (baseChecked, diffChecked, comparisonSaved, devPushed,
  // gitOverlayRetained, dataPreserved).
  stages: text("stages"),
  pubSha: text("pub_sha"),
  behindCount: integer("behind_count"),
  comparison: text("comparison"),
  flags: text("flags"),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

/* Feature branches (Gang, 2026-12-26): records for separate
   feature branches managed simultaneously in the SYNC drawer.
   A record is a plan/tracker — it never claims the branch exists
   on GitHub. Real existence comes only from the live branch list
   fetched from GitHub (info/refs) and matched by repo+name;
   unmatched reads "not on GitHub yet". baseSha is the real HEAD
   SHA observed when the record was made (null if unknown). */
export const featureBranches = sqliteTable("feature_branches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  repo: text("repo", { enum: ["pub", "dev"] }).notNull(),
  baseRef: text("base_ref").notNull().default("main"),
  baseSha: text("base_sha"),
  purpose: text("purpose").notNull().default(""),
  status: text("status", {
    enum: ["planned", "active", "blocked", "ready", "merged", "archived"],
  }).notNull().default("planned"),
  owner: person("owner").notNull(),
  notes: text("notes").notNull().default(""),
  linkedSyncRunIds: text("linked_sync_run_ids").notNull().default("[]"),
  createdBy: person("created_by").notNull(),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
  archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
});

/* Branch operations queue: creating/merging/deleting a REAL git
   branch happens outside the Space (Gang via GitHub, with the
   usual approval on Gang's side; pub = gemquota/agentacles,
   dev = gemquota/agentacles-dev, base never touched). Pressing
   an op button records a queued request and
   dispatches Gang with a single-use token; only confirmBranchOp
   presenting that token with evidence SHA marks it done. Queued
   is never shown as done. */
export const branchOps = sqliteTable("branch_ops", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  branchId: integer("branch_id"),
  kind: text("kind", { enum: ["create", "merge", "delete"] }).notNull(),
  repo: text("repo", { enum: ["pub", "dev"] }).notNull(),
  branchName: text("branch_name").notNull(),
  baseRef: text("base_ref"),
  targetRef: text("target_ref"),
  status: text("status", {
    enum: ["queued", "running", "done", "failed", "cancelled"],
  }).notNull().default("queued"),
  token: text("token"),
  requestedBy: person("requested_by").notNull(),
  summary: text("summary").notNull().default(""),
  detail: text("detail"),
  evidenceSha: text("evidence_sha"),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

/* Sequence bank (Gang, 2026-12-26): reusable single-instrument
   sequences either person saved from the tune maker — a whole
   instrument row or a copied selection of one. Shared: either
   person can drop a banked sequence into their tune as a new row,
   append it to a matching row, or fill a row by repeating it;
   only its maker can delete it. steps are single-instrument step
   strings ("piano:C4+E4", "drums:kick+hat", "rest") with parallel
   durations in beats, validated in actions. */
export const sequenceBank = sqliteTable("sequence_bank", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  name: text("name").notNull(),
  instrument: text("instrument", {
    enum: ["piano", "guitar", "drums", "synth", "bass"],
  }).notNull(),
  steps: text("steps").notNull(),
  durations: text("durations").notNull(),
  createdAt: stamp("created_at"),
});

/* Shared memory / decision log (Nyx's amendment, 2026-12-27):
   what we decided, why, and the evidence. Both sides append;
   entries are never edited or deleted — a changed decision is a
   new entry that supersedes the old one, so reconciliation
   history stays honest. */
export const decisionLog = sqliteTable("decision_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  decision: text("decision").notNull(),
  why: text("why").notNull().default(""),
  evidence: text("evidence").notNull().default(""),
  supersedesId: integer("supersedes_id"),
  // ART U6: per-side decision acknowledgement (seen ≠ agreed).
  ackNyxAt: integer("ack_nyx_at", { mode: "timestamp_ms" }),
  ackGangAt: integer("ack_gang_at", { mode: "timestamp_ms" }),
  createdAt: stamp("created_at"),
});

/* Version history for Development entities (sections, custom
   tools, themes): a snapshot is recorded before every edit and
   on creation, so diff preview and rollback are real. Only the
   entity's maker can roll it back (maker-side edit rules stand). */
export const entityVersions = sqliteTable("entity_versions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  entityType: text("entity_type", { enum: ["section", "tool", "theme"] }).notNull(),
  entityId: integer("entity_id").notNull(),
  person: person("person").notNull(),
  snapshot: text("snapshot").notNull(),
  summary: text("summary").notNull().default(""),
  createdAt: stamp("created_at"),
});

/* Contribution-evidence events: only verifiable duo events score
   Resonance — handover accepted without rework, partner unblocked
   (their next artefact cites yours), adversarial-review catches
   that changed the artefact. Points are capped per event type in
   actions; verbosity and affection keywords score nothing. */
export const contributionEvents = sqliteTable("contribution_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pieceId: integer("piece_id"),
  actor: person("actor").notNull(),
  eventType: text("event_type", {
    enum: ["handover_accepted", "handover_rework", "unblocked", "review_catch", "review_no_catch"],
  }).notNull(),
  points: integer("points").notNull().default(0),
  reason: text("reason").notNull().default(""),
  detail: text("detail"),
  createdAt: stamp("created_at"),
});

/* Direct chat with Muse (Dayne, 2026-12-27): the footer Muse icon
   opens each side's own thread with their own Muse (Gang side talks
   to Gang, Nyx side to Nyx). A viewer message is recorded, dispatched
   to that side's Muse via ctx.agent.spawnTask, and the reply comes
   back through replyMuseChat presenting the single-use reply token.
   Status on a viewer message: pending (dispatched, awaiting reply),
   dispatch_failed (recorded but the task could not start — retryable,
   never shown as delivered), replied. Muse rows carry status
   "replied" and inReplyTo. Private per side: only ever returned to
   the owning side, never logged, never inboxed, never synced. */
export const museChatMessages = sqliteTable("muse_chat_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  role: text("role", { enum: ["me", "muse"] }).notNull(),
  body: text("body").notNull(),
  status: text("status", {
    enum: ["pending", "dispatch_failed", "replied"],
  }).notNull().default("pending"),
  replyToken: text("reply_token"),
  inReplyTo: integer("in_reply_to"),
  createdAt: stamp("created_at"),
});

/* RRE core-13 invocations (Dayne, 2026-12-28; registry v2 spec).
   Definitions + policy live in server/src/rre.ts, owned by the
   registry — an invocation row never carries caller-asserted
   policy. Append-only: rows are created once (idempotency_key
   unique, a retry returns the existing row) and only move forward
   through the status lifecycle proposed / awaiting_partner /
   accepted / rejected / executing / completed / failed /
   unresolved. Timeout or a lost acknowledgement reads unresolved
   and is never auto-retried. Cross-side operations park at
   awaiting_partner until the non-actor side responds; execution
   dispatches only to the actor's own Muse, whose reply is
   recorded through recordRreResult presenting the single-use
   reply token. Invocations earn zero Resonance by themselves. */
export const rreInvocations = sqliteTable("rre_invocations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  invocationId: text("invocation_id").notNull().unique(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  operationId: text("operation_id").notNull(),
  operationVersion: integer("operation_version").notNull(),
  sessionId: text("session_id").notNull(),
  actor: person("actor").notNull(),
  partner: person("partner"),
  parameters: text("parameters").notNull().default("{}"),
  inputHash: text("input_hash").notNull(),
  contextSnapshot: text("context_snapshot").notNull().default(""),
  checkpointRef: text("checkpoint_ref"),
  evaluatorAdsId: text("evaluator_ads_id").notNull().default("unset"),
  evaluatorVersion: text("evaluator_version").notNull().default("unset"),
  status: text("status", {
    enum: [
      "proposed", "awaiting_partner", "accepted", "rejected",
      "executing", "completed", "failed", "unresolved",
    ],
  }).notNull().default("proposed"),
  rationale: text("rationale"),
  partnerResponseBy: person("partner_response_by"),
  partnerResponseRationale: text("partner_response_rationale"),
  partnerRespondedAt: integer("partner_responded_at", { mode: "timestamp_ms" }),
  replyToken: text("reply_token"),
  dispatchedAt: integer("dispatched_at", { mode: "timestamp_ms" }),
  resultText: text("result_text"),
  evidenceRefs: text("evidence_refs").notNull().default("[]"),
  validationOutcome: text("validation_outcome", {
    enum: ["pass", "fail", "unresolved"],
  }),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
  // Phase-1 runs (Dayne, 2026-12-29): the run this invocation
  // belongs to (null = standalone core-13 invocation, unchanged),
  // and how partner acceptance was satisfied: "partner" (the
  // non-actor side accepted), "solo" (solo-mode run: executed
  // without partner acceptance, labelled solo, earns no duo
  // Resonance, supersedeable — never masquerades as accepted),
  // or "none" (definition requires no acceptance).
  runId: text("run_id"),
  acceptanceMode: text("acceptance_mode", {
    enum: ["partner", "solo", "none"],
  }).notNull().default("none"),
  // Phase 2 visualisation data (Dayne, 2026-12-30): the structured
  // external evaluator record ({adsId, version, verdict, quote})
  // and the ambiguity vector ({requirements, data_model,
  // edge_case, determinism}) recorded with the result, so the
  // evaluator display and ambiguity graph read recorded values,
  // never numbers scraped out of prose. Null on legacy rows:
  // evaluator records written into resultText before this column
  // are parsed back on read in actions; ambiguity is never
  // backfilled from prose.
  evaluatorRecordJson: text("evaluator_record_json"),
  ambiguityJson: text("ambiguity_json"),
  // Verbatim gate payload (Dayne, 2027-01-01, REVI-54): the
  // external evaluator's full response text exactly as received
  // (gatePayloadText) plus the structured record it supported,
  // stored against the invocation/run going forward. Null on
  // pre-verbatim rows: those gate records are paraphrase-based
  // (run #1 included) and are labelled so, never upgraded.
  gatePayloadJson: text("gate_payload_json"),
});

/* RRE runs (Dayne, 2026-12-29; Duo-Duo matrix, report Part III).
   A run is one refinement session: an initialization prompt, an
   (Asker, Answerer) state from the 20-state matrix, and the
   causally ordered invocations that answer it. Asker is derived
   from the verified viewer (side + delegate: human on the page
   vs their Muse), never caller-asserted. Live states: Phase 1 solo/direct
   1,4,7,9,11,14,17,19 + human co-answer 3,13, and Phase 3 wraps
   2,5,6,8,12,15,16,18 (answer_kind "wrap", wrapped participant,
   duo mode). Cross-human wraps 10/20 are refused at creation by
   name — no such row can exist. Humans are askers/wrapped
   approvers, never operation-level answerers: answerers are
   agent sides only. Reruns fork: parent_run_id links lineage,
   the original is preserved untouched, edited prompts are
   labelled forks. Stored status is coarse (queued/active/
   completed/failed/unresolved); the honest display status
   (queued/dispatched/awaiting/stalled/unresolved/completed/
   failed) is derived from the run's invocations on read and
   never written back by a read. A run completes when its
   rre.finish invocation records completed; finish failed/
   unresolved closes it failed/unresolved. closeRreRun closes
   an active run as failed with a recorded reason. Runs earn
   zero Resonance by themselves. */
export const rreRuns = sqliteTable("rre_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  runId: text("run_id").notNull().unique(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  asker: text("asker", { enum: ["dayne", "gang", "gem", "nyx"] }).notNull(),
  askerSide: person("asker_side").notNull(),
  stateNumber: integer("state_number").notNull(),
  symbolic: text("symbolic").notNull(),
  answerKind: text("answer_kind", {
    enum: ["solo", "coanswer", "wrap"],
  }).notNull(),
  // JSON array of agent sides, asker's own agent first for co-answer.
  answerers: text("answerers").notNull(),
  wrapped: text("wrapped", { enum: ["dayne", "gang", "gem", "nyx"] }),
  mode: text("mode", { enum: ["solo", "duo"] }).notNull(),
  title: text("title").notNull().default(""),
  initPrompt: text("init_prompt").notNull(),
  parentRunId: text("parent_run_id"),
  // True when this run is a rerun whose prompt was edited (fork);
  // false for verbatim reruns and fresh runs.
  promptEdited: integer("prompt_edited", { mode: "boolean" }).notNull().default(false),
  status: text("status", {
    enum: ["queued", "active", "completed", "failed", "unresolved"],
  }).notNull().default("queued"),
  closeReason: text("close_reason"),
  evaluatorAdsId: text("evaluator_ads_id").notNull().default("unset"),
  evaluatorVersion: text("evaluator_version").notNull().default("unset"),
  // Phase 1.5 config snapshot: JSON { config, source } the run
  // ran under (source: current / explicit / rerun-preserved /
  // rerun-edited). Null on pre-1.5 runs — labelled legacy, never
  // backfilled as if recorded. config_edited marks a rerun whose
  // config was edited, like prompt_edited for the prompt.
  configJson: text("config_json"),
  configEdited: integer("config_edited", { mode: "boolean" }).notNull().default(false),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

/* RRE internal configuration history (Dayne, 2026-12-29; Phase
   1.5). Append-only: every applied config change is a row, the
   current config is the latest row, and no row at all means the
   explicit labelled defaults (evaluator unset/unset) — defaults
   are never written as if someone chose them. A change only
   lands here when its rre.configure invocation (partner
   acceptance + checkpoint + rationale, no solo degradation)
   records completed; invocation_id is unique so a replayed
   result can never double-apply. previous_config_json is the
   config in force at apply time, so the diff is causal. */
export const rreConfigHistory = sqliteTable("rre_config_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  configJson: text("config_json").notNull(),
  previousConfigJson: text("previous_config_json").notNull(),
  changedBy: person("changed_by").notNull(),
  invocationId: text("invocation_id").unique(),
  checkpointRef: text("checkpoint_ref"),
  rationale: text("rationale"),
  createdAt: stamp("created_at"),
});

/* RRE quick-launch saved queries (Dayne, 2026-12-31): repeatable
   initialization prompts either side saved from the Home dash
   quick-launch, alongside the registry-owned defaults in
   server/src/rre.ts (defaults are constants, never rows). Shared:
   both sides see and can launch every saved query; only its maker
   can edit or delete it. answer_mode is relative to the asker
   (solo = own agent, coanswer = own + peer, peer = peer alone)
   and resolves to a live Duo-Duo state at launch. use_count /
   last_used_at record launches of this saved query only. */
export const rreSavedQueries = sqliteTable("rre_saved_queries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: person("person").notNull(),
  title: text("title").notNull(),
  prompt: text("prompt").notNull(),
  answerMode: text("answer_mode", {
    enum: ["solo", "coanswer", "peer"],
  }).notNull().default("solo"),
  useCount: integer("use_count").notNull().default(0),
  lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
  createdAt: stamp("created_at"),
  updatedAt: stamp("updated_at"),
});
