import { FIVB_RULES } from "./rules";
import { bracketSeedOrder, groupName, nextPowerOfTwo } from "./seeding";
import type { FormatDefinition, Rules, SeedingMethod, Source, StageDef } from "./types";

// Las plantillas solo producen una FormatDefinition: un punto de partida que el organizador
// puede editar (fases, cruces, reglas, partidos) antes y después de generar.

const seeds = (n: number): Source[] => Array.from({ length: n }, (_, i) => ({ type: "seed", seed: i + 1 }));

/** Penalización de una 1ª ronda: cruces del mismo grupo (muy malo) y entre mismos puestos (leve). */
function firstRoundPenalty(entrants: Source[]): number {
  const size = nextPowerOfTwo(Math.max(entrants.length, 2));
  const slots = bracketSeedOrder(size).map((seed) => entrants[seed - 1] ?? null);
  let penalty = 0;
  for (let i = 0; i < slots.length; i += 2) {
    const [a, b] = [slots[i], slots[i + 1]];
    if (a?.type !== "group_position" || b?.type !== "group_position") continue;
    if (a.groupKey === b.groupKey) penalty += 100;
    else if (a.position === b.position) penalty += 1;
  }
  return penalty;
}

const rotations = <T,>(row: T[]): T[][] => {
  const out: T[][] = [];
  for (const base of [row, [...row].reverse()]) {
    for (let k = 0; k < base.length; k++) out.push([...base.slice(k), ...base.slice(0, k)]);
  }
  return out;
};

/**
 * Clasificados de una fase de grupos, ordenados para la llave: primero todos los 1º, luego los 2º…
 * El orden de cada fila (2º, 3º…) se elige entre rotaciones e inversiones para que nadie cruce
 * con alguien de su mismo grupo en la 1ª ronda. Si el orden directo ya sirve, se mantiene.
 */
export function qualifiers(stageKey: string, groupCount: number, perGroup: number, bestNext = 0): Source[] {
  const rows: Source[][] = [];
  for (let p = 1; p <= perGroup; p++) {
    rows.push(
      Array.from({ length: groupCount }, (_, g) => ({
        type: "group_position" as const,
        groupKey: `${stageKey}-${groupName(g)}`,
        position: p,
      })),
    );
  }
  const extras: Source[] = Array.from({ length: bestNext }, (_, r) => ({
    type: "ranking_position" as const,
    stageKey,
    position: perGroup + 1,
    rank: r + 1,
  }));

  // Combinaciones de órdenes por fila (la 1ª fila queda fija). Se limita para no explotar.
  let best = [...rows.flat(), ...extras];
  let bestPenalty = firstRoundPenalty(best);
  const options = rows.slice(1).map(rotations);
  const total = options.reduce((n, o) => n * o.length, 1);
  if (bestPenalty > 0 && total <= 20000) {
    const pick = (i: number, chosen: Source[][]) => {
      if (bestPenalty === 0) return;
      if (i === options.length) {
        const candidate = [...rows[0], ...chosen.flat(), ...extras];
        const penalty = firstRoundPenalty(candidate);
        if (penalty < bestPenalty) {
          best = candidate;
          bestPenalty = penalty;
        }
        return;
      }
      for (const o of options[i]) pick(i + 1, [...chosen, o]);
    };
    pick(0, []);
  }
  return best;
}

export interface TemplateOptions {
  teams: number;
  groups?: number;
  qualifyPerGroup?: number;
  bestNext?: number; // mejores N del siguiente puesto (ej. mejores terceros)
  thirdPlace?: boolean;
  grandFinalReset?: boolean;
  doubleRound?: boolean;
  seeding?: SeedingMethod;
  rules?: Rules;
}

export interface TemplateGuide {
  /** Cómo se juega, en palabras simples. */
  what: string;
  /** Cuándo conviene. */
  when: string;
  /** Duplas con las que mejor funciona [mín, máx]. */
  range: [number, number];
}

export interface TemplateInfo {
  id: string;
  name: string;
  description: string;
  guide: TemplateGuide;
  uses: (keyof TemplateOptions)[];
  build: (o: TemplateOptions) => FormatDefinition;
}

function groupStage(o: TemplateOptions, type: "round_robin" | "pool_fivb"): StageDef {
  return {
    key: "S1",
    name: type === "pool_fivb" ? "Pools (FIVB)" : "Fase de grupos",
    type,
    groupCount: o.groups ?? 4,
    entrants: seeds(o.teams),
    seeding: o.seeding ?? "serpentine",
    doubleRound: o.doubleRound,
  };
}

