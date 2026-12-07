import "server-only";
import { publicCard, type CardFields, type PublicCard } from "@/lib/athlete-card";
import { fullName } from "@/lib/athletes";
import { CARD_COLUMNS } from "@/lib/athlete-profile";
import { sql } from "@/lib/db";
import { computeRanking, getRankings } from "@/lib/ranking";

export interface GalleryAthlete {
  id: string;
  name: string;
  gender: "F" | "M" | null;
  club: string | null;
  city: string | null;
  card: PublicCard;
  /** Mejor puesto en un ranking publicado de la temporada más reciente. */
  rank: { position: number; ranking: string } | null;
}

/**
 * Atletas con perfil público: los que jugaron en algún torneo publicado (la misma regla que
 * /atletas/[id]). Ordenados por su mejor puesto de ranking y luego por nombre.
 */
export async function getGallery(): Promise<GalleryAthlete[]> {
  const [rows, rankings] = await Promise.all([
    sql<(CardFields & { club: string | null; city: string | null; gender: "F" | "M" | null })[]>`
      select ${sql.unsafe(CARD_COLUMNS)}, club, city, gender from athletes a
      where exists (
        select 1 from teams tm
          join categories c on c.id = tm.category_id
          join tournaments t on t.id = c.tournament_id
        where t.published and (tm.athlete1_id = a.id or tm.athlete2_id = a.id))`,
    getRankings(true),
  ]);

  const season = Math.max(0, ...rankings.map((r) => Number(r.season) || 0));
  const views = await Promise.all(rankings.filter((r) => (Number(r.season) || 0) === season).map((r) => computeRanking(r.id)));
  const best = new Map<string, { position: number; ranking: string }>();
  for (const v of views) {
    for (const row of v?.rows ?? []) {
      const cur = best.get(row.athleteId);
      if (!cur || row.rank < cur.position) best.set(row.athleteId, { position: row.rank, ranking: v!.ranking.name });
    }
  }

  return rows
    .map((a) => ({
      id: a.id,
      name: fullName(a) || "Atleta",
      gender: a.gender,
      club: a.club,
      city: a.city,
      card: publicCard(a),
      rank: best.get(a.id) ?? null,
    }))
    .sort((x, y) => (x.rank?.position ?? 1e9) - (y.rank?.position ?? 1e9) || x.name.localeCompare(y.name, "es"));
}
