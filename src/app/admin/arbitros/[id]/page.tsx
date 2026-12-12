import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { isUuid, type Tournament } from "@/lib/data";
import { sql } from "@/lib/db";
import { PageTitle } from "@/components/AdminUI";
import { NO_COURT, countByCourt, courtName, courtOrder, dayOf, findClashes, groupByDayAndCourt } from "@/lib/court-sheet";
import { getTournamentCategories, getTournamentMatches } from "@/lib/tournament-matches";
import { AutoSchedule } from "./AutoSchedule";
import { ProgramEditor, type EditorGroup } from "./ProgramEditor";

export const metadata = { title: "Programación y árbitros · Panel" };
export const dynamic = "force-dynamic";

const dayLabel = (d: string) =>
  d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : "Sin horario";

/**
 * Programación del torneo para el jefe de árbitros: cuántos partidos tiene cada cancha, cambiar
 * cancha y horario de cada partido, e imprimir la hoja de una cancha para su mesa.
 */
export default async function RefereeProgram({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ dia?: string; cancha?: string; jugados?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const admin = await requireAdmin();
  if (!isUuid(id) || !can(admin.grants, "schedule.edit", id)) notFound();
  const [t] = await sql<Tournament[]>`select * from tournaments where id = ${id}`;
  if (!t) notFound();

  const [all, categories] = await Promise.all([getTournamentMatches(id), getTournamentCategories(id)]);
  const days = [...new Set(all.map((m) => dayOf(m.scheduledAt)))].sort((a, b) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)));
  // Por defecto: hoy si hay partidos hoy; si no, todos los días.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const dia = sp.dia ?? (days.includes(today) ? today : "todos");
  const showPlayed = sp.jugados === "1";
  const cancha = sp.cancha ?? "";

  const ofDay = all.filter((m) => dia === "todos" || dayOf(m.scheduledAt) === dia);
  const counts = countByCourt(ofDay);
  const shown = ofDay.filter((m) => (!cancha || courtName(m.court) === cancha) && (showPlayed || !m.score));
  const clashes = findClashes(all);
  const knownCourts = [...new Set(all.map((m) => courtName(m.court)).filter((c) => c !== NO_COURT))].sort(courtOrder);

  const groups: EditorGroup[] = groupByDayAndCourt(shown).flatMap((d) =>
    d.courts.map((c) => ({
      id: `${d.day}|${c.court}`,
      title: c.court,
      subtitle: dayLabel(d.day),
      matches: c.matches.map((m) => {
        const full = shown.find((x) => x.key === m.key)!;
        return { ...full, clash: clashes.has(m.key) };
      }),
    })),
  );

  const qs = (o: Record<string, string>) => {
    const p = new URLSearchParams({ dia, ...(cancha ? { cancha } : {}), ...(showPlayed ? { jugados: "1" } : {}), ...o });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `?${p}`;
  };
  const back = can(admin.grants, "tournament.edit", id) ? { href: `/admin/torneos/${id}`, label: t.name } : undefined;

  return (
    <div className="space-y-6">
      <PageTitle
        back={back}
        eyebrow="Programación y árbitros"
        title={t.name}
        actions={
          <Link href={`/admin/torneos/${id}/hoja${qs({})}`} className="btn-primary">
            {cancha ? `Imprimir hoja de ${cancha}` : "Imprimir hojas por cancha"}
          </Link>
        }
      >
        <p className="mt-2 max-w-2xl text-sm text-navy-400">
          Toca una cancha para ver solo sus partidos. Si cambia la programación, corrige cancha u hora aquí: se
          actualiza al instante en el fixture público y en la hoja para imprimir.
        </p>
      </PageTitle>

      <AutoSchedule
        tournamentId={id}
        categories={categories}
        defaultCourts={knownCourts.length ? knownCourts.join(", ") : "1, 2"}
        defaultStart={`${today}T08:00`}
      />

      <form className="flex flex-wrap items-center gap-2 text-sm">
        <select name="dia" defaultValue={dia} className="input w-auto py-1.5" aria-label="Día">
          <option value="todos">Todos los días</option>
          {days.map((d) => (
            <option key={d || "sin"} value={d}>
              {dayLabel(d)}
            </option>
          ))}
        </select>
        {cancha && <input type="hidden" name="cancha" value={cancha} />}
        <label className="flex items-center gap-1.5 text-navy-600">
          <input type="checkbox" name="jugados" value="1" defaultChecked={showPlayed} className="accent-navy-800" /> Incluir jugados
        </label>
        <button className="btn py-1.5">Ver</button>
      </form>

      <section aria-label="Partidos por cancha">
        <h2 className="mb-2 text-sm font-semibold text-navy-700">
          Partidos por cancha{dia !== "todos" && <span className="font-normal text-navy-400 first-letter:uppercase"> · {dayLabel(dia)}</span>}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link
            href={qs({ cancha: "" })}
            aria-current={!cancha ? "true" : undefined}
            className={`rounded-xl border px-4 py-2 text-sm transition-colors duration-150 ${!cancha ? "border-navy-800 bg-navy-800 text-white" : "border-navy-100 bg-white text-navy-700 hover:border-sky-300"}`}
          >
            <span className="block font-semibold">Todas</span>
            <span className={`block text-xs ${!cancha ? "text-sky-100" : "text-navy-400"}`}>
              {counts.reduce((n, c) => n + c.pending, 0)} por jugar
            </span>
          </Link>
          {counts.map((c) => {
            const active = cancha === c.court;
            return (
              <Link
                key={c.court}
                href={qs({ cancha: c.court })}
                aria-current={active ? "true" : undefined}
                className={`rounded-xl border px-4 py-2 text-sm transition-colors duration-150 ${active ? "border-navy-800 bg-navy-800 text-white" : c.court === NO_COURT ? "border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-300" : "border-navy-100 bg-white text-navy-700 hover:border-sky-300"}`}
              >
                <span className="block font-semibold">{c.court}</span>
                <span className={`block text-xs tabular-nums ${active ? "text-sky-100" : "text-navy-400"}`}>
                  <b className={active ? "text-white" : "text-navy-800"}>{c.pending}</b> por jugar · {c.total} en total
                </span>
              </Link>
            );
          })}
        </div>
        {clashes.size > 0 && (
          <p role="alert" className="mt-3 text-sm font-medium text-red-700">
            ⚠ Hay {clashes.size} partidos en la misma cancha a la misma hora: están marcados en rojo.
          </p>
        )}
      </section>

      <ProgramEditor groups={groups} courts={knownCourts} />
    </div>
  );
}
