-- AVANTY editorial full-text search.
-- Search vectors are generated from editorial fields and indexed only for published content.

alter table public.editorial_content
  add column search_document tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A')
    || setweight(to_tsvector('simple', coalesce(summary, '')), 'B')
    || setweight(to_tsvector('simple', coalesce(body_markdown, '')), 'C')
  ) stored;

create index editorial_content_search_published_idx
  on public.editorial_content using gin (search_document)
  where status = 'published';
