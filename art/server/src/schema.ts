import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const reviewItems = sqliteTable("review_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  page: text("page").notNull(),
  subpage: text("subpage").notNull(),
  component: text("component").notNull(),
  verdict: text("verdict", { enum: ["keep", "fix", "demote", "cut", "merge"] }).notNull(),
  status: text("status", {
    enum: ["proposed", "approved", "building", "done", "verified", "rejected", "parked", "archived"],
  })
    .notNull()
    .default("proposed"),
  priority: text("priority", { enum: ["P0", "P1", "P2", "P3"] }).notNull().default("P2"),
  evidence: text("evidence", {
    enum: ["probe", "action", "source", "refused", "inference"],
  })
    .notNull()
    .default("probe"),
  why: text("why").notNull(),
  benefit: text("benefit").notNull(),
  notes: text("notes").notNull().default(""),
  sort: integer("sort").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const planAssignments = sqliteTable("plan_assignments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemCode: text("item_code").notNull().unique(),
  updateId: text("update_id").notNull(),
  category: text("category").notNull(),
  steps: text("steps").notNull(),
  ads: text("ads").notNull(),
  planVersion: integer("plan_version").notNull().default(1),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const statusHistory = sqliteTable("status_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  itemCode: text("item_code").notNull(),
  component: text("component").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  source: text("source").notNull().default("status"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const outcomeRecords = sqliteTable("outcome_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  scope: text("scope", { enum: ["item", "update"] }).notNull(),
  ref: text("ref").notNull(),
  label: text("label").notNull().default(""),
  outcome: text("outcome", {
    enum: ["success", "failure", "blocked", "stalled", "in-progress"],
  }).notNull(),
  benefit: text("benefit").notNull().default(""),
  issue: text("issue").notNull().default(""),
  note: text("note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const reviewDocs = sqliteTable("review_docs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  date: text("date").notNull(),
  body: text("body").notNull(),
  sort: integer("sort").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
