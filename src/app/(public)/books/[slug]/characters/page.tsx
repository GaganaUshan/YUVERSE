import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { getPublicBookBySlug } from "@/services/public/queries";
import styles from "../../../public.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { book } = await getPublicBookBySlug(slug);
  return {
    title: book ? `Characters — ${book.title}` : "Characters",
  };
}

export default async function BookCharactersPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { book, characters } = await getPublicBookBySlug(slug);
  if (!book) notFound();

  return (
    <div className={`container ${styles.section}`}>
      <Link
        href={`/books/${book.slug}`}
        style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "1.5rem" }}
      >
        <ArrowLeft size={15} /> Back to {book.title}
      </Link>

      <div className={styles.sectionHead}>
        <div>
          <p className={styles.eyebrow}>✦ Character Encyclopedia</p>
          <h1 className={styles.sectionTitle}>{book.title}</h1>
          <p className={styles.sectionSubtitle}>
            Explore the characters, zodiac signs, elemental affinities, and spoiler-guarded lore of this volume.
          </p>
        </div>
      </div>

      {characters.length === 0 ? (
        <EmptyState
          title="No Characters Published Yet"
          description="Characters linked to this book in the CMS will appear here automatically."
        />
      ) : (
        <div className={styles.cardGrid3}>
          {characters.map((c) => (
            <Card key={c.id} variant="surface" padding="md">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Badge tone="gold">{c.role}</Badge>
                {c.is_spoiler && <Badge tone="warning">Spoiler</Badge>}
              </div>
              <h2 style={{ fontSize: "1.6rem", marginTop: "0.85rem", color: "var(--accent-gold-light)" }}>
                {c.name}
              </h2>
              {(c.zodiac_sign || c.element) && (
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                  {[c.zodiac_sign, c.element].filter(Boolean).join(" • ")}
                </p>
              )}
              <p className={styles.bodyCopy} style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>
                {c.short_description}
              </p>
              <div style={{ marginTop: "1.25rem" }}>
                <Button href={`/characters/${c.slug}`} variant="outline" size="sm">
                  Open Character Profile <ArrowRight size={14} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
