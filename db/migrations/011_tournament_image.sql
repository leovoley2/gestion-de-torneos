-- Imagen opcional del torneo (logo o foto): se ve en el círculo de «Próximas etapas» de la página de inicio.
alter table tournaments
  add column image_key text,
  add column image_type text,
  add column image_updated_at timestamptz;
