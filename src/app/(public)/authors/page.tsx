import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getPublicAuthors } from "@/services/public/queries";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Authors",
  description: "Meet the independent authors and world-builders publishing on Yuverse.",
};

export default async function AuthorsDirectoryPage() {
  const authors = await getPublicAuthors();

  return (
    <div className={`container ${styles.section}`}>
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.eyebrow}>✦ Literary Voices</p>
          <h1 className={styles.sectionTitle}>Author Directory</h1>
          <p className={styles.sectionSubtitle}>
            Discover the writers behind Yuverse&apos;s worlds, series, and standalone editions.
          </p>
        </div>
      </div>

      <div className={styles.cardGrid3}>
        {authors.map((author) => (
          <Card key={author.id} variant="surface" padding="lg">
            <div className={styles.authorRow}>
              <div className={styles.avatarCircle}>
                {author.portrait_url ? (
                  <Image
                    src={author.portrait_url}
                    alt={author.pen_name}
                    width={82}
                    height={82}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <span aria-hidden="true">{author.pen_name.charAt(0)}</span>
                )}
              </div>
              <div>
                <h2 style={{ fontSize: "1.45rem" }}>{author.pen_name}</h2>
                <p style={{ fontSize: "0.8rem", color: "var(--accent-gold)" }}>
                  {author.country ?? "Yuverse Author"}
                </p>
              </div>
            </div>
            <div style={{ marginTop: "0.85rem", display: "flex", gap: "0.5rem" }}>
              {author.is_verified && <Badge tone="info">Verified</Badge>}
              {author.is_featured && <Badge tone="gold">Featured</Badge>}
            </div>
            <p className={styles.bodyCopy} style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
              {author.short_bio}
            </p>
            <div style={{ marginTop: "1.25rem" }}>
              <Button href={`/authors/${author.slug}`} variant="outline" size="sm">
                View Profile &amp; Books <ArrowRight size={14} />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
