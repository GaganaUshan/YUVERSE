"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Eye, FileText, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ShareButton } from "@/components/ui/ShareButton";
import { BookCard } from "@/components/books/BookCard";
import { PurchaseBookPanel } from "@/components/books/PurchaseBookPanel";
import { WishlistButton } from "@/components/books/WishlistButton";
import { WriteReviewForm } from "@/components/books/WriteReviewForm";
import { RedeemCodeBox } from "@/components/reader/RedeemCodeBox";
import type { PublicBook, PublicCharacter, PublicReview } from "@/services/public/queries";
import styles from "./BookDetailStage.module.css";

type TabKey = "info" | "reviews" | "characters" | "similar";

interface BookPalette {
  top: string;
  bottom: string;
  ribbon: string;
}

const CURATED_PALETTES: readonly BookPalette[] = [
  // Six of Crows — Slate Midnight & Frost Blue
  { top: "#1e2a3a", bottom: "#567091", ribbon: "#c8b282" },
  // Moment of Truth — Warm Amber Ochre & Deep Plum
  { top: "#e39a54", bottom: "#6e2e4f", ribbon: "#f5c45e" },
  // Astral Indigo & Soft Lavender
  { top: "#292344", bottom: "#6d5d92", ribbon: "#d7bd79" },
  // Botanical Sage & Deep Pine
  { top: "#263b36", bottom: "#67857a", ribbon: "#d8be84" },
  // Terracotta Rose & Warm Slate
  { top: "#8f4a56", bottom: "#3e2f42", ribbon: "#e8c488" },
];

