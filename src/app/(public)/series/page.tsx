import type { Metadata } from "next";
import { SeriesCard } from "@/components/books/SeriesCard";
import { EmptyState } from "@/components/ui/Feedback";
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

      {seriesList.length > 0 ? (
        <div className={styles.cardGrid3}>
          {seriesList.map((s) => (
            <SeriesCard key={s.id} series={s} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No Book Series Published Yet"
          description="Create your first book series in Admin CMS → Book Series to display it here."
        />
      )}
    </div>
  );
}
