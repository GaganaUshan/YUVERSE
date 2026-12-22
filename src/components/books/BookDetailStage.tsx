"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Eye, FileText, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BookCard } from "@/components/books/BookCard";
import { PurchaseBookPanel } from "@/components/books/PurchaseBookPanel";
import type { PublicBook, PublicCharacter, PublicReview } from "@/services/public/queries";
import styles from "./BookDetailStage.module.css";

type TabKey = "info" | "reviews" | "characters" | "similar";

export function BookDetailStage({
  book,
  reviews,
  characters,
  moreByAuthor,
}: {
  book: PublicBook;
  reviews: PublicReview[];
  characters: PublicCharacter[];
  moreByAuthor: PublicBook[];
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("info");
  const primaryAuthor = book.authors[0];
  const primaryGenre = book.genres[0]?.name ?? "Fiction";
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : "5.0";
  const releaseYear = book.publication_date
    ? new Date(book.publication_date).getFullYear()
    : new Date().getFullYear();

  return (
    <div className={styles.stageShell}>
      {/* =====================================================================
          SPLIT-CANVAS BOOK SHOWCASE (Inspired by Six of Crows / Moment of Truth)
         ===================================================================== */}
      <section className={styles.splitCanvas}>
        {/* Left 38% Atmospheric Gradient Panel */}
        <div className={styles.leftPanel}>
          <div className={styles.ribbon} aria-hidden="true" />
          <div className={styles.leftTop}>
            <Link href="/catalogue" className={styles.backLink}>
              <ArrowLeft size={16} />
              <span>
                CATALOGUE / <strong>{primaryGenre.toUpperCase()}</strong>
              </span>
            </Link>
          </div>

          <div className={styles.leftBottom}>
            <span className={styles.availLabel}>Available in:</span>
            <div className={styles.formatIcons}>
              <span className={styles.formatBox} title="Online Reader">
                <Eye size={15} />
              </span>
              <span className={styles.formatBox} title="PDF & EPUB Downloads">
                <FileText size={15} />
              </span>
            </div>
          </div>
        </div>

        {/* Cover Straddling the Split Seam */}
        <div className={styles.straddleBookWrap}>
          <div className={styles.straddleBook}>
            <div className={styles.spineSheen} aria-hidden="true" />
            {book.cover_image_url ? (
              <Image
                src={book.cover_image_url}
                alt={book.title}
                fill
                sizes="(max-width: 960px) 75vw, 340px"
                className={styles.coverImg}
                priority
              />
            ) : (
              <div className={styles.collectorFallback}>
                <svg className={styles.filigree} viewBox="0 0 240 360" fill="none" aria-hidden="true">
                  <rect x="12" y="12" width="216" height="336" rx="4" stroke="#D7BD79" strokeWidth="1" strokeOpacity="0.65" />
                  <path d="M36 92 C36 46 204 46 204 92 L204 268 C204 314 36 314 36 268 Z" stroke="#D7BD79" strokeWidth="1.1" strokeOpacity="0.7" />
                  <path d="M120 34 L122.5 40.5 L129 43 L122.5 45.5 L120 52 L117.5 45.5 L111 43 L117.5 40.5 Z" fill="#E9D9A9" />
                </svg>
                <p className={styles.fallbackEdition}>{book.edition}</p>
                <h2 className={styles.fallbackTitle}>{book.title}</h2>
                {primaryAuthor && (
                  <p className={styles.fallbackAuthor}>{primaryAuthor.pen_name}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right 62% Editorial Velvet Sheet with Tabs & Watermark */}
        <div className={styles.rightSheet}>
          <span className={styles.watermark} aria-hidden="true">
            {book.title.split(" ")[0]}
          </span>

          {/* Top Editorial Tabs */}
          <div className={styles.tabBar} role="tablist" aria-label="Book details tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "info"}
              className={`${styles.tabBtn} ${activeTab === "info" ? styles.tabActive : ""}`}
              onClick={() => setActiveTab("info")}
            >
              INFO
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "reviews"}
              className={`${styles.tabBtn} ${activeTab === "reviews" ? styles.tabActive : ""}`}
              onClick={() => setActiveTab("reviews")}
            >
              REVIEWS ({reviews.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "characters"}
              className={`${styles.tabBtn} ${activeTab === "characters" ? styles.tabActive : ""}`}
              onClick={() => setActiveTab("characters")}
            >
              CHARACTERS ({characters.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "similar"}
              className={`${styles.tabBtn} ${activeTab === "similar" ? styles.tabActive : ""}`}
              onClick={() => setActiveTab("similar")}
            >
              MORE BY AUTHOR
            </button>
          </div>

          {/* TAB 1: INFO */}
          {activeTab === "info" && (
            <div className={styles.tabContent}>
              <p className={styles.yearAndAuthor}>
                <span>{releaseYear}</span>
                <span>•</span>
                {book.authors.map((a, idx) => (
                  <span key={a.id}>
                    <Link href={`/authors/${a.slug}`} className={styles.authorLink}>
                      {a.pen_name.toUpperCase()}
                    </Link>
                    {idx < book.authors.length - 1 ? ", " : ""}
                  </span>
                ))}
              </p>

              <h1 className={styles.bookTitle}>{book.title}</h1>
              {book.subtitle && <p className={styles.bookSubtitle}>({book.subtitle})</p>}

              <div className={styles.ratingRow}>
                <span className={styles.stars} aria-label={`Rated ${avgRating} out of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={15}
                      fill={n <= Math.round(Number(avgRating)) ? "currentColor" : "none"}
                    />
                  ))}
                </span>
                <span className={styles.ratingText}>
                  {avgRating} / 5.0 {reviews.length > 0 ? `(${reviews.length} reviews)` : "• Collector Edition"}
                </span>
              </div>

              <div className={styles.synopsis}>
                {(book.full_synopsis ?? book.short_description ?? "")
                  .split("\n\n")
                  .map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
              </div>

              <div className={styles.inlineMeta}>
                {book.isbn && <span>ISBN: {book.isbn}</span>}
                {book.page_count && <span>{book.page_count} Pages</span>}
                <span>{book.language}</span>
                <span>{book.edition}</span>
                {book.universe && (
                  <Link href={`/universes/${book.universe.slug}`} className={styles.goldInlineLink}>
                    Universe: {book.universe.name}
                  </Link>
                )}
              </div>

              <div className={styles.previewLinkRow}>
                <Link href={`/read/${book.slug}`} className={styles.previewInlineLink}>
                  <BookOpen size={15} /> READ FREE 5-CHAPTER PREVIEW <ArrowRight size={14} />
                </Link>
              </div>

              <div className={styles.commerceRow}>
                <PurchaseBookPanel
                  bookId={book.id}
                  bookSlug={book.slug}
                  priceLkr={book.priceLkr}
                  priceUsd={book.priceUsd}
                />
                <Button href={`/read/${book.slug}`} variant="outline">
                  <BookOpen size={15} /> Read Preview
                </Button>
              </div>
            </div>
          )}

          {/* TAB 2: REVIEWS */}
          {activeTab === "reviews" && (
            <div className={styles.tabContent}>
              <h2 className={styles.tabHeading}>Reader Reflections</h2>
              {reviews.length === 0 ? (
                <p className={styles.emptyNote}>
                  No approved reader reviews yet. Be the first reader to share your thoughts after
                  reading.
                </p>
              ) : (
                <div className={styles.reviewStack}>
                  {reviews.map((rev) => (
                    <Card key={rev.id} variant="translucent" padding="md">
                      <div className={styles.reviewHead}>
                        <span className={styles.stars}>
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} size={13} fill="currentColor" />
                          ))}
                        </span>
                        {rev.is_verified_purchase && <Badge tone="success">Verified Reader</Badge>}
                      </div>
                      {rev.title && <h3 className={styles.reviewTitle}>{rev.title}</h3>}
                      <p className={styles.reviewBody}>“{rev.body}”</p>
                      <p className={styles.reviewerName}>— {rev.reviewer_name}</p>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CHARACTERS */}
          {activeTab === "characters" && (
            <div className={styles.tabContent}>
              <div className={styles.tabHeadingRow}>
                <h2 className={styles.tabHeading}>Character Encyclopedia</h2>
                <Button href={`/books/${book.slug}/characters`} variant="outline" size="sm">
                  <Sparkles size={14} /> Full Dossiers
                </Button>
              </div>
              {characters.length === 0 ? (
                <p className={styles.emptyNote}>
                  No characters have been linked to this edition yet.
                </p>
              ) : (
                <div className={styles.charGrid}>
                  {characters.map((c) => (
                    <Link key={c.id} href={`/characters/${c.slug}`} className={styles.charCard}>
                      <div className={styles.reviewHead}>
                        <Badge tone="gold">{c.role}</Badge>
                        {c.zodiac_sign && (
                          <span className={styles.zodiacTag}>
                            {c.zodiac_sign} • {c.element}
                          </span>
                        )}
                      </div>
                      <h3 className={styles.charName}>{c.name}</h3>
                      <p className={styles.charDesc}>{c.short_description}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: MORE BY AUTHOR */}
          {activeTab === "similar" && (
            <div className={styles.tabContent}>
              <h2 className={styles.tabHeading}>
                More By {primaryAuthor?.pen_name ?? "This Author"}
              </h2>
              {moreByAuthor.length === 0 ? (
                <p className={styles.emptyNote}>
                  This is currently the sole published edition by {primaryAuthor?.pen_name ?? "this author"}{" "}
                  on Yuverse. Explore the full{" "}
                  <Link href="/catalogue" className={styles.goldInlineLink}>
                    Catalogue
                  </Link>
                  .
                </p>
              ) : (
                <div className={styles.moreGrid}>
                  {moreByAuthor.map((b) => (
                    <BookCard key={b.id} book={b} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
