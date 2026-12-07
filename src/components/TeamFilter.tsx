"use client";

import { useEffect, useState } from "react";

/**
 * Filtro "Mi dupla" del fixture público. La lista de partidos la entrega el servidor (página
 * en caché); aquí solo se ocultan los partidos que no son de la dupla elegida, y los bloques
 * horarios y días que quedan vacíos. Marcado esperado dentro de `#${targetId}`:
 * [data-day] > [data-slot] > [data-teams="idA idB"].
 */
export function TeamFilter({ teams, targetId }: { teams: { id: string; name: string }[]; targetId: string }) {
  const [team, setTeam] = useState("");
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const root = document.getElementById(targetId);
    if (!root) return;
    let shown = 0;
    root.querySelectorAll<HTMLElement>("[data-teams]").forEach((el) => {
      const show = !team || (el.dataset.teams ?? "").split(" ").includes(team);
      el.hidden = !show;
      if (show) shown++;
    });
    for (const sel of ["[data-slot]", "[data-day]"]) {
      root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
        el.hidden = !el.querySelector("[data-teams]:not([hidden])");
      });
    }
    setCount(team ? shown : null);
  }, [team, targetId]);

  if (teams.length === 0) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <label htmlFor="team-filter" className="text-sm font-semibold text-navy-700">
        Ver partidos de
      </label>
      <select
        id="team-filter"
        value={team}
        onChange={(e) => setTeam(e.target.value)}
        className="min-w-0 max-w-full flex-1 rounded-lg border border-navy-100 bg-white px-3 py-2 text-base text-navy-900 sm:flex-none sm:text-sm"
      >
        <option value="">Todas las duplas</option>
        {teams.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
      {count !== null && (
        <span className="text-sm text-navy-500" aria-live="polite">
          {count === 0
            ? "Sin partidos asignados todavía."
            : `${count} ${count === 1 ? "partido" : "partidos"} asignados`}
        </span>
      )}
    </div>
  );
}
