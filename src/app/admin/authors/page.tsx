import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { listAdminAuthors, listPendingAuthorRequests } from "@/services/cms/queries";
import { AuthorFormClient } from "./AuthorFormClient";
import { AuthorRequestsPanel } from "./AuthorRequestsPanel";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Manage Authors",
};

export default async function AdminAuthorsPage() {
  const [authors, pendingRequests] = await Promise.all([
    listAdminAuthors(),
    listPendingAuthorRequests(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Authors Directory & Requests"
        subtitle="Approve reader requests to become authors, manage multi-author profiles, verification badges, and homepage spotlights."
      />
      <div className={styles.sectionStack}>
        <AuthorRequestsPanel requests={pendingRequests} />

        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Registered Authors ({authors.length})</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Pen Name</th>
                  <th>Country</th>
                  <th>Status</th>
                  <th>Badges</th>
                </tr>
              </thead>
              <tbody>
                {authors.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <strong>{a.pen_name}</strong>
                      <div className={styles.mutedCell}>/authors/{a.slug}</div>
                    </td>
                    <td className={styles.mutedCell}>{a.country ?? "—"}</td>
                    <td>
                      <Badge tone={a.status === "active" ? "success" : "warning"}>{a.status}</Badge>
                    </td>
                    <td>
                      <div className={styles.inlineActions}>
                        {a.is_verified && <Badge tone="info">Verified</Badge>}
                        {a.is_featured && <Badge tone="gold">Featured</Badge>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <AuthorFormClient />
      </div>
    </div>
  );
}
