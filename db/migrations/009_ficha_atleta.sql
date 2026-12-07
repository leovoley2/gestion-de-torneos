-- Ficha pública del atleta: foto y datos deportivos. Solo los administradores los cargan.
-- La foto se guarda como archivo privado (photo_key) y se entrega por /api/fotos/[id], que decide si
-- se puede mostrar. media_consent_at: autorización del padre, madre o apoderado para publicar la
-- foto, la edad y los datos físicos de un menor de 18 años (sin ella, de un menor solo se ve el nombre).
alter table athletes
  add column sport_name text check (sport_name is null or length(sport_name) between 2 and 30),
  add column height_cm smallint check (height_cm is null or height_cm between 120 and 230),
  add column weight_kg smallint check (weight_kg is null or weight_kg between 30 and 200),
  add column photo_key text,
  add column photo_type text,
  add column photo_updated_at timestamptz,
  add column media_consent_at timestamptz;
