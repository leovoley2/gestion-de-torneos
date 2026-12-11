"use client";

import { useState, useTransition } from "react";
import { describeMatchRules, type MatchMode } from "@/lib/engine";
import { saveFinalsMatch } from "@/app/admin/actions";

const DEFAULT: MatchMode = { setsToWin: 2, setPoints: 21, decidingSetPoints: 15 };

/** Final y 3er puesto con su propio tipo de partido (p. ej. llave a 1 set y final al mejor de 3). */
export function FinalsMatchCard({
  categoryId,
  bracketMode,
  current,
}: {
  categoryId: string;
  /** Tipo de partido del resto de la llave. */
  bracketMode: MatchMode;
  /** Tipo de partido propio de la final y el 3er puesto (null = el de la llave). */
  current: MatchMode | null;
}) {
  const [on, setOn] = useState(Boolean(current));
  const [mode, setMode] = useState<MatchMode>(current ?? { ...DEFAULT, setPoints: bracketMode.setPoints });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof MatchMode, v: number) => setMode((m) => ({ ...m, [k]: v }));
  const dirty = on !== Boolean(current) || (on && JSON.stringify(mode) !== JSON.stringify(current));

  const save = () =>
    start(async () => {
      const r = await saveFinalsMatch(categoryId, on ? mode : null);
      setMsg(r.ok ? { ok: true, text: r.message ?? "Guardado" } : { ok: false, text: r.error });
    });

  return (
    <section className="card">
      <h2 className="font-semibold text-navy-900">Final y 3er puesto</h2>
      <p className="mt-1 text-sm text-navy-500">
        El resto de la llave se juega {describeMatchRules(bracketMode).toLowerCase()}. Los partidos ya jugados no cambian.
      </p>
      <label className="mt-3 flex items-center gap-2 text-sm font-medium text-navy-800">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        Jugar la final y el 3er puesto con otro tipo de partido
      </label>
      {on && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="block text-sm">
            <span className="mb-1 block text-navy-700">Tipo</span>
            <select className="input" value={mode.setsToWin} onChange={(e) => set("setsToWin", Number(e.target.value))}>
              <option value={1}>A 1 set</option>
              <option value={2}>Mejor de 3 sets (gana quien gane 2)</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-navy-700">{mode.setsToWin === 1 ? "Puntos del set" : "Sets 1 y 2 a"}</span>
            <input type="number" min={5} max={50} className="input w-24" value={mode.setPoints}
              onChange={(e) => set("setPoints", Number(e.target.value))} />
          </label>
          {mode.setsToWin > 1 && (
            <label className="block text-sm">
              <span className="mb-1 block text-navy-700">Set decisivo a</span>
              <input type="number" min={5} max={50} className="input w-24" value={mode.decidingSetPoints}
                onChange={(e) => set("decidingSetPoints", Number(e.target.value))} />
            </label>
          )}
          <p className="w-full text-xs text-sky-700">Final y 3er puesto: {describeMatchRules(mode)}, con diferencia de 2 puntos.</p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={pending || !dirty} onClick={save}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
        {msg && (
          <span role="status" className={`whitespace-pre-line text-sm ${msg.ok ? "text-sky-700" : "text-red-700"}`}>
            {msg.text}
          </span>
        )}
      </div>
    </section>
  );
}
