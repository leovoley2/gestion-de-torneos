"use client";

import Link from "next/link";
import { useState } from "react";
import type { LandingTournament } from "@/lib/landing";
import { dayMonth, parseDay } from "./bits";

const DAYS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

/** Calendario mensual de torneos publicados. En el celular suma una lista del mes. */
export function MonthCalendar({ items, today }: { items: LandingTournament[]; today: string }) {
  const t0 = parseDay(today);
  const [ym, setYm] = useState({ y: t0.getFullYear(), m: t0.getMonth() });
  const dated = items.filter((t): t is LandingTournament & { start: string; end: string } => Boolean(t.start && t.end));
  const first = new Date(ym.y, ym.m, 1);
  const next = new Date(ym.y, ym.m + 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const cells: Date[] = [];
  for (let k = 0; k < 42; k++) {
    const d = new Date(ym.y, ym.m, 1 - offset + k);
    if (k >= 35 && d.getMonth() !== ym.m) break;
    cells.push(d);
  }
  const month = dated
    .filter((t) => parseDay(t.end) >= first && parseDay(t.start) < next)
    .sort((a, b) => a.start.localeCompare(b.start));
  const move = (d: number) => setYm(({ y, m }) => ({ y: m + d < 0 ? y - 1 : m + d > 11 ? y + 1 : y, m: (m + d + 12) % 12 }));

  return (
    <>
      <div className="lp-calHead">
        <h2>Calendario</h2>
        <button type="button" className="lp-arr" aria-label="Mes anterior" onClick={() => move(-1)}>
          ‹
        </button>
        <span className="lp-mon" aria-live="polite">
          {first.toLocaleDateString("es-PE", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase())}
        </span>
        <button type="button" className="lp-arr" aria-label="Mes siguiente" onClick={() => move(1)}>
          ›
        </button>
      </div>
      <div className="lp-grid">
        {DAYS.map((d) => (
          <div key={d} className="dw">
            {d}
          </div>
        ))}
        {cells.map((d) => {
          const evs = dated.filter((t) => d >= parseDay(t.start) && d <= parseDay(t.end));
          const cls = [d.getMonth() !== ym.m ? "out" : "", +d === +t0 ? "today" : ""].join(" ");
          return (
            <div key={+d} className={cls}>
              <div className="d">{d.getDate()}</div>
              {evs.slice(0, 2).map((t) => (
                <Link key={t.id} href={`/torneos/${t.id}`} className={`lp-ev ${t.kind === "academia" ? "a" : ""}`} title={t.name}>
                  {t.name}
                </Link>
              ))}
              {evs.length > 2 && <small>+{evs.length - 2}</small>}
            </div>
          );
        })}
      </div>
      <ul className="lp-mlist">
        {month.map((t) => (
          <li key={t.id}>
            <time>{dayMonth(t.start)}</time>
            <span>
              <Link href={`/torneos/${t.id}`}>
                <b>{t.name}</b>
              </Link>
              {t.city ? ` · ${t.city}` : ""}
              <br />
              <small>{t.organizer}</small>
            </span>
          </li>
        ))}
        {month.length === 0 && <li>Sin torneos este mes.</li>}
      </ul>
      <div className="lp-legend">
        <span>
          <i style={{ background: "var(--sea)" }} />
          Federación
        </span>
        <span>
          <i style={{ background: "var(--acad)" }} />
          Academia o club
        </span>
        <span>
          <i style={{ background: "var(--coral)", borderRadius: "50%" }} />
          Hoy
        </span>
      </div>
    </>
  );
}
