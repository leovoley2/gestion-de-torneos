-- Auspiciadores de la página de inicio y ajustes simples del sitio (WhatsApp de contacto).
create table sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  url text check (url is null or (url ~ '^https?://' and length(url) <= 300)),
  active boolean not null default true,
  sort_order int not null default 0,
  logo_key text, logo_type text, logo_updated_at timestamptz,
  created_at timestamptz not null default now()
);
create index sponsors_active_idx on sponsors (sort_order, created_at) where active;

create table site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
