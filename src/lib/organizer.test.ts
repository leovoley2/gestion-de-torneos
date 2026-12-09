import { describe, expect, it } from "vitest";
import { organizerLabel, parseOrganizer } from "./organizer";

const fd = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, x] of Object.entries(v)) f.set(k, x);
  return f;
};

describe("parseOrganizer", () => {
  it("por defecto es la federación, sin nombre", () => {
    expect(parseOrganizer(fd({}))).toEqual({ ok: true, kind: "federacion", name: null });
  });
  it("una academia necesita nombre", () => {
    expect(parseOrganizer(fd({ organizer_kind: "academia" })).ok).toBe(false);
    expect(parseOrganizer(fd({ organizer_kind: "academia", organizer_name: "  Arena   Sur " }))).toEqual({ ok: true, kind: "academia", name: "Arena Sur" });
  });
  it("un valor desconocido cuenta como federación", () => {
    expect(parseOrganizer(fd({ organizer_kind: "otro" }))).toMatchObject({ ok: true, kind: "federacion" });
  });
});

describe("organizerLabel", () => {
  it("usa el nombre o el tipo", () => {
    expect(organizerLabel({ organizer_kind: "academia", organizer_name: "Club Brisa" })).toBe("Club Brisa");
    expect(organizerLabel({ organizer_kind: "academia", organizer_name: null })).toBe("Academia");
    expect(organizerLabel({ organizer_kind: "federacion", organizer_name: null })).toBe("Federación");
  });
});
