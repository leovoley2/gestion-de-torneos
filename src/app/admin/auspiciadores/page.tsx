import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getAllSponsors, getSponsorWhatsapp } from "@/lib/sponsors";
import { sponsorLogoUrl } from "@/lib/sponsors-form";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageTitle, SectionTitle } from "@/components/AdminUI";
import {
  createSponsor,
  deleteSponsor,
  moveSponsor,
  setSponsorActive,
  setSponsorWhatsapp,
  updateSponsor,
} from "../sponsor-actions";
import { SponsorForm, WhatsappForm } from "./SponsorForms";

export const metadata = { title: "Auspiciadores · Panel" };

export default async function AdminSponsorsPage() {
  const me = await getAdmin();
  if (!me || !can(me.grants, "sponsors.manage")) notFound();
  const [sponsors, whatsapp] = await Promise.all([getAllSponsors(), getSponsorWhatsapp()]);

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Panel de administración" title="Auspiciadores">
        <p className="mt-2 max-w-2xl text-sm text-navy-400">
          Los auspiciadores visibles aparecen con su logo en la página de inicio, en este orden. Mientras no haya
          ninguno, la sección muestra espacios «Tu marca aquí» y el botón para escribirte por WhatsApp.
        </p>
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <section className="card">
          <SectionTitle title="Auspiciadores" />
          <ul className="space-y-3">
            {sponsors.map((s, i) => (
              <li key={s.id} className="rounded-xl border border-navy-100/70 p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-navy-50">
                    {s.logo_key ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={sponsorLogoUrl(s.id, s.logo_updated_at)} alt="" className="max-h-12 max-w-20 object-contain" />
                    ) : (
                      <span className="text-xs text-navy-400">Sin logo</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-navy-900">{s.name}</span>
                    <span className="block truncate text-sm text-navy-400">{s.url ?? "Sin enlace"}</span>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.active ? "bg-sky-50 text-sky-700" : "bg-navy-50 text-navy-500"}`}
                  >
                    {s.active ? "Visible" : "Oculto"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={moveSponsor.bind(null, s.id, -1)}>
                    <button className="btn px-3 py-1.5 text-sm" disabled={i === 0} aria-label={`Subir ${s.name}`}>
                      ↑
                    </button>
                  </form>
                  <form action={moveSponsor.bind(null, s.id, 1)}>
                    <button
                      className="btn px-3 py-1.5 text-sm"
                      disabled={i === sponsors.length - 1}
                      aria-label={`Bajar ${s.name}`}
                    >
                      ↓
                    </button>
                  </form>
                  <form action={setSponsorActive.bind(null, s.id, !s.active)}>
                    <button className="btn px-3 py-1.5 text-sm">{s.active ? "Ocultar" : "Mostrar"}</button>
                  </form>
                  <ConfirmButton action={deleteSponsor.bind(null, s.id)} message={`¿Borrar a ${s.name}? No se puede deshacer.`}>
                    Borrar
                  </ConfirmButton>
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-sky-700">Editar</summary>
                  <div className="mt-3">
                    <SponsorForm
                      action={updateSponsor.bind(null, s.id)}
                      defaults={{ name: s.name, url: s.url }}
                      submitLabel="Guardar cambios"
                    />
                  </div>
                </details>
              </li>
            ))}
            {sponsors.length === 0 && <li className="text-sm text-navy-400">Todavía no hay auspiciadores.</li>}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="card">
            <SectionTitle title="Nuevo auspiciador" />
            <SponsorForm action={createSponsor} submitLabel="Agregar auspiciador" resetOnSuccess />
          </section>
          <section className="card">
            <SectionTitle title="Contacto" />
            <WhatsappForm action={setSponsorWhatsapp} current={whatsapp} />
          </section>
        </div>
      </div>
    </div>
  );
}
