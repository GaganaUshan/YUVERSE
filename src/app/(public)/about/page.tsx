import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "About Yuverse",
  description: "Learn about Yuverse, an independent Sri Lankan digital publishing house for global readers.",
};

export default function AboutPage() {
  return (
    <div className={`container-narrow ${styles.section}`}>
      <p className={styles.eyebrow}>✦ Our Publishing House</p>
      <h1 className={styles.sectionTitle} style={{ marginBottom: "1.5rem" }}>
        About Yuverse
      </h1>

      <div className={styles.prose}>
        <p>
          <strong>Yuverse</strong> — <em>A Universe of Stories</em> — is an independent digital
          publishing house and literary ecosystem founded to elevate speculative, mythic, and
          character-driven fiction from Sri Lanka and beyond.
        </p>
        <h2>Our Editorial Philosophy</h2>
        <p>
          We believe digital books deserve the same craft, permanence, and atmosphere as collector
          print editions. Every title published under Yuverse is paired with curated artwork,
          spoiler-safe character encyclopedias, independent five-chapter previews, and secure PDF
          &amp; EPUB deliverables.
        </p>
        <h2>Built for Authors &amp; Readers</h2>
        <p>
          Launching with our flagship publication, <strong>The College of Zodiac – Book I</strong>{" "}
          by <strong>Gagana Yushan</strong>, Yuverse is engineered from day one to grow into a
          multi-author publishing house with dual-currency (LKR &amp; USD) commerce and transparent
          author royalty statements.
        </p>
        <div style={{ display: "flex", gap: "1rem", marginTop: "1rem", flexWrap: "wrap" }}>
          <Button href="/catalogue" variant="primary">Explore Catalogue</Button>
          <Button href="/submissions" variant="outline">Submit a Manuscript</Button>
        </div>
      </div>
    </div>
  );
}
