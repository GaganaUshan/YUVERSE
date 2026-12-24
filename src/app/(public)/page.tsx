import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { OrbitalButton } from "@/components/ui/OrbitalButton";
import { Reveal } from "@/components/ui/Reveal";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { BookCard } from "@/components/books/BookCard";
import { SeriesCard } from "@/components/books/SeriesCard";
import { NewsletterForm } from "@/components/public/NewsletterForm";
import { getHomepageData, type PublicHomepageSection } from "@/services/public/queries";
import styles from "./public.module.css";

const DEFAULT_GENRE_ROW_1 = [
  { name: "Fantasy", slug: "fantasy" },
  { name: "Zodiac Fiction", slug: "zodiac-fiction" },
  { name: "Science-Fiction", slug: "science-fiction" },
];

const DEFAULT_GENRE_ROW_2 = [
  { name: "Mythology", slug: "mythology" },
  { name: "Epic Chronicles", slug: "epic-fiction" },
  { name: "Young Adult", slug: "young-adult" },
];

export default async function HomePage() {
  const {
    sections,
    featuredBooks,
    latestBooks,
    featuredAuthors,
    genres,
    featuredUniverses,
    featuredSeries,
  } = await getHomepageData();

  const spotlightBook = featuredBooks[0] ?? null;

  const displayGenres = genres.length >= 2 ? genres.slice(0, 8) : [...DEFAULT_GENRE_ROW_1, ...DEFAULT_GENRE_ROW_2];
  const row1Genres = displayGenres.slice(0, Math.ceil(displayGenres.length / 2));
  const row2Genres = displayGenres.slice(Math.ceil(displayGenres.length / 2));

  const orderedSections = [...sections]
    .filter((s) => s.is_enabled)
    .sort((a, b) => a.display_order - b.display_order);

  function renderSection(section: PublicHomepageSection): ReactNode {
    switch (section.section_key) {
      case "hero":
        return (
          <section key={section.section_key} className={styles.heroWrap}>
            <div className={styles.heroNebula} aria-hidden="true" />
            <div className={`container ${styles.hero}`}>
              <div>
                <p className={styles.eyebrow}>
                  ✦ {section.subtitle ?? "Independent Literary Publishing House"}
                </p>
                <h1 className={styles.heroTitle}>
                  THE HOUSE OF
                  <br />
                  IMAGINATIVE
                  <br />
                  <span className={styles.goldText}>STORIES</span>
                </h1>
                <p className={styles.heroLead}>
                  Embark on a voyage across celestial realms, serialized chronicles, and multi-author
                  literary universes crafted in Sri Lanka for readers worldwide.
                </p>
                <div className={styles.heroCtas}>
                  <OrbitalButton href="/catalogue" label="Discover" />
                  {spotlightBook && (
                    <Button href={`/read/${spotlightBook.slug}`} variant="ghost" size="md">
                      Read 5-Chapter Preview <ArrowRight size={15} />
                    </Button>
                  )}
                </div>
              </div>

              {/* Archway Portal + Floating Stars + Offset Secondary Arch */}
              <div className={styles.archStage}>
                <div className={styles.mainArch}>
                  <Image
                    src="/art/hero-arch-main.jpg"
                    alt="Yuverse Celestial Literary Portal"
                    fill
                    sizes="(max-width: 768px) 84vw, 390px"
                    className={styles.archImg}
                    priority
                  />
                </div>

                {/* Floating 4-Point Antique-Gold Stars */}
                <div className={styles.starCluster} aria-hidden="true">
                  <svg className={styles.starLarge} width="32" height="32" viewBox="0 0 32 32" fill="none">
                    <path d="M16 0L19.5 12.5L32 16L19.5 19.5L16 32L12.5 19.5L0 16L12.5 12.5L16 0Z" fill="currentColor" />
                  </svg>
                  <svg className={styles.starMid} width="16" height="16" viewBox="0 0 32 32" fill="none">
                    <path d="M16 0L19.5 12.5L32 16L19.5 19.5L16 32L12.5 19.5L0 16L12.5 12.5L16 0Z" fill="currentColor" />
                  </svg>
                  <svg className={styles.starSmall} width="12" height="12" viewBox="0 0 32 32" fill="none">
                    <path d="M16 0L19.5 12.5L32 16L19.5 19.5L16 32L12.5 19.5L0 16L12.5 12.5L16 0Z" fill="currentColor" />
                  </svg>
                </div>

                {/* Offset Secondary Mini-Arch */}
                <Link
                  href={spotlightBook ? `/books/${spotlightBook.slug}` : "/catalogue"}
                  className={styles.miniArch}
                >
                  <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                    <circle cx="17" cy="17" r="14" stroke="#D7BD79" strokeWidth="1" strokeDasharray="3 3" />
                    <path d="M17 5L19.2 14.8L29 17L19.2 19.2L17 29L14.8 19.2L5 17L14.8 14.8L17 5Z" fill="#E9D9A9" />
                  </svg>
                  <span className={styles.miniArchLabel}>
                    {spotlightBook ? "Featured Volume" : "Digital Editions"}
                  </span>
                  <span className={styles.miniArchTitle}>
                    {spotlightBook ? spotlightBook.title : "Explore Catalogue"}
                  </span>
                </Link>
              </div>
            </div>
          </section>
        );

      case "about_house":
        return (
          <section key={section.section_key} className={`container ${styles.section}`}>
            <Reveal>
              <div className={styles.editorialSplit}>
                <div>
                  <h2 className={styles.sectionTitleGold}>
                    {section.title ?? "WHO WE ARE"}
                  </h2>
                </div>
                <div className={styles.editorialProse}>
                  <p className={styles.bodyCopy}>
                    Yuverse is an independent digital publishing house devoted to imaginative,
                    celestial, and speculative literature. Our editorial line is placed under the sign
                    of world-building—where every edition is treated as a collector&apos;s artifact.
                  </p>
                  <p className={styles.bodyCopy}>
                    Paired with spoiler-safe character encyclopedias, independent five-chapter previews,
                    and a serene online reading sanctuary, Yuverse connects Sri Lankan and international
                    authors directly with readers in both LKR and USD.
                  </p>
                  <div>
                    <Button href="/about" variant="orbital" size="sm">
                      Our Manifesto <ArrowRight size={14} />
                    </Button>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        );

      case "genres_strip":
        return (
          <Reveal key={section.section_key} delayMs={80}>
            <section className={styles.genreMarqueeWrap} aria-label="Explore Literary Genres">
              <div className={styles.genreRow}>
                {row1Genres.map((genre, idx) => (
                  <Link key={genre.slug} href={`/catalogue?genre=${genre.slug}`} className={styles.genreLink}>
                    <span>{genre.name}</span>
                    {idx < row1Genres.length - 1 && (
                      <span className={styles.genreStar} aria-hidden="true">✦</span>
                    )}
                  </Link>
                ))}
              </div>
              <div className={styles.genreRow}>
                {row2Genres.map((genre, idx) => (
                  <Link key={genre.slug} href={`/catalogue?genre=${genre.slug}`} className={styles.genreLink}>
                    <span>{genre.name}</span>
                    {idx < row2Genres.length - 1 && (
                      <span className={styles.genreStar} aria-hidden="true">✦</span>
                    )}
                  </Link>
                ))}
              </div>
            </section>
          </Reveal>
        );

      case "featured_publications":
        if (featuredBooks.length === 0 && !spotlightBook) return null;
        return (
          <div key={section.section_key}>
            {spotlightBook && (
              <section className={`container ${styles.section}`}>
                <div className={styles.releaseSpotlight}>
                  <div className={styles.medallionWrap}>
                    <svg className={styles.rotatingStamp} viewBox="0 0 120 120" aria-hidden="true">
                      <defs>
                        <path
                          id="yuverse-stamp-circle"
                          d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
                        />
                      </defs>
                      <text fill="currentColor" fontSize="9.5" letterSpacing="4.5" fontFamily="Manrope, sans-serif">
                        <textPath href="#yuverse-stamp-circle">
                          NEW RELEASE ✦ NEW RELEASE ✦ NEW RELEASE ✦
                        </textPath>
                      </text>
                    </svg>
                    <div style={{ width: "260px" }}>
                      <BookCard book={spotlightBook} />
                    </div>
                  </div>

                  <div>
                    <p className={styles.eyebrow}>✦ Spotlight Edition</p>
                    <h2 className={styles.sectionTitleGold}>{spotlightBook.title}</h2>
                    {spotlightBook.subtitle && (
                      <p style={{ marginTop: "0.35rem", fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: "1.1rem", color: "var(--accent-gold-light)" }}>
                        {spotlightBook.subtitle}
                      </p>
                    )}
                    <p style={{ marginTop: "0.5rem", fontSize: "0.95rem", color: "var(--text-secondary)" }}>
                      {spotlightBook.authors.map((a) => a.pen_name).join(", ")}
                    </p>
                    <p className={styles.bodyCopy} style={{ marginTop: "1.25rem", maxWidth: "560px" }}>
                      {spotlightBook.full_synopsis?.split("\n\n")[0] || spotlightBook.short_description}
                    </p>
                    <div style={{ marginTop: "2rem", display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center" }}>
                      <Button href={`/books/${spotlightBook.slug}`} variant="primary">
                        Explore Edition <ArrowRight size={15} />
                      </Button>
                      <Button href={`/read/${spotlightBook.slug}`} variant="outline">
                        Read Free Preview
                      </Button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {featuredBooks.length > 0 && (
              <section className={styles.sectionAlt}>
                <div className="container">
                  <div className={styles.sectionHead}>
                    <div>
                      <p className={styles.eyebrow}>✦ Collector&apos;s Catalogue</p>
                      <h2 className={styles.sectionTitle}>
                        {section.title ?? "Featured Publications"}
                      </h2>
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
                </div>
              </section>
            )}
          </div>
        );

      case "latest_releases":
        if (latestBooks.length === 0) return null;
        return (
          <section key={section.section_key} className={`container ${styles.section}`}>
            <div className={styles.sectionHead}>
              <div>
                <p className={styles.eyebrow}>✦ New Arrivals</p>
                <h2 className={styles.sectionTitle}>
                  {section.title ?? "Latest Releases"}
                </h2>
              </div>
              <Button href="/catalogue" variant="orbital" size="sm">
                Full Catalogue <ArrowRight size={14} />
              </Button>
            </div>
            <div className={styles.bookGrid}>
              {latestBooks.slice(0, 4).map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          </section>
        );

      case "featured_universes":
        if (featuredUniverses.length === 0 && featuredSeries.length === 0) return null;
        return (
          <section key={section.section_key} className={styles.sectionAlt}>
            <div className="container">
              {featuredUniverses.length > 0 && (
                <>
                  <div className={styles.sectionHead}>
                    <div>
                      <p className={styles.eyebrow}>✦ Worlds &amp; Realms</p>
                      <h2 className={styles.sectionTitle}>
                        {section.title ?? "Fictional Universes"}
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
                </>
              )}

              {featuredSeries.length > 0 && (
                <div style={{ marginTop: featuredUniverses.length > 0 ? "3.5rem" : 0 }}>
                  <div className={styles.sectionHead}>
                    <div>
                      <p className={styles.eyebrow}>✦ Multi-Volume Chronicles</p>
                      <h2 className={styles.sectionTitle}>Featured Book Series</h2>
                    </div>
                    <Button href="/series" variant="orbital" size="sm">
                      All Series <ArrowRight size={14} />
                    </Button>
                  </div>
                  <div className={styles.cardGrid3}>
                    {featuredSeries.map((s) => (
                      <SeriesCard key={s.id} series={s} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case "featured_authors":
        if (featuredAuthors.length === 0) return null;
        return (
          <section key={section.section_key} className={`container ${styles.section}`}>
            <div className={styles.sectionHead}>
              <div>
                <p className={styles.eyebrow}>✦ Literary Voices</p>
                <h2 className={styles.sectionTitle}>
                  {section.title ?? "Featured Authors"}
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
                    <div className={styles.avatarCircle}>
                      {author.portrait_url ? (
                        <Image
                          src={author.portrait_url}
                          alt={author.pen_name}
                          width={82}
                          height={82}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <span aria-hidden="true">{author.pen_name.charAt(0)}</span>
                      )}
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
        );

      case "author_invitation":
        return (
          <section key={section.section_key} className={`container ${styles.section}`}>
            <Reveal>
              <Card variant="translucent" padding="lg">
                <div className={styles.twoCol} style={{ alignItems: "center" }}>
                  <div>
                    <p className={styles.eyebrow}>✦ For Writers &amp; World-Builders</p>
                    <h2 className={styles.sectionTitle}>
                      {section.title ?? "Publish With Yuverse"}
                    </h2>
                    <p className={styles.bodyCopy} style={{ marginTop: "0.75rem" }}>
                      Join an independent literary house with a private Author Studio, character
                      encyclopedias, dual-currency LKR &amp; USD distribution, and transparent royalty
                      statements.
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <Button href="/submissions" variant="primary" size="lg">
                      Submit a Manuscript <ArrowRight size={16} />
                    </Button>
                    <Button href="/contact" variant="outline" size="lg">
                      Contact Editorial
                    </Button>
                  </div>
                </div>
              </Card>
            </Reveal>
          </section>
        );

      case "newsletter":
        return (
          <section key={section.section_key} className={styles.sectionAlt}>
            <Reveal delayMs={60}>
              <div className={`container ${styles.newsletterBox}`}>
                <p className={styles.eyebrow}>✦ Dispatches From the Astral Archive</p>
                <h2 className={styles.sectionTitle}>
                  {section.title ?? "Join the Literary Circle"}
                </h2>
                <p className={styles.bodyCopy}>
                  {section.subtitle ??
                    "Receive new release announcements, free preview chapters, and author letters."}
                </p>
                <NewsletterForm />
              </div>
            </Reveal>
          </section>
        );

      default:
        return null;
    }
  }

  return <div>{orderedSections.map((section) => renderSection(section))}</div>;
}
