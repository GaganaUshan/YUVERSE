import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { listAdminUniverses } from "@/services/cms/queries";
import { UniverseFormClient } from "./UniverseFormClient";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Fictional Universes CMS",
};

export default async function AdminUniversesPage() {
  const universes = await listAdminUniverses();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Fictional Universes"
        subtitle="Manage interconnected literary worlds spanning series, standalone volumes, and character encyclopedias."
      />
      <div className={styles.sectionStack}>
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Universes ({universes.length})</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Universe</th>
                  <th>Tagline</th>
                  <th>Featured</th>
                </tr>
              </thead>
              <tbody>
                {universes.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div className={styles.mutedCell}>/universes/{u.slug}</div>
                    </td>
                    <td className={styles.mutedCell}>{u.tagline ?? "—"}</td>
                    <td>
                      <Badge tone={u.is_featured ? "gold" : "neutral"}>
                        {u.is_featured ? "Featured" : "Standard"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <UniverseFormClient />
      </div>
    </div>
  );
}
