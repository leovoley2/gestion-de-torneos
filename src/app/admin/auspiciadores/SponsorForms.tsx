"use client";

import { useActionState } from "react";
import { shrinkImage } from "@/lib/shrink-image";
import { MAX_UPLOAD_BYTES, tooBigMessage } from "@/lib/upload-limits";
import type { SponsorResult } from "../sponsor-actions";

type Action = (prev: SponsorResult, fd: FormData) => Promise<SponsorResult>;

/** Achica el logo en el navegador (lado mayor 500 px) antes de enviarlo. */
function withSmallLogo(action: Action): Action {
  return async (prev, fd) => {
    const file = fd.get("logo");
    if (file instanceof File && file.size > 0) {
      const small = await shrinkImage(file, 500, 0.9);
      if (small.size > MAX_UPLOAD_BYTES) return { ok: false, error: tooBigMessage(small.size) };
      fd.set("logo", small);
    }
    return action(prev, fd);
  };
}

function Status({ state }: { state: SponsorResult }) {
  if (!state) return null;
  return (
    <p role="status" className={`text-sm font-medium ${state.ok ? "text-sky-700" : "text-red-700"}`}>
      {state.ok ? state.message : state.error}
    </p>
  );
}

/** Nuevo auspiciador o edición de uno existente (nombre, enlace y logo). */
export function SponsorForm({
  action,
  defaults,
  submitLabel,
  resetOnSuccess = false,
}: {
  action: Action;
  defaults?: { name: string; url: string | null };
  submitLabel: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(withSmallLogo(action), null);
  return (
    <form action={formAction} className="space-y-3" key={resetOnSuccess && state?.ok ? state.message : undefined}>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Nombre</span>
        <input name="name" required minLength={2} maxLength={80} defaultValue={defaults?.name} className="input" />
      </label>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Enlace (opcional)</span>
        <input
          name="url"
          maxLength={300}
          defaultValue={defaults?.url ?? ""}
          placeholder="marca.com o instagram.com/marca"
          className="input"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">{defaults ? "Cambiar logo" : "Logo"}</span>
        <input name="logo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
        <span className="mt-1 block text-xs text-navy-400">PNG con fondo transparente queda mejor. Se achica solo.</span>
      </label>
      <Status state={state} />
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}

/** Número de WhatsApp del botón «Quiero auspiciar». */
export function WhatsappForm({ action, current }: { action: Action; current: string | null }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="space-y-3">
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">WhatsApp de contacto</span>
        <input
          name="whatsapp"
          inputMode="tel"
          defaultValue={current ? `+${current}` : ""}
          placeholder="+51 999 888 777"
          className="input"
        />
        <span className="mt-1 block text-xs text-navy-400">
          Las marcas que toquen «Quiero auspiciar» te escriben a este número. Vacío = sin botón.
        </span>
      </label>
      <Status state={state} />
      <button className="btn w-full" disabled={pending}>
        {pending ? "Guardando…" : "Guardar número"}
      </button>
    </form>
  );
}
