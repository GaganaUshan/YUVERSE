import type { Metadata } from "next";
import { AdminPageHeader, StatCard } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getAdminDashboardStats, listAdminBooks } from "@/services/cms/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const [stats, pendingBooks] = await Promise.all([
    getAdminDashboardStats(),
    listAdminBooks("under_review"),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Executive Overview"
        title="Publishing House Command"
        subtitle="Monitor catalogue health, author submissions, dual-currency sales, and royalty obligations."
        action={
          <Button href="/admin/books" variant="primary" size="sm">
            Manage Publications
          </Button>
        }
      />

      <div className={styles.statsGrid}>
        <StatCard label="Total Books" value={stats.totalBooks} hint="Across all lifecycle states" />
        <StatCard label="Published Books" value={stats.publishedBooks} accent />
        <StatCard label="Draft Publications" value={stats.draftBooks} />
        <StatCard
          label="Pending Approvals"
          value={stats.pendingApprovals}
          hint="Awaiting editorial review"
          accent={stats.pendingApprovals > 0}
        />
        <StatCard label="Total Authors" value={stats.totalAuthors} />
        <StatCard label="Registered Readers" value={stats.registeredReaders} />
        <StatCard label="Total Orders" value={stats.totalOrders} />
        <StatCard
          label="Gross Revenue (LKR)"
          value={formatCurrency(stats.grossRevenueLkr, "LKR")}
          accent
        />
        <StatCard
          label="Gross Revenue (USD)"
          value={formatCurrency(stats.grossRevenueUsd, "USD")}
          accent
        />
        <StatCard label="Refunds" value={stats.totalRefunds} />
        <StatCard
          label="Outstanding Royalties (LKR)"
          value={formatCurrency(stats.outstandingEarningsLkr, "LKR")}
        />
        <StatCard
          label="Outstanding Royalties (USD)"
          value={formatCurrency(stats.outstandingEarningsUsd, "USD")}
        />
      </div>

      <div className={styles.sectionGrid}>
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Submission Approval Queue</h2>
          {pendingBooks.length === 0 ? (
            <p className={styles.mutedCell}>
              No manuscripts are currently awaiting editorial approval.
            </p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Authors</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingBooks.map((book) => (
                    <tr key={book.id}>
                      <td>{book.title}</td>
                      <td className={styles.mutedCell}>{book.authors.join(", ") || "Unassigned"}</td>
                      <td>
                        <Badge tone="warning">{book.status}</Badge>
                      </td>
                      <td>
                        <Button href="/admin/books" variant="outline" size="sm">
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Quick CMS Actions</h2>
          <div className={styles.sectionStack}>
            <Button href="/admin/books" variant="secondary" fullWidth>
              Create or Edit Publication
            </Button>
            <Button href="/admin/characters" variant="secondary" fullWidth>
              Manage Character Encyclopedia
            </Button>
            <Button href="/admin/media" variant="secondary" fullWidth>
              Upload Cover &amp; Artwork (Cloudinary)
            </Button>
            <Button href="/admin/settings" variant="secondary" fullWidth>
              Configure Homepage Sections
            </Button>
            <Button href="/admin/audit-logs" variant="outline" fullWidth>
              Inspect Administrative Audit Trail
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
