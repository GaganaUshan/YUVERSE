import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { BookCard } from "@/components/books/BookCard";
import { getPublicSeriesBySlug } from "@/services/public/queries";
import styles from "../../public.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { series } = await getPublicSeriesBySlug(slug);
  return { title: series ? `${series.name} Series` : "Series Not Found" };
}

export default async function SeriesDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { series, books } = await getPublicSeriesBySlug(slug);
  if (!series) notFound();

  return (
    <div className={`container ${styles.section}`}>
      <div className={styles.sectionHead}>
        <div>
          <Badge tone="gold">{series.universe?.name ?? "Book Series"}</Badge>
          <h1 className={styles.sectionTitle} style={{ marginTop: "0.75rem" }}>
            {series.name}
          </h1>
          <p className={styles.sectionSubtitle}>{series.description}</p>
        </div>
      </div>

      <div className={styles.bookGrid}>
        {books.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  );
}
