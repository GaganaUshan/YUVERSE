import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Submissions — Author Studio",
};

export default async function AuthorSubmissionsPage() {
  const user = await getCurrentUserContext();
  const { books } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Editorial Pipeline"
        title="Publication Submissions"
        subtitle="Track approval status and editorial feedback across all your submitted manuscripts."
      />
      <Card variant="surface" padding="md">
        {books.length === 0 ? (
          <EmptyState
            title="No Submissions Yet"
            description="Submit a draft book from the Book Creation Wizard to start editorial review."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Publication</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Editorial Notes</th>
                </tr>
              </thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.title}</strong></td>
                    <td>
                      <Badge tone={b.status === "published" ? "success" : "warning"}>
                        {b.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className={styles.mutedCell}>
                      {b.submitted_at ? new Date(b.submitted_at).toLocaleDateString() : "Draft"}
                    </td>
                    <td className={styles.mutedCell}>{b.review_notes || "No revisions requested."}</td>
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
