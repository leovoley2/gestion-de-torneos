"use client";

import Link from "next/link";
import { useState } from "react";
import { GENDER_LABEL_PUBLIC } from "./labels";
import type { LandingRanking, LandingRankingRow } from "@/lib/landing";

const initials = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function Avatar({ row, className }: { row: LandingRankingRow; className: string }) {
  if (row.photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={row.photoUrl} alt="" className={className} loading="lazy" />;
  }
  return <span className={`lp-av ${className}`}>{initials(row.name)}</span>;
}

/** Ranking de la temporada: elegir ranking (rama), líder destacado y los siguientes cinco. */
export function RankingBox({ rankings }: { rankings: LandingRanking[] }) {
  const [id, setId] = useState(rankings[0]?.id ?? "");
  const r = rankings.find((x) => x.id === id) ?? rankings[0];
  if (!r) {
    return (
      <>
        <h2>Ranking</h2>
        <p className="lp-note">El ranking se publicará pronto.</p>
      </>
    );
  }
  const [top, ...rest] = r.rows;
  return (
    <>
      <h2>Ranking {r.season}</h2>
      {rankings.length > 1 && (
        <select aria-label="Ranking" value={r.id} onChange={(e) => setId(e.target.value)}>
          {rankings.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {GENDER_LABEL_PUBLIC[x.gender]}
            </option>
          ))}
        </select>
      )}
      {top ? (
        <Link href={`/atletas/${top.athleteId}`} className="lp-lead">
          <span className="pos">{top.rank}°</span>
          {top.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={top.photoUrl} alt="" className="pic" />
          ) : (
            <span className="lp-av ini">{initials(top.name)}</span>
          )}
          <b>{top.points}</b>
          <span className="nm">{top.name}</span>
          {top.place && <small>{top.place}</small>}
        </Link>
      ) : (
        <p className="lp-note">Todavía no hay puntos en este ranking.</p>
      )}
      <ol className="lp-rk">
        {rest.map((row) => (
          <li key={row.athleteId}>
            <Link href={`/atletas/${row.athleteId}`}>
              <span className="lp-n">{row.rank}</span>
              <Avatar row={row} className="lp-av" />
              <span className="lp-nm">
                {row.name}
                {row.place && <small>{row.place}</small>}
              </span>
              <span className="lp-pts">{row.points}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p style={{ margin: "12px 0 0" }}>
        <Link href={`/ranking/${r.id}`} className="lp-more">
          Ver ranking completo →
        </Link>
      </p>
    </>
  );
}
