import Link from "next/link";
import styles from "./OrbitalButton.module.css";

interface OrbitalButtonProps {
  href: string;
  label: string;
}

/**
 * Signature Explora-inspired circular literary CTA with an elongated
 * antique-gold arrow piercing the right edge of the orbit ring.
 */
export function OrbitalButton({ href, label }: OrbitalButtonProps) {
  return (
    <Link href={href} className={styles.orbital}>
      <span className={styles.ring}>
        <span className={styles.label}>{label}</span>
      </span>
      <span className={styles.arrow} aria-hidden="true">
        <svg width="36" height="16" viewBox="0 0 36 16" fill="none">
          <path d="M0 8H33" stroke="currentColor" strokeWidth="1.2" />
          <path
            d="M27 2.5L33.5 8L27 13.5"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </Link>
  );
}
