import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getPublicUniverses } from "@/services/public/queries";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Fictional Universes",
  description: "Explore the interconnected fictional universes published by Yuverse.",
};

export default async function UniversesPage() {
  const universes = await getPublicUniverses();

  return (
    <div className={`container ${styles.section}`}>
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.eyebrow}>✦ Worlds &amp; Realms</p>
          <h1 className={styles.sectionTitle}>Fictional Universes</h1>
          <p className={styles.sectionSubtitle}>
            Step into expansive mythic realms spanning multi-book series and character archives.
          </p>
        </div>
      </div>

      <div className={styles.cardGrid3}>
        {universes.map((u) => (
          <Card key={u.id} variant="translucent" padding="lg">
            <Badge tone="gold">Universe</Badge>
            <h2 style={{ fontSize: "1.75rem", marginTop: "0.75rem", color: "var(--accent-gold-light)" }}>
              {u.name}
            </h2>
            {u.tagline && (
              <p style={{ marginTop: "0.4rem", fontSize: "0.9rem", color: "var(--text-primary)" }}>
                {u.tagline}
              </p>
            )}
            <p className={styles.bodyCopy} style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>
              {u.description}
            </p>
            <div style={{ marginTop: "1.25rem" }}>
              <Button href={`/universes/${u.slug}`} variant="outline" size="sm">
                Enter Universe <ArrowRight size={14} />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
