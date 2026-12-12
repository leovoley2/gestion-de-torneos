"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { applyAutoSchedule, previewAutoSchedule, type AutoScheduleInput, type PlannedRow } from "@/app/admin/schedule-actions";

const TZ = "America/Lima";
const hour = (iso: string) => new Date(iso).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TZ });
const day = (iso: string) => new Date(iso).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });

/** Hora de inicio + duración de cada partido + canchas → horarios calculados solos (con vista previa). */
export function AutoSchedule({
  tournamentId,
  categories,
  defaultCourts,
  defaultStart,
}: {
  tournamentId: string;
  categories: { id: string; name: string; pending: number }[];
  defaultCourts: string;
  defaultStart: string;
}) {
  const [picked, setPicked] = useState<string[]>(categories.filter((c) => c.pending > 0).map((c) => c.id));
  const [start, setStart] = useState(defaultStart);
  const [duration, setDuration] = useState(30);
  const [courts, setCourts] = useState(defaultCourts);
  const [rest, setRest] = useState(true);
  const [plan, setPlan] = useState<{ rows: PlannedRow[]; unplaced: number } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();
  const router = useRouter();
  const input: AutoScheduleInput = { categoryIds: picked, start, durationMin: duration, courts, rest };
  const changed = () => {
    setPlan(null);
    setMsg(null);
  };

  const preview = () =>
    run(async () => {
      const r = await previewAutoSchedule(tournamentId, input);
      if (r.ok) setPlan({ rows: r.rows, unplaced: r.unplaced });
      else setMsg({ ok: false, text: r.error });
    });

  const apply = () => {
    if (!confirm("Se reemplazan cancha y hora de los partidos por jugar de las categorías elegidas. ¿Continuar?")) return;
    run(async () => {
      const r = await applyAutoSchedule(tournamentId, input);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      setPlan(null);
      setMsg({ ok: true, text: `Listo: ${r.rows.length} partidos programados.` });
      router.refresh();
    });
  };

  const last = plan?.rows.at(-1);
  const end = last ? new Date(new Date(last.at).getTime() + duration * 60_000).toISOString() : null;

  return (
    <details className="card group p-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 font-semibold text-navy-900">
        <span>
          Programar horarios automáticamente
          <span className="ml-2 text-sm font-normal text-navy-400">hora de inicio, duración y canchas</span>
        </span>
        <span className="text-navy-400 transition-transform group-open:rotate-180" aria-hidden="true">⌄</span>
      </summary>
      <div className="space-y-4 border-t border-navy-50 p-5 pt-4 text-sm">
        <fieldset>
          <legend className="mb-1.5 text-navy-700">Categorías</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
            {categories.map((c) => (
              <label key={c.id} className={`flex items-center gap-1.5 ${c.pending ? "text-navy-800" : "text-navy-300"}`}>
                <input
                  type="checkbox"
                  className="accent-navy-800"
                  disabled={!c.pending}
                  checked={picked.includes(c.id)}
                  onChange={(e) => {
                    changed();
                    setPicked((p) => (e.target.checked ? [...p, c.id] : p.filter((x) => x !== c.id)));
                  }}
                />
                {c.name} <span className="text-xs text-navy-400">({c.pending} por jugar)</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-navy-700">Inicio</span>
            <input type="datetime-local" className="input" value={start} onChange={(e) => (changed(), setStart(e.target.value))} />
          </label>
          <label className="block">
            <span className="mb-1 block text-navy-700">Duración de cada partido (min)</span>
            <input type="number" min={10} max={240} step={5} className="input w-28" value={duration}
              onChange={(e) => (changed(), setDuration(Number(e.target.value)))} />
          </label>
          <label className="block grow">
            <span className="mb-1 block text-navy-700">Canchas (separadas por coma)</span>
            <input className="input" placeholder="1, 2, 3" value={courts} onChange={(e) => (changed(), setCourts(e.target.value))} />
          </label>
        </div>
        <label className="flex items-center gap-1.5 text-navy-800">
          <input type="checkbox" className="accent-navy-800" checked={rest} onChange={(e) => (changed(), setRest(e.target.checked))} />
          Dar descanso: ninguna dupla juega dos turnos seguidos
        </label>
        <p className="text-xs text-navy-400">
          Se respeta el orden del torneo (grupos antes que la llave, semis antes que la final) y ninguna dupla juega en dos
          canchas a la vez. Sin descanso se llenan más canchas y el día termina antes. Los partidos ya jugados no se tocan;
          los de otras categorías que ya tienen cancha y hora se respetan.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn" disabled={pending || !picked.length} onClick={preview}>
            {pending && !plan ? "Calculando…" : "Ver vista previa"}
          </button>
          {plan && (
            <button className="btn btn-primary" disabled={pending} onClick={apply}>
              {pending ? "Guardando…" : `Aplicar ${plan.rows.length} horarios`}
            </button>
          )}
          {msg && <span role="status" className={msg.ok ? "text-sky-700" : "text-red-700"}>{msg.text}</span>}
        </div>

        {plan && (
          <div className="rounded-xl border border-navy-100">
            <p className="border-b border-navy-50 px-4 py-2 text-navy-600">
              {plan.rows.length} partidos{end && <> · termina cerca de las <b className="text-navy-900">{hour(end)}</b> ({day(end)})</>}
              {plan.unplaced > 0 && <span className="ml-2 text-red-700">· {plan.unplaced} no se pudieron ubicar</span>}
            </p>
            <ul className="max-h-96 divide-y divide-navy-50 overflow-auto">
              {plan.rows.map((r, i) => (
                <li key={i} className="grid grid-cols-[3rem_7rem_1fr] gap-2 px-4 py-1.5">
                  <span className="font-bold tabular-nums text-navy-900">{hour(r.at)}</span>
                  <span className="text-navy-600">{r.court}</span>
                  <span className="min-w-0 truncate">
                    <span className="text-xs text-navy-400">{r.categoryName} · P{r.number} · {r.label} · </span>
                    {r.teamA} <span className="text-navy-400">vs</span> {r.teamB}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
