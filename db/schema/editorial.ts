import {
  index,
  integer,
  pgTable,
  uniqueIndex,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { profiles } from "./identity.js";

export type EditorialContentType =
  "essay" | "thinker" | "theory" | "concept" | "event" | "institution" | "document" | "relation";

export type EditorialStatus = "draft" | "review" | "published" | "archived";

export const editorialContent = pgTable(
  "editorial_content",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 180 }).notNull(),
    contentType: varchar("content_type", { length: 32 }).$type<EditorialContentType>().notNull(),
    locale: varchar("locale", { length: 12 }).notNull().default("pt-BR"),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    status: varchar("status", { length: 16 }).$type<EditorialStatus>().notNull().default("draft"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    updatedBy: uuid("updated_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("editorial_content_slug_unique").on(table.slug),
    index("editorial_content_status_published_idx").on(table.status, table.publishedAt),
    index("editorial_content_type_locale_idx").on(table.contentType, table.locale),
    index("editorial_content_created_by_idx").on(table.createdBy),
  ],
);

export const editorialContentVersions = pgTable(
  "editorial_content_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contentId: uuid("content_id...[truncated]