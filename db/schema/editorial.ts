import {
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { profiles } from "./identity.js";

export type EditorialContentType =
  | "essay"
  | "thinker"
  | "theory"
  | "concept"
  | "event"
  | "institution"
  | "document"
  | "relation";

export type EditorialStatus = "draft" | "review" | "published" | "archived";

export const editorialContent = pgTable(
  "editorial_content",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 180 }).notNull(),
    contentType: varchar("content_type", { length: 32 })
      .$type<EditorialContentType>()
      .notNull(),
    locale: varchar("locale", { length: 12 }).notNull().default("pt-BR"),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    status: varchar("status", { length: 16 })
      .$type<EditorialStatus>()
      .notNull()
      .default("draft"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    updatedBy: uuid("updated_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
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
    contentId: uuid("content_id")
      .notNull()
      .references(() => editorialContent.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    status: varchar("status", { length: 16 }).$type<EditorialStatus>().notNull(),
    changedBy: uuid("changed_by").references(() => profiles.id, { onDelete: "set null" }),
    changeNote: text("change_note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("editorial_content_versions_revision_unique").on(
      table.contentId,
      table.revision,
    ),
    index("editorial_content_versions_content_created_idx").on(
      table.contentId,
      table.createdAt,
    ),
  ],
);

export const editorialCategories = pgTable(
  "editorial_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("editorial_categories_slug_unique").on(table.slug),
    uniqueIndex("editorial_categories_name_unique").on(table.name),
    index("editorial_categories_name_idx").on(table.name),
  ],
);

export const editorialTags = pgTable(
  "editorial_tags",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: text("name").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("editorial_tags_slug_unique").on(table.slug),
    uniqueIndex("editorial_tags_name_unique").on(table.name),
    index("editorial_tags_name_idx").on(table.name),
  ],
);

export const editorialContentCategories = pgTable(
  "editorial_content_categories",
  {
    contentId: uuid("content_id")
      .notNull()
      .references(() => editorialContent.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => editorialCategories.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.contentId, table.categoryId] })],
);

export const editorialContentTags = pgTable(
  "editorial_content_tags",
  {
    contentId: uuid("content_id")
      .notNull()
      .references(() => editorialContent.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => editorialTags.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.contentId, table.tagId] })],
);
