import "server-only";
import { sql } from "@/lib/db";
import { getCategoryView } from "@/lib/data";
import { makeDescribe } from "@/components/StageView";
import type { SheetMatch } from "@/lib/court-sheet";

/** Partido de la hoja con lo necesario para cambiar su programación. */
export interface ProgramMatch extends SheetMatch {
  categoryId: string;
  matchKey: string;
}

/**
 * Partidos de todas las categorías de un torneo que van en la hoja de árbitros: los programados
 * (con cancha u hora) y los que ya tienen las dos duplas definidas. No incluye los cancelados.
 */
export async function getTournamentMatches(tournamentId: string): Promise<ProgramMatch[]> {
  const cats = await sql<{ id: string }[]>`
    select id from categories where tournament_id = ${tournamentId} and generated is not null order by created_at`;
  const all: ProgramMatch[] = [];
  for (const { id: catId } of cats) {
    const view = await getCategoryView(catId, { includeDrafts: true });
    if (!view?.state || !view.category.generated) continue;
    const names = new Map(view.teamRefs.map((r) => [r.id, r.name]));
    const teamName = (tid: string | null) => (tid ? (names.get(tid) ?? "—") : "—");
    const describe = makeDescribe(view.category.generated, teamName);
    for (const m of view.state.matches) {
      if (m.status === "cancelled") continue;
      const s = view.schedule[m.key];
      if (!s?.scheduled_at && !s?.court && m.status !== "ready") continue;
      all.push({
        key: `${catId}-${m.key}`,
        categoryId: catId,
        matchKey: m.key,
        categoryName: view.category.name,
        number: m.number,
        label: m.label,
        teamA: m.teamA ? teamName(m.teamA) : describe(m.a),
        teamB: m.teamB ? teamName(m.teamB) : describe(m.b),
        court: s?.court ?? null,
        scheduledAt: s?.scheduled_at ?? null,
        score:
          m.status === "finished" && m.result
            ? m.result.walkoverWinner
              ? "W.O."
              : m.result.sets.map((x) => `${x.a}-${x.b}`).join(", ")
            : null,
      });
    }
  }
  return all;
}
