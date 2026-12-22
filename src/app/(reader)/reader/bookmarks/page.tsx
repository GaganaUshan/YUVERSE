import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";
import { DeleteBookmarkButton } from "./DeleteBookmarkButton";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Bookmarks",
};

export default async function ReaderBookmarksPage() {
  const user = await getCurrentUserContext();
  const { bookmarks } = await getReaderPortalOverview(user?.id ?? "");

  type BmRow = {
    id: string;
    chapter_number: number;
    note: string | null;
    created_at: string;
    books: { id: string; title: string; slug: string } | null;
  };

  const rows = bookmarks as unknown as BmRow[];

  return (
    <div>
      <AdminPageHeader
        eyebrow="Saved Passages"
        title="Bookmarks"
        subtitle="Jump back to any chapter or note you marked inside the online reader."
      />
      <Card variant="surface" padding="md">
        {rows.length === 0 ? (
          <EmptyState
            title="No Bookmarks Saved"
            description="Tap the bookmark icon inside the online reader to save chapters and personal notes."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Chapter</th>
                  <th>Note</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((bm) => (
                  <tr key={bm.id}>
                    <td><strong>{bm.books?.title ?? "Book"}</strong></td>
                    <td>Chapter {bm.chapter_number}</td>
                    <td className={styles.mutedCell}>{bm.note || "—"}</td>
                    <td>
                      <div className={styles.inlineActions}>
                        {bm.books && (
                          <Button href={`/read/${bm.books.slug}`} size="sm" variant="outline">
                            Open
                          </Button>
                        )}
                        <DeleteBookmarkButton bookmarkId={bm.id} />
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
