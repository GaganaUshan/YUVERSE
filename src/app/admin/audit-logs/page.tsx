import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminAuditLogs } from "@/services/cms/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Administrative Audit Logs",
};

export default async function AdminAuditLogsPage() {
  const logs = await listAdminAuditLogs();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Security & Compliance"
        title="Administrative Audit Trail"
        subtitle="Immutable, append-only record of every publication approval, role assignment, refund, and configuration change."
      />
      <Card variant="surface" padding="md">
        {logs.length === 0 ? (
          <EmptyState
            title="No Audit Events Recorded Yet"
            description="Every administrative mutation is automatically logged here once connected to Supabase."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Entity</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className={styles.mutedCell}>
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td>
                      <Badge tone="gold">{log.actor_role ?? "system"}</Badge>
                    </td>
                    <td>
                      <strong>{log.action}</strong>
                    </td>
                    <td className={styles.mutedCell}>
                      {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)}…)` : ""}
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