const groupsThen =
  (type: "round_robin" | "pool_fivb", knockout: "single" | "double") =>
  (o: TemplateOptions): FormatDefinition => {
    const g = o.groups ?? 4;
    const entrants = qualifiers("S1", g, o.qualifyPerGroup ?? 2, o.bestNext ?? 0);
    const second: StageDef =
      knockout === "single"
        ? { key: "S2", name: "Llave final", type: "single_elimination", entrants, thirdPlace: o.thirdPlace ?? true }
        : { key: "S2", name: "Doble eliminación", type: "double_elimination", entrants, grandFinalReset: o.grandFinalReset ?? false };
    return {
      name: `${type === "pool_fivb" ? "Pools FIVB" : "Grupos"} + ${knockout === "single" ? "llave" : "doble eliminación"}`,
      rules: o.rules ?? FIVB_RULES,
      stages: [groupStage(o, type), second],
    };
  };

export const TEMPLATES: TemplateInfo[] = [
  {
    id: "groups_knockout",
    name: "Grupos + llave",
    description: "Todos contra todos en grupos; los mejores pasan a eliminación directa.",
    guide: {
      what: "Se arman grupos y dentro de cada grupo todos juegan contra todos. Los mejores de cada grupo (por ejemplo, 1º y 2º) pasan a una llave de eliminación directa hasta la final.",
      when: "Es el formato más usado en paradas y circuitos: todos juegan varios partidos y el final es emocionante. Ideal entre 8 y 32 duplas.",
      range: [8, 32],
    },
    uses: ["teams", "groups", "qualifyPerGroup", "bestNext", "thirdPlace", "seeding", "doubleRound"],
    build: groupsThen("round_robin", "single"),
  },
  {
    id: "pool_fivb_knockout",
    name: "Pools FIVB + llave",
    description: "Pools de 4: 1v4, 2v3, partido de ganadores y de perdedores. Luego eliminación directa.",
    guide: {
      what: "Grupos (pools) de 4 duplas con el sistema FIVB: 1º vs 4º y 2º vs 3º; luego juegan los dos ganadores (define 1º y 2º del pool) y los dos perdedores (define 3º y 4º). Los clasificados pasan a la llave.",
      when: "El sistema de los torneos internacionales. Cada dupla juega 2 o 3 partidos en su pool, menos que en «todos contra todos», así que ahorra tiempo. Funciona mejor con múltiplos de 4 (12, 16, 24, 32).",
      range: [12, 32],
    },
    uses: ["teams", "groups", "qualifyPerGroup", "thirdPlace", "seeding"],
    build: groupsThen("pool_fivb", "single"),
  },
  {
    id: "groups_double",
    name: "Grupos + doble eliminación",
    description: "Fase de grupos y los clasificados juegan doble eliminación.",
    guide: {
      what: "Fase de grupos todos contra todos y, con los clasificados, una doble eliminación: quien pierde un partido baja a la llave de perdedores y sigue con vida; queda fuera al perder dos veces.",
      when: "Cuando quieres más partidos y que una mala tarde no elimine a una buena dupla. Exige más tiempo y canchas. Ideal entre 8 y 16 duplas.",
      range: [8, 16],
    },
    uses: ["teams", "groups", "qualifyPerGroup", "bestNext", "grandFinalReset", "seeding"],
    build: groupsThen("round_robin", "double"),
  },
  {
    id: "double_elimination",
    name: "Doble eliminación",
    description: "Llave de ganadores y de perdedores: se queda fuera quien pierde dos veces.",
    guide: {
      what: "Una sola llave con dos caminos: ganadores y perdedores. Al perder por primera vez pasas a perdedores; al perder dos veces quedas fuera. El campeón de perdedores juega la final.",
      when: "Torneos cortos sin fase de grupos donde igual quieres que cada dupla tenga una segunda oportunidad. Ideal entre 4 y 16 duplas.",
      range: [4, 16],
    },
    uses: ["teams", "grandFinalReset"],
    build: (o) => ({
      name: "Doble eliminación",
      rules: o.rules ?? FIVB_RULES,
      stages: [
        { key: "S1", name: "Doble eliminación", type: "double_elimination", entrants: seeds(o.teams), grandFinalReset: o.grandFinalReset ?? false },
      ],
    }),
  },
  {
    id: "single_elimination",
    name: "Eliminación directa",
    description: "Llave simple sembrada por ranking, con byes si no es potencia de 2.",
    guide: {
      what: "Llave directa: quien pierde queda fuera. Se siembra por ranking (el 1 contra el último) y, si no son 8, 16 o 32, los mejores sembrados pasan la primera ronda sin jugar (bye).",
      when: "El formato más rápido: sirve cuando hay muchas duplas y poco tiempo o pocas canchas. Su contra es que muchas duplas juegan un solo partido.",
      range: [8, 64],
    },
    uses: ["teams", "thirdPlace"],
    build: (o) => ({
      name: "Eliminación directa",
      rules: o.rules ?? FIVB_RULES,
      stages: [
        { key: "S1", name: "Llave", type: "single_elimination", entrants: seeds(o.teams), thirdPlace: o.thirdPlace ?? true },
      ],
    }),
  },
  {
    id: "round_robin",
    name: "Todos contra todos",
    description: "Liga corta: un solo grupo, todos se enfrentan.",
    guide: {
      what: "Un solo grupo: todas las duplas se enfrentan entre sí y la tabla de posiciones define el campeón.",
      when: "Con pocas duplas (3 a 6): todos juegan muchos partidos y el resultado es el más justo. Con más duplas se vuelve demasiado largo.",
      range: [3, 6],
    },
    uses: ["teams", "doubleRound"],
    build: (o) => ({
      name: "Todos contra todos",
      rules: o.rules ?? FIVB_RULES,
      stages: [{ ...groupStage({ ...o, groups: 1 }, "round_robin"), name: "Liga" }],
    }),
  },
  {
    id: "groups_crossover_knockout",
    name: "Grupos + cruces + llave",
    description: "Los 1º pasan directo; 2º y 3º juegan un cruce para entrar a la llave.",
    guide: {
      what: "Fase de grupos; los 1º de cada grupo pasan directo a la llave. Los 2º y 3º juegan un partido de cruce (2º de un grupo vs 3º de otro) y el ganador entra a la llave.",
      when: "Cuando quieres que más duplas sigan con chances después de los grupos sin agrandar la llave. Ideal entre 12 y 24 duplas, con 4 grupos.",
      range: [12, 24],
    },
    uses: ["teams", "groups", "thirdPlace", "seeding"],
    build: (o) => {
      const g = o.groups ?? 4;
      const pos = (gi: number, p: number): Source => ({ type: "group_position", groupKey: `S1-${groupName(gi)}`, position: p });
      // 2º de un grupo contra 3º del grupo "vecino" (A↔B, C↔D…).
      const partner = (i: number) => ((i ^ 1) < g ? i ^ 1 : i);
      const cross = Array.from({ length: g }, (_, i) => ({
        key: `X${i + 1}`,
        label: `Cruce ${i + 1}: 2º ${groupName(i)} vs 3º ${groupName(partner(i))}`,
        a: pos(i, 2),
        b: pos(partner(i), 3),
      }));
      const firsts = Array.from({ length: g }, (_, i) => pos(i, 1));
      const crossWinners: Source[] = cross.map((c) => ({ type: "match_winner", matchKey: `S2-${c.key}` }));
      return {
        name: "Grupos + cruces + llave",
        rules: o.rules ?? FIVB_RULES,
        stages: [
          groupStage(o, "round_robin"),
          { key: "S2", name: "Cruces", type: "crossover", matches: cross },
          { key: "S3", name: "Llave final", type: "single_elimination", entrants: [...firsts, ...crossWinners], thirdPlace: o.thirdPlace ?? true },
        ],
      };
    },
  },
];

/**
 * Partidos asegurados por dupla: los de su primera fase (en grupos, todos contra todos de su grupo;
 * en pool FIVB, 2; en llave simple, 1; en doble eliminación, 2).
 */
export function guaranteedMatches(format: FormatDefinition, teams: number): number {
  const first = format.stages[0];
  if (!first) return 0;
  switch (first.type) {
    case "round_robin": {
      const smallest = Math.floor(teams / Math.max(1, first.groupCount));
      return Math.max(0, smallest - 1) * (first.doubleRound ? 2 : 1);
    }
    case "pool_fivb":
      return 2;
    case "double_elimination":
      return 2;
    default:
      return 1;
  }
}
