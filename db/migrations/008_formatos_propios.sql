-- Formatos guardados por la federación para reutilizar en cualquier categoría.
-- "setup" guarda la receta (plantilla + ajustes + tipo de partido) y se adapta a la cantidad de duplas;
-- si el formato se escribió a mano, guarda la definición completa ("definition") tal cual.
create table format_presets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 3 and 80),
  description text check (description is null or length(description) <= 300),
  setup jsonb not null,
  created_by uuid references admins(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index format_presets_name_key on format_presets (lower(name));
