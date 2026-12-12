"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { getCategoryView, isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { makeDescribe } from "@/components/StageView";
import { autoSchedule, type AutoMatch, type FixedSlot } from "@/lib/auto-schedule";
import { courtName } from "@/lib/court-sheet";
import type { Source } from "@/lib/engine";

// Programación automática de horarios. Igual que actions.ts: toda acción empieza con requirePermission().

export interface AutoScheduleInput {
  categoryIds: string[];
  /** "AAAA-MM-DDTHH:mm", hora de Lima. */
  start: string;
  durationMin: number;
  /** "1, 2, 3" o "Cancha 1, Cancha central". */
  courts: string;
  /** Descanso de al menos un turno entre partidos de una dupla. */
  rest: boolean;
}

export interface PlannedRow {
  categoryName: string;
  number: number;
  label: string;
  teamA: string;
  teamB: string;
  court: string;
  at: string; // ISO
}

type PlanResult =
  | { ok: true; rows: PlannedRow[]; unplaced: number }
  | { ok: false; error: string };

interface Planned extends PlannedRow {
  categoryId: string;
  matchKey: string;
}

async function buildPlan(tournamentId: string, input: AutoScheduleInput): Promise<{ error: string } | { planned: Planned[]; unplaced: number }> {
  const ids = Array.isArray(input?.categoryIds) ? input.categoryIds.filter((id) => isUuid(id)) : [];
  if (!ids.length) return { error: "Elige al menos una categoría" };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(input.start ?? ""))) return { error: "Indica el día y la hora de inicio" };
  const start = new Date(`${input.start}:00-05:00`).getTime(); // Lima no tiene horario de verano
  if (Number.isNaN(start)) return { error: "Hora de inicio inválida" };
  const duration = Number(input.durationMin);
  if (!Number.isInteger(duration) || duration < 10 || duration > 240) return { error: "La duración debe estar entre 10 y 240 minutos" };
  const courts = [...new Set(String(input.courts ?? "").split(",").map((c) => c.trim()).filter(Boolean).map(courtName))];
  if (!courts.length) return { error: "Indica al menos una cancha" };
  if (courts.length > 40) return { error: "Demasiadas canchas" };

  const cats = await sql<{ id: string }[]>`
    select id from categories where tournament_id = ${tournamentId} and generated is not null order by created_at`;
  const matches: AutoMatch[] = [];
  const info = new Map<string, Omit<Planned, "court" | "at">>();
  const fixed: FixedSlot[] = [];

  for (const [catIndex, { id: catId }] of cats.entries()) {
    const view = await getCategoryView(catId, { includeDrafts: true });
    if (!view?.state || !view.category.generated || !view.category.format) continue;
    const included = ids.includes(catId);
    const gen = view.category.generated;
    const stageIndex = new Map(view.category.format.stages.map((s, i) => [s.key, i]));
    const names = new Map(view.teamRefs.map((r) => [r.id, r.name]));
    const teamName = (tid: string | null) => (tid ? (names.get(tid) ?? "—") : "—");
    const describe = makeDescribe(gen, teamName);
    const id = (key: string) => `${catId}:${key}`;
    const depsOf = (s: Source | null): string[] => {
      if (!s) return [];
      switch (s.type) {
        case "match_winner":
        case "match_loser":
          return [id(s.matchKey)];
        case "group_position":
          return gen.matches.filter((m) => m.groupKey === s.groupKey).map((m) => id(m.key));
        case "ranking_position":
          return gen.matches.filter((m) => m.stageKey === s.stageKey).map((m) => id(m.key));
        default:
          return [];
      }
    };

    for (const m of view.state.matches) {
      const s = view.schedule[m.key];
      const pending = m.status === "ready" || m.status === "undefined";
      // Lo que no se reprograma sigue ocupando su cancha.
      if (!included || !pending || m.conditional) {
        if (s?.court && s.scheduled_at && m.status !== "finished" && m.status !== "cancelled") {
          fixed.push({ court: courtName(s.court), at: new Date(s.scheduled_at).getTime() });
        }
        continue;
      }
      matches.push({
        id: id(m.key),
        priority: [stageIndex.get(m.stageKey) ?? 0, m.round, catIndex, m.number],
        teams: [m.teamA, m.teamB].filter((t): t is string => Boolean(t)),
        deps: [...depsOf(m.a), ...depsOf(m.b)],
      });
      info.set(id(m.key), {
        categoryId: catId,
        matchKey: m.key,
        categoryName: view.category.name,
        number: m.number,
        label: m.label,
        teamA: m.teamA ? teamName(m.teamA) : describe(m.a),
        teamB: m.teamB ? teamName(m.teamB) : describe(m.b),
      });
    }
  }
  if (!matches.length) return { error: "No hay partidos por jugar en esas categorías" };

  const { slots, unplaced } = autoSchedule(matches, { start, durationMin: duration, courts, fixed, rest: input.rest !== false });
  const planned = slots
    .map((s) => ({ ...info.get(s.id)!, court: s.court, at: new Date(s.at).toISOString() }))
    .sort((a, b) => a.at.localeCompare(b.at) || a.court.localeCompare(b.court, "es", { numeric: true }));
  return { planned, unplaced: unplaced.length };
}

const strip = (p: Planned): PlannedRow => ({
  categoryName: p.categoryName,
  number: p.number,
  label: p.label,
  teamA: p.teamA,
  teamB: p.teamB,
  court: p.court,
  at: p.at,
});

/** Vista previa: calcula los horarios sin guardar nada. */
export async function previewAutoSchedule(tournamentId: string, input: AutoScheduleInput): Promise<PlanResult> {
  await requirePermission("schedule.edit", { tournamentId });
  const plan = await buildPlan(tournamentId, input);
  if ("error" in plan) return { ok: false, error: plan.error };
  return { ok: true, rows: plan.planned.map(strip), unplaced: plan.unplaced };
}

/** Calcula y guarda cancha y hora de todos los partidos por jugar de las categorías elegidas. */
export async function applyAutoSchedule(tournamentId: string, input: AutoScheduleInput): Promise<PlanResult> {
  await requirePermission("schedule.edit", { tournamentId });
  const plan = await buildPlan(tournamentId, input);
  if ("error" in plan) return { ok: false, error: plan.error };
  await sql.begin(async (tx) => {
    for (const p of plan.planned) {
      await tx`
        insert into schedule (category_id, match_key, court, scheduled_at)
        values (${p.categoryId}, ${p.matchKey}, ${p.court}, ${p.at})
        on conflict (category_id, match_key) do update
          set court = excluded.court, scheduled_at = excluded.scheduled_at, updated_at = now()`;
    }
  });
  for (const id of new Set(plan.planned.map((p) => p.categoryId))) revalidatePath(`/admin/categorias/${id}`);
  revalidatePath("/", "layout");
  return { ok: true, rows: plan.planned.map(strip), unplaced: plan.unplaced };
}
