import "server-only";
import { publicCard, type CardFields } from "@/lib/athlete-card";
import { fullName } from "@/lib/athletes";
import { CARD_COLUMNS } from "@/lib/athlete-profile";
import { sql } from "@/lib/db";
import { tournamentPhase, type Phase } from "@/lib/format";
import { organizerLabel, tournamentImageUrl } from "@/lib/organizer";
import { computeRanking, getRankings } from "@/lib/ranking";

// Datos de la página de inicio. Todo sale de torneos y rankings PUBLICADOS.

export interface LandingTournament {
  id: string;
  name: string;
  city: string | null;
  start: string | null; // AAAA-MM-DD
  end: string | null;
  phase: Phase;
  kind: "federacion" | "academia";
  organizer: string;
  /** Alguna categoría acepta inscripciones ahora (abierta, sin formato, en plazo y con cupo). */
  registering: boolean;
  categories: string[]; // nombres sin repetir, en orden
  /** Logo o foto del torneo (círculo de «Próximas etapas»); null = se muestra la pelota. */
  imageUrl: string | null;
}

export async function getLandingTournaments(): Promise<LandingTournament[]> {
  const rows = await sql<
    {
      id: string;
      name: string;
      city: string | null;
      start_date: string | null;
      end_date: string | null;
      organizer_kind: "federacion" | "academia";
      organizer_name: string | null;
      registering: boolean;
      categories: string[] | null;
      image_key: string | null;
      image_updated_at: Date | null;
    }[]
  >`
    select t.id, t.name, t.city, t.start_date::text, t.end_date::text, t.organizer_kind, t.organizer_name,
      t.image_key, t.image_updated_at,
      exists (
        select 1 from categories c where c.tournament_id = t.id and c.registration_open and c.format is null
          and (c.registration_deadline is null or c.registration_deadline > now())
          and (c.max_teams is null or c.max_teams > (select count(*) from teams where category_id = c.id))
      ) as registering,
      (select array_agg(distinct c.name) from categories c where c.tournament_id = t.id) as categories
    from tournaments t where t.published
    order by t.start_date nulls last, t.created_at`;
  return rows.map((t) => ({
    id: t.id,
    name: t.name,
    city: t.city,
    start: t.start_date,
    end: t.end_date ?? t.start_date,
    phase: tournamentPhase(t.start_date, t.end_date),
    kind: t.organizer_kind,
    organizer: organizerLabel(t),
    registering: t.registering,
    categories: (t.categories ?? []).sort((a, b) => a.localeCompare(b, "es")),
    imageUrl: t.image_key ? tournamentImageUrl(t.id, t.image_updated_at) : null,
  }));
}

export interface LandingRankingRow {
  athleteId: string;
  name: string;
  place: string | null;
  points: number;
  rank: number;
  photoUrl: string | null;
}

export interface LandingRanking {
  id: string;
  name: string;
  gender: "F" | "M" | "X";
  season: number;
  rows: LandingRankingRow[];
}

/** Rankings publicados de la temporada más reciente, con los 6 primeros y su foto (si se puede mostrar). */
export async function getLandingRankings(): Promise<LandingRanking[]> {
  const all = await getRankings(true);
  if (all.length === 0) return [];
  const season = Math.max(...all.map((r) => Number(r.season) || 0));
  const views = await Promise.all(all.filter((r) => Number(r.season) === season).map((r) => computeRanking(r.id)));
  const top = views.flatMap((v) => v?.rows.slice(0, 6) ?? []);
  const cards = top.length
    ? await sql<CardFields[]>`select ${sql.unsafe(CARD_COLUMNS)} from athletes where id = any(${top.map((r) => r.athleteId)}::uuid[])`
    : [];
  const byId = new Map(cards.map((c) => [c.id, c]));
  return views
    .filter((v): v is NonNullable<typeof v> => Boolean(v))
    .map((v) => ({
      id: v.ranking.id,
      name: v.ranking.name,
      gender: v.ranking.gender,
      season: v.ranking.season,
      rows: v.rows.slice(0, 6).map((r) => {
        const c = byId.get(r.athleteId);
        return {
          athleteId: r.athleteId,
          name: c ? (c.sport_name?.trim() || fullName(c)) : r.name,
          place: r.city ?? r.club,
          points: r.points,
          rank: r.rank,
          photoUrl: c ? publicCard(c).photoUrl : null,
        };
      }),
    }));
}
