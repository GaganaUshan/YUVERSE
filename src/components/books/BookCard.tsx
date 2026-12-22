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
      <div className={styles.coverWrap}>
        {book.cover_image_url ? (
          <Image
            src={book.cover_image_url}
            alt={book.title}
            fill
            sizes="(max-width: 768px) 100vw, 280px"
            className={styles.coverImg}
          />
        ) : (
          <div className={styles.coverFallback}>
            <span className={styles.sparkle} aria-hidden="true">✦</span>
            <p className={styles.fallbackEdition}>{book.edition}</p>
            <h3 className={styles.fallbackTitle}>{book.title}</h3>
            <p className={styles.fallbackAuthor}>{authorLine}</p>
          </div>
        )}
        {book.is_featured && (
          <span className={styles.featuredTag}>
            <Badge tone="gold">Featured</Badge>
          </span>
        )}
      </div>

      <div className={styles.meta}>
        <h3 className={styles.title}>{book.title}</h3>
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
