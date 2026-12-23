import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { PublicSeries } from "@/services/public/queries";
import styles from "./SeriesCard.module.css";

export function SeriesCard({ series }: { series: PublicSeries }) {
  const count = series.bookCount ?? 0;

  return (
    <Link href={`/series/${series.slug}`} className={styles.card}>
      <div className={styles.media}>
        {series.previewCoverUrl ? (
          <>
            <Image
              src={series.previewCoverUrl}
              alt={series.name}
              fill
              sizes="(max-width: 768px) 100vw, 380px"
              className={styles.coverImg}
            />
            <div className={styles.mediaScrim} aria-hidden="true" />
          </>
        ) : (
          <div className={styles.fallbackMedia}>
            <Layers size={28} className={styles.fallbackIcon} aria-hidden="true" />
            <span className={styles.fallbackLabel}>Book Series</span>
          </div>
        )}
        <div className={styles.topBadges}>
          <Badge tone="gold">{series.universe?.name ?? "Standalone Series"}</Badge>
          <Badge tone="neutral">
            {count} {count === 1 ? "Book" : "Books"}
          </Badge>
        </div>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{series.name}</h3>
        {series.description && <p className={styles.desc}>{series.description}</p>}
        <span className={styles.cta}>
          Explore Series <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
