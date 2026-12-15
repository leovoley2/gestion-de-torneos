import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { GENDER_LABEL, getCategoryView, isUuid, type CategoryView, type Tournament } from "@/lib/data";
import { sql } from "@/lib/db";
import { formatRange } from "@/lib/format";
import { getCategoryFinals } from "@/lib/ranking";
import { PrintButton } from "@/components/PrintButton";
import type { ResolvedMatch } from "@/lib/engine";

export const metadata = { title: "Reporte de resultados · Panel" };
export const dynamic = "force-dynamic";

const MEDAL = ["🥇", "🥈", "🥉"];

/** Reporte de resultados de todo el torneo (para imprimir o "Guardar como PDF" y enviarlo). */
export default async function TournamentReport({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await requireAdmin();
  if (!isUuid(id)) notFound();
  if (!can(admin.grants, "tournament.edit", id) && !can(admin.grants, "results.edit", id) && !can(admin.grants, "registrations.review", id)) {
    notFound();
  }
  const [t] = await sql<Tournament[]>`select * from tournaments where id = ${id}`;
  if (!t) notFound();
  const cats = await sql<{ id: string }[]>`select id from categories where tournament_id = ${id} order by created_at`;
  const views = (await Promise.all(cats.map((c) => getCategoryView(c.id, { includeDrafts: true })))).filter(
    (v): v is CategoryView => Boolean(v?.state && v.category.format && v.category.generated),
  );
  const finals = await Promise.all(views.map((v) => getCategoryFinals(v)));
  const generatedAt = new Date().toLocaleString("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" });

  return (
    <div className="mx-auto max-w-4xl space-y-6 text-navy-900">
      <style>{`@page { size: A4 portrait; margin: 12mm; }`}</style>
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <Link href={`/admin/torneos/${id}`} className="text-sm font-medium text-sky-700">
            ← {t.name}
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Reporte de resultados</h1>
          <p className="text-sm text-navy-500">
            Pulsa el botón y, en el diálogo de impresión, elige “Guardar como PDF” para obtener el archivo y enviarlo.
          </p>
        </div>
        <PrintButton label="Descargar PDF" />
      </div>

      <header className="border-b-2 border-navy-900 pb-3">
        <p className="text-xs font-semibold tracking-wider text-navy-500 uppercase">Reporte de resultados</p>
        <h2 className="text-3xl font-bold">{t.name}</h2>
        <p className="text-sm text-navy-600">
          {[t.city, formatRange(t.start_date, t.end_date)].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-1 text-xs text-navy-400">Generado el {generatedAt} · torneosvoleibolplaya.com</p>
      </header>

      {views.length === 0 && <p className="text-navy-500">Ninguna categoría tiene formato todavía.</p>}

      {views.map((v, i) => {
        const { category, state, teamRefs } = v;
        const gen = category.generated!;
        const format = category.format!;
        const names = new Map(teamRefs.map((r) => [r.id, r.name]));
        const name = (tid: string | null) => (tid ? (names.get(tid) ?? "—") : "Por definir");
        const played = state!.matches.filter((m) => m.status !== "cancelled" && !(m.conditional && m.status !== "finished"));
        const done = played.every((m) => m.status === "finished");
        const final = finals[i] ?? [];
        return (
          <section key={category.id} className={`space-y-4 ${i > 0 ? "print:break-before-page" : ""}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-navy-200 pb-1">
              <h3 className="text-2xl font-bold">
                {category.name} <span className="text-base font-medium text-navy-500">({GENDER_LABEL[category.gender]})</span>
              </h3>
              <span className="text-sm text-navy-500">
                {teamRefs.length} duplas · {played.filter((m) => m.status === "finished").length}/{played.length} partidos jugados
              </span>
            </div>

            {done ? (
              <div className="break-inside-avoid">
                <h4 className="mb-1 font-semibold">Clasificación final</h4>
                <table className="w-full text-sm">
                  <tbody>
                    {final.map((f) => (
                      <tr key={f.teamId} className={`border-b border-navy-100 ${f.position <= 3 ? "font-semibold" : ""}`}>
                        <td className="w-16 py-1 tabular-nums">
                          {f.position <= 3 && f.tieSize === 1 ? `${MEDAL[f.position - 1]} ` : ""}
                          {f.position}º
                        </td>
                        <td className="py-1">{f.label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Esta categoría aún no termina: la clasificación final aparecerá cuando se jueguen todos los partidos.
              </p>
            )}

            {gen.groups.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 print:grid-cols-2">
                {gen.groups.map((g) => (
                  <div key={g.key} className="break-inside-avoid">
                    <h4 className="mb-1 font-semibold">Grupo {g.name}</h4>
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-navy-300 text-left text-navy-500">
                          <th className="py-1 pr-1">#</th>
                          <th className="py-1">Dupla</th>
                          <th className="px-1 text-center" title="Ganados">G</th>
                          <th className="px-1 text-center" title="Perdidos">P</th>
                          <th className="px-1 text-center" title="Sets">Sets</th>
                          <th className="px-1 text-center" title="Puntos de juego">Pts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(state!.standings[g.key] ?? []).map((r) => (
                          <tr key={r.teamId} className="border-b border-navy-100">
                            <td className="py-1 pr-1 tabular-nums">{r.position}</td>
                            <td className="py-1">{name(r.teamId)}</td>
                            <td className="px-1 text-center tabular-nums">{r.wins}</td>
                            <td className="px-1 text-center tabular-nums">{r.losses}</td>
                            <td className="px-1 text-center tabular-nums">
                              {r.setsWon}-{r.setsLost}
                            </td>
                            <td className="px-1 text-center tabular-nums">
                              {r.pointsFor}-{r.pointsAgainst}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            )}

            {format.stages.map((s) => {
              const ms = played.filter((m) => m.stageKey === s.key).sort((a, b) => a.number - b.number);
              if (ms.length === 0) return null;
              return (
                <div key={s.key}>
                  <h4 className="mb-1 font-semibold">Partidos · {s.name}</h4>
                  <table className="w-full text-xs">
                    <tbody>
                      {ms.map((m) => (
                        <MatchRow key={m.key} m={m} name={name} group={gen.groups.find((g) => g.key === m.groupKey)?.name} />
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

function MatchRow({ m, name, group }: { m: ResolvedMatch; name: (id: string | null) => string; group?: string }) {
  const score = !m.result
    ? "—"
    : m.result.walkoverWinner
      ? "W.O."
      : m.result.sets.map((s) => `${s.a}-${s.b}`).join(", ");
  const side = (tid: string | null) => (
    <span className={m.status === "finished" && m.winner === tid ? "font-semibold" : "text-navy-600"}>{name(tid)}</span>
  );
  return (
    <tr className="break-inside-avoid border-b border-navy-100 align-top">
      <td className="w-10 py-1 text-navy-400 tabular-nums">P{m.number}</td>
      <td className="w-28 py-1 text-navy-500">{group ? `Grupo ${group}` : m.label}</td>
      <td className="py-1">
        {side(m.teamA)} <span className="text-navy-400">vs</span> {side(m.teamB)}
      </td>
      <td className="w-36 py-1 text-right whitespace-nowrap tabular-nums">{score}</td>
    </tr>
  );
}
