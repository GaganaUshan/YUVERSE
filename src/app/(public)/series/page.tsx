import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getPublicSeriesList } from "@/services/public/queries";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Book Series",
  description: "Explore multi-volume book series and chronicles published by Yuverse.",
};

export default async function SeriesPage() {
  const seriesList = await getPublicSeriesList();

  return (
    <div className={`container ${styles.section}`}>
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.eyebrow}>✦ Multi-Volume Chronicles</p>
          <h1 className={styles.sectionTitle}>Book Series</h1>
          <p className={styles.sectionSubtitle}>
            Follow complete reading orders across Yuverse&apos;s ongoing and completed series.
          </p>
        </div>
      </div>

      <div className={styles.cardGrid3}>
        {seriesList.map((s) => (
          <Card key={s.id} variant="surface" padding="lg">
            <Badge tone="gold">{s.universe?.name ?? "Standalone Series"}</Badge>
            <h2 style={{ fontSize: "1.65rem", marginTop: "0.75rem", color: "var(--accent-gold-light)" }}>
              {s.name}
            </h2>
            <p className={styles.bodyCopy} style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>
              {s.description}
            </p>
            <div style={{ marginTop: "1.25rem" }}>
              <Button href={`/series/${s.slug}`} variant="outline" size="sm">
                View Reading Order <ArrowRight size={14} />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
