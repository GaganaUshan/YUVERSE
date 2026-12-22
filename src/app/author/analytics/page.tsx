import type { Metadata } from "next";
import { AdminPageHeader, StatCard } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Sales Analytics — Author Studio",
};

export default async function AuthorAnalyticsPage() {
  const user = await getCurrentUserContext();
  const { metrics } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Performance"
        title="Sales Analytics"
        subtitle="Verified unit sales and dual-currency gross sales attributed to your publications."
      />
      <div className={styles.statsGrid}>
        <StatCard label="Total Copies Sold" value={metrics.totalCopiesSold} accent />
        <StatCard label="Gross Sales (LKR)" value={formatCurrency(metrics.grossSalesLkr, "LKR")} />
        <StatCard label="Gross Sales (USD)" value={formatCurrency(metrics.grossSalesUsd, "USD")} />
        <StatCard label="Published Titles" value={metrics.publishedBooks} />
      </div>
      <Card variant="surface" padding="md">
        <p className={styles.mutedCell}>
          Sales figures reflect strictly server-verified PayHere orders and automatically account
          for refunds or chargebacks.
        </p>
      </Card>
    </div>
  );
}
