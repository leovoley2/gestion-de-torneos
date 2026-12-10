// Hoja de partidos por cancha (para árbitros y mesa): agrupación pura, sin base de datos.

export interface SheetMatch {
  key: string;
  categoryName: string;
  number: number;
  label: string;
  teamA: string;
  teamB: string;
  court: string | null;
  scheduledAt: string | null; // ISO
  score: string | null; // marcador si ya se jugó
}

export interface CourtGroup {
  court: string; // "Sin cancha asignada" si no tiene
  matches: SheetMatch[];
}

export interface DayGroup {
  day: string; // AAAA-MM-DD (Lima) o "" = sin horario
  courts: CourtGroup[];
}

const TZ = "America/Lima";
export const NO_COURT = "Sin cancha asignada";
/** Nombre de la cancha para agrupar y mostrar: "2" y "Cancha 2" son la misma cancha. */
export const courtName = (court: string | null | undefined) => {
  const c = court?.trim().replace(/\s+/g, " ");
  if (!c) return NO_COURT;
  if (/^\d+$/.test(c)) return `Cancha ${Number(c)}`;
  const m = /^cancha\s*(\d+)$/i.exec(c);
  return m ? `Cancha ${Number(m[1])}` : c;
};

export const dayOf = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ }) : "");

/** Ordena canchas como personas: "Cancha 2" antes que "Cancha 10"; las sin cancha al final. */
export const courtOrder = (a: string, b: string) =>
  a === NO_COURT ? 1 : b === NO_COURT ? -1 : a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });

/** Cuántos partidos tiene cada cancha (en orden de cancha). */
export function countByCourt(matches: SheetMatch[]): { court: string; total: number; pending: number }[] {
  const map = new Map<string, { total: number; pending: number }>();
  for (const m of matches) {
    const c = courtName(m.court);
    const v = map.get(c) ?? { total: 0, pending: 0 };
    v.total++;
    if (!m.score) v.pending++;
    map.set(c, v);
  }
  return [...map.entries()].sort(([a], [b]) => courtOrder(a, b)).map(([court, v]) => ({ court, ...v }));
}

/** Agrupa por día y por cancha; dentro de cada cancha, por hora (los sin hora al final, por número). */
export function groupByDayAndCourt(matches: SheetMatch[]): DayGroup[] {
  const days = new Map<string, Map<string, SheetMatch[]>>();
  for (const m of matches) {
    const day = dayOf(m.scheduledAt);
    const court = courtName(m.court);
    if (!days.has(day)) days.set(day, new Map());
    const courts = days.get(day)!;
    if (!courts.has(court)) courts.set(court, []);
    courts.get(court)!.push(m);
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
    .map(([day, courts]) => ({
      day,
      courts: [...courts.entries()]
        .sort(([a], [b]) => courtOrder(a, b))
        .map(([court, list]) => ({
          court,
          matches: list.sort((x, y) => {
            if (x.scheduledAt && y.scheduledAt && x.scheduledAt !== y.scheduledAt) return x.scheduledAt < y.scheduledAt ? -1 : 1;
            if (Boolean(x.scheduledAt) !== Boolean(y.scheduledAt)) return x.scheduledAt ? -1 : 1;
            return x.categoryName.localeCompare(y.categoryName) || x.number - y.number;
          }),
        })),
    }));
}

/** Partidos que chocan: misma cancha a la misma hora. Devuelve sus claves. */
export function findClashes(matches: SheetMatch[]): Set<string> {
  const seen = new Map<string, string[]>();
  for (const m of matches) {
    if (!m.scheduledAt || !m.court?.trim()) continue;
    const k = `${courtName(m.court)}|${new Date(m.scheduledAt).getTime()}`;
    seen.set(k, [...(seen.get(k) ?? []), m.key]);
  }
  return new Set([...seen.values()].filter((keys) => keys.length > 1).flat());
}
