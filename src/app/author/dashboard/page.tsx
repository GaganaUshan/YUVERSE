import type { Metadata } from "next";
import { AdminPageHeader, StatCard } from "@/components/dashboards/AdminPrimitives";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Author Dashboard",
};

export default async function AuthorDashboardPage() {
  const user = await getCurrentUserContext();
  const { author, metrics } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Author Studio"
        title={`Welcome, ${author?.pen_name ?? "Author"}`}
        subtitle="Track your publications, editorial approvals, book sales, and transparent royalty earnings."
        action={
          <Button href="/author/books/new" variant="primary" size="sm">
            + Create New Book
          </Button>
        }
      />

      <div className={styles.statsGrid}>
        <StatCard label="Total Publications" value={metrics.totalPublications} />
        <StatCard label="Published Books" value={metrics.publishedBooks} accent />
        <StatCard label="Draft Books" value={metrics.draftBooks} />
        <StatCard label="Pending Approvals" value={metrics.pendingApprovals} />
        <StatCard label="Total Copies Sold" value={metrics.totalCopiesSold} accent />
        <StatCard
          label="Gross Sales (LKR)"
          value={formatCurrency(metrics.grossSalesLkr, "LKR")}
        />
        <StatCard
          label="Gross Sales (USD)"
          value={formatCurrency(metrics.grossSalesUsd, "USD")}
        />
        <StatCard
          label="Net Earnings (LKR)"
          value={formatCurrency(metrics.netEarningsLkr, "LKR")}
          accent
        />
        <StatCard
          label="Pending Earnings (LKR)"
          value={formatCurrency(metrics.pendingEarningsLkr, "LKR")}
        />
        <StatCard
          label="Paid Earnings (LKR)"
          value={formatCurrency(metrics.paidEarningsLkr, "LKR")}
        />
      </div>

      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Workspace Shortcuts</h2>
        <div className={styles.inlineActions}>
          <Button href="/author/books/new" variant="primary" size="sm">
            Launch 10-Step Book Wizard
          </Button>
          <Button href="/author/manuscripts" variant="secondary" size="sm">
            Upload Manuscript / Preview
          </Button>
          <Button href="/author/earnings" variant="outline" size="sm">
            View Royalty Earnings
          </Button>
        </div>
      </Card>
    </div>
  );
}
