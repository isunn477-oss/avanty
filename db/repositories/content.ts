import { and, desc, eq, ilike, or } from "drizzle-orm";
import type { DatabaseTransaction } from "../client.js";
import {
  categories,
  content,
  contentVersions,
  type ContentStatus,
} from "../schema/content.js";

export interface ContentListOptions {
  status?: ContentStatus;
  search?: string;
  limit: number;
  offset: number;
}

export interface NewContentInput {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  locale: string;
  categoryId: string | null;
  authorId: string;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
}

export interface UpdateContentInput {
  id: string;
  changedBy: string;
  changeNote: string | null;
  title?: string;
  slug?: string;
  excerpt?: string;
  body?: string;
  status?: ContentStatus;
  locale?: string;
  categoryId?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
}

export async function listContent(
  transaction: DatabaseTransaction,
  options: ContentListOptions,
) {
  const filters = [];
  if (options.status) filters.push(eq(content.status, options.status));
  if (options.search) {
    const pattern = `%${options.search}%`;
    filters.push(or(ilike(content.title, pattern), ilike(content.excerpt, pattern)));
  }

  const query = transaction
    .select({
      id: content.id,
      slug: content.slug,
      title: content.title,
      excerpt: content.excerpt,
      status: content.status,
      locale: content.locale,
      version: content.version,
      categoryId: content.categoryId,
      categoryName: categories.name,
      authorId: content.authorId,
      publishedAt: content.publishedAt,
      createdAt: content.createdAt,
      updatedAt: content.updatedAt,
    })
    .from(content)
    .leftJoin(categories, eq(content.categoryId, categories.id))
    .orderBy(desc(content.updatedAt))
    .limit(options.limit)
    .offset(options.offset);

  return filters.length > 0 ? query.where(and(...filters)) : query;
}

export async function getContentBySlug(
  transaction: DatabaseTransaction,
  slug: string,
) {
  const [record] = await transaction
    .select({
      id: content.id,
      slug: content.slug,
      title: content.title,
      excerpt: content.excerpt,
      body: content.body,
      status: content.status,
      locale: content.locale,
      version: content.version,
      categoryId: content.categoryId,
      categoryName: categories.name,
      authorId: content.authorId,
      editorId: content.editorId,
      metaTitle: content.metaTitle,
      metaDescription: content.metaDescription,
      canonicalUrl: content.canonicalUrl,
      publishedAt: content.publishedAt,
      scheduledAt: content.scheduledAt,
      createdAt: content.createdAt,
      updatedAt: content.updatedAt,
    })
    .from(content)
    .leftJoin(categories, eq(content.categoryId, categories.id))
    .where(eq(content.slug, slug))
    .limit(1);

  return record ?? null;
}

export async function createContent(
  transaction: DatabaseTransaction,
  input: NewContentInput,
) {
  const [record] = await transaction
    .insert(content)
    .values({
      slug: input.slug,
      title: input.title,
      excerpt: input.excerpt,
      body: input.body,
      status: "draft",
      locale: input.locale,
      categoryId: input.categoryId,
      authorId: input.authorId,
      metaTitle: input.metaTitle,
      metaDescription: input.metaDescription,
      canonicalUrl: input.canonicalUrl,
      version: 1,
    })
    .returning();

  if (!record) throw new Error("CMS_INSERT_FAILED");

  await transaction.insert(contentVersions).values({
    contentId: record.id,
    version: 1,
    title: record.title,
    excerpt: record.excerpt,
    body: record.body,
    status: record.status,
    changedBy: input.authorId,
    changeNote: "Criação do rascunho",
  });

  return record;
}

export async function updateContent(
  transaction: DatabaseTransaction,
  input: UpdateContentInput,
) {
  const [current] = await transaction
    .select()
    .from(content)
    .where(eq(content.id, input.id))
    .limit(1);

  if (!current) return null;

  const nextStatus = input.status ?? current.status;
  const values = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.slug !== undefined ? { slug: input.slug } : {}),
    ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
    ...(input.body !== undefined ? { body: input.body } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.locale !== undefined ? { locale: input.locale } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    ...(input.metaTitle !== undefined ? { metaTitle: input.metaTitle } : {}),
    ...(input.metaDescription !== undefined
      ? { metaDescription: input.metaDescription }
      : {}),
    ...(input.canonicalUrl !== undefined ? { canonicalUrl: input.canonicalUrl } : {}),
    editorId: input.changedBy,
    version: current.version + 1,
    publishedAt:
      nextStatus === "published"
        ? (current.publishedAt ?? new Date())
        : null,
  };

  const [updated] = await transaction
    .update(content)
    .set(values)
    .where(eq(content.id, input.id))
    .returning();

  if (!updated) return null;

  await transaction.insert(contentVersions).values({
    contentId: updated.id,
    version: updated.version,
    title: updated.title,
    excerpt: updated.excerpt,
    body: updated.body,
    status: updated.status,
    changedBy: input.changedBy,
    changeNote: input.changeNote ?? "Snapshot após edição",
  });

  return updated;
}

export async function listContentVersions(
  transaction: DatabaseTransaction,
  contentId: string,
) {
  return transaction
    .select({
      id: contentVersions.id,
      contentId: contentVersions.contentId,
      version: contentVersions.version,
      title: contentVersions.title,
      excerpt: contentVersions.excerpt,
      body: contentVersions.body,
      status: contentVersions.status,
      changedBy: contentVersions.changedBy,
      changeNote: contentVersions.changeNote,
      createdAt: contentVersions.createdAt,
    })
    .from(contentVersions)
    .where(eq(contentVersions.contentId, contentId))
    .orderBy(desc(contentVersions.version));
}

export async function listCategories(transaction: DatabaseTransaction) {
  return transaction
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      description: categories.description,
    })
    .from(categories)
    .orderBy(categories.name);
}

export async function createCategory(
  transaction: DatabaseTransaction,
  input: { slug: string; name: string; description: string | null },
) {
  const [record] = await transaction.insert(categories).values(input).returning();
  return record ?? null;
}
