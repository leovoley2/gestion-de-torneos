import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { can } from "@/lib/permissions";
import { getNews } from "@/lib/news";
import { newsImageUrl } from "@/lib/news-form";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageTitle, PublishedBadge, SectionTitle } from "@/components/AdminUI";
import { deleteNews, removeNewsImage, setNewsPublished, updateNews } from "../../news-actions";
import { NewsForm } from "../NewsForm";

export const metadata = { title: "Noticia · Panel" };

export default async function AdminNewsItem({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getAdmin();
  if (!me || !can(me.grants, "news.manage") || !isUuid(id)) notFound();
  const n = await getNews(id);
  if (!n) notFound();

  return (
    <div className="space-y-6">
      <PageTitle
        back={{ href: "/admin/noticias", label: "Noticias" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {n.title} <PublishedBadge published={n.published} />
          </span>
        }
        actions={
          <>
            {n.published && (
              <Link href={`/noticias/${n.id}`} className="btn" target="_blank">
                Ver público ↗
              </Link>
            )}
            <form action={setNewsPublished.bind(null, n.id, !n.published)}>
              <button className={n.published ? "btn" : "btn-primary"}>{n.published ? "Despublicar" : "Publicar"}</button>
            </form>
          </>
        }
      >
        <p className="mt-2 text-sm text-navy-400">
          {n.published ? "Visible en la página de inicio y en /noticias." : "Borrador: solo los administradores la ven."}
        </p>
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card">
          <SectionTitle title="Contenido" />
          <NewsForm
            action={updateNews.bind(null, n.id)}
            defaults={{ title: n.title, summary: n.summary, body: n.body, published_on: n.published_on }}
            submitLabel="Guardar cambios"
          />
        </section>

        <div className="space-y-6">
          <section className="card">
            <SectionTitle title="Foto" hint="Se ve en la tarjeta de inicio y en la noticia." />
            {n.image_key ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={newsImageUrl(n.id, n.image_updated_at)} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
                <form action={removeNewsImage.bind(null, n.id)} className="mt-3">
                  <button className="btn w-full">Quitar foto</button>
                </form>
              </>
            ) : (
              <p className="text-sm text-navy-400">Sin foto. Súbela desde «Cambiar foto».</p>
            )}
          </section>
          <div className="rounded-2xl border border-red-100 bg-red-50/40 p-5">
            <h2 className="text-sm font-semibold text-red-800">Zona de riesgo</h2>
            <p className="mt-1 mb-3 text-sm text-red-700/80">Borrar la noticia no se puede deshacer.</p>
            <ConfirmButton action={deleteNews.bind(null, n.id)} message="¿Borrar esta noticia? No se puede deshacer.">
              Borrar noticia
            </ConfirmButton>
          </div>
        </div>
      </div>
    </div>
  );
}
