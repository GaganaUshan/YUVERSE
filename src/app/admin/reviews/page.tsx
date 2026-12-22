import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminReviews } from "@/services/cms/queries";
import { ReviewActionsClient } from "./ReviewActionsClient";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Moderate Reviews",
};

export default async function AdminReviewsPage() {
  const reviews = await listAdminReviews();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Reader Reviews Moderation"
        subtitle="Approve verified reader reviews before they appear on public book pages."
      />
      <Card variant="surface" padding="md">
        {reviews.length === 0 ? (
          <EmptyState
            title="No Reader Reviews Yet"
            description="Submitted reader reviews will appear here for editorial approval."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Rating</th>
                  <th>Review</th>
                  <th>Status</th>
                  <th>Moderation</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Badge tone="gold">{r.rating} / 5</Badge>
                    </td>
                    <td>
                      <strong>{r.title ?? "Untitled Review"}</strong>
                      <div className={styles.mutedCell}>{r.body ?? ""}</div>
                    </td>
                    <td>
                      <Badge tone={r.status === "approved" ? "success" : "warning"}>{r.status}</Badge>
                    </td>
                    <td>
                      <ReviewActionsClient reviewId={r.id} currentStatus={r.status} />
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
