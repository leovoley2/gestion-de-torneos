import type { FormatDefinition, MatchGen, MatchRules, Rules, StageDef } from "./types";

/** Reglas FIVB por defecto para vóley playa. */
export const FIVB_RULES: Rules = {
  match: { setsToWin: 2, setPoints: 21, decidingSetPoints: 15, winBy: 2, cap: null },
  scoring: { win20: 2, win21: 2, loss12: 1, loss02: 1, woWin: 2, woLoss: 0 },
  tiebreak: ["points", "head_to_head", "point_ratio", "set_ratio", "seed"],
};

/** Reglas efectivas de una fase: las de la categoría con lo que la fase sobrescriba. */
export function stageRules(format: FormatDefinition, stage: StageDef): Rules {
  const base = format.rules;
  return {
    match: { ...base.match, ...stage.rules?.match },
    scoring: { ...base.scoring, ...stage.rules?.scoring },
    tiebreak: stage.rules?.tiebreak ?? base.tiebreak,
  };
}

/** ¿Es la final o el partido por el tercer puesto de una llave? */
export const isMedalMatch = (m: Pick<MatchGen, "bracket" | "label">) =>
  m.bracket === "final" ||
  (m.bracket === "main" && m.label === "Final") ||
  (m.bracket === "placement" && m.label === "Tercer puesto");

/** Tipo de partido de un partido concreto: el de su fase, salvo que la final y el 3er puesto tengan el suyo. */
export function matchRulesFor(format: FormatDefinition, stage: StageDef, m: Pick<MatchGen, "bracket" | "label">): MatchRules {
  const base = stageRules(format, stage).match;
  const finals = stage.rules?.finalsMatch;
  return finals && isMedalMatch(m) ? { ...base, ...finals } : base;
}
