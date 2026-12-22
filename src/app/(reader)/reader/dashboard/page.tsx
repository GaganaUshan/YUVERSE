import type { Metadata } from "next";
import { AdminPageHeader, StatCard } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Reader Dashboard",
};

export default async function ReaderDashboardPage() {
  const user = await getCurrentUserContext();
  const overview = await getReaderPortalOverview(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Personal Sanctuary"
        title="Reader Dashboard"
        subtitle="Resume your current chapter, access purchased PDF/EPUB editions, and manage bookmarks."
        action={
          <Button href="/catalogue" variant="primary" size="sm">
            Explore Bookstore
          </Button>
        }
      />

      <div className={styles.statsGrid}>
        <StatCard label="Owned Editions" value={overview.entitlements.length} accent />
        <StatCard label="In Progress" value={overview.progressList.length} />
        <StatCard label="Saved Bookmarks" value={overview.bookmarks.length} />
        <StatCard label="Total Orders" value={overview.orders.length} />
      </div>

      <Card variant="translucent" padding="lg">
        <h2 className={styles.sectionTitle}>Featured Free Preview</h2>
        <p className={styles.mutedCell} style={{ marginBottom: "1rem" }}>
          Start reading up to 5 free preview chapters of our flagship release right in the Yuverse
          online reader.
        </p>
        <Button href="/read/the-college-of-zodiac-book-1" variant="primary">
          Open The College of Zodiac – Book I
        </Button>
      </Card>
    </div>
  );
}
