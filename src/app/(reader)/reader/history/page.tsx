import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Reading History",
};

export default async function ReaderHistoryPage() {
  const user = await getCurrentUserContext();
  const { progressList } = await getReaderPortalOverview(user?.id ?? "");

  type ProgRow = {
    id: string;
    current_chapter_number: number;
    percent_complete: number;
    last_read_at: string;
    books: { id: string; title: string; slug: string } | null;
  };

  const rows = progressList as unknown as ProgRow[];

  return (
    <div>
      <AdminPageHeader
        eyebrow="Continuity"
        title="Reading History"
        subtitle="Pick up right where you left off across any volume."
      />
      <Card variant="surface" padding="md">
        {rows.length === 0 ? (
          <EmptyState
            title="No Reading Activity Yet"
            description="Open any preview or purchased book to start tracking your reading progress."
            action={
              <Button href="/read/the-college-of-zodiac-book-1" variant="primary">
                Read Free Preview
              </Button>
            }
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Chapter</th>
                  <th>Progress</th>
                  <th>Last Read</th>
                  <th>Resume</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.books?.title ?? "Book"}</strong></td>
                    <td>Chapter {p.current_chapter_number}</td>
                    <td>{Math.round(Number(p.percent_complete))}%</td>
                    <td className={styles.mutedCell}>
                      {new Date(p.last_read_at).toLocaleDateString()}
                    </td>
                    <td>
                      {p.books && (
                        <Button href={`/read/${p.books.slug}`} size="sm" variant="outline">
                          Resume
                        </Button>
                      )}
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
