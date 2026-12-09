"use client";

import { useActionState } from "react";
import { shrinkImage } from "@/lib/shrink-image";
import { MAX_UPLOAD_BYTES, tooBigMessage } from "@/lib/upload-limits";
import type { NewsResult } from "../news-actions";

interface Defaults {
  title: string;
  summary: string;
  body: string | null;
  published_on: string;
}

/** Formulario de noticia (nueva o edición). Muestra el error o la confirmación que devuelve la acción. */
export function NewsForm({
  action,
  defaults,
  submitLabel,
}: {
  action: (prev: NewsResult, fd: FormData) => Promise<NewsResult>;
  defaults?: Defaults;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(async (prev: NewsResult, fd: FormData): Promise<NewsResult> => {
    const file = fd.get("image");
    if (file instanceof File && file.size > 0) {
      // Lado mayor 1600 px: nítida en la noticia y liviana (≈200–500 KB).
      const small = await shrinkImage(file, 1600);
      if (small.size > MAX_UPLOAD_BYTES) return { ok: false, error: tooBigMessage(small.size) };
      fd.set("image", small);
    }
    return action(prev, fd);
  }, null);
  return (
    <form action={formAction} className="space-y-4">
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Título</span>
        <input name="title" required minLength={3} maxLength={140} defaultValue={defaults?.title} className="input" />
      </label>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Resumen</span>
        <textarea
          name="summary"
          required
          minLength={3}
          maxLength={400}
          rows={2}
          defaultValue={defaults?.summary}
          className="input"
        />
        <span className="mt-1 block text-xs text-navy-400">Se ve en la tarjeta de la página de inicio.</span>
      </label>
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Texto completo (opcional)</span>
        <textarea name="body" maxLength={8000} rows={6} defaultValue={defaults?.body ?? ""} className="input" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-navy-700">Fecha</span>
          <input name="published_on" type="date" defaultValue={defaults?.published_on} className="input" />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block font-medium text-navy-700">{defaults ? "Cambiar foto" : "Foto (opcional)"}</span>
          <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
          <span className="mt-1 block text-xs text-navy-400">JPG, PNG o WEBP. Se achica sola antes de subirla.</span>
        </label>
      </div>
      {state && (
        <p role="status" className={`text-sm font-medium ${state.ok ? "text-sky-700" : "text-red-700"}`}>
          {state.ok ? state.message : state.error}
        </p>
      )}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
