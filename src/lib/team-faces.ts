import "server-only";
import { publicCard, type CardFields } from "@/lib/athlete-card";
import { CARD_COLUMNS } from "@/lib/athlete-profile";
import type { Team } from "@/lib/data";
import { sql } from "@/lib/db";
import type { PlayerFace } from "@/components/StageView";

/**
 * Jugadores de cada dupla con su foto pública (null si no tiene o no se puede publicar).
 * Una sola consulta para toda la categoría.
 */
export async function getTeamFaces(teams: Team[]): Promise<Record<string, PlayerFace[]>> {
  const ids = [...new Set(teams.flatMap((t) => [t.athlete1_id, t.athlete2_id]).filter((x): x is string => Boolean(x)))];
  const rows = ids.length
    ? await sql<CardFields[]>`select ${sql.unsafe(CARD_COLUMNS)} from athletes where id = any(${ids}::uuid[])`
    : [];
  const photo = new Map(rows.map((a) => [a.id, publicCard(a).photoUrl]));
  return Object.fromEntries(
    teams.map((t) => [
      t.id,
      [
        { name: t.player1, photo: t.athlete1_id ? (photo.get(t.athlete1_id) ?? null) : null },
        { name: t.player2, photo: t.athlete2_id ? (photo.get(t.athlete2_id) ?? null) : null },
      ],
    ]),
  );
}
