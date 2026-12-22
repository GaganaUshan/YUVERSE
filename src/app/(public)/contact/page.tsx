import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { ContactForm } from "@/components/public/ContactForm";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the Yuverse editorial desk, reader support, or licensing team.",
};

export default function ContactPage() {
  return (
    <div className={`container-narrow ${styles.section}`}>
      <p className={styles.eyebrow}>✦ Correspondence</p>
      <h1 className={styles.sectionTitle} style={{ marginBottom: "0.75rem" }}>
        Contact Yuverse
      </h1>
      <p className={styles.sectionSubtitle} style={{ marginBottom: "2rem" }}>
        Reach our editorial team for publishing inquiries, order support, or rights and licensing.
      </p>

      <Card variant="translucent" padding="lg">
        <ContactForm />
      </Card>
    </div>
  );
}
