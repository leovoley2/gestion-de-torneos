"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatHeight } from "@/lib/athlete-card";
import type { GalleryAthlete } from "@/lib/athlete-gallery";

type Filter = "all" | "F" | "M";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "F", label: "Femenino" },
  { key: "M", label: "Masculino" },
];
const PAGE = 24;

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function AthleteGallery({ athletes }: { athletes: GalleryAthlete[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);

  const list = useMemo(() => {
    const term = normalize(q.trim());
    return athletes.filter(
      (a) =>
        (filter === "all" || a.gender === filter) &&
        (!term || normalize([a.name, a.card.sportName, a.club, a.city].filter(Boolean).join(" ")).includes(term)),
    );
  }, [athletes, filter, q]);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Rama" className="inline-flex self-start rounded-xl border border-navy-100 bg-white p-1 shadow-[0_8px_24px_-12px_rgb(11_47_55/0.25)]">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setShown(PAGE);
              }}
              className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
                filter === f.key ? "bg-navy-800 text-white" : "text-navy-500 hover:bg-sky-50 hover:text-navy-800"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setShown(PAGE);
          }}
          placeholder="Buscar por nombre, club o ciudad"
          aria-label="Buscar atleta"
          className="input text-base sm:max-w-xs sm:text-sm"
        />
      </div>

      {list.length === 0 ? (
        <p className="card mt-6 text-center text-navy-400">{athletes.length ? "Nadie coincide con la búsqueda." : "Todavía no hay atletas con torneos publicados."}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {list.slice(0, shown).map((a) => (
            <li key={a.id}>
              <AthleteCard a={a} />
            </li>
          ))}
        </ul>
      )}
      {shown < list.length && (
        <div className="mt-8 text-center">
          <button className="btn" onClick={() => setShown((n) => n + PAGE)}>
            Ver más ({list.length - shown})
          </button>
        </div>
      )}
    </>
  );
}

// Fondo propio de las tarjetas: mar profundo con franjas diagonales y un brillo de sol.
const CARD_BG: React.CSSProperties = {
  backgroundImage: [
    "radial-gradient(120% 70% at 85% 10%, rgb(255 181 71 / 0.30), transparent 60%)",
    "repeating-linear-gradient(125deg, transparent 0 46px, rgb(53 195 201 / 0.12) 46px 50px)",
    "linear-gradient(180deg, #067f8c, #05434b)",
  ].join(","),
};

function AthleteCard({ a }: { a: GalleryAthlete }) {
  const [flipped, setFlipped] = useState(false);
  const display = a.card.sportName ?? a.name.split(" ")[0];
  const initials = a.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const facts: [string, string][] = [
    ["Nombre", a.name],
    ...(a.card.sportName ? [["Nombre deportivo", a.card.sportName] as [string, string]] : []),
    ...(a.card.heightCm ? [["Altura", formatHeight(a.card.heightCm)] as [string, string]] : []),
    ...(a.card.weightKg ? [["Peso", `${a.card.weightKg} kg`] as [string, string]] : []),
    ...(a.card.age !== null ? [["Edad", `${a.card.age} años`] as [string, string]] : []),
    ...(a.club ? [["Club", a.club] as [string, string]] : []),
    ...(a.city ? [["Ciudad", a.city] as [string, string]] : []),
  ];

  return (
    <div className="group [perspective:1200px]">
      <div
        className={`relative transition-transform duration-500 ease-out [transform-style:preserve-3d] motion-reduce:transition-none ${flipped ? "[transform:rotateY(180deg)]" : ""}`}
      >
        {/* Frente */}
        <article
          aria-hidden={flipped}
          inert={flipped}
          className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(11_47_55/0.06),0_16px_36px_-18px_rgb(11_47_55/0.45)] [backface-visibility:hidden]"
        >
          <div className="relative aspect-[4/5]" style={CARD_BG}>
            {a.card.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.card.photoUrl} alt={`Foto de ${a.name}`} loading="lazy" className="absolute inset-0 size-full object-cover object-top" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-5xl font-bold tracking-tight text-white/25 sm:text-6xl">{initials}</span>
            )}
            <FlipButton onClick={() => setFlipped(true)} label={`Ver ficha de ${a.name}`}>
              <InfoIcon />
            </FlipButton>
          </div>
          <Link href={`/atletas/${a.id}`} className="block bg-navy-900 px-3 py-2.5 transition-colors duration-150 hover:bg-navy-800 sm:px-4 sm:py-3">
            <p className="truncate text-base font-bold tracking-wide text-white uppercase sm:text-lg">{display}</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] font-medium text-sky-200 sm:text-xs">
              {a.rank ? (
                <>
                  <StarIcon /> {a.rank.position}º · {a.rank.ranking}
                </>
              ) : (
                (a.club ?? a.city ?? "Ver perfil")
              )}
            </p>
          </Link>
        </article>

        {/* Reverso */}
        <article
          aria-hidden={!flipped}
          inert={!flipped}
          className="absolute inset-0 flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(11_47_55/0.06),0_16px_36px_-18px_rgb(11_47_55/0.45)] ring-1 ring-navy-100 [backface-visibility:hidden] [transform:rotateY(180deg)]"
        >
          <header className="relative flex items-center gap-2.5 bg-navy-900 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
            <span className="size-10 shrink-0 overflow-hidden rounded-full sm:size-12 bg-navy-700 ring-2 ring-sky-300/60">
              {a.card.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.card.photoUrl} alt="" loading="lazy" className="size-full object-cover object-top" />
              ) : (
                <span className="grid size-full place-items-center text-sm font-bold text-white/80">{initials}</span>
              )}
            </span>
            <span className="min-w-0 pr-9 sm:pr-10">
              <span className="block truncate font-bold tracking-wide text-white uppercase">{display}</span>
              {a.rank && (
                <span className="flex items-center gap-1.5 truncate text-xs text-sky-200">
                  <StarIcon /> {a.rank.position}º · {a.rank.ranking}
                </span>
              )}
            </span>
            <FlipButton onClick={() => setFlipped(false)} label="Volver a la foto">
              <BackIcon />
            </FlipButton>
          </header>
          <dl className="flex-1 space-y-2 overflow-y-auto px-3 py-3 text-sm sm:space-y-2.5 sm:px-5 sm:py-4">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] font-semibold tracking-wide text-navy-400 uppercase">{k}</dt>
                <dd className="font-medium text-navy-900">{v}</dd>
              </div>
            ))}
          </dl>
          <Link href={`/atletas/${a.id}`} className="border-t border-navy-50 px-3 py-2.5 text-xs font-semibold text-sky-700 hover:bg-sky-50 sm:px-5 sm:py-3 sm:text-sm">
            Ver perfil completo →
          </Link>
        </article>
      </div>
    </div>
  );
}

function FlipButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="absolute top-2 right-2 grid size-9 place-items-center sm:top-3 sm:right-3 sm:size-10 rounded-full bg-sky-400 text-navy-950 shadow-lg ring-2 ring-white transition-transform duration-150 hover:scale-105 active:scale-95 motion-reduce:transition-none"
    >
      {children}
    </button>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M3 4.5h10M3 8h10M3 11.5h10" />
    </svg>
  );
}
function BackIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 8H3m4-4L3 8l4 4" />
    </svg>
  );
}
function StarIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 text-sky-300" fill="currentColor" aria-hidden="true">
      <path d="m8 1.5 1.9 4 4.4.5-3.3 3 .9 4.3L8 11.1l-3.9 2.2.9-4.3-3.3-3 4.4-.5L8 1.5Z" />
    </svg>
  );
}
