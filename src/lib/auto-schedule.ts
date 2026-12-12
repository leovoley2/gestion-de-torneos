// Programación automática: con una hora de inicio, la duración de cada partido y las canchas,
// reparte los partidos en turnos. Función pura (sin base de datos) para poder probarla.

export interface AutoMatch {
  id: string;
  /** Orden preferido (menor primero): p. ej. [fase, ronda, categoría, número]. */
  priority: number[];
  /** Duplas conocidas (o "ganador de X" mientras no se sepa). */
  teams: string[];
  /** Partidos que deben jugarse antes (los que no están en la lista se dan por jugados). */
  deps: string[];
}

export interface FixedSlot {
  court: string;
  at: number; // ms
}

export interface AutoOptions {
  start: number; // ms
  durationMin: number;
  courts: string[];
  /** Una dupla descansa al menos un turno entre partidos (por defecto sí). */
  rest?: boolean;
  /** Canchas ya ocupadas por partidos que no se reprograman. */
  fixed?: FixedSlot[];
}

export interface PlannedSlot {
  id: string;
  court: string;
  at: number; // ms
}

const MAX_TURNS = 2000;

const byPriority = (a: AutoMatch, b: AutoMatch) => {
  for (let i = 0; i < Math.max(a.priority.length, b.priority.length); i++) {
    const d = (a.priority[i] ?? 0) - (b.priority[i] ?? 0);
    if (d) return d;
  }
  return a.id.localeCompare(b.id);
};

/**
 * Reparte los partidos turno por turno (inicio + n × duración). En cada turno llena las canchas libres con
 * los partidos que ya se pueden jugar, en orden de prioridad:
 *  - un partido va después de todos los que lo definen (grupos → llave, semis → final);
 *  - una dupla nunca juega dos partidos en el mismo turno;
 *  - con `rest`, nadie juega dos turnos seguidos (tampoco el ganador de un partido el siguiente turno);
 *    sin `rest`, se prefiere igual pero se llenan las canchas libres.
 */
export function autoSchedule(matches: AutoMatch[], opts: AutoOptions): { slots: PlannedSlot[]; unplaced: string[] } {
  const ms = opts.durationMin * 60_000;
  const ids = new Set(matches.map((m) => m.id));
  const pending = [...matches]
    .map((m) => ({ ...m, deps: m.deps.filter((d) => ids.has(d) && d !== m.id) }))
    .sort(byPriority);
  const turnOf = new Map<string, number>(); // partido → turno
  const lastTurn = new Map<string, number>(); // dupla → último turno
  const slots: PlannedSlot[] = [];

  for (let turn = 0; pending.length && turn < MAX_TURNS; turn++) {
    const at = opts.start + turn * ms;
    const free = opts.courts.filter(
      (c) => !(opts.fixed ?? []).some((f) => f.court === c && Math.abs(f.at - at) < ms),
    );
    if (!free.length) continue;
    const busy = new Set<string>();
    const ready = pending.filter((m) => m.deps.every((d) => (turnOf.get(d) ?? Infinity) < turn));
    const rested = (m: AutoMatch) =>
      m.teams.every((t) => (lastTurn.get(t) ?? -2) < turn - 1) &&
      m.deps.every((d) => turnOf.get(d)! < turn - 1);

    for (const strict of opts.rest === false ? [true, false] : [true]) {
      for (const m of ready) {
        if (!free.length) break;
        if (turnOf.has(m.id) || m.teams.some((t) => busy.has(t))) continue;
        if (strict && !rested(m)) continue;
        const court = free.shift()!;
        turnOf.set(m.id, turn);
        m.teams.forEach((t) => {
          busy.add(t);
          lastTurn.set(t, turn);
        });
        slots.push({ id: m.id, court, at });
      }
    }
    for (let i = pending.length - 1; i >= 0; i--) if (turnOf.has(pending[i].id)) pending.splice(i, 1);
  }
  return { slots, unplaced: pending.map((m) => m.id) };
}
