import { describe, expect, it } from "vitest";
import { canShowMedia, parseCardForm, publicCard, type CardFields } from "./athlete-card";

const base: CardFields = {
  id: "a1",
  first_name: "Ana",
  last_name: "Torres",
  birthdate: "2000-05-10",
  sport_name: " Anita ",
  height_cm: 178,
  weight_kg: 66,
  photo_key: "fotos/a1.webp",
  photo_updated_at: "2026-12-01T10:00:00Z",
  media_consent_at: null,
};
const TODAY = "2026-12-06";

describe("canShowMedia", () => {
  it("adulto: sí", () => expect(canShowMedia(base, TODAY)).toBe(true));
  it("menor sin autorización: no", () => expect(canShowMedia({ birthdate: "2010-01-01", media_consent_at: null }, TODAY)).toBe(false));
  it("menor con autorización: sí", () => expect(canShowMedia({ birthdate: "2010-01-01", media_consent_at: "2026-01-01" }, TODAY)).toBe(true));
  it("cumple 18 hoy: sí; mañana: no", () => {
    expect(canShowMedia({ birthdate: "2008-12-06", media_consent_at: null }, TODAY)).toBe(true);
    expect(canShowMedia({ birthdate: "2008-12-07", media_consent_at: null }, TODAY)).toBe(false);
  });
  it("sin fecha de nacimiento se trata como menor", () => expect(canShowMedia({ birthdate: null, media_consent_at: null }, TODAY)).toBe(false));
});

describe("publicCard", () => {
  it("adulto: todo visible, foto con versión", () => {
    const c = publicCard(base, TODAY);
    expect(c).toMatchObject({ sportName: "Anita", heightCm: 178, weightKg: 66, age: 26 });
    expect(c.photoUrl).toMatch(/^\/api\/fotos\/a1\?v=/);
  });
  it("menor sin autorización: solo el nombre deportivo", () => {
    expect(publicCard({ ...base, birthdate: "2011-03-03" }, TODAY)).toEqual({ sportName: "Anita", photoUrl: null, heightCm: null, weightKg: null, age: null });
  });
  it("sin foto: photoUrl null", () => expect(publicCard({ ...base, photo_key: null }, TODAY).photoUrl).toBeNull());
  it("la URL cambia con cada foto nueva", () => {
    expect(publicCard(base, TODAY).photoUrl).not.toBe(publicCard({ ...base, photo_updated_at: "2026-12-02T10:00:00Z" }, TODAY).photoUrl);
  });
});

describe("parseCardForm", () => {
  const fd = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  it("campos vacíos = null", () => expect(parseCardForm(fd({}))).toEqual({ ok: true, sportName: null, heightCm: null, weightKg: null }));
  it("valida rangos", () => {
    expect(parseCardForm(fd({ height_cm: "1.92" })).ok).toBe(false);
    expect(parseCardForm(fd({ weight_kg: "500" })).ok).toBe(false);
    expect(parseCardForm(fd({ sport_name: "A" })).ok).toBe(false);
    expect(parseCardForm(fd({ sport_name: "  Leo   Vóley ", height_cm: "192", weight_kg: "85" }))).toEqual({ ok: true, sportName: "Leo Vóley", heightCm: 192, weightKg: 85 });
  });
});
