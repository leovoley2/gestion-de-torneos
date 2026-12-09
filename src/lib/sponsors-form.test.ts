import { describe, expect, it } from "vitest";
import { parseSponsorForm, parseWhatsappNumber, sponsorWhatsappUrl } from "./sponsors-form";

const fd = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, x] of Object.entries(v)) f.set(k, x);
  return f;
};

describe("parseSponsorForm", () => {
  it("acepta nombre y completa el https del enlace", () => {
    expect(parseSponsorForm(fd({ name: "  Marca   Sol ", url: "instagram.com/marcasol" }))).toEqual({
      ok: true,
      name: "Marca Sol",
      url: "https://instagram.com/marcasol",
    });
  });
  it("el enlace es opcional", () => {
    expect(parseSponsorForm(fd({ name: "Marca", url: "" }))).toEqual({ ok: true, name: "Marca", url: null });
  });
  it("rechaza nombres cortos y enlaces raros", () => {
    expect(parseSponsorForm(fd({ name: "M" })).ok).toBe(false);
    expect(parseSponsorForm(fd({ name: "Marca", url: "javascript:alert(1)" })).ok).toBe(false);
    expect(parseSponsorForm(fd({ name: "Marca", url: "nada" })).ok).toBe(false);
  });
});

describe("parseWhatsappNumber", () => {
  it("agrega el 51 a un celular peruano de 9 dígitos", () => {
    expect(parseWhatsappNumber("999 888 777")).toEqual({ ok: true, number: "51999888777" });
  });
  it("respeta el código de país y quita símbolos", () => {
    expect(parseWhatsappNumber("+51 (999) 888-777")).toEqual({ ok: true, number: "51999888777" });
  });
  it("vacío quita el botón; muy corto es error", () => {
    expect(parseWhatsappNumber("  ")).toEqual({ ok: true, number: null });
    expect(parseWhatsappNumber("12345").ok).toBe(false);
  });
  it("arma el enlace de WhatsApp con el mensaje", () => {
    expect(sponsorWhatsappUrl("51999888777")).toMatch(/^https:\/\/wa\.me\/51999888777\?text=%C2%A1Hola/);
  });
});
