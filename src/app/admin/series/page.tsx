import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { listAdminSeries, listAdminUniverses } from "@/services/cms/queries";
import { SeriesFormClient } from "./SeriesFormClient";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Book Series CMS",
};

export default async function AdminSeriesPage() {
  const [seriesList, universes] = await Promise.all([listAdminSeries(), listAdminUniverses()]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Book Series"
        subtitle="Organize multi-volume chronicles and link them to their parent fictional universes."
      />
      <div className={styles.sectionStack}>
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Series Catalogue ({seriesList.length})</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Series</th>
                  <th>Universe</th>
                  <th>Visibility</th>
                </tr>
              </thead>
              <tbody>
                {seriesList.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                      <div className={styles.mutedCell}>/series/{s.slug}</div>
                    </td>
                    <td className={styles.mutedCell}>{s.universe_name}</td>
                    <td>
                      <Badge tone={s.is_featured ? "gold" : "neutral"}>
                        {s.is_featured ? "Featured" : "Standard"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <SeriesFormClient universes={universes.map((u) => ({ id: u.id, label: u.name }))} />
      </div>
    </div>
  );
}
