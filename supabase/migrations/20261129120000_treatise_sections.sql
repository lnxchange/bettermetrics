-- Section index for chat. The weekly treatise publish fills these tables.
-- Visitors can read them. Only the service role writes them.
-- HNSW needs no training data, so a weekly rebuild does not retune probes.

create table public.treatise_sections (
  id text primary key,
  doc_slug text not null,
  doc_label text not null,
  doc_title text not null,
  kind text not null,
  section text,
  heading text not null,
  level int not null,
  path text[] not null default '{}',
  anchor text not null,
  position int not null,
  body text not null,
  content_sha text not null,
  terms text[] not null default '{}',
  defines text[] not null default '{}',
  cites text[] not null default '{}',
  edition text not null,
  fts tsvector generated always as (
    setweight(to_tsvector('english', coalesce(heading, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(body, '')), 'B')
  ) stored
);

create index treatise_sections_fts_idx on public.treatise_sections using gin (fts);
create index treatise_sections_defines_idx on public.treatise_sections using gin (defines);
create index treatise_sections_doc_position_idx on public.treatise_sections (doc_slug, position);

create table public.treatise_section_chunks (
  section_id text not null references public.treatise_sections(id) on delete cascade,
  chunk_index int not null,
  chunk_text text not null,
  content_sha text not null,
  embedding vector(1536) not null,
  primary key (section_id, chunk_index)
);

create index treatise_section_chunks_embedding_idx
  on public.treatise_section_chunks
  using hnsw (embedding vector_cosine_ops);

create table public.treatise_term_homes (
  term_slug text not null,
  section_id text not null references public.treatise_sections(id) on delete cascade,
  rank int not null,
  primary key (term_slug, section_id)
);

alter table public.treatise_sections enable row level security;
alter table public.treatise_section_chunks enable row level security;
alter table public.treatise_term_homes enable row level security;

create policy "Treatise sections are public"
on public.treatise_sections
for select
to anon, authenticated
using (true);

create policy "Treatise section chunks are public"
on public.treatise_section_chunks
for select
to anon, authenticated
using (true);

create policy "Treatise term homes are public"
on public.treatise_term_homes
for select
to anon, authenticated
using (true);

grant select on public.treatise_sections to anon, authenticated;
grant select on public.treatise_section_chunks to anon, authenticated;
grant select on public.treatise_term_homes to anon, authenticated;
grant all on public.treatise_sections to service_role;
grant all on public.treatise_section_chunks to service_role;
grant all on public.treatise_term_homes to service_role;

create function public.match_treatise_sections(
  query_embedding vector(1536),
  query_text text,
  match_count int default 8
) returns table (section_id text, score double precision)
language sql stable as $$
  with v as (
    select section_id, row_number() over (order by embedding <=> query_embedding) as r
    from treatise_section_chunks
    order by embedding <=> query_embedding
    limit 40
  ),
  vs as (select section_id, min(r) as r from v group by section_id),
  k as (
    select id as section_id,
           row_number() over (order by ts_rank_cd(fts, websearch_to_tsquery('english', query_text)) desc) as r
    from treatise_sections
    where fts @@ websearch_to_tsquery('english', query_text)
    limit 40
  )
  select coalesce(vs.section_id, k.section_id) as section_id,
         coalesce(1.0 / (60 + vs.r), 0) + coalesce(1.0 / (60 + k.r), 0) as score
  from vs full outer join k on vs.section_id = k.section_id
  order by score desc
  limit match_count;
$$;

create function public.treatise_section_best_chunks(
  target_section_id text,
  query_embedding vector(1536),
  match_count int default 8
) returns table (chunk_index int, chunk_text text, distance double precision)
language sql stable as $$
  select chunk_index, chunk_text, (embedding <=> query_embedding) as distance
  from treatise_section_chunks
  where section_id = target_section_id
  order by embedding <=> query_embedding
  limit match_count;
$$;

grant execute on function public.match_treatise_sections(vector(1536), text, int)
  to anon, authenticated, service_role;
grant execute on function public.treatise_section_best_chunks(text, vector(1536), int)
  to anon, authenticated, service_role;

alter table public.chat_settings
  add column if not exists section_context_max_chars integer not null default 16000,
  add column if not exists retrieval text not null default 'legacy';

alter table public.chat_settings
  drop constraint if exists chat_settings_retrieval_check;

alter table public.chat_settings
  add constraint chat_settings_retrieval_check check (retrieval in ('sections', 'legacy'));
