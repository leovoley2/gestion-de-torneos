import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { can, canInSomeTournament } from "@/lib/permissions";
import { getDashboard } from "@/lib/admin-dashboard";
import { PageTitle, PublishedBadge } from "@/components/AdminUI";
import { formatRange } from "@/lib/format";

export const metadata = { title: "Árbitros · Panel" };
export const dynamic = "force-dynamic";

/** Torneos cuya programación puede ver y cambiar el jefe de árbitros. */
export default async function RefereesHome() {
  const admin = await requireAdmin();
  if (!canInSomeTournament(admin.grants, "schedule.edit")) notFound();
  const { tournaments } = await getDashboard(admin.grants);
  const mine = tournaments.filter((t) => can(admin.grants, "schedule.edit", t.id));
  // Con un solo torneo en juego, se entra directo a su programación.
  if (mine.length === 1) redirect(`/admin/arbitros/${mine[0].id}`);

  return (
    <div className="space-y-6">
      <PageTitle eyebrow="Árbitros" title="Programación por cancha">
        <p className="mt-2 max-w-2xl text-sm text-navy-400">
          Elige un torneo para ver cuántos partidos tiene cada cancha, cambiar cancha u horario e imprimir la hoja de
          cada mesa de árbitros.
        </p>
      </PageTitle>
      <ul className="grid gap-3 sm:grid-cols-2">
        {mine.map((t) => (
          <li key={t.id}>
            <Link href={`/admin/arbitros/${t.id}`} className="card block transition-colors duration-150 hover:border-sky-300">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-navy-900">{t.name}</span>
                <PublishedBadge published={t.published} />
              </span>
              <span className="mt-1 block text-sm text-navy-400">
                {[t.city, formatRange(t.start_date, t.end_date)].filter(Boolean).join(" · ") || "Sin fechas"}
              </span>
              <span className="mt-2 block text-xs text-navy-500">
                {t.categories} {t.categories === 1 ? "categoría" : "categorías"} · {t.results}/{t.matches} partidos jugados
              </span>
            </Link>
          </li>
        ))}
        {mine.length === 0 && <li className="card text-center text-navy-400 sm:col-span-2">No hay torneos en curso ni por venir.</li>}
      </ul>
    </div>
  );
}
