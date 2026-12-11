import { describe, expect, it } from "vitest";
import { TEMPLATES, generateFormat, isMedalMatch, matchRulesFor, resolveTournament, resultConflicts, validateFormat, type FormatDefinition, type MatchResult } from "./index";
import { simulateTournament } from "./simulate";

const teams = Array.from({ length: 8 }, (_, i) => ({ id: `T${i + 1}`, name: "", seed: i + 1 }));
const oneSet = (() => {
  const f = TEMPLATES.find((t) => t.id === "single_elimination")!.build({ teams: 8, thirdPlace: true });
  return { ...f, rules: { ...f.rules, match: { ...f.rules.match, setsToWin: 1 } } } as FormatDefinition;
})();
const withFinals = (f: FormatDefinition): FormatDefinition => ({
  ...f,
  stages: f.stages.map((s) => ({ ...s, rules: { ...s.rules, finalsMatch: { setsToWin: 2, setPoints: 21, decidingSetPoints: 15 } } })),
});

describe("final y 3er puesto con su propio tipo de partido", () => {
  const f = withFinals(oneSet);
  const gen = generateFormat(f);
  const stage = f.stages[0];

  it("solo la final y el 3er puesto cambian", () => {
    const medal = gen.matches.filter(isMedalMatch).map((m) => m.label).sort();
    expect(medal).toEqual(["Final", "Tercer puesto"]);
    for (const m of gen.matches) expect(matchRulesFor(f, stage, m).setsToWin).toBe(isMedalMatch(m) ? 2 : 1);
    expect(validateFormat(f, 8)).toEqual([]);
  });

  it("cuartos y semis a 1 set siguen valiendo; la final pide 2 sets", () => {
    const { results } = simulateTournament(oneSet, generateFormat(oneSet), teams);
    const notMedal = Object.fromEntries(
      Object.entries(results).filter(([k]) => !isMedalMatch(gen.matches.find((m) => m.key === k)!)),
    ) as Record<string, MatchResult>;
    expect(resultConflicts({ format: oneSet, gen, teams }, { format: f, gen, teams }, notMedal)).toEqual([]);
    const final = gen.matches.find((m) => m.label === "Final")!;
    const state = resolveTournament(f, gen, teams, { ...notMedal, [final.key]: { sets: [{ a: 21, b: 15 }] } });
    expect(state.matches.find((m) => m.key === final.key)!.status).toBe("ready");
    const done = resolveTournament(f, gen, teams, { ...notMedal, [final.key]: { sets: [{ a: 21, b: 15 }, { a: 21, b: 17 }] } });
    expect(done.matches.find((m) => m.key === final.key)!.status).toBe("finished");
  });

  it("la simulación juega la final al mejor de 3", () => {
    const { state } = simulateTournament(f, gen, teams);
    const final = state.matches.find((m) => m.label === "Final")!;
    expect(final.status).toBe("finished");
    expect(final.result!.sets.length).toBeGreaterThanOrEqual(2);
  });
});
