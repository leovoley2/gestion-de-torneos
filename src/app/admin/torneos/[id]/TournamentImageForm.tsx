"use client";

import { useActionState } from "react";
import { shrinkImage } from "@/lib/shrink-image";
import { MAX_UPLOAD_BYTES, tooBigMessage } from "@/lib/upload-limits";
import { removeTournamentImage, setTournamentImage, type ImageResult } from "../../tournament-image-actions";
import { ConfirmButton } from "@/components/ConfirmButton";

/** Imagen del torneo (logo o foto) que se ve en el círculo de «Próximas etapas» de la página de inicio. */
export function TournamentImageForm({ id, imageUrl }: { id: string; imageUrl: string | null }) {
  const [state, formAction, pending] = useActionState(async (prev: ImageResult, fd: FormData): Promise<ImageResult> => {
    const file = fd.get("image");
    if (file instanceof File && file.size > 0) {
      // Se ve en un círculo pequeño: 600 px de lado mayor bastan y pesan muy poco.
      const small = await shrinkImage(file, 600);
      if (small.size > MAX_UPLOAD_BYTES) return { ok: false, error: tooBigMessage(small.size) };
      fd.set("image", small);
    }
    return setTournamentImage(id, prev, fd);
  }, null);

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="text-base font-semibold text-navy-900">Imagen del torneo</h2>
        <p className="mt-1 text-sm text-navy-500">
          Logo o foto. Se ve en el círculo de «Próximas etapas» en la página de inicio; sin imagen se muestra la pelota.
        </p>
      </div>
      <div className="flex items-center gap-4">
        <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-sky-500 bg-white">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="Imagen actual del torneo" className="size-full object-cover" />
          ) : (
            <span className="text-xs text-navy-400">Sin imagen</span>
          )}
        </span>
        <form action={formAction} className="min-w-0 flex-1 space-y-2">
          <input name="image" type="file" required accept="image/jpeg,image/png,image/webp" className="input" />
          <button className="btn-primary w-full" disabled={pending}>
            {pending ? "Subiendo…" : imageUrl ? "Cambiar imagen" : "Subir imagen"}
          </button>
        </form>
      </div>
      <p className="text-xs text-navy-400">JPG, PNG o WEBP. Se achica sola antes de subirla; queda mejor si es cuadrada.</p>
      {state && (
        <p role="status" className={`text-sm font-medium ${state.ok ? "text-sky-700" : "text-red-700"}`}>
          {state.ok ? state.message : state.error}
        </p>
      )}
      {imageUrl && (
        <ConfirmButton action={removeTournamentImage.bind(null, id)} message="¿Quitar la imagen del torneo?">
          Quitar imagen
        </ConfirmButton>
      )}
    </div>
  );
}
