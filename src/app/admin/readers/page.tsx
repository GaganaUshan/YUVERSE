import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminReaders } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Readers Directory",
};

export default async function AdminReadersPage() {
  const readers = await listAdminReaders();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Audience Management"
        title="Registered Readers"
        subtitle="Inspect verified reader accounts, preferred bookstore currency, and account status."
      />
      <Card variant="surface" padding="md">
        {readers.length === 0 ? (
          <EmptyState
            title="No Registered Readers Yet"
            description="Once readers register through Yuverse Auth, their accounts will appear here."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Reader</th>
                  <th>Currency</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {readers.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.full_name || "Unnamed Reader"}</strong>
                      <div className={styles.mutedCell}>{r.email}</div>
                    </td>
                    <td>
                      <Badge tone="gold">{r.preferred_currency}</Badge>
                    </td>
                    <td>
                      <Badge tone={r.is_active ? "success" : "danger"}>
                        {r.is_active ? "Active" : "Suspended"}
                      </Badge>
                    </td>
                    <td className={styles.mutedCell}>
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
