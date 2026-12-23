import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency } from "@/lib/utils/format";
import type { PublicBook } from "@/services/public/queries";
import styles from "./BookCard.module.css";

export function BookCard({ book }: { book: PublicBook }) {
  const authorLine = book.authors.map((a) => a.pen_name).join(", ") || "Yuverse Author";

  return (
    <Link href={`/books/${book.slug}`} className={styles.card}>
      <div className={styles.stage}>
        <div className={styles.ambientGlow} aria-hidden="true" />
        <div className={styles.book3d}>
          {/* Decorative celestial page block edge */}
          <div className={styles.pageEdge} aria-hidden="true" />

          {/* Front Hardcover */}
          <div className={styles.coverFace}>
            <div className={styles.spineGroove} aria-hidden="true" />

            {book.cover_image_url ? (
              <Image
                src={book.cover_image_url}
                alt={book.title}
                fill
                sizes="(max-width: 768px) 100vw, 280px"
                className={styles.coverImg}
              />
            ) : (
              <div className={styles.collectorCover}>
                {/* Ornate Gold Filigree Frame (inspired by luxury collector editions) */}
                <svg
                  className={styles.filigree}
                  viewBox="0 0 240 360"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="12"
                    y="12"
                    width="216"
                    height="336"
                    rx="4"
                    stroke="#D7BD79"
                    strokeWidth="1"
                    strokeOpacity="0.65"
                  />
                  <rect
                    x="18"
                    y="18"
                    width="204"
                    height="324"
                    rx="2"
                    stroke="#D7BD79"
                    strokeWidth="0.6"
                    strokeOpacity="0.4"
                  />
                  <path
                    d="M36 92 C36 46 204 46 204 92 L204 268 C204 314 36 314 36 268 Z"
                    stroke="#D7BD79"
                    strokeWidth="1.1"
                    strokeOpacity="0.7"
                  />
                  {/* Corner crescents */}
                  <path d="M22 36 A14 14 0 0 1 36 22" stroke="#E9D9A9" strokeWidth="1.2" />
                  <path d="M218 36 A14 14 0 0 0 204 22" stroke="#E9D9A9" strokeWidth="1.2" />
                  <path d="M22 324 A14 14 0 0 0 36 338" stroke="#E9D9A9" strokeWidth="1.2" />
                  <path d="M218 324 A14 14 0 0 1 204 338" stroke="#E9D9A9" strokeWidth="1.2" />
                  {/* Top & bottom 4-point celestial stars */}
                  <path
                    d="M120 34 L122.5 40.5 L129 43 L122.5 45.5 L120 52 L117.5 45.5 L111 43 L117.5 40.5 Z"
                    fill="#E9D9A9"
                  />
                  <path
                    d="M120 308 L122 313 L127 315 L122 317 L120 322 L118 317 L113 315 L118 313 Z"
                    fill="#D7BD79"
                  />
                </svg>

                <p className={styles.fallbackEdition}>{book.edition}</p>
                <h3 className={styles.fallbackTitle}>{book.title}</h3>
                {book.subtitle && <p className={styles.fallbackSubtitle}>{book.subtitle}</p>}
                <span className={styles.divider} />
                <p className={styles.fallbackAuthor}>{authorLine}</p>
              </div>
            )}

            {book.is_featured && (
              <span className={styles.featuredTag}>
                <Badge tone="gold">Featured</Badge>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={styles.meta}>
        <h3 className={styles.title}>{book.title}</h3>
        {book.subtitle && <p className={styles.subtitle}>{book.subtitle}</p>}
        <p className={styles.author}>{authorLine}</p>
        <div className={styles.priceRow}>
          {book.priceLkr !== null && <span>{formatCurrency(book.priceLkr, "LKR")}</span>}
          {book.priceLkr !== null && book.priceUsd !== null && <span className={styles.dot}>•</span>}
          {book.priceUsd !== null && <span>{formatCurrency(book.priceUsd, "USD")}</span>}
        </div>
      </div>
    </Link>
  );
}
