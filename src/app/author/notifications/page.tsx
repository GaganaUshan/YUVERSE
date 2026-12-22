import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Notifications — Author Studio",
};

export default async function AuthorNotificationsPage() {
  const user = await getCurrentUserContext();
  const { notifications } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Editorial & Sales Alerts"
        title="Notifications"
        subtitle="Receive updates on manuscript approvals, revision requests, and royalty settlements."
      />
      <Card variant="surface" padding="md">
        {notifications.length === 0 ? (
          <EmptyState
            title="All Caught Up"
            description="Notifications from Yuverse Editorial and Finance will appear here."
          />
        ) : (
          <div className={styles.sectionStack}>
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  paddingBottom: "1rem",
                  borderBottom: "1px solid var(--border-subtle)",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "1rem",
                }}
              >
                <div>
                  <strong>{n.title}</strong>
                  {n.body && <p className={styles.mutedCell}>{n.body}</p>}
                </div>
                <Badge tone={n.is_read ? "neutral" : "gold"}>{n.is_read ? "Read" : "New"}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
