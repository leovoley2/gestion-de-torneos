import { describe, expect, it } from "vitest";
import { autoSchedule, type AutoMatch } from "./auto-schedule";
import { TEMPLATES, generateFormat } from "./engine";

const START = Date.UTC(2026, 11, 12, 13); // 8:00 Lima
const MIN = 60_000;
const m = (id: string, teams: string[], deps: string[] = [], priority = [0]): AutoMatch => ({ id, teams, deps, priority });

describe("programación automática", () => {
  it("llena las canchas turno por turno", () => {
    const { slots } = autoSchedule([m("a", ["1", "2"]), m("b", ["3", "4"]), m("c", ["5", "6"])], { start: START, durationMin: 30, courts: ["Cancha 1", "Cancha 2"] });
    expect(slots.map((s) => [s.id, s.court, (s.at - START) / MIN])).toEqual([
      ["a", "Cancha 1", 0],
      ["b", "Cancha 2", 0],
      ["c", "Cancha 1", 30],
    ]);
  });

  it("una dupla no juega dos partidos a la vez y se evita que juegue seguido", () => {
    const { slots } = autoSchedule(
      [m("a", ["1", "2"]), m("b", ["1", "3"]), m("c", ["4", "5"]), m("d", ["6", "7"])],
      { start: START, durationMin: 20, courts: ["1", "2"] },
    );
    const at = Object.fromEntries(slots.map((s) => [s.id, (s.at - START) / MIN]));
    expect(at.a).toBe(0);
    expect(at.b).toBe(40); // en el turno de las 8:20 descansa la dupla 1
    const full = autoSchedule(
      [m("a", ["1", "2"]), m("b", ["1", "3"]), m("c", ["4", "5"]), m("d", ["6", "7"])],
      { start: START, durationMin: 20, courts: ["1", "2"], rest: false },
    );
    expect((full.slots.find((s) => s.id === "b")!.at - START) / MIN).toBe(20); // sin descanso: llena la cancha
  });

  it("respeta el orden: un partido va después de los que lo definen", () => {
    const { slots, unplaced } = autoSchedule(
      [m("final", [], ["s1", "s2"]), m("s1", ["1", "4"]), m("s2", ["2", "3"])],
      { start: START, durationMin: 30, courts: ["1", "2", "3"] },
    );
    const at = Object.fromEntries(slots.map((s) => [s.id, s.at]));
    expect(unplaced).toEqual([]);
    expect(at.final).toBeGreaterThan(at.s1);
    expect(at.final).toBeGreaterThan(at.s2);
  });

  it("no usa una cancha ocupada por un partido ya programado", () => {
    const { slots } = autoSchedule([m("a", ["1", "2"])], {
      start: START, durationMin: 30, courts: ["1"], fixed: [{ court: "1", at: START + 10 * MIN }],
    });
    expect((slots[0].at - START) / MIN).toBe(60);
  });

  it("un torneo de grupos + llave queda completo y en orden", () => {
    const f = TEMPLATES.find((t) => t.id === "groups_knockout")!.build({ teams: 12, groups: 3, qualifyPerGroup: 2, bestNext: 2, thirdPlace: true });
    const gen = generateFormat(f);
    const matches: AutoMatch[] = gen.matches.map((x) => ({
      id: x.key,
      priority: [f.stages.findIndex((s) => s.key === x.stageKey), x.round, x.number],
      teams: x.a?.type === "seed" && x.b?.type === "seed" ? [`s${x.a.seed}`, `s${x.b.seed}`] : [],
      deps: [x.a, x.b].flatMap((s) =>
        !s ? [] : s.type === "match_winner" || s.type === "match_loser" ? [s.matchKey]
          : s.type === "group_position" ? gen.matches.filter((g) => g.groupKey === s.groupKey).map((g) => g.key)
          : s.type === "ranking_position" ? gen.matches.filter((g) => g.stageKey === s.stageKey).map((g) => g.key) : [],
      ),
    }));
    const { slots, unplaced } = autoSchedule(matches, { start: START, durationMin: 30, courts: ["1", "2", "3"] });
    expect(unplaced).toEqual([]);
    expect(slots).toHaveLength(gen.matches.length);
    const at = new Map(slots.map((s) => [s.id, s.at]));
    for (const x of matches) for (const d of x.deps) expect(at.get(x.id)!).toBeGreaterThan(at.get(d)!);
    const used = new Set(slots.map((s) => `${s.court}@${s.at}`));
    expect(used.size).toBe(slots.length);
  });
});
