"use client";

import { useMemo, useState, useTransition } from "react";
import {
  TEMPLATES,
  applyMatchRules,
  guaranteedMatches,
  describeMatchRules,
  generateFormat,
  resolveTournament,
  type FormatDefinition,
  type MatchMode,
  type MatchRules,
  type TeamRef,
  type TemplateOptions,
  validateFormat,
} from "@/lib/engine";
import { StageView, makeDescribe } from "@/components/StageView";
import { saveFormat } from "@/app/admin/actions";
import { deleteFormatPreset, saveFormatPreset } from "@/app/admin/format-preset-actions";
import { describeSetup, type FormatPreset, type PresetSetup } from "@/lib/format-preset-setup";

const DEFAULT_MODE: MatchMode = {
  setsToWin: 2,
  setPoints: 21,
  decidingSetPoints: 15,
};
const modeOf = (m?: Partial<MatchRules>): MatchMode => ({
  ...DEFAULT_MODE,
  ...m,
});

/**
 * Elegir plantilla → ajustar → (opcional) editar la definición a mano → previsualizar → guardar.
 * Con `existing` funciona como editor del formato ya guardado (también con resultados cargados:
 * el servidor conserva los que sigan valiendo y avisa si alguno queda en conflicto).
 */
export function FormatBuilder({
  categoryId,
  teams,
  existing,
  results = 0,
  presets = [],
  canManagePresets = false,
}: {
  categoryId: string;
  teams: TeamRef[];
  existing?: FormatDefinition;
  results?: number;
  /** Formatos propios de la federación. */
  presets?: FormatPreset[];
  /** ¿Puede guardar o borrar formatos propios? */
  canManagePresets?: boolean;
}) {
  // En modo edición se parte del formato actual ("existing"); se puede cambiar a una plantilla.
  const [templateId, setTemplateId] = useState(
    existing ? "existing" : TEMPLATES[0].id,
  );
  const lastOverride =
    existing?.stages[existing.stages.length - 1]?.rules?.match;
  const [mainMode, setMainMode] = useState<MatchMode>(
    modeOf(existing?.rules.match),
  );
  const [finalMode, setFinalMode] = useState<MatchMode | null>(
    lastOverride ? modeOf({ ...existing!.rules.match, ...lastOverride }) : null,
  );
  const [saved, setSaved] = useState<string | null>(null);
  // Si nadie toca el tipo de partido, el formato actual se guarda tal cual (conserva reglas propias de cada fase).
  const [modeTouched, setModeTouched] = useState(false);
  const customStageRules =
    existing?.stages.slice(0, -1).some((st) => st.rules?.match) ?? false;
  const [options, setOptions] = useState<Omit<TemplateOptions, "teams">>({
    groups: Math.max(1, Math.round(teams.length / 4)),
    qualifyPerGroup: 2,
    bestNext: 0,
    thirdPlace: true,
    grandFinalReset: false,
    doubleRound: false,
    seeding: "serpentine",
  });
  const [customJson, setCustomJson] = useState<string | null>(null);
  const [presetId, setPresetId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const template = TEMPLATES.find((t) => t.id === templateId) ?? null;

  const set = <K extends keyof typeof options>(
    k: K,
    v: (typeof options)[K],
  ) => {
    setCustomJson(null);
    setOptions((o) => ({ ...o, [k]: v }));
  };

  const choose = (id: string) => {
    setCustomJson(null);
    setPresetId(null);
    setTemplateId(id);
  };

  const applyPreset = (p: FormatPreset) => {
    setPresetId(p.id);
    if (p.setup.kind === "definition") {
      setCustomJson(JSON.stringify(p.setup.definition, null, 2));
      return;
    }
    setCustomJson(null);
    setTemplateId(p.setup.templateId);
    setOptions((o) => ({ ...o, ...(p.setup as Extract<PresetSetup, { kind: "template" }>).options }));
    setMainMode(p.setup.mainMode);
    setFinalMode(p.setup.finalMode);
    setModeTouched(true);
  };

  /** Lo que se guardaría como formato propio con lo elegido ahora. */
  const currentSetup = (): PresetSetup | null => {
    if (customJson || !template) {
      return preview.format ? { kind: "definition", definition: preview.format, teams: teams.length } : null;
    }
    const picked = Object.fromEntries(
      Object.entries(options).filter(([k]) => template.uses.includes(k as keyof TemplateOptions)),
    );
    return { kind: "template", templateId: template.id, options: picked, mainMode, finalMode };
  };

  const preview = useMemo(() => {
    try {
      // La definición escrita a mano manda tal cual; si no, plantilla (o formato actual) + tipo de partido.
      const format: FormatDefinition = customJson
        ? JSON.parse(customJson)
        : !template && !modeTouched
          ? existing!
          : applyMatchRules(
              template
                ? template.build({ ...options, teams: teams.length })
                : existing!,
              mainMode,
              finalMode,
            );
      const gen = generateFormat(format);
      const state = resolveTournament(format, gen, teams, {});
      return {
        format,
        gen,
        state,
        err: null,
        problems: validateFormat(format, teams.length),
      };
    } catch (e) {
      return {
        format: null,
        gen: null,
        state: null,
        err: (e as Error).message,
        problems: [] as string[],
      };
    }
  }, [
    customJson,
    template,
    options,
    teams,
    existing,
    mainMode,
    finalMode,
    modeTouched,
  ]);

  const teamName = (id: string | null) =>
    teams.find((t) => t.id === id)?.name ?? "—";

  const save = () =>
    start(async () => {
      if (!preview.format) return;
      const r = await saveFormat(categoryId, JSON.stringify(preview.format));
      setError(r.ok ? null : r.error);
      setSaved(r.ok ? (r.message ?? "Guardado") : null);
    });

  const num = (
    label: string,
    k: "groups" | "qualifyPerGroup" | "bestNext",
    min: number,
  ) => (
    <label className="block text-sm">
      <span className="mb-1 block text-navy-700">{label}</span>
      <input
        type="number"
        min={min}
        className="input"
        value={options[k]}
        onChange={(e) => set(k, Math.max(min, Number(e.target.value)))}
      />
    </label>
  );
  const check = (
    label: string,
    k: "thirdPlace" | "grandFinalReset" | "doubleRound",
  ) => (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={!!options[k]}
        onChange={(e) => set(k, e.target.checked)}
      />
      {label}
    </label>
  );

  return (
    <section className={existing ? "space-y-4" : "card space-y-4"}>
      <div>
        {!existing && <h2 className="font-semibold text-navy-900">Formato</h2>}
        <p className="text-sm text-navy-400">
          {existing
            ? results > 0
              ? `Hay ${results} resultados cargados: se conservan si siguen valiendo con el cambio (mismo partido, mismas duplas y marcador válido).`
              : "Todavía no hay resultados: puedes cambiar lo que quieras."
            : `Con ${teams.length} duplas. Elige una plantilla y ajústala; todo queda editable en la definición.`}
        </p>
      </div>

      <FormatChooser
        teams={teams.length}
        options={options}
        templateId={templateId}
        presetId={presetId}
        hasExisting={Boolean(existing)}
        presets={presets}
        canManagePresets={canManagePresets}
        onTemplate={choose}
        onPreset={applyPreset}
      />

      {template && (
        <p className="text-sm font-semibold text-navy-800">
          Ajustes de «{template.name}»
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {template?.uses.includes("groups") && num("Grupos", "groups", 1)}
        {template?.uses.includes("qualifyPerGroup") &&
          num("Clasifican por grupo", "qualifyPerGroup", 1)}
        {template?.uses.includes("bestNext") &&
          num("Mejores del siguiente puesto", "bestNext", 0)}
        {template?.uses.includes("seeding") && (
          <label className="block text-sm">
            <span className="mb-1 block text-navy-700">Siembra en grupos</span>
            <select
              className="input"
              value={options.seeding}
              onChange={(e) =>
                set("seeding", e.target.value as TemplateOptions["seeding"])
              }
            >
              <option value="serpentine">Serpentina</option>
              <option value="sequential">Secuencial</option>
              <option value="random">Sorteo por bombos</option>
            </select>
          </label>
        )}
        <div className="space-y-1 self-end">
          {template?.uses.includes("thirdPlace") &&
            check("Partido por 3er puesto", "thirdPlace")}
          {template?.uses.includes("grandFinalReset") &&
            check("Final de desempate", "grandFinalReset")}
          {template?.uses.includes("doubleRound") &&
            check("Ida y vuelta", "doubleRound")}
        </div>
      </div>

      <fieldset
        className="space-y-3 rounded-xl bg-navy-50/50 p-4"
        disabled={Boolean(customJson)}
      >
        <legend className="sr-only">Tipo de partido</legend>
        <p className="text-sm font-semibold text-navy-800">
          Tipo de partido
          {customJson && (
            <span className="ml-2 font-normal text-navy-400">
              (lo define la definición escrita a mano)
            </span>
          )}
        </p>
        {customStageRules && !modeTouched && !template && (
          <p className="text-xs text-amber-700">
            Este formato tiene reglas distintas por fase escritas a mano. Si
            cambias el tipo de partido aquí, se reemplazan por lo que elijas.
          </p>
        )}
        <MatchModeFields
          label={
            preview.format && preview.format.stages.length > 1 && finalMode
              ? "Fases anteriores"
              : "Todos los partidos"
          }
          value={mainMode}
          onChange={(m) => {
            setCustomJson(null);
            setModeTouched(true);
            setMainMode(m);
          }}
        />
        {(preview.format?.stages.length ?? 0) > 1 && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(finalMode)}
              onChange={(e) => {
                setModeTouched(true);
                setFinalMode(
                  e.target.checked ? { ...mainMode, setsToWin: 2 } : null,
                );
              }}
            />
            La última fase ({preview.format?.stages.at(-1)?.name}) se juega
            distinto
          </label>
        )}
        {finalMode && (preview.format?.stages.length ?? 0) > 1 && (
          <MatchModeFields
            label={`Última fase: ${preview.format?.stages.at(-1)?.name}`}
            value={finalMode}
            onChange={(m) => {
              setModeTouched(true);
              setFinalMode(m);
            }}
          />
        )}
      </fieldset>

      <details>
        <summary className="cursor-pointer text-sm font-medium">
          Editar definición a mano (avanzado)
        </summary>
        <textarea
          className="mt-2 h-72 w-full rounded-lg border p-2 font-mono text-xs"
          value={
            customJson ??
            (preview.format ? JSON.stringify(preview.format, null, 2) : "")
          }
          onChange={(e) => setCustomJson(e.target.value)}
        />
        {customJson && (
          <button
            className="text-xs text-sky-700 underline"
            onClick={() => setCustomJson(null)}
          >
            Volver a la plantilla
          </button>
        )}
      </details>

      {preview.err && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm whitespace-pre-line text-red-700"
        >
          No se puede generar: {preview.err}
        </p>
      )}
      {preview.problems.length > 0 && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p className="font-semibold">
            Este formato no se puede jugar completo:
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {preview.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {preview.gen && preview.state && preview.format && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-navy-500">
              {preview.gen.matches.length} partidos ·{" "}
              {preview.gen.groups.length} grupos ·{" "}
              {preview.format.stages.length} fases
            </span>
            <button
              className="btn-primary"
              disabled={pending || preview.problems.length > 0}
              onClick={save}
            >
              {pending
                ? "Guardando…"
                : existing
                  ? "Guardar cambios del formato"
                  : "Guardar y generar partidos"}
            </button>
            {saved && <span className="text-sm text-sky-700">✓ {saved}</span>}
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm whitespace-pre-line text-red-700"
            >
              {error}
            </p>
          )}
          {canManagePresets && <SavePreset getSetup={currentSetup} />}
          <div className="space-y-4">
            {preview.format.stages.map((s) => (
              <StageView
                key={s.key}
                stage={s}
                gen={preview.gen!}
                state={preview.state!}
                helpers={{
                  teamName,
                  describe: makeDescribe(preview.gen!, teamName),
                }}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function MatchModeFields({
  label,
  value,
  onChange,
}: {
  label: string;
  value: MatchMode;
  onChange: (m: MatchMode) => void;
}) {
  const set = (k: keyof MatchMode, v: number) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-end">
      <label className="block text-sm">
        <span className="mb-1 block text-navy-700">{label}</span>
        <select
          className="input"
          value={value.setsToWin}
          onChange={(e) => set("setsToWin", Number(e.target.value))}
        >
          <option value={1}>A 1 set</option>
          <option value={2}>Mejor de 3 sets (gana quien gane 2)</option>
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-navy-700">
          {value.setsToWin === 1 ? "Puntos del set" : "Sets 1 y 2 a"}
        </span>
        <input
          type="number"
          min={5}
          max={50}
          className="input w-24"
          value={value.setPoints}
          onChange={(e) => set("setPoints", Number(e.target.value))}
        />
      </label>
      {value.setsToWin > 1 && (
        <label className="block text-sm">
          <span className="mb-1 block text-navy-700">Set decisivo a</span>
          <input
            type="number"
            min={5}
            max={50}
            className="input w-24"
            value={value.decidingSetPoints}
            onChange={(e) => set("decidingSetPoints", Number(e.target.value))}
          />
        </label>
      )}
      <p className="text-xs text-sky-700 sm:col-span-3">
        {describeMatchRules(value)}, con diferencia de 2 puntos.
      </p>
    </div>
  );
}

// ───────── Elegir formato: tarjetas con explicación ─────────

function FormatChooser({
  teams,
  options,
  templateId,
  presetId,
  hasExisting,
  presets,
  canManagePresets,
  onTemplate,
  onPreset,
}: {
  teams: number;
  options: Omit<TemplateOptions, "teams">;
  templateId: string;
  presetId: string | null;
  hasExisting: boolean;
  presets: FormatPreset[];
  canManagePresets: boolean;
  onTemplate: (id: string) => void;
  onPreset: (p: FormatPreset) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  // Partidos de cada plantilla con las duplas de esta categoría y los ajustes actuales.
  const stats = useMemo(
    () =>
      Object.fromEntries(
        TEMPLATES.map((t) => {
          try {
            const f = t.build({ ...options, teams });
            return [t.id, { matches: generateFormat(f).matches.filter((m) => !m.conditional).length, min: guaranteedMatches(f, teams) }];
          } catch {
            return [t.id, null];
          }
        }),
      ) as Record<string, { matches: number; min: number } | null>,
    [options, teams],
  );

  return (
    <div className="space-y-4">
      {presets.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-navy-800">Formatos de la federación</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {presets.map((p) => (
              <PresetCard
                key={p.id}
                preset={p}
                active={presetId === p.id}
                teams={teams}
                canDelete={canManagePresets}
                onPick={() => onPreset(p)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">
          {presets.length > 0 ? "Plantillas" : "Elige el formato"}
          <span className="ml-2 font-normal text-navy-400">con {teams} duplas</span>
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {hasExisting && (
            <ChoiceCard
              active={templateId === "existing" && !presetId}
              title="Formato actual"
              subtitle="Mantiene fases, grupos y llaves; puedes cambiar el tipo de partido."
              onPick={() => onTemplate("existing")}
            />
          )}
          {TEMPLATES.map((t) => {
            const st = stats[t.id];
            const fits = teams >= t.guide.range[0] && teams <= t.guide.range[1];
            const isOpen = open === t.id;
            return (
              <ChoiceCard
                key={t.id}
                active={templateId === t.id && !presetId}
                title={t.name}
                badge={fits ? `Encaja con ${teams} duplas` : undefined}
                subtitle={t.description}
                meta={st ? `${st.matches} partidos en total · mínimo ${st.min} por dupla` : "No se puede armar con estos ajustes"}
                onPick={() => onTemplate(t.id)}
                extra={
                  <>
                    <button
                      type="button"
                      className="mt-1 text-xs font-semibold text-sky-700 hover:underline"
                      aria-expanded={isOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpen(isOpen ? null : t.id);
                      }}
                    >
                      {isOpen ? "Ocultar explicación" : "¿Cómo funciona?"}
                    </button>
                    {isOpen && (
                      <div className="mt-2 space-y-1.5 rounded-lg bg-navy-50/70 p-3 text-xs leading-relaxed text-navy-700">
                        <p>
                          <span className="font-semibold text-navy-900">Cómo se juega: </span>
                          {t.guide.what}
                        </p>
                        <p>
                          <span className="font-semibold text-navy-900">Cuándo conviene: </span>
                          {t.guide.when}
                        </p>
                      </div>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
        <p className="text-xs text-navy-400">
          El total de partidos se calcula con los ajustes de abajo (grupos, clasificados…). «Mínimo por dupla» son los
          partidos que juega hasta la que queda primero fuera.
        </p>
      </div>
    </div>
  );
}

function ChoiceCard({
  active,
  title,
  subtitle,
  meta,
  badge,
  extra,
  onPick,
}: {
  active: boolean;
  title: string;
  subtitle: string;
  meta?: string;
  badge?: string;
  extra?: React.ReactNode;
  onPick: () => void;
}) {
  return (
    <div
      role="radio"
      aria-checked={active}
      tabIndex={0}
      onClick={onPick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick();
        }
      }}
      className={`cursor-pointer rounded-xl bg-white p-3.5 ring-1 transition-shadow ring-inset focus-visible:outline-2 focus-visible:outline-sky-500 ${active ? "shadow-sm ring-2 ring-navy-700" : "ring-navy-100 hover:ring-navy-300"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold text-navy-900">
          <span
            aria-hidden="true"
            className={`grid size-4 shrink-0 place-items-center rounded-full ring-1 ring-inset ${active ? "bg-navy-800 ring-navy-800" : "ring-navy-300"}`}
          >
            {active && <span className="size-1.5 rounded-full bg-white" />}
          </span>
          {title}
        </p>
        {badge && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-navy-600">{subtitle}</p>
      {meta && <p className="mt-1 text-xs font-medium text-navy-500">{meta}</p>}
      {extra}
    </div>
  );
}

function PresetCard({
  preset,
  active,
  teams,
  canDelete,
  onPick,
}: {
  preset: FormatPreset;
  active: boolean;
  teams: number;
  canDelete: boolean;
  onPick: () => void;
}) {
  const [pending, start] = useTransition();
  const [gone, setGone] = useState(false);
  if (gone) return null;
  const mismatch = preset.setup.kind === "definition" && preset.setup.teams !== teams;
  return (
    <ChoiceCard
      active={active}
      title={preset.name}
      badge="Federación"
      subtitle={preset.description ?? describeSetup(preset.setup)}
      meta={
        mismatch
          ? `Pensado para ${preset.setup.kind === "definition" ? preset.setup.teams : ""} duplas: revisa la vista previa`
          : preset.description
            ? describeSetup(preset.setup)
            : undefined
      }
      onPick={onPick}
      extra={
        canDelete && (
          <button
            type="button"
            disabled={pending}
            className="mt-1 text-xs font-medium text-red-700 hover:underline"
            onClick={(e) => {
              e.stopPropagation();
              if (!confirm(`¿Eliminar el formato «${preset.name}»? Las categorías que ya lo usan no cambian.`)) return;
              start(async () => {
                const r = await deleteFormatPreset(preset.id);
                if (r.ok) setGone(true);
              });
            }}
          >
            {pending ? "Eliminando…" : "Eliminar"}
          </button>
        )
      }
    />
  );
}

function SavePreset({ getSetup }: { getSetup: () => PresetSetup | null }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  if (!open) {
    return (
      <button type="button" className="text-sm font-semibold text-sky-700 hover:underline" onClick={() => setOpen(true)}>
        ☆ Guardar como formato de la federación
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-xl bg-sky-50/60 p-4 ring-1 ring-sky-100 ring-inset">
      <p className="text-sm font-semibold text-navy-900">Guardar como formato de la federación</p>
      <p className="text-xs text-navy-500">
        Queda en la lista para usarlo en cualquier categoría. Si partiste de una plantilla, se adapta a la cantidad de
        duplas de cada categoría.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Nombre, ej. Circuito Nacional – grupos de 4" className="input" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} placeholder="Descripción (opcional)" className="input" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={pending || name.trim().length < 3}
          onClick={() =>
            start(async () => {
              const setup = getSetup();
              if (!setup) return setMsg({ ok: false, text: "Primero arma un formato válido" });
              const r = await saveFormatPreset(name, description, JSON.stringify(setup));
              setMsg(r.ok ? { ok: true, text: r.message ?? "Guardado" } : { ok: false, text: r.error });
              if (r.ok) {
                setName("");
                setDescription("");
              }
            })
          }
        >
          {pending ? "Guardando…" : "Guardar formato"}
        </button>
        <button type="button" className="btn" onClick={() => setOpen(false)}>
          Cerrar
        </button>
        {msg && (
          <span role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-sky-700" : "text-red-700"}`}>
            {msg.ok ? "✓ " : ""}
            {msg.text}
          </span>
        )}
      </div>
    </div>
  );
}
