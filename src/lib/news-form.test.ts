import { describe, expect, it } from "vitest";
import { formatNewsDate, newsImageUrl, parseNewsForm } from "./news-form";

const fd = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, x] of Object.entries(v)) f.set(k, x);
  return f;
};

describe("parseNewsForm", () => {
  it("acepta una noticia completa y normaliza espacios", () => {
    const r = parseNewsForm(fd({ title: "  Arranca   la parada ", summary: "Resumen corto", body: "Línea 1\r\nLínea 2", published_on: "2026-12-07" }), "2026-12-08");
    expect(r).toEqual({ ok: true, title: "Arranca la parada", summary: "Resumen corto", body: "Línea 1\nLínea 2", publishedOn: "2026-12-07" });
  });
  it("usa la fecha de hoy si no viene y deja el texto vacío como null", () => {
    const r = parseNewsForm(fd({ title: "Título", summary: "Resumen" }), "2026-12-08");
    expect(r).toMatchObject({ ok: true, body: null, publishedOn: "2026-12-08" });
  });
  it("rechaza título o resumen muy cortos y fechas inválidas", () => {
    expect(parseNewsForm(fd({ title: "No", summary: "Resumen" }), "2026-12-08").ok).toBe(false);
    expect(parseNewsForm(fd({ title: "Título", summary: "" }), "2026-12-08").ok).toBe(false);
    expect(parseNewsForm(fd({ title: "Título", summary: "Resumen", published_on: "7/12/2026" }), "2026-12-08").ok).toBe(false);
  });
  it("rechaza un texto de más de 8000 caracteres", () => {
    expect(parseNewsForm(fd({ title: "Título", summary: "Resumen", body: "x".repeat(8001) }), "2026-12-08").ok).toBe(false);
  });
});

describe("helpers", () => {
  it("la URL de la foto cambia con la versión", () => {
    expect(newsImageUrl("a", null)).toBe("/api/noticias/a/foto?v=0");
    expect(newsImageUrl("a", "2026-12-08T00:00:00Z")).not.toBe(newsImageUrl("a", "2026-12-09T00:00:00Z"));
  });
  it("formatea la fecha en español", () => {
    expect(formatNewsDate("2026-12-07")).toBe("7 dic 2026");
  });
});
