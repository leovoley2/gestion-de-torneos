// Piezas pequeñas de la página de inicio (sin estado: sirven en servidor y en cliente).
import type { LandingTournament } from "@/lib/landing";

/** "12/12" desde AAAA-MM-DD. */
export const dayMonth = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** Fecha local (sin zona) desde AAAA-MM-DD. */
export const parseDay = (d: string) => {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, day);
};

export function Ball({ academy }: { academy: boolean }) {
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="19" fill={academy ? "#efe7ff" : "#fff3d6"} />
      <path
        d="M22 3a19 19 0 0 1 15 31M7 10a19 19 0 0 1 29 2M4 28a19 19 0 0 1 18-25"
        fill="none"
        stroke={academy ? "#7a4fd0" : "#0aa2b0"}
        strokeWidth="3"
      />
      <circle cx="22" cy="22" r="19" fill="none" stroke="#0b2f37" strokeWidth="2" />
    </svg>
  );
}

export function StatusBadge({ t }: { t: Pick<LandingTournament, "phase" | "registering"> }) {
  if (t.phase === "live") return <span className="lp-badge live">En curso</span>;
  if (t.phase === "past") return <span className="lp-badge past">Finalizado</span>;
  if (t.registering) return <span className="lp-badge open">Inscripciones abiertas</span>;
  return <span className="lp-badge">Próximamente</span>;
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 2a6 6 0 0 0-6 6c0 4.4 6 10 6 10s6-5.6 6-10a6 6 0 0 0-6-6Zm0 8.2A2.2 2.2 0 1 1 10 5.8a2.2 2.2 0 0 1 0 4.4Z" />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M6 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1V3a1 1 0 0 1 1-1Zm10 7H4v7h12V9Z" />
    </svg>
  );
}

/** Escena de playa de la portada: cielo, sol, tres olas, arena, red y balón. */
export function HeroScene() {
  // Granos de arena con una semilla fija: el mismo dibujo en servidor y cliente.
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const flecks = Array.from({ length: 70 }, () => ({ x: Math.round(r() * 1440), y: Math.round(350 + r() * 110), r: +(1 + r() * 2).toFixed(1) }));
  return (
    <svg viewBox="0 0 1440 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="lp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fe3e8" />
          <stop offset="1" stopColor="#fff1d2" />
        </linearGradient>
        <linearGradient id="lp-sandG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9d3a4" />
          <stop offset="1" stopColor="#f6e7c8" />
        </linearGradient>
        <pattern id="lp-mesh" width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 0H14V14" fill="none" stroke="#0b2f37" strokeWidth="1.2" opacity=".55" />
        </pattern>
      </defs>
      <rect width="1440" height="460" fill="url(#lp-sky)" />
      <circle cx="1180" cy="120" r="74" fill="#ffb547" />
      <circle cx="1180" cy="120" r="104" fill="#ffb547" opacity=".18" />
      <path d="M0 268C240 256 480 262 720 258S1200 250 1440 262V320H0Z" fill="#0aa2b0" />
      <path d="M0 292C200 284 420 300 700 290S1180 282 1440 294V340H0Z" fill="#35c3c9" />
      <path d="M0 318C260 308 520 326 800 314S1240 312 1440 320V360H0Z" fill="#8fe0dc" />
      <path d="M0 338C300 322 640 346 960 330S1300 326 1440 336V460H0Z" fill="url(#lp-sandG)" />
      <g fill="#e9d3a4">
        {flecks.map((f, i) => (
          <circle key={i} cx={f.x} cy={f.y} r={f.r} opacity=".7" />
        ))}
      </g>
      <g transform="translate(860 0)">
        <ellipse cx="190" cy="432" rx="230" ry="10" fill="#000" opacity=".08" />
        <rect x="0" y="210" width="10" height="222" rx="3" fill="#0b2f37" />
        <rect x="380" y="210" width="10" height="222" rx="3" fill="#0b2f37" />
        <rect x="10" y="226" width="370" height="96" fill="url(#lp-mesh)" />
        <rect x="10" y="220" width="370" height="10" fill="#fff" stroke="#0b2f37" strokeWidth="1.5" />
        <rect x="10" y="318" width="370" height="6" fill="#fff" opacity=".9" />
      </g>
      <g transform="translate(1030 150)">
        <path d="M-160 90Q-60 -40 40 30" fill="none" stroke="#0b2f37" strokeWidth="2" strokeDasharray="4 8" opacity=".5" />
        <circle cx="40" cy="30" r="26" fill="#fff" />
        <path d="M40 4a26 26 0 0 1 20 43M20 13a26 26 0 0 1 39 3M15 37a26 26 0 0 1 25-33" fill="none" stroke="#0aa2b0" strokeWidth="4" />
        <circle cx="40" cy="30" r="26" fill="none" stroke="#0b2f37" strokeWidth="2" />
      </g>
    </svg>
  );
}

/** Imagen de reemplazo para una noticia sin foto (playa con red, tono según la posición). */
export function NewsPlaceholder({ i }: { i: number }) {
  const h = [186, 14, 262, 40][i % 4];
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="150" fill={`hsl(${h} 70% 62%)`} />
      <circle cx={250 - (i % 4) * 40} cy="46" r="26" fill={`hsl(${h + 30} 90% 85%)`} />
      <path d="M0 104C80 96 200 112 320 100V150H0Z" fill={`hsl(${h} 55% 42%)`} />
      <path d="M0 122C100 112 220 130 320 118V150H0Z" fill="#f6e7c8" />
      <rect x="90" y="70" width="4" height="62" fill="#0b2f37" />
      <rect x="190" y="70" width="4" height="62" fill="#0b2f37" />
      <rect x="94" y="72" width="96" height="22" fill="none" stroke="#0b2f37" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="140" cy="44" r="11" fill="#fff" stroke="#0b2f37" strokeWidth="1.5" />
    </svg>
  );
}
