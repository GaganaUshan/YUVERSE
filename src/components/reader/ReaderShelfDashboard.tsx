"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./ReaderShelfDashboard.module.css";

export interface ShelfBookItem {
  id: string;
  title: string;
  slug: string;
  authorName: string;
  synopsis: string;
  coverUrl: string | null;
  edition: string;
  owned: boolean;
}

export function ReaderShelfDashboard({
  books,
  ownedCount,
  bookmarkCount,
}: {
  books: ShelfBookItem[];
  ownedCount: number;
  bookmarkCount: number;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeBook = books[activeIndex] ?? null;

  function prev() {
    setActiveIndex((i) => (i <= 0 ? Math.max(0, books.length - 1) : i - 1));
  }

  function next() {
    setActiveIndex((i) => (i >= books.length - 1 ? 0 : i + 1));
  }

  return (
    <div className={styles.wrapper}>
      {/* Editorial Split Header Row (inspired by "Keep the story going..") */}
      <section className={styles.heroRow}>
        <div>
          <h1 className={styles.headline}>Keep the story going..</h1>
          <p className={styles.lead}>
            Don&apos;t let the story end just yet. Continue reading your last book and immerse
            yourself in the worlds of Yuverse.
          </p>
          <div className={styles.ctaRow}>
            <Button
              href={activeBook ? `/read/${activeBook.slug}` : "/catalogue"}
              variant="primary"
              size="md"
            >
              Start reading <ArrowUpRight size={16} />
            </Button>
            {activeBook && (
              <Button href={`/books/${activeBook.slug}`} variant="ghost" size="md">
                Book Details
              </Button>
            )}
          </div>
        </div>

        {/* Right Author Spotlight + Shelf Arrows */}
        <div className={styles.authorSpot}>
          {activeBook ? (
            <>
              <div className={styles.authorMeta}>
                <div className={styles.authorAvatar} aria-hidden="true">
                  {activeBook.authorName.charAt(0)}
                </div>
                <div>
                  <p className={styles.authorName}>{activeBook.authorName}</p>
                  <p className={styles.authorRole}>author</p>
                </div>
              </div>
              <p className={styles.quote}>“{activeBook.synopsis}”</p>
            </>
          ) : (
            <p className={styles.quote}>
              Add publications in Admin CMS or Author Studio and they will appear directly on your
              personal editorial bookshelf.
            </p>
          )}

          {books.length > 1 && (
            <div className={styles.arrowControls}>
              <button
                type="button"
                className={styles.arrowBtn}
                onClick={prev}
                aria-label="Previous book"
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                className={`${styles.arrowBtn} ${styles.arrowBtnActive}`}
                onClick={next}
                aria-label="Next book"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Elevated Bookshelf */}
      {books.length > 0 ? (
        <section className={styles.shelfTrack} aria-label="Your reading shelf">
          {books.map((book, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={book.id}
                onClick={() => setActiveIndex(idx)}
                className={`${styles.shelfItem} ${isActive ? styles.shelfItemActive : ""}`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setActiveIndex(idx);
                }}
              >
                <div className={styles.coverBox}>
                  {book.coverUrl ? (
                    <Image
                      src={book.coverUrl}
                      alt={book.title}
                      fill
                      sizes="240px"
                      className={styles.coverImg}
                    />
                  ) : (
                    <div className={styles.coverFallback}>
                      <span className={styles.star}>✦</span>
                      <p className={styles.fbTitle}>{book.title}</p>
                      <p className={styles.fbAuthor}>{book.authorName}</p>
                    </div>
                  )}
                </div>
                <div className={styles.itemCaption}>
                  <p className={styles.itemTitle}>{book.title}</p>
                  <p className={styles.itemSub}>
                    {book.owned ? "Owned Edition" : "5-Chapter Preview"} • {book.edition}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <div className={styles.emptyShelf}>
          <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", color: "var(--accent-gold-light)" }}>
            Your Bookshelf Awaits Its First Volume
          </p>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginTop: "0.5rem" }}>
            Browse the Yuverse catalogue or publish a title from your Admin CMS.
          </p>
          <div style={{ marginTop: "1.25rem" }}>
            <Button href="/catalogue" variant="outline">
              Explore Catalogue
            </Button>
          </div>
        </div>
      )}

      {/* Editorial Footer Status Strip (inspired by "04 / 60 books") */}
      <footer className={styles.statusStrip}>
        <span className={styles.statusNote}>
          <Info size={14} />
          <span>
            You hold <strong>{ownedCount}</strong> unlocked edition(s) and{" "}
            <strong>{bookmarkCount}</strong> saved bookmark(s).{" "}
            <Link href="/catalogue" className={styles.statusLink}>
              Explore the full catalogue
            </Link>
          </span>
        </span>
        <span className={styles.counter}>
          <strong className={styles.counterActive}>
            {String(books.length > 0 ? activeIndex + 1 : 0).padStart(2, "0")}
          </strong>{" "}
          / {String(books.length).padStart(2, "0")} books
        </span>
      </footer>
    </div>
  );
}
