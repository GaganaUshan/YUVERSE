import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ContactForm } from "@/components/public/ContactForm";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Publishing Submissions",
  description: "Submit your manuscript to Yuverse Publishing.",
};

export default function SubmissionsPage() {
  return (
    <div className={`container-narrow ${styles.section}`}>
      <p className={styles.eyebrow}>✦ Editorial Open Call</p>
      <h1 className={styles.sectionTitle} style={{ marginBottom: "1rem" }}>
        Publish With Yuverse
      </h1>

      <div className={styles.prose} style={{ marginBottom: "2.5rem" }}>
        <p>
          Yuverse welcomes original speculative fiction, fantasy, zodiac &amp; celestial epics,
          science fiction, and multi-volume literary series from Sri Lankan and international
          authors.
        </p>
        <h2>What We Provide Authors</h2>
        <p>
          Accepted authors receive a private Author Studio workspace, guided multi-step manuscript
          onboarding, character encyclopedia publishing, dual-currency LKR &amp; USD distribution,
          and transparent royalty statements.
        </p>
        <h2>How to Pitch</h2>
        <p>
          Send a concise synopsis, target word count, genre, and a brief author biography using the
          editorial inquiry form below. Our editorial board reviews every submission carefully.
        </p>
      </div>

      <Card variant="translucent" padding="lg">
        <h2 style={{ fontSize: "1.6rem", color: "var(--accent-gold-light)", marginBottom: "1rem" }}>
          Manuscript Inquiry Form
        </h2>
        <ContactForm defaultCategory="submission" />
      </Card>
    </div>
  );
}
