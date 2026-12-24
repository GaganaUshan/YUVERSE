import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ShareButton } from "@/components/ui/ShareButton";
import { BookCard } from "@/components/books/BookCard";
import { EmptyState } from "@/components/ui/Feedback";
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
      <div style={{ marginBottom: "1.5rem" }}>
        <Link
          href={series.universe ? `/universes/${series.universe.slug}` : "/series"}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: "0.8rem",
            color: "var(--text-secondary)",
          }}
        >
          <ArrowLeft size={14} />
          {series.universe ? `Back to ${series.universe.name}` : "All Book Series"}
        </Link>
      </div>

      <div className={styles.sectionHead}>
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <Badge tone="gold">{series.universe?.name ?? "Book Series"}</Badge>
            <Badge tone="neutral">
              {books.length} {books.length === 1 ? "Volume" : "Volumes"}
            </Badge>
          </div>
          <h1 className={styles.sectionTitle} style={{ marginTop: "0.75rem" }}>
            {series.name}
          </h1>
          {series.description && <p className={styles.sectionSubtitle}>{series.description}</p>}
        </div>
        <ShareButton
          title={series.name}
          text={`Explore the ${series.name} book series on Yuverse`}
          path={`/series/${series.slug}`}
        />
      </div>

      {books.length > 0 ? (
        <div className={styles.bookGrid}>
          {books.map((book) => (
            <div key={book.id} style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {book.series && (
                <div>
                  <Badge tone="gold">Book {book.series.sequence_number}</Badge>
                </div>
              )}
              <BookCard book={book} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No Volumes Assigned to This Series Yet"
          description="Edit a published book in Admin CMS → Books and assign it to this series to display it here."
        />
      )}
    </div>
  );
}
