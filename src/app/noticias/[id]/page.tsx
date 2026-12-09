import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/data";
import { getNews } from "@/lib/news";
import { formatNewsDate, newsImageUrl } from "@/lib/news-form";
import { SiteFooter, SiteHeader } from "@/components/Brand";

// En caché; cada cambio en el panel la invalida (revalidatePath).
export const revalidate = 300;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = isUuid(id) ? await getNews(id) : null;
  return { title: n?.published ? `${n.title} · Vóley Playa` : "Noticia · Vóley Playa" };
}

export default async function NewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const n = await getNews(id);
  // Un borrador responde 404 aunque se conozca el enlace.
  if (!n || !n.published) notFound();

  return (
    <>
      <SiteHeader>
        <Link href="/noticias" className="text-sm font-medium text-sky-200 transition-colors duration-150 hover:text-white">
          ← Noticias
        </Link>
        <p className="mt-3 text-sm text-sky-200">{formatNewsDate(n.published_on)}</p>
        <h1 className="mt-1 max-w-3xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">{n.title}</h1>
      </SiteHeader>
      <main className="mx-auto -mt-6 max-w-3xl px-4 sm:px-6">
        <article className="card space-y-4">
          {n.image_key && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={newsImageUrl(n.id, n.image_updated_at)} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
          )}
          <p className="text-lg text-navy-700">{n.summary}</p>
          {n.body
            ?.split(/\n{2,}/)
            .map((p, i) => (
              <p key={i} className="whitespace-pre-line text-navy-800">
                {p}
              </p>
            ))}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
