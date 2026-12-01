import { describe, expect, it } from "vitest";
import { TEMPLATES, generateFormat, guaranteedMatches } from "@/lib/engine";
import { buildFromSetup, describeSetup, parseSetup } from "./format-preset-setup";

const mode = { setsToWin: 2, setPoints: 21, decidingSetPoints: 15 };

describe("formatos propios", () => {
  it("una receta de plantilla se adapta a la cantidad de duplas", () => {
    const setup = parseSetup({ kind: "template", templateId: "groups_knockout", options: { groups: 4, qualifyPerGroup: 2 }, mainMode: mode, finalMode: null });
    expect(setup).not.toBeNull();
    const a = generateFormat(buildFromSetup(setup!, 16));
    const b = generateFormat(buildFromSetup(setup!, 20));
    expect(b.matches.length).toBeGreaterThan(a.matches.length);
    expect(describeSetup(setup!)).toBe("Grupos + llave · 2 clasifican por grupo · Mejor de 3 a 21");
  });

  it("aplica el tipo de partido guardado, también el de la última fase", () => {
    const setup = parseSetup({
      kind: "template",
      templateId: "groups_knockout",
      options: {},
      mainMode: { setsToWin: 1, setPoints: 21, decidingSetPoints: 15 },
      finalMode: mode,
    })!;
    const f = buildFromSetup(setup, 12);
    expect(f.rules.match.setsToWin).toBe(1);
    expect(f.stages.at(-1)?.rules?.match?.setsToWin).toBe(2);
  });

  it("rechaza datos que no son un formato", () => {
    expect(parseSetup(null)).toBeNull();
    expect(parseSetup({ kind: "template", templateId: "no-existe", options: {}, mainMode: mode })).toBeNull();
    expect(parseSetup({ kind: "template", templateId: "groups_knockout", options: { groups: 0 }, mainMode: mode })).toBeNull();
    expect(parseSetup({ kind: "template", templateId: "groups_knockout", options: { seeding: "x" }, mainMode: mode })).toBeNull();
    expect(parseSetup({ kind: "template", templateId: "groups_knockout", options: {}, mainMode: { ...mode, setPoints: 500 } })).toBeNull();
    expect(parseSetup({ kind: "definition", definition: { name: "x" }, teams: 8 })).toBeNull();
  });

  it("una definición escrita a mano se guarda tal cual", () => {
    const definition = TEMPLATES[0].build({ teams: 8, groups: 2 });
    const setup = parseSetup({ kind: "definition", definition, teams: 8 })!;
    expect(buildFromSetup(setup, 8)).toEqual(definition);
  });
});

describe("guía de plantillas", () => {
  it("todas las plantillas tienen explicación y rango", () => {
    for (const t of TEMPLATES) {
      expect(t.guide.what.length, t.id).toBeGreaterThan(40);
      expect(t.guide.when.length, t.id).toBeGreaterThan(40);
      expect(t.guide.range[0]).toBeLessThan(t.guide.range[1]);
    }
  });

  it("partidos asegurados por dupla", () => {
    const by = (id: string, o = {}) => guaranteedMatches(TEMPLATES.find((t) => t.id === id)!.build({ teams: 16, groups: 4, ...o }), 16);
    expect(by("groups_knockout")).toBe(3);
    expect(by("pool_fivb_knockout")).toBe(2);
    expect(by("single_elimination")).toBe(1);
    expect(by("double_elimination")).toBe(2);
    expect(by("round_robin")).toBe(15);
  });
});
