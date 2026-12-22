import Image from "next/image";
import Link from "next/link";
import styles from "./BrandLogo.module.css";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  variant?: "full" | "emblem";
  showTagline?: boolean;
}

const EMBLEM_SIZES = {
  sm: 36,
  md: 46,
  lg: 60,
} as const;

export function BrandLogo({
  href = "/",
  size = "md",
  variant = "full",
  showTagline = false,
}: BrandLogoProps) {
  const emblemPx = EMBLEM_SIZES[size];

  const content = (
    <span className={`${styles.wrapper} ${styles[size]}`}>
      <span className={styles.emblemWrap}>
        <Image
          src="/brand/yuverse-crown.png"
          alt="Yuverse Crown Emblem"
          width={emblemPx}
          height={emblemPx}
          className={styles.emblem}
          priority
        />
      </span>
      {variant === "full" && (
        <span className={styles.wordmarkGroup}>
          <span className={styles.wordmark}>YUVERSE</span>
          {showTagline && <span className={styles.tagline}>A Universe of Stories</span>}
        </span>
      )}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className={styles.link} aria-label="Yuverse — A Universe of Stories">
      {content}
    </Link>
  );
}
