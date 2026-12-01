// Formatos propios de la federación: qué se guarda y cómo se vuelve a armar. Lógica pura
// (se usa en el navegador, en el servidor y en las pruebas).
import { TEMPLATES, applyMatchRules, type FormatDefinition, type MatchMode, type TemplateOptions } from "@/lib/engine";

export type PresetOptions = Omit<TemplateOptions, "teams" | "rules">;

export type PresetSetup =
  /** Receta: plantilla + ajustes + tipo de partido. Se adapta a la cantidad de duplas. */
  | { kind: "template"; templateId: string; options: PresetOptions; mainMode: MatchMode; finalMode: MatchMode | null }
  /** Definición escrita a mano: se usa tal cual (pensada para `teams` duplas). */
  | { kind: "definition"; definition: FormatDefinition; teams: number };

export interface FormatPreset {
  id: string;
  name: string;
  description: string | null;
  setup: PresetSetup;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const intIn = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

function parseMode(v: unknown): MatchMode | null {
  if (!isObj(v)) return null;
  if (!intIn(v.setsToWin, 1, 3) || !intIn(v.setPoints, 5, 50) || !intIn(v.decidingSetPoints, 5, 50)) return null;
  return { setsToWin: v.setsToWin as number, setPoints: v.setPoints as number, decidingSetPoints: v.decidingSetPoints as number };
}

/** Valida lo que llega del navegador o de la base. Devuelve null si no es un formato reconocible. */
export function parseSetup(raw: unknown): PresetSetup | null {
  if (!isObj(raw)) return null;
  if (raw.kind === "template") {
    if (typeof raw.templateId !== "string" || !TEMPLATES.some((t) => t.id === raw.templateId)) return null;
    const mainMode = parseMode(raw.mainMode);
    if (!mainMode || !isObj(raw.options)) return null;
    const finalMode = raw.finalMode == null ? null : parseMode(raw.finalMode);
    if (raw.finalMode != null && !finalMode) return null;
    const o = raw.options;
    const options: PresetOptions = {};
    if (o.groups !== undefined) {
      if (!intIn(o.groups, 1, 32)) return null;
      options.groups = o.groups as number;
    }
    if (o.qualifyPerGroup !== undefined) {
      if (!intIn(o.qualifyPerGroup, 1, 16)) return null;
      options.qualifyPerGroup = o.qualifyPerGroup as number;
    }
    if (o.bestNext !== undefined) {
      if (!intIn(o.bestNext, 0, 32)) return null;
      options.bestNext = o.bestNext as number;
    }
    for (const k of ["thirdPlace", "grandFinalReset", "doubleRound"] as const) {
      if (o[k] !== undefined) {
        if (typeof o[k] !== "boolean") return null;
        options[k] = o[k] as boolean;
      }
    }
    if (o.seeding !== undefined) {
      if (!["serpentine", "sequential", "random"].includes(o.seeding as string)) return null;
      options.seeding = o.seeding as TemplateOptions["seeding"];
    }
    return { kind: "template", templateId: raw.templateId, options, mainMode, finalMode };
  }
  if (raw.kind === "definition") {
    const d = raw.definition;
    if (!isObj(d) || typeof d.name !== "string" || !Array.isArray(d.stages) || !isObj(d.rules)) return null;
    if (!intIn(raw.teams, 2, 256)) return null;
    return { kind: "definition", definition: d as unknown as FormatDefinition, teams: raw.teams as number };
  }
  return null;
}

/** Arma el formato del preset para una categoría con `teams` duplas. */
export function buildFromSetup(setup: PresetSetup, teams: number): FormatDefinition {
  if (setup.kind === "definition") return setup.definition;
  const template = TEMPLATES.find((t) => t.id === setup.templateId);
  if (!template) throw new Error("La plantilla de este formato ya no existe");
  return applyMatchRules(template.build({ ...setup.options, teams }), setup.mainMode, setup.finalMode);
}

/** Resumen corto del preset: "Grupos + llave · 2 clasifican por grupo · Mejor de 3 a 21". */
export function describeSetup(setup: PresetSetup): string {
  if (setup.kind === "definition") return `Definición propia · pensada para ${setup.teams} duplas`;
  const t = TEMPLATES.find((x) => x.id === setup.templateId);
  const bits = [t?.name ?? setup.templateId];
  const o = setup.options;
  if (t?.uses.includes("qualifyPerGroup") && o.qualifyPerGroup) bits.push(`${o.qualifyPerGroup} clasifican por grupo`);
  if (t?.uses.includes("bestNext") && o.bestNext) bits.push(`+ ${o.bestNext} mejores del siguiente puesto`);
  const m = setup.mainMode;
  bits.push(m.setsToWin === 1 ? `1 set a ${m.setPoints}` : `Mejor de 3 a ${m.setPoints}`);
  if (setup.finalMode) {
    const f = setup.finalMode;
    bits.push(`última fase ${f.setsToWin === 1 ? `1 set a ${f.setPoints}` : `mejor de 3 a ${f.setPoints}`}`);
  }
  return bits.join(" · ");
}
