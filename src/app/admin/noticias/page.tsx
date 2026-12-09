import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getAllNews } from "@/lib/news";
import { formatNewsDate } from "@/lib/news-form";
import { PageTitle, PublishedBadge, SectionTitle } from "@/components/AdminUI";
import { createNews } from "../news-actions";
import { NewsForm } from "./NewsForm";

export const metadata = { title: "Noticias · Panel" };

export default async function AdminNewsPage() {
  const me = await getAdmin();
  if (!me || !can(me.grants, "news.manage")) notFound();
  const news = await getAllNews();

  return (
    <div className="space-y-8">
      <PageTitle eyebrow="Panel de administración" title="Noticias">
        <p className="mt-2 max-w-2xl text-sm text-navy-400">
          Las noticias publicadas aparecen en la página de inicio (las 4 más recientes) y en /noticias. Se crean como
          borrador: revisa y publica.
        </p>
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <section className="card">
          <SectionTitle title="Todas las noticias" />
          <ul className="space-y-2">
            {news.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/admin/noticias/${n.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-navy-100/70 px-4 py-3 transition-colors duration-150 hover:border-sky-200 hover:bg-sky-50/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-navy-900">{n.title}</span>
                    <span className="text-sm text-navy-400">
                      {formatNewsDate(n.published_on)}
                      {n.image_key ? " · con foto" : ""}
                    </span>
                  </span>
                  <PublishedBadge published={n.published} />
                </Link>
              </li>
            ))}
            {news.length === 0 && <li className="text-sm text-navy-400">Todavía no hay noticias.</li>}
          </ul>
        </section>

        <section className="card">
          <SectionTitle title="Nueva noticia" />
          <NewsForm action={createNews} submitLabel="Crear noticia" />
        </section>
      </div>
    </div>
  );
}
