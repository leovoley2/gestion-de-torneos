-- Nuevo rol del equipo: jefe de árbitros (ve y cambia cancha y horario de los partidos, e imprime
-- la hoja de cada cancha para las mesas de árbitros).
alter table admin_roles drop constraint if exists admin_roles_role_check;
alter table admin_roles add constraint admin_roles_role_check
  check (role in ('superadmin', 'organizer', 'results', 'registrations', 'referees'));
