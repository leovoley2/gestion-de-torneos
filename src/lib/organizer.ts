// Quién organiza un torneo: la federación (etapas oficiales) o una academia/club. Lógica pura.

export type OrganizerKind = "federacion" | "academia";

export const ORGANIZER_KIND_LABEL: Record<OrganizerKind, string> = {
  federacion: "Federación",
  academia: "Academia o club",
};

/** Nombre que se muestra: el cargado, o "Federación" / "Academia" si no hay. */
export function organizerLabel(t: { organizer_kind?: string | null; organizer_name?: string | null }): string {
  const name = t.organizer_name?.trim();
  if (name) return name;
  return t.organizer_kind === "academia" ? "Academia" : "Federación";
}

/** Lee "Organiza" del formulario del panel. Una academia o club debe llevar nombre. */
export function parseOrganizer(
  fd: FormData,
): { ok: true; kind: OrganizerKind; name: string | null } | { ok: false; error: string } {
  const kind: OrganizerKind = fd.get("organizer_kind") === "academia" ? "academia" : "federacion";
  const name = String(fd.get("organizer_name") ?? "").trim().replace(/\s+/g, " ") || null;
  if (name && (name.length < 2 || name.length > 80)) {
    return { ok: false, error: "El nombre de quien organiza debe tener entre 2 y 80 caracteres" };
  }
  if (kind === "academia" && !name) return { ok: false, error: "Indica el nombre de la academia o club que organiza" };
  return { ok: true, kind, name };
}

/** URL pública de la imagen del torneo; ?v cambia con cada imagen nueva para no ver una vieja en caché. */
export const tournamentImageUrl = (id: string, updatedAt: Date | string | null) =>
  `/api/torneos/${id}/imagen?v=${updatedAt ? new Date(updatedAt).getTime().toString(36) : "0"}`;
