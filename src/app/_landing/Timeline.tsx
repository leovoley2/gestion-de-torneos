"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { LandingTournament } from "@/lib/landing";
import { Ball, dayMonth } from "./bits";

type Filter = "all" | "federacion" | "academia";

/** Próximas etapas: línea deslizable con filtro por organizador. */
export function Timeline({ items }: { items: LandingTournament[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const track = useRef<HTMLDivElement>(null);
  const list = items.filter((t) => filter === "all" || t.kind === filter);
  const step = (d: number) => {
    const el = track.current;
    const w = (el?.querySelector(".lp-stop") as HTMLElement | null)?.offsetWidth ?? 200;
    el?.scrollBy({ left: d * w * 2, behavior: "smooth" });
  };
  const chip = (f: Filter, label: string) => (
    <button
      type="button"
      className="lp-chip"
      aria-pressed={filter === f}
      onClick={() => {
        setFilter(f);
        track.current?.scrollTo({ left: 0 });
      }}
    >
      {label}
    </button>
  );

  return (
    <>
      <div className="lp-head">
        <h2>Próximas etapas</h2>
        <div className="lp-chips" role="group" aria-label="Filtrar por organizador">
          {chip("all", "Todas")}
          {chip("federacion", "Federación")}
          {chip("academia", "Academias")}
        </div>
      </div>
      <div className="lp-tl">
        <button type="button" className="lp-arr" aria-label="Anteriores" onClick={() => step(-1)}>
          ‹
        </button>
        <div
          className="lp-track"
          ref={track}
          tabIndex={0}
          aria-label="Próximas etapas"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              step(1);
            }
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              step(-1);
            }
          }}
        >
          {list.map((t) => (
            <article key={t.id} className={`lp-stop ${t.kind === "academia" ? "acad" : ""}`}>
              <div className="lp-when">
                {t.start ? (t.end && t.end !== t.start ? `${dayMonth(t.start)} a ${dayMonth(t.end)}` : dayMonth(t.start)) : "Por definir"}
              </div>
              <div className={`lp-dot ${t.imageUrl ? "img" : ""}`}>
                {t.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.imageUrl} alt="" loading="lazy" />
                ) : (
                  <Ball academy={t.kind === "academia"} />
                )}
              </div>
              <h3>
                <Link href={`/torneos/${t.id}`}>{t.name}</Link>
              </h3>
              {t.city && <div className="lp-city">{t.city}</div>}
              {t.categories.length > 0 && (
                <span className={`lp-tag ${t.kind === "academia" ? "a" : ""}`}>
                  {t.categories.slice(0, 2).join(" · ")}
                  {t.categories.length > 2 ? ` +${t.categories.length - 2}` : ""}
                </span>
              )}
              <span className="lp-org">{t.organizer}</span>
            </article>
          ))}
          {list.length === 0 && <p className="lp-note">No hay etapas próximas con este filtro.</p>}
        </div>
        <button type="button" className="lp-arr" aria-label="Siguientes" onClick={() => step(1)}>
          ›
        </button>
      </div>
    </>
  );
}
