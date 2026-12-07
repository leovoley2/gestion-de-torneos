import Link from "next/link";
import { notFound } from "next/navigation";
import { GENDER_LABEL, getCategoryView } from "@/lib/data";
import type { ResolvedMatch } from "@/lib/engine";
import { MatchCard, StageView, makeDescribe, type Helpers } from "@/components/StageView";
import { LiveRefresh } from "@/components/LiveRefresh";
import { Tabs } from "@/components/Tabs";
import { TeamFilter } from "@/components/TeamFilter";
import { teamRankingPoints } from "@/lib/ranking";
import { SiteFooter, SiteHeader } from "@/components/Brand";
import { getTeamFaces } from "@/lib/team-faces";

// En caché (CDN de Vercel): miles de visitas no tocan la base de datos. Cada cambio de un
// administrador invalida la caché al instante (revalidatePath en admin/actions.ts); los
// 5 minutos son solo un respaldo.
export const revalidate = 300;

// Ninguna página se genera al compilar: cada una se crea en su primera visita y queda en caché.
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Lima" });
const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Lima" });
const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Lima" });

export default async function PublicCategory({ params }: { params: Promise<{ id: string; catId: string }> }) {
  const { id, catId } = await params;
  const view = await getCategoryView(catId, { includeDrafts: false });
  if (!view || view.tournament.id !== id) notFound();
  const { category, tournament, teams, teamRefs, state, schedule } = view;

  const [pairPoints, faces] = await Promise.all([
    category.ranking_id ? teamRankingPoints(category.ranking_id, teams) : null,
    getTeamFaces(teams),
  ]);
  const seeds = new Map(teams.map((t) => [t.id, t.seed]));
  const names = new Map(teamRefs.map((t) => [t.id, t.name]));
  const teamName = (tid: string | null) => (tid ? (names.get(tid) ?? "—") : "—");
  const helpers: Helpers | null = category.generated
    ? {
        teamName,
        describe: makeDescribe(category.generated, teamName),
        info: (k) => ({ court: schedule[k]?.court, scheduledAt: schedule[k]?.scheduled_at }),
        players: (tid) => faces[tid],
        seed: (tid) => seeds.get(tid),
      }
    : null;

  // Partidos: primero los programados por hora, luego el resto en orden de número; agrupados por día.
  const matches = [...(state?.matches ?? [])]
    .filter((m) => m.status !== "cancelled")
    .sort((a, b) => {
      const ta = schedule[a.key]?.scheduled_at ?? "";
      const tb = schedule[b.key]?.scheduled_at ?? "";
      if (ta && tb && ta !== tb) return ta < tb ? -1 : 1;
      if (Boolean(ta) !== Boolean(tb)) return ta ? -1 : 1;
      return a.number - b.number;
    });
  // Fixture: día → bloque horario → partidos de ese bloque ordenados por cancha.
  const courtOf = (m: ResolvedMatch) => schedule[m.key]?.court?.trim() ?? "";
  const byCourt = (a: ResolvedMatch, b: ResolvedMatch) => {
    const ca = courtOf(a);
    const cb = courtOf(b);
    if (!ca !== !cb) return ca ? -1 : 1; // sin cancha al final
    return ca.localeCompare(cb, "es", { numeric: true, sensitivity: "base" }) || a.number - b.number;
  };
  type Slot = { key: string; time: string | null; matches: ResolvedMatch[] };
  const days: { key: string; label: string; slots: Slot[] }[] = [];
  for (const m of matches) {
    const at = schedule[m.key]?.scheduled_at;
    const key = at ? dayKey(at) : "sin-horario";
    let day = days.find((d) => d.key === key);
    if (!day) days.push((day = { key, label: at ? dayLabel(at) : "Por programar", slots: [] }));
    const time = at ? timeLabel(at) : null;
    const slotKey = time ?? "sin-hora";
    let slot = day.slots.find((s) => s.key === slotKey);
    if (!slot) day.slots.push((slot = { key: slotKey, time, matches: [] }));
    slot.matches.push(m);
  }
  for (const d of days) for (const s of d.slots) s.matches.sort(byCourt);

  const played = state?.matches.filter((m) => m.status === "finished").length ?? 0;
  const total = state?.matches.filter((m) => m.status !== "cancelled").length ?? 0;
  const last = category.format?.stages.at(-1);
  const podium = last && state ? (state.placements[last.key] ?? state.placements[`${last.key}-A`]) : null;

  return (
    <>
      <SiteHeader>
        <Link
          href={`/torneos/${tournament.id}`}
          className="text-sm font-medium text-sky-200 transition-colors duration-150 hover:text-white"
        >
          ← {tournament.name}
        </Link>
        <p className="eyebrow mt-4 text-sky-300">{GENDER_LABEL[category.gender]}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{category.name}</h1>
        <LiveRefresh categoryId={category.id} status={category.status} />

        {total > 0 && (
          <div className="mt-5 max-w-sm">
            <div className="flex justify-between text-xs font-medium text-sky-100/80">
              <span>Partidos jugados</span>
              <span className="tabular-nums">
                {played} de {total}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-300 to-sky-500"
                style={{ width: `${(played / total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {category.status === "finished" && podium?.[0] && (
          <ol className="mt-6 grid max-w-2xl gap-2 sm:grid-cols-3">
            {podium.slice(0, 3).map(
              (tid, i) =>
                tid && (
                  <li
                    key={tid}
                    className={`rise rounded-xl px-4 py-3 ring-1 ring-inset ${i === 0 ? "bg-sky-300 text-navy-950 ring-sky-200" : "bg-white/10 text-white ring-white/15"}`}
                    style={{ "--i": i } as React.CSSProperties}
                  >
                    <span className="block text-[11px] font-semibold tracking-wider uppercase opacity-70">
                      {[category.gender === "F" ? "Campeonas" : "Campeones", "Segundo lugar", "Tercer lugar"][i]}
                    </span>
                    <span className="mt-0.5 block font-semibold">{teamName(tid)}</span>
                  </li>
                ),
            )}
          </ol>
        )}
      </SiteHeader>

      <main className="mx-auto -mt-5 max-w-6xl px-4 sm:px-6">
        <Tabs
          label="Secciones"
          tabs={[
            {
              key: "partidos",
              label: "Partidos",
              content:
                !state || !helpers ? (
                  <p className="card text-center text-navy-400">La programación se publicará pronto.</p>
                ) : (
                  <>
                    <TeamFilter teams={teamRefs.map((t) => ({ id: t.id, name: t.name }))} targetId="fixture" />
                    <div id="fixture" className="space-y-10">
                      {days.map((d) => (
                        <section key={d.key} data-day aria-labelledby={`dia-${d.key}`}>
                          <h2
                            id={`dia-${d.key}`}
                            className="mb-4 border-b border-navy-100 pb-2 text-lg font-bold tracking-tight text-navy-900 first-letter:uppercase"
                          >
                            {d.label}
                          </h2>
                          <ol className="space-y-5">
                            {d.slots.map((s) => (
                              <li key={s.key} data-slot className="grid gap-2 sm:grid-cols-[5.5rem_1fr] sm:gap-4">
                                <div className="flex items-baseline gap-2 sm:block sm:pt-2">
                                  <span className="text-2xl font-bold text-navy-900 tabular-nums">
                                    {s.time ?? "—"}
                                  </span>
                                  {!s.time && <span className="text-xs text-navy-400 sm:block">Hora por definir</span>}
                                </div>
                                <ul className="grid gap-3 border-l-2 border-sky-200 pl-3 sm:pl-4 lg:grid-cols-2">
                                  {s.matches.map((m) => (
                                    <li key={m.key} data-teams={[m.teamA, m.teamB].filter(Boolean).join(" ")}>
                                      <MatchCard m={m} helpers={helpers} variant="schedule" />
                                    </li>
                                  ))}
                                </ul>
                              </li>
                            ))}
                          </ol>
                        </section>
                      ))}
                    </div>
                  </>
                ),
            },
            {
              key: "fases",
              label: "Grupos y llaves",
              content:
                !state || !helpers ? (
                  <p className="card text-center text-navy-400">La programación se publicará pronto.</p>
                ) : (
                  <div className="space-y-6">
                    {category.format!.stages.map((s) => (
                      <StageView key={s.key} stage={s} gen={category.generated!} state={state} helpers={helpers} />
                    ))}
                  </div>
                ),
            },
            {
              key: "duplas",
              label: "Duplas",
              content: (
                <ol className="card divide-y divide-navy-50 p-0">
                  {teams.map((t) => (
                    <li key={t.id} className="flex items-center gap-4 px-5 py-3 text-sm">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sky-100 text-xs font-bold text-navy-800 tabular-nums">
                        {t.seed}
                      </span>
                      <PlayerName id={t.athlete1_id} name={t.player1} />
                      <span className="text-navy-200">/</span>
                      <PlayerName id={t.athlete2_id} name={t.player2} />
                      {pairPoints && (
                        <span className="ml-auto text-xs font-semibold text-navy-500 tabular-nums">
                          {Number.isInteger(pairPoints[t.id]) ? pairPoints[t.id] : pairPoints[t.id]?.toFixed(1)} pts
                        </span>
                      )}
                    </li>
                  ))}
                  {teams.length === 0 && <li className="px-5 py-4 text-navy-400">Aún no hay duplas inscritas.</li>}
                </ol>
              ),
            },
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}

/** Nombre de un jugador; enlaza a su perfil si está vinculado a un atleta. */
function PlayerName({ id, name }: { id: string | null; name: string }) {
  return id ? (
    <Link href={`/atletas/${id}`} className="font-medium text-navy-900 hover:text-sky-700">
      {name}
    </Link>
  ) : (
    <span className="font-medium text-navy-900">{name}</span>
  );
}
