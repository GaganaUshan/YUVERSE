import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { DownloadFileButton } from "@/components/reader/DownloadFileButton";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Purchased Books & Downloads",
};

export default async function ReaderPurchasedPage() {
  const user = await getCurrentUserContext();
  const { entitlements } = await getReaderPortalOverview(user?.id ?? "");

  type EntRow = {
    id: string;
    granted_at: string;
    books: {
      id: string;
      title: string;
      slug: string;
      book_files: Array<{
        id: string;
        file_type: string;
        original_filename: string;
        approval_status: string;
        is_current: boolean;
      }> | null;
    } | null;
  };

  const rows = entitlements as unknown as EntRow[];

  return (
    <div>
      <AdminPageHeader
        eyebrow="Offline Editions"
        title="Purchased Books & Secure Downloads"
        subtitle="Download your entitled PDF and EPUB editions via short-lived 60-second signed links."
      />
      <Card variant="surface" padding="md">
        {rows.length === 0 ? (
          <EmptyState
            title="No Purchased Editions Yet"
            description="Once you purchase a book, your PDF and EPUB downloads will be unlocked here."
            action={<Button href="/catalogue" variant="primary">Explore Bookstore</Button>}
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Unlocked</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const files = (r.books?.book_files ?? []).filter(
                    (f) =>
                      f.is_current &&
                      f.approval_status === "approved" &&
                      (f.file_type === "full_pdf" || f.file_type === "full_epub"),
                  );
                  return (
                    <tr key={r.id}>
                      <td><strong>{r.books?.title ?? "Book"}</strong></td>
                      <td className={styles.mutedCell}>
                        {new Date(r.granted_at).toLocaleDateString()}
                      </td>
                      <td>
                        <div className={styles.inlineActions}>
                          {r.books && (
                            <Button href={`/read/${r.books.slug}`} size="sm" variant="primary">
                              Read Online
                            </Button>
                          )}
                          {files.map((f) => (
                            <DownloadFileButton
                              key={f.id}
                              bookFileId={f.id}
                              label={f.file_type === "full_pdf" ? "PDF" : "EPUB"}
                            />
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
