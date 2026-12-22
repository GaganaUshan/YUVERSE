import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, ShoppingBag, Sparkles, Star } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BookCard } from "@/components/books/BookCard";
import { getPublicBookBySlug } from "@/services/public/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "../../public.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { book } = await getPublicBookBySlug(slug);
  if (!book) return { title: "Publication Not Found" };
  return {
    title: book.seo_title || book.title,
    description: book.seo_description || book.short_description || undefined,
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { book, reviews, characters, moreByAuthor } = await getPublicBookBySlug(slug);

  if (!book) notFound();

  const primaryAuthor = book.authors[0];

  return (
    <div className={`container ${styles.section}`}>
      <div style={{ marginBottom: "2rem" }}>
        <Link
          href="/catalogue"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "0.85rem",
            color: "var(--text-secondary)",
          }}
        >
          <ArrowLeft size={15} /> Back to Catalogue
        </Link>
      </div>

      {/* Explora-inspired Book Detail Composition */}
      <div className={styles.bookDetailGrid}>
        <div>
          <div
            style={{
              position: "relative",
              aspectRatio: "2 / 3",
              borderRadius: "var(--radius-lg)",
              overflow: "hidden",
              border: "1px solid var(--accent-gold-border)",
              boxShadow: "var(--shadow-lg), var(--shadow-gold)",
              background:
                "radial-gradient(circle at 50% 25%, rgba(215, 189, 121, 0.22), transparent 55%), linear-gradient(160deg, #211a30, #100d1b)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "2rem",
            }}
          >
            {book.cover_image_url ? (
              <Image
                src={book.cover_image_url}
                alt={book.title}
                fill
                sizes="340px"
                style={{ objectFit: "cover" }}
                priority
              />
            ) : (
              <>
                <span style={{ color: "var(--accent-gold)", fontSize: "1.5rem", marginBottom: "1rem" }}>✦</span>
                <p style={{ fontSize: "0.7rem", letterSpacing: "0.2em", color: "var(--accent-gold-light)" }}>
                  {book.edition.toUpperCase()}
                </p>
                <h2 style={{ fontSize: "2rem", marginTop: "0.75rem" }}>{book.title}</h2>
                {primaryAuthor && (
                  <p style={{ marginTop: "1rem", fontSize: "0.75rem", letterSpacing: "0.2em", color: "var(--text-secondary)" }}>
                    {primaryAuthor.pen_name.toUpperCase()}
                  </p>
                )}
              </>
            )}
          </div>

          <div className={styles.metaSpecList}>
            {book.isbn && <span><strong>ISBN:</strong> {book.isbn}</span>}
            {book.publication_date && <span><strong>Publication Date:</strong> {book.publication_date}</span>}
            {book.page_count && <span><strong>Pages:</strong> {book.page_count}</span>}
            <span><strong>Edition:</strong> {book.edition}</span>
            <span><strong>Language:</strong> {book.language}</span>
            {book.series && (
              <span>
                <strong>Series:</strong>{" "}
                <Link href={`/series/${book.series.slug}`} style={{ color: "var(--accent-gold-light)" }}>
                  {book.series.name} (Book {book.series.sequence_number})
                </Link>
              </span>
            )}
            {book.universe && (
              <span>
                <strong>Universe:</strong>{" "}
                <Link href={`/universes/${book.universe.slug}`} style={{ color: "var(--accent-gold-light)" }}>
                  {book.universe.name}
                </Link>
              </span>
            )}
          </div>
        </div>

        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
            {book.genres.map((g) => (
              <Link key={g.id} href={`/catalogue?genre=${g.slug}`}>
                <Badge tone="gold">{g.name}</Badge>
              </Link>
            ))}
          </div>

          <h1 style={{ fontSize: "clamp(2.25rem, 4vw, 3.25rem)", color: "var(--accent-gold-light)" }}>
            {book.title}
          </h1>
          {book.subtitle && (
            <p style={{ marginTop: "0.4rem", fontSize: "1.1rem", color: "var(--text-secondary)", fontFamily: "var(--font-serif)" }}>
              {book.subtitle}
            </p>
          )}

          <p style={{ marginTop: "0.75rem", fontSize: "0.95rem", color: "var(--text-primary)" }}>
            By{" "}
            {book.authors.map((a, idx) => (
              <span key={a.id}>
                <Link href={`/authors/${a.slug}`} style={{ color: "var(--accent-gold-light)", textDecoration: "underline" }}>
                  {a.pen_name}
                </Link>
                {idx < book.authors.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>

          <div
            style={{
              marginTop: "1.5rem",
              padding: "1.1rem 1.4rem",
              borderRadius: "var(--radius-md)",
              background: "var(--bg-surface)",
              border: "1px solid var(--accent-gold-border)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
            }}
          >
            <div>
              <p style={{ fontSize: "0.72rem", letterSpacing: "0.14em", color: "var(--text-muted)", textTransform: "uppercase" }}>
                Digital Edition (Online Reader + PDF &amp; EPUB)
              </p>
              <p style={{ fontSize: "1.35rem", fontFamily: "var(--font-serif)", color: "var(--accent-gold-light)", marginTop: "4px" }}>
                {book.priceLkr !== null ? formatCurrency(book.priceLkr, "LKR") : "—"}
                <span style={{ marginInline: "0.75rem", opacity: 0.4 }}>|</span>
                {book.priceUsd !== null ? formatCurrency(book.priceUsd, "USD") : "—"}
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <Button href={`/login?redirect=/books/${book.slug}`} variant="primary">
                <ShoppingBag size={16} /> Purchase Edition
              </Button>
              <Button href={`/books/${book.slug}/characters`} variant="outline">
                <Sparkles size={15} /> Characters ({characters.length})
              </Button>
            </div>
          </div>

          <div style={{ marginTop: "1.75rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            {(book.full_synopsis ?? book.short_description ?? "").split("\n\n").map((para, i) => (
              <p key={i} className={styles.bodyCopy}>
                {para}
              </p>
            ))}
          </div>

          <div style={{ marginTop: "1.5rem", display: "flex", alignItems: "center", gap: "0.75rem", fontSize: "0.85rem", color: "var(--accent-gold)" }}>
            <BookOpen size={16} />
            <span>Free 5-chapter online preview reader opens in Phase 4 (`/read/{book.slug}`).</span>
          </div>
        </div>
      </div>

      {/* Reader Reviews Section */}
      {reviews.length > 0 && (
        <section style={{ marginTop: "5rem" }}>
          <p className={styles.eyebrow}>✦ Reader Reflections</p>
          <h2 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
            Reviews
          </h2>
          <div className={styles.cardGrid3}>
            {reviews.map((rev) => (
              <Card key={rev.id} variant="translucent" padding="md">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
                  <span style={{ color: "var(--accent-gold)", display: "inline-flex", gap: "2px" }}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} size={14} fill="currentColor" />
                    ))}
                  </span>
                  {rev.is_verified_purchase && <Badge tone="success">Verified</Badge>}
                </div>
                {rev.title && <h3 style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>{rev.title}</h3>}
                <p className={styles.bodyCopy} style={{ fontSize: "0.9rem" }}>
                  “{rev.body}”
                </p>
                <p style={{ marginTop: "1rem", fontSize: "0.78rem", color: "var(--accent-gold-light)" }}>
                  — {rev.reviewer_name}
                </p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Character Encyclopedia Preview */}
      {characters.length > 0 && (
        <section style={{ marginTop: "5rem" }}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>✦ Dramatis Personae</p>
              <h2 className={styles.sectionTitle}>Characters</h2>
            </div>
            <Button href={`/books/${book.slug}/characters`} variant="orbital" size="sm">
              Full Character Encyclopedia <ArrowRight size={14} />
            </Button>
          </div>
          <div className={styles.cardGrid3}>
            {characters.slice(0, 3).map((char) => (
              <Card key={char.id} variant="surface" padding="md">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Badge tone="gold">{char.role}</Badge>
                  {char.zodiac_sign && (
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {char.zodiac_sign} • {char.element}
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: "1.45rem", marginTop: "0.75rem" }}>{char.name}</h3>
                <p className={styles.bodyCopy} style={{ marginTop: "0.5rem", fontSize: "0.88rem" }}>
                  {char.short_description}
                </p>
                <div style={{ marginTop: "1rem" }}>
                  <Button href={`/characters/${char.slug}`} variant="ghost" size="sm">
                    View Dossier <ArrowRight size={14} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Author Spotlight */}
      {primaryAuthor && (
        <section style={{ marginTop: "5rem" }}>
          <p className={styles.eyebrow}>✦ Author</p>
          <Card variant="surface" padding="lg">
            <div className={styles.authorRow}>
              <div className={styles.avatarCircle} aria-hidden="true">
                {primaryAuthor.pen_name.charAt(0)}
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: "1.75rem", color: "var(--accent-gold-light)" }}>
                  {primaryAuthor.pen_name}
                </h2>
                <p className={styles.bodyCopy} style={{ marginTop: "0.5rem" }}>
                  {primaryAuthor.short_bio}
                </p>
                <div style={{ marginTop: "1rem" }}>
                  <Button href={`/authors/${primaryAuthor.slug}`} variant="orbital" size="sm">
                    Learn More <ArrowRight size={14} />
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </section>
      )}

      {/* More By Author */}
      {moreByAuthor.length > 0 && (
        <section style={{ marginTop: "5rem" }}>
          <h2 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
            More By {primaryAuthor?.pen_name}
          </h2>
          <div className={styles.bookGrid}>
            {moreByAuthor.map((b) => (
              <BookCard key={b.id} book={b} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
