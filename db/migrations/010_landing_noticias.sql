-- Landing pública: quién organiza cada torneo y noticias del circuito.
--
-- organizer_kind: federación (etapas oficiales) o academia/club. La landing los distingue por color y
-- permite filtrarlos. organizer_name: nombre que se muestra ("Academia Arena Sur"); para la
-- federación es opcional (se muestra "Federación").
alter table tournaments
  add column organizer_kind text not null default 'federacion' check (organizer_kind in ('federacion', 'academia')),
  add column organizer_name text check (organizer_name is null or length(organizer_name) between 2 and 80);

-- Noticias: las publica la organización desde el panel. La foto es un archivo privado (image_key) que se
-- entrega por /api/noticias/[id]/foto solo si la noticia está publicada.
create table news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 140),
  summary text not null check (length(summary) between 3 and 400),
  body text check (body is null or length(body) <= 8000),
  published_on date not null default current_date,
  published boolean not null default false,
  image_key text,
  image_type text,
  image_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index news_published_idx on news (published_on desc, created_at desc) where published;
