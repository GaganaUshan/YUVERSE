import Image from "next/image";
import Link from "next/link";
import styles from "./BrandLogo.module.css";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: { width: 84, height: 42 },
  md: { width: 116, height: 58 },
  lg: { width: 156, height: 78 },
} as const;

export function BrandLogo({
  href = "/",
  size = "md",
  showTagline = false,
}: BrandLogoProps) {
  const dims = SIZE_MAP[size];

  const content = (
    <span className={styles.wrapper}>
      <span className={styles.markFrame}>
        <Image
          src="/brand/yuverse-logo.png"
          alt="Yuverse Publishing House"
          width={dims.width}
          height={dims.height}
          className={styles.logoImg}
          priority={size !== "sm"}
        />
      </span>
      {showTagline && <span className={styles.tagline}>A Universe of Stories</span>}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className={styles.link} aria-label="Yuverse Home">
      {content}
    </Link>
  );
}
