import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ShareButton } from "@/components/ui/ShareButton";
import { BookCard } from "@/components/books/BookCard";
import { getPublicAuthorBySlug } from "@/services/public/queries";
import styles from "../../public.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { author } = await getPublicAuthorBySlug(slug);
  return { title: author ? author.pen_name : "Author Not Found" };
}

export default async function AuthorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { author, books } = await getPublicAuthorBySlug(slug);
  if (!author) notFound();

  return (
    <div className={`container ${styles.section}`}>
      <Card variant="translucent" padding="lg">
        <div className={styles.authorRow}>
          <div className={styles.avatarCircle} style={{ width: "96px", height: "96px", fontSize: "2.2rem" }}>
            {author.portrait_url ? (
              <Image
                src={author.portrait_url}
                alt={author.pen_name}
                width={96}
                height={96}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span aria-hidden="true">{author.pen_name.charAt(0)}</span>
            )}
          </div>
          <div>
            <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
              {author.is_verified && <Badge tone="info">Verified Author</Badge>}
              {author.country && <Badge tone="gold">{author.country}</Badge>}
            </div>
            <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", color: "var(--accent-gold-light)" }}>
              {author.pen_name}
            </h1>
          </div>
          <div style={{ marginLeft: "auto" }}>
            <ShareButton
              title={author.pen_name}
              text={`Explore books by ${author.pen_name} on Yuverse`}
              path={`/authors/${author.slug}`}
            />
          </div>
        </div>
        <p className={styles.bodyCopy} style={{ marginTop: "1.5rem", maxWidth: "780px" }}>
          {author.full_bio || author.short_bio}
        </p>
      </Card>

      <section style={{ marginTop: "4rem" }}>
        <p className={styles.eyebrow}>✦ Bibliography</p>
        <h2 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
          Published Works ({books.length})
        </h2>
        <div className={styles.bookGrid}>
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>
    </div>
  );
}
