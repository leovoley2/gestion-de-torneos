"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSchedule } from "@/app/admin/actions";
import type { ProgramMatch } from "@/lib/tournament-matches";

export interface EditorGroup {
  id: string;
  title: string;
  subtitle: string;
  matches: (ProgramMatch & { clash: boolean })[];
}

const TZ = "America/Lima";
const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) : "Sin hora");
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

/** Partidos agrupados por cancha, con cancha y hora editables en cada fila. */
export function ProgramEditor({ groups, courts }: { groups: EditorGroup[]; courts: string[] }) {
  if (groups.length === 0) return <p className="card text-center text-navy-400">No hay partidos con estos filtros.</p>;
  return (
    <div className="space-y-5">
      <datalist id="canchas">
        {courts.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      {groups.map((g) => (
        <section key={g.id} className="card">
          <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-navy-100 pb-2">
            <h2 className="text-lg font-bold text-navy-900">{g.title}</h2>
            <p className="text-sm text-navy-500 first-letter:uppercase">
              {g.subtitle} · {g.matches.length} {g.matches.length === 1 ? "partido" : "partidos"}
            </p>
          </header>
          <ul className="divide-y divide-navy-50">
            {g.matches.map((m) => (
              <Row key={`${m.key}-${m.court}-${m.scheduledAt}`} m={m} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Row({ m }: { m: ProgramMatch & { clash: boolean } }) {
  const [court, setCourt] = useState(m.court ?? "");
  const [when, setWhen] = useState(toLocalInput(m.scheduledAt));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const dirty = court.trim() !== (m.court ?? "").trim() || when !== toLocalInput(m.scheduledAt);

  const save = () =>
    start(async () => {
      const r = await saveSchedule(m.categoryId, m.matchKey, court, when ? new Date(when).toISOString() : null);
      setMsg(r.ok ? { ok: true, text: "Guardado" } : { ok: false, text: r.error ?? "No se pudo guardar" });
      if (r.ok) router.refresh();
    });

  return (
    <li className={`grid gap-3 py-3 text-sm lg:grid-cols-[4.5rem_1fr_auto] lg:items-center ${m.clash ? "-mx-2 rounded-lg bg-red-50 px-2" : ""}`}>
      <span className={`font-bold tabular-nums ${m.scheduledAt ? "text-base" : "text-xs text-navy-400"} ${m.clash ? "text-red-700" : "text-navy-900"}`}>{time(m.scheduledAt)}</span>
      <div className="min-w-0">
        <p className="text-xs text-navy-500">
          <span className="font-semibold text-navy-700">{m.categoryName}</span> · P{m.number} · {m.label}
          {m.score && <span className="ml-2 rounded-full bg-navy-800 px-2 py-0.5 font-semibold text-white">Jugado {m.score}</span>}
          {m.clash && <span className="ml-2 font-semibold text-red-700">Choca con otro partido</span>}
        </p>
        <p className="mt-0.5 font-medium text-navy-900">
          {m.teamA} <span className="font-normal text-navy-400">vs</span> {m.teamB}
        </p>
      </div>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          className="input w-40"
          list="canchas"
          placeholder="Cancha"
          value={court}
          onChange={(e) => setCourt(e.target.value)}
          aria-label={`Cancha del partido P${m.number} de ${m.categoryName}`}
        />
        <input
          type="datetime-local"
          className="input w-auto"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          aria-label={`Fecha y hora del partido P${m.number} de ${m.categoryName}`}
        />
        <button className={dirty ? "btn-primary" : "btn"} disabled={pending || !dirty}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
        {msg && (
          <span role={msg.ok ? "status" : "alert"} className={`text-xs font-medium ${msg.ok ? "text-sky-700" : "text-red-600"}`}>
            {msg.ok ? "✓ " : ""}
            {msg.text}
          </span>
        )}
      </form>
    </li>
  );
}
