import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ShareButton } from "@/components/ui/ShareButton";
import { BookCard } from "@/components/books/BookCard";
import { SeriesCard } from "@/components/books/SeriesCard";
import { EmptyState } from "@/components/ui/Feedback";
import { getPublicUniverseBySlug } from "@/services/public/queries";
import styles from "../../public.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { universe } = await getPublicUniverseBySlug(slug);
  return { title: universe ? universe.name : "Universe Not Found" };
}

export default async function UniverseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { universe, series, books, characters } = await getPublicUniverseBySlug(slug);
  if (!universe) notFound();

  return (
    <div className={`container ${styles.section}`}>
      <Card variant="translucent" padding="lg">
        {universe.banner_url && (
          <div
            style={{
              position: "relative",
              width: "100%",
              height: 240,
              borderRadius: 12,
              overflow: "hidden",
              marginBottom: "1.5rem",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <Image
              src={universe.banner_url}
              alt={universe.name}
              fill
              sizes="(max-width: 960px) 100vw, 1180px"
              style={{ objectFit: "cover" }}
              priority
            />
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
            <Badge tone="gold">Fictional Universe</Badge>
            <Badge tone="neutral">
              {series.length} {series.length === 1 ? "Series" : "Series"}
            </Badge>
            <Badge tone="neutral">
              {books.length} {books.length === 1 ? "Book" : "Books"}
            </Badge>
          </div>
          <ShareButton
            title={universe.name}
            text={`Explore the ${universe.name} universe on Yuverse`}
            path={`/universes/${universe.slug}`}
          />
        </div>
        <h1 style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.5rem)", marginTop: "0.75rem", color: "var(--accent-gold-light)" }}>
          {universe.name}
        </h1>
        {universe.tagline && (
          <p style={{ marginTop: "0.5rem", fontSize: "1.15rem", fontFamily: "var(--font-serif)", color: "var(--text-primary)" }}>
            {universe.tagline}
          </p>
        )}
        {universe.description && (
          <p className={styles.bodyCopy} style={{ marginTop: "1.25rem", maxWidth: "780px" }}>
            {universe.description}
          </p>
        )}
      </Card>

      {/* Book Series inside this Universe */}
      <section style={{ marginTop: "4rem" }}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.eyebrow}>✦ Multi-Volume Chronicles</p>
            <h2 className={styles.sectionTitle}>Book Series ({series.length})</h2>
          </div>
          <Button href="/series" variant="outline" size="sm">
            All Series <ArrowRight size={14} />
          </Button>
        </div>
        {series.length > 0 ? (
          <div className={styles.cardGrid3}>
            {series.map((s) => (
              <SeriesCard key={s.id} series={s} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No Series Linked Yet"
            description="Assign a book series to this universe in Admin CMS → Book Series to showcase it here."
          />
        )}
      </section>

      {/* Books inside this Universe */}
      <section style={{ marginTop: "4rem" }}>
        <p className={styles.eyebrow}>✦ Published Volumes</p>
        <h2 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
          Books in This Universe ({books.length})
        </h2>
        {books.length > 0 ? (
          <div className={styles.bookGrid}>
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No Published Books Yet"
            description="Published books assigned to this universe or its series will appear here automatically."
          />
        )}
      </section>

      {characters.length > 0 && (
        <section style={{ marginTop: "4rem" }}>
          <p className={styles.eyebrow}>✦ Character Archive</p>
          <h2 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
            Notable Figures ({characters.length})
          </h2>
          <div className={styles.cardGrid3}>
            {characters.map((c) => (
              <Card key={c.id} variant="surface" padding="md">
                <Badge tone="gold">{c.role}</Badge>
                <h3 style={{ fontSize: "1.4rem", marginTop: "0.75rem" }}>{c.name}</h3>
                <p className={styles.bodyCopy} style={{ marginTop: "0.5rem", fontSize: "0.88rem" }}>
                  {c.short_description}
                </p>
                <div style={{ marginTop: "1rem" }}>
                  <Button href={`/characters/${c.slug}`} variant="ghost" size="sm">
                    View Dossier <ArrowRight size={14} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
