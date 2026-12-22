import type { Metadata } from "next";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <div className={`container-narrow ${styles.section}`}>
      <p className={styles.eyebrow}>✦ Legal</p>
      <h1 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
        Privacy Policy
      </h1>
      <div className={styles.prose}>
        <p>
          Yuverse Publishing respects your privacy and handles personal data with strict security
          controls.
        </p>
        <h2>1. Information We Collect</h2>
        <p>
          We collect account registration details (name, email), reading preferences (theme, font
          size, bookmarks, reading progress), and immutable order records required to deliver your
          purchased digital editions.
        </p>
        <h2>2. Payment Security</h2>
        <p>
          All card and digital payments are processed securely by PayHere. Yuverse never stores
          your raw payment card numbers or CVV codes.
        </p>
        <h2>3. Private Storage &amp; Access Controls</h2>
        <p>
          User libraries, order histories, and author manuscripts are isolated using database Row
          Level Security and short-lived signed download URLs.
        </p>
      </div>
    </div>
  );
}
