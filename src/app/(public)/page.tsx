import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BookCard } from "@/components/books/BookCard";
import { NewsletterForm } from "@/components/public/NewsletterForm";
import { getHomepageData } from "@/services/public/queries";
import styles from "./public.module.css";

export default async function HomePage() {
  const { sections, featuredBooks, latestBooks, featuredAuthors, genres, featuredUniverses } =
    await getHomepageData();

  const isEnabled = (key: string) =>
    sections.some((s) => s.section_key === key && s.is_enabled);
  const getSection = (key: string) => sections.find((s) => s.section_key === key);

  const heroBook = featuredBooks[0] ?? latestBooks[0];

  return (
    <div>
      {/* 1. Premium Hero Section */}
      {isEnabled("hero") && (
        <section className={`container ${styles.hero}`}>
          <div>
            <p className={styles.eyebrow}>
              <Sparkles size={13} style={{ display: "inline", marginRight: "6px" }} />
              {getSection("hero")?.subtitle ?? "Independent Literary Publishing House"}
            </p>
            <h1 className={styles.heroTitle}>
              A UNIVERSE OF <span className={styles.goldText}>STORIES</span>
            </h1>
            <p className={styles.heroLead}>
              Curating mythic worlds, serialized chronicles, and multi-author literary universes
              from Sri Lanka to readers across the globe.
            </p>
            <div className={styles.heroCtas}>
              <Button href="/catalogue" variant="primary" size="lg">
                Explore Catalogue <ArrowRight size={16} />
              </Button>
              {heroBook && (
                <Button href={`/books/${heroBook.slug}`} variant="orbital" size="lg">
                  Discover {heroBook.title.split("–")[0]?.trim()} <ArrowRight size={14} />
                </Button>
              )}
            </div>
          </div>

          <div style={{ maxWidth: "340px", width: "100%", marginInline: "auto" }}>
            {heroBook && <BookCard book={heroBook} />}
          </div>
        </section>
      )}

      {/* 5. Explore Literary Genres (Editorial Strip) */}
      {isEnabled("genres_strip") && genres.length > 0 && (
        <section className={styles.genreBand} aria-label="Explore Literary Genres">
          <div className={styles.genreTrack}>
            {genres.map((genre) => (
              <Link key={genre.id} href={`/catalogue?genre=${genre.slug}`} className={styles.genreLink}>
                <span>{genre.name}</span>
                <span className={styles.genreStar} aria-hidden="true">✦</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 2. Featured Publications */}
      {isEnabled("featured_publications") && featuredBooks.length > 0 && (
        <section className={`container ${styles.section}`}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>✦ Curated Editions</p>
              <h2 className={styles.sectionTitle}>
                {getSection("featured_publications")?.title ?? "Featured Publications"}
              </h2>
              <p className={styles.sectionSubtitle}>
                {getSection("featured_publications")?.subtitle}
              </p>
            </div>
            <Button href="/catalogue?featured=true" variant="orbital" size="sm">
              View All <ArrowRight size={14} />
            </Button>
          </div>
          <div className={styles.bookGrid}>
            {featuredBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Publishing House Introduction */}
      {isEnabled("about_house") && (
        <section className={styles.sectionAlt}>
          <div className={`container ${styles.twoCol}`}>
            <div>
              <p className={styles.eyebrow}>✦ Publishing House</p>
              <h2 className={styles.sectionTitle}>
                {getSection("about_house")?.title ?? "Who We Are"}
              </h2>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <p className={styles.bodyCopy}>
                Yuverse is an independent digital publishing house dedicated to speculative,
                celestial, and literary fiction. Every volume is crafted with editorial care,
                character encyclopedias, five-chapter free previews, and a distraction-free online
                reading experience.
              </p>
              <div>
                <Button href="/about" variant="orbital" size="sm">
                  Our Story <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Latest Releases */}
      {isEnabled("latest_releases") && latestBooks.length > 0 && (
        <section className={`container ${styles.section}`}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>✦ New Arrivals</p>
              <h2 className={styles.sectionTitle}>
                {getSection("latest_releases")?.title ?? "Latest Releases"}
              </h2>
            </div>
            <Button href="/catalogue" variant="orbital" size="sm">
              Browse Catalogue <ArrowRight size={14} />
            </Button>
          </div>
          <div className={styles.bookGrid}>
            {latestBooks.slice(0, 4).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Featured Fictional Universes */}
      {isEnabled("featured_universes") && featuredUniverses.length > 0 && (
        <section className={styles.sectionAlt}>
          <div className="container">
            <div className={styles.sectionHead}>
              <div>
                <p className={styles.eyebrow}>✦ Worlds &amp; Realms</p>
                <h2 className={styles.sectionTitle}>
                  {getSection("featured_universes")?.title ?? "Fictional Universes"}
                </h2>
              </div>
              <Button href="/universes" variant="orbital" size="sm">
                All Universes <ArrowRight size={14} />
              </Button>
            </div>
            <div className={styles.cardGrid3}>
              {featuredUniverses.map((u) => (
                <Card key={u.id} variant="translucent" padding="lg">
                  <Badge tone="gold">Universe</Badge>
                  <h3 style={{ fontSize: "1.75rem", marginTop: "0.75rem", color: "var(--accent-gold-light)" }}>
                    {u.name}
                  </h3>
                  {u.tagline && (
                    <p style={{ marginTop: "0.5rem", fontSize: "0.85rem", color: "var(--text-primary)" }}>
                      {u.tagline}
                    </p>
                  )}
                  <p className={styles.bodyCopy} style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>
                    {u.description}
                  </p>
                  <div style={{ marginTop: "1.25rem" }}>
                    <Button href={`/universes/${u.slug}`} variant="outline" size="sm">
                      Explore Universe <ArrowRight size={14} />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Featured Authors */}
      {isEnabled("featured_authors") && featuredAuthors.length > 0 && (
        <section className={`container ${styles.section}`}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>✦ Literary Voices</p>
              <h2 className={styles.sectionTitle}>
                {getSection("featured_authors")?.title ?? "Featured Authors"}
              </h2>
            </div>
            <Button href="/authors" variant="orbital" size="sm">
              Author Directory <ArrowRight size={14} />
            </Button>
          </div>
          <div className={styles.cardGrid3}>
            {featuredAuthors.map((author) => (
              <Card key={author.id} variant="surface" padding="md">
                <div className={styles.authorRow}>
                  <div className={styles.avatarCircle} aria-hidden="true">
                    {author.pen_name.charAt(0)}
                  </div>
                  <div>
                    <h3 style={{ fontSize: "1.35rem" }}>{author.pen_name}</h3>
                    <p style={{ fontSize: "0.8rem", color: "var(--accent-gold)" }}>
                      {author.country ?? "Yuverse Author"}
                    </p>
                  </div>
                </div>
                <p className={styles.bodyCopy} style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
                  {author.short_bio}
                </p>
                <div style={{ marginTop: "1.25rem" }}>
                  <Button href={`/authors/${author.slug}`} variant="ghost" size="sm">
                    View Profile <ArrowRight size={14} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* 8. Author Submission Invitation */}
      {isEnabled("author_invitation") && (
        <section className={`container ${styles.section}`}>
          <Card variant="translucent" padding="lg">
            <div className={styles.twoCol} style={{ alignItems: "center" }}>
              <div>
                <p className={styles.eyebrow}>✦ For Writers &amp; World-Builders</p>
                <h2 className={styles.sectionTitle}>
                  {getSection("author_invitation")?.title ?? "Publish With Yuverse"}
                </h2>
                <p className={styles.bodyCopy} style={{ marginTop: "0.75rem" }}>
                  Join a curated multi-author publishing house with dedicated author dashboards,
                  transparent LKR &amp; USD royalty statements, and full creative world-building
                  tools.
                </p>
              </div>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                <Button href="/submissions" variant="primary" size="lg">
                  Submission Guidelines <ArrowRight size={16} />
                </Button>
                <Button href="/contact" variant="outline" size="lg">
                  Contact Editorial
                </Button>
              </div>
            </div>
          </Card>
        </section>
      )}

      {/* 9. Newsletter Subscription */}
      {isEnabled("newsletter") && (
        <section className={styles.sectionAlt}>
          <div className={`container ${styles.newsletterBox}`}>
            <p className={styles.eyebrow}>✦ Dispatches From the Astral Archive</p>
            <h2 className={styles.sectionTitle}>
              {getSection("newsletter")?.title ?? "Join the Literary Circle"}
            </h2>
            <p className={styles.bodyCopy}>
              {getSection("newsletter")?.subtitle ??
                "Receive new release announcements, free preview chapters, and author letters."}
            </p>
            <NewsletterForm />
          </div>
        </section>
      )}
    </div>
  );
}
