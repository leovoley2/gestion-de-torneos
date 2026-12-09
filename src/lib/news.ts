import "server-only";
import { sql } from "@/lib/db";

export interface News {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  published_on: string; // AAAA-MM-DD
  published: boolean;
  image_key: string | null;
  image_type: string | null;
  image_updated_at: Date | null;
  created_at: Date;
}

const COLS = sql`id, title, summary, body, published_on::text, published, image_key, image_type, image_updated_at, created_at`;

/** Noticias publicadas, de la más reciente a la más antigua. */
export function getPublishedNews(limit = 20): Promise<News[]> {
  return sql<News[]>`
    select ${COLS} from news where published
    order by published_on desc, created_at desc limit ${limit}`;
}

/** Todas (panel), las borradores incluidas. */
export function getAllNews(): Promise<News[]> {
  return sql<News[]>`select ${COLS} from news order by published_on desc, created_at desc`;
}

export async function getNews(id: string): Promise<News | null> {
  const [n] = await sql<News[]>`select ${COLS} from news where id = ${id}`;
  return n ?? null;
}
