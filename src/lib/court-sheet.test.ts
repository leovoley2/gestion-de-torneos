import { describe, expect, it } from "vitest";
import { NO_COURT, countByCourt, courtName, findClashes, groupByDayAndCourt, type SheetMatch } from "./court-sheet";

const m = (o: Partial<SheetMatch>): SheetMatch => ({
  key: Math.random().toString(),
  categoryName: "Open",
  number: 1,
  label: "Grupo A",
  teamA: "A",
  teamB: "B",
  court: null,
  scheduledAt: null,
  score: null,
  ...o,
});

describe("hoja por cancha", () => {
  it("agrupa por día (Lima) y cancha, ordena canchas con números y partidos por hora", () => {
    const days = groupByDayAndCourt([
      m({ number: 3, court: "Cancha 10", scheduledAt: "2026-11-22T15:00:00Z" }),
      m({ number: 1, court: "Cancha 2", scheduledAt: "2026-11-22T16:00:00Z" }),
      m({ number: 2, court: "Cancha 2", scheduledAt: "2026-11-22T14:00:00Z" }),
      // 02:00 UTC del 23 = 21:00 del 22 en Lima
      m({ number: 4, court: "Cancha 2", scheduledAt: "2026-11-23T02:00:00Z" }),
      m({ number: 5, court: "Cancha 1", scheduledAt: "2026-11-23T14:00:00Z" }),
      m({ number: 6 }),
    ]);
    expect(days.map((d) => d.day)).toEqual(["2026-11-22", "2026-11-23", ""]);
    expect(days[0].courts.map((c) => c.court)).toEqual(["Cancha 2", "Cancha 10"]);
    expect(days[0].courts[0].matches.map((x) => x.number)).toEqual([2, 1, 4]);
    expect(days[2].courts[0].court).toBe(NO_COURT);
  });

  it("«2», «cancha 2» y «Cancha 2» son la misma cancha", () => {
    expect(courtName("2")).toBe("Cancha 2");
    expect(courtName(" cancha  02 ")).toBe("Cancha 2");
    expect(courtName("Central")).toBe("Central");
    expect(courtName("  ")).toBe(NO_COURT);
    const days = groupByDayAndCourt([m({ court: "2" }), m({ court: "Cancha 2" })]);
    expect(days[0].courts).toHaveLength(1);
  });

  it("cuenta partidos por cancha (total y por jugarse)", () => {
    expect(
      countByCourt([m({ court: "10" }), m({ court: "2", score: "21-15, 21-18" }), m({ court: "Cancha 2" }), m({})]),
    ).toEqual([
      { court: "Cancha 2", total: 2, pending: 1 },
      { court: "Cancha 10", total: 1, pending: 1 },
      { court: NO_COURT, total: 1, pending: 1 },
    ]);
  });

  it("marca los partidos que chocan en la misma cancha y hora", () => {
    const clashes = findClashes([
      m({ key: "a", court: "1", scheduledAt: "2026-11-22T15:00:00Z" }),
      m({ key: "b", court: "Cancha 1", scheduledAt: "2026-11-22T15:00:00.000Z" }),
      m({ key: "c", court: "2", scheduledAt: "2026-11-22T15:00:00Z" }),
      m({ key: "d", court: null, scheduledAt: "2026-11-22T15:00:00Z" }),
      m({ key: "e", court: null, scheduledAt: "2026-11-22T15:00:00Z" }),
    ]);
    expect([...clashes].sort()).toEqual(["a", "b"]);
  });
});
