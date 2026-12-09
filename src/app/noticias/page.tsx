import Link from "next/link";
import { getPublishedNews } from "@/lib/news";
import { formatNewsDate, newsImageUrl } from "@/lib/news-form";
import { SiteFooter, SiteHeader } from "@/components/Brand";

export const revalidate = 300;
export const metadata = { title: "Noticias · Vóley Playa" };

export default async function NewsListPage() {
  const news = await getPublishedNews(60);
  return (
    <>
      <SiteHeader>
        <Link href="/" className="text-sm font-medium text-sky-200 transition-colors duration-150 hover:text-white">
          ← Inicio
        </Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">Noticias</h1>
      </SiteHeader>
      <main className="mx-auto -mt-6 max-w-6xl px-4 sm:px-6">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((n) => (
            <li key={n.id}>
              <Link href={`/noticias/${n.id}`} className="card-link block h-full overflow-hidden p-0">
                {n.image_key && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={newsImageUrl(n.id, n.image_updated_at)} alt="" className="aspect-[16/9] w-full object-cover" />
                )}
                <span className="block p-5">
                  <span className="text-xs text-navy-400">{formatNewsDate(n.published_on)}</span>
                  <span className="mt-1 block text-lg leading-snug font-semibold text-navy-900">{n.title}</span>
                  <span className="mt-2 block text-sm text-navy-500">{n.summary}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {news.length === 0 && <p className="card text-center text-navy-400">Todavía no hay noticias publicadas.</p>}
      </main>
      <SiteFooter />
    </>
  );
}