function getInitialPalette(slug: string): BookPalette {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return CURATED_PALETTES[hash % CURATED_PALETTES.length] ?? CURATED_PALETTES[0]!;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function BookDetailStage({
  book,
  reviews,
  characters,
  moreByAuthor,
  isAuthenticated = false,
  initialWishlisted = false,
}: {
  book: PublicBook;
  reviews: PublicReview[];
  characters: PublicCharacter[];
  moreByAuthor: PublicBook[];
  isAuthenticated?: boolean;
  initialWishlisted?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("info");
  const [palette, setPalette] = useState<BookPalette>(() => getInitialPalette(book.slug));

  // Elegantly sample dominant top & bottom colors from the book's cover artwork
  useEffect(() => {
    if (!book.cover_image_url) return;
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.src = book.cover_image_url;

    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 36;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 24, 36);
        const topData = ctx.getImageData(0, 0, 24, 18).data;
        const botData = ctx.getImageData(0, 18, 24, 18).data;

        const avg = (data: Uint8ClampedArray): [number, number, number] => {
          let r = 0,
            g = 0,
            b = 0,
            count = 0;
          for (let i = 0; i < data.length; i += 4) {
            r += data[i] ?? 0;
            g += data[i + 1] ?? 0;
            b += data[i + 2] ?? 0;
            count += 1;
          }
          return count > 0 ? [r / count, g / count, b / count] : [45, 55, 78];
        };

        const [tr, tg, tb] = avg(topData);
        const [br, bg, bb] = avg(botData);

        // Gently keep panel atmospheric & readable with white text
        setPalette({
          top: rgbToHex(tr * 0.78, tg * 0.78, tb * 0.78),
          bottom: rgbToHex(br * 0.85, bg * 0.85, bb * 0.85),
          ribbon: "#e5c578",
        });
      } catch {
        // CORS restricted cover image; retain curated deterministic palette
      }
    };

    return () => {
      cancelled = true;
    };
  }, [book.cover_image_url]);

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
      <section className={styles.splitCanvas}>
        {/* Left 38% Book-Adaptive Atmospheric Panel */}
        <div
          className={styles.leftPanel}
          style={{
            background: `linear-gradient(155deg, ${palette.top} 0%, ${palette.bottom} 100%)`,
          }}
        >
          <div
            className={styles.ribbon}
            style={{ background: palette.ribbon }}
            aria-hidden="true"
          />
          <div className={styles.leftTop}>
            <Link href="/catalogue" className={styles.backLink}>
              <ArrowLeft size={16} />
              <span>
                NEW / <strong>{primaryGenre.toUpperCase()}</strong>
              </span>
            </Link>
          </div>

          <div className={styles.straddleBookWrap}>
            <div className={styles.straddleBook}>
              <div className={styles.spineSheen} aria-hidden="true" />
              {book.cover_image_url ? (
                <Image
                  src={book.cover_image_url}
                  alt={book.title}
                  fill
                  sizes="(max-width: 960px) 75vw, 320px"
                  className={styles.coverImg}
                  priority
                />
              ) : (
                <div
                  className={styles.collectorFallback}
                  style={{
                    background: `linear-gradient(155deg, ${palette.top} 0%, #171522 100%)`,
                  }}
                >
                  <svg className={styles.filigree} viewBox="0 0 240 360" fill="none" aria-hidden="true">
                    <rect x="12" y="12" width="216" height="336" rx="4" stroke="#E5C578" strokeWidth="1" strokeOpacity="0.65" />
                    <path d="M36 92 C36 46 204 46 204 92 L204 268 C204 314 36 314 36 268 Z" stroke="#E5C578" strokeWidth="1.1" strokeOpacity="0.7" />
                    <path d="M120 34 L122.5 40.5 L129 43 L122.5 45.5 L120 52 L117.5 45.5 L111 43 L117.5 40.5 Z" fill="#F2E2B6" />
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

          <div className={styles.leftBottom}>
            <span className={styles.availLabel}>Available for:</span>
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

        {/* Right 62% Editorial Sheet */}
        <div className={styles.rightSheet}>
          <span className={styles.watermark} aria-hidden="true">
            {book.title.split(" ")[0]}
          </span>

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
              SIMILAR BOOKS
            </button>
          </div>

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
              {book.subtitle && <p className={styles.bookSubtitle}>{book.subtitle}</p>}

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
                  {avgRating} / 5.0 {reviews.length > 0 ? `(${reviews.length} reviews)` : "• Digital Edition"}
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
                {book.series && (
                  <Link href={`/series/${book.series.slug}`} className={styles.goldInlineLink}>
                    Series: {book.series.name} (Book {book.series.sequence_number})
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
                <WishlistButton
                  bookId={book.id}
                  bookSlug={book.slug}
                  initialSaved={initialWishlisted}
                  isAuthenticated={isAuthenticated}
                />
                <ShareButton
                  title={book.title}
                  text={`Read "${book.title}"${book.subtitle ? ` — ${book.subtitle}` : ""} on Yuverse`}
                  path={`/books/${book.slug}`}
                />
              </div>

              <RedeemCodeBox
                bookId={book.id}
                redirectAfterUnlock="reader"
                title="Have a Free Access Code?"
                compact
              />
            </div>
          )}

          {activeTab === "reviews" && (
            <div className={styles.tabContent}>
              <h2 className={styles.tabHeading}>Reader Reflections</h2>
              <WriteReviewForm
                bookId={book.id}
                bookSlug={book.slug}
                isAuthenticated={isAuthenticated}
              />
              {reviews.length === 0 ? (
                <p className={styles.emptyNote}>
                  No approved reader reviews yet. Be the first reader to share your thoughts above.
                </p>
              ) : (
                <div className={styles.reviewStack}>
                  {reviews.map((rev) => (
                    <Card key={rev.id} variant="outlined" padding="md">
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

          {activeTab === "characters" && (
            <div className={styles.tabContent}>
              <div className={styles.tabHeadingRow}>
                <h2 className={styles.tabHeading}>Character Encyclopedia</h2>
                <Button href={`/books/${book.slug}/characters`} variant="outline" size="sm">
                  <Sparkles size={14} /> Full Dossiers
                </Button>
              </div>
              {characters.length === 0 ? (
                <p className={styles.emptyNote}>No characters linked to this edition yet.</p>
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

          {activeTab === "similar" && (
            <div className={styles.tabContent}>
              <h2 className={styles.tabHeading}>
                More By {primaryAuthor?.pen_name ?? "This Author"}
              </h2>
              {moreByAuthor.length === 0 ? (
                <p className={styles.emptyNote}>
                  This is currently the sole published edition by{" "}
                  {primaryAuthor?.pen_name ?? "this author"}. Explore the{" "}
                  <Link href="/catalogue" className={styles.goldInlineLink}>
                    full catalogue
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
