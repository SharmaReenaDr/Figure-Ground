import {
  pgTable,
  uuid,
  timestamp,
  text,
  jsonb,
  varchar,
} from "drizzle-orm/pg-core";

const paperStatusEnum = ["uploaded", "parsing", "parsed", "failed"] as const;
const jobTypeEnum = ["parse", "explain_figure", "export_pptx", "export_mp4"] as const;
const jobStatusEnum = ["pending", "active", "completed", "failed"] as const;
const explanationModeEnum = ["scientist", "nonscientist"] as const;

export const papers = pgTable("papers", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  ownerId: uuid("owner_id"),
  title: varchar("title", { length: 1024 }),
  doi: varchar("doi", { length: 256 }),
  metadataJson: jsonb("metadata_json"),
  pdfObjectKey: varchar("pdf_object_key", { length: 512 }),
  paperJsonObjectKey: varchar("paper_json_object_key", { length: 512 }),
  status: varchar("status", { length: 32 }).$type<(typeof paperStatusEnum)[number]>().notNull().default("uploaded"),
  failureReason: text("failure_reason"),
  traceId: varchar("trace_id", { length: 64 }),
  /** Current parse sub-step for real-time UI: extracting_text | detecting_sections | extracting_figures | extracting_methods */
  parseSubStep: varchar("parse_sub_step", { length: 64 }),
  /** Selected visual preset id (e.g. default, key_result, minimal) for Story/Presentation/PPTX */
  visualPresetId: varchar("visual_preset_id", { length: 64 }),
});

export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  paperId: uuid("paper_id").notNull().references(() => papers.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 32 }).$type<(typeof jobTypeEnum)[number]>().notNull(),
  status: varchar("status", { length: 32 }).$type<(typeof jobStatusEnum)[number]>().notNull().default("pending"),
  payloadJson: jsonb("payload_json"),
  resultJson: jsonb("result_json"),
  failureReason: text("failure_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const figureExplanations = pgTable("figure_explanations", {
  id: uuid("id").primaryKey().defaultRandom(),
  paperId: uuid("paper_id").notNull().references(() => papers.id, { onDelete: "cascade" }),
  figId: varchar("fig_id", { length: 64 }).notNull(),
  mode: varchar("mode", { length: 32 }).$type<(typeof explanationModeEnum)[number]>().notNull(),
  explanationJson: jsonb("explanation_json").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const exports = pgTable("exports", {
  id: uuid("id").primaryKey().defaultRandom(),
  paperId: uuid("paper_id").notNull().references(() => papers.id, { onDelete: "cascade" }),
  pptxObjectKey: varchar("pptx_object_key", { length: 512 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const videoExports = pgTable("video_exports", {
  id: uuid("id").primaryKey().defaultRandom(),
  paperId: uuid("paper_id").notNull().references(() => papers.id, { onDelete: "cascade" }),
  videoObjectKey: varchar("video_object_key", { length: 512 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
