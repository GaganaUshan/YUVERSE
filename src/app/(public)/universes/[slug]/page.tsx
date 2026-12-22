import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { BookCard } from "@/components/books/BookCard";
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
  const { universe, books, characters } = await getPublicUniverseBySlug(slug);
  if (!universe) notFound();

  return (
    <div className={`container ${styles.section}`}>
      <Card variant="translucent" padding="lg">
        <Badge tone="gold">Fictional Universe</Badge>
        <h1 style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.5rem)", marginTop: "0.75rem", color: "var(--accent-gold-light)" }}>
          {universe.name}
        </h1>
        {universe.tagline && (
          <p style={{ marginTop: "0.5rem", fontSize: "1.15rem", fontFamily: "var(--font-serif)", color: "var(--text-primary)" }}>
            {universe.tagline}
          </p>
        )}
        <p className={styles.bodyCopy} style={{ marginTop: "1.25rem", maxWidth: "780px" }}>
          {universe.description}
        </p>
      </Card>

      <section style={{ marginTop: "4rem" }}>
        <p className={styles.eyebrow}>✦ Chronicles</p>
        <h2 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
          Books in This Universe ({books.length})
        </h2>
        <div className={styles.bookGrid}>
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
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
