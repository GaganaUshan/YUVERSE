import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "My Books — Author Studio",
};

export default async function AuthorBooksPage() {
  const user = await getCurrentUserContext();
  const { books } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Author Studio"
        title="My Books"
        subtitle="Manage your draft manuscripts, co-authored publications, and live bookstore releases."
        action={
          <Button href="/author/books/new" variant="primary" size="sm">
            + Create Book
          </Button>
        }
      />

      <Card variant="surface" padding="md">
        {books.length === 0 ? (
          <EmptyState
            title="No Publications Yet"
            description="Launch the guided 10-step book creation wizard to start your first draft."
            action={<Button href="/author/books/new" variant="primary">Create Your First Book</Button>}
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Role</th>
                  <th>Pricing</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.id}>
                    <td>
                      <strong>{book.title}</strong>
                      <div className={styles.mutedCell}>/{book.slug}</div>
                    </td>
                    <td className={styles.mutedCell}>{book.role.replace("_", " ")}</td>
                    <td className={styles.mutedCell}>
                      {formatCurrency(book.priceLkr, "LKR")} / {formatCurrency(book.priceUsd, "USD")}
                    </td>
                    <td>
                      <Badge tone={book.status === "published" ? "success" : "warning"}>
                        {book.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td>
                      <div className={styles.inlineActions}>
                        {book.status === "draft" && (
                          <Button href={`/author/books/${book.id}/edit`} size="sm" variant="outline">
                            Edit Draft
                          </Button>
                        )}
                        {book.status === "published" && (
                          <Button href={`/books/${book.slug}`} size="sm" variant="ghost">
                            View Public Page
                          </Button>
                        )}
                      </div>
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
