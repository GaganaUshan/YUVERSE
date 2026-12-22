import styles from "./AmbientLineArt.module.css";

/**
 * Ultra-low-opacity futuristic astronomical & editorial line art.
 * Floats serenely behind the warm paper canvas without distracting from typography or books.
 */
export function AmbientLineArt() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      {/* Upper-right rotating celestial astrolabe rings */}
      <svg className={styles.astrolabeTop} viewBox="0 0 640 640" fill="none">
        <circle cx="320" cy="320" r="290" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 9" />
        <circle cx="320" cy="320" r="228" stroke="currentColor" strokeWidth="0.6" />
        <ellipse cx="320" cy="320" rx="290" ry="118" stroke="currentColor" strokeWidth="0.6" transform="rotate(-24 320 320)" />
        <ellipse cx="320" cy="320" rx="290" ry="118" stroke="currentColor" strokeWidth="0.5" transform="rotate(36 320 320)" />
        <line x1="30" y1="320" x2="610" y2="320" stroke="currentColor" strokeWidth="0.45" />
        <line x1="320" y1="30" x2="320" y2="610" stroke="currentColor" strokeWidth="0.45" />
        <circle cx="548" cy="320" r="3" fill="currentColor" />
        <circle cx="320" cy="92" r="2.5" fill="currentColor" />
      </svg>

      {/* Lower-left minimalist architectural arch & horizon hairlines */}
      <svg className={styles.archBottom} viewBox="0 0 560 560" fill="none">
        <path d="M90 540 V260 C90 138 188 40 310 40 C432 40 530 138 530 260 V540" stroke="currentColor" strokeWidth="0.75" />
        <path d="M136 540 V264 C136 168 214 90 310 90 C406 90 484 168 484 264 V540" stroke="currentColor" strokeWidth="0.55" strokeDasharray="4 8" />
        <circle cx="310" cy="240" r="96" stroke="currentColor" strokeWidth="0.55" />
        <path d="M310 128 L313 137 L322 140 L313 143 L310 152 L307 143 L298 140 L307 137 Z" fill="currentColor" />
      </svg>
    </div>
  );
}
