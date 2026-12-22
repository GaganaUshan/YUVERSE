import type { Metadata } from "next";
import { AdminPageHeader, StatCard } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { getAdminDashboardStats } from "@/services/cms/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Financial & Publishing Reports",
};

export default async function AdminReportsPage() {
  const stats = await getAdminDashboardStats();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Analytics & Compliance"
        title="Financial & Catalogue Reports"
        subtitle="Dual-currency revenue breakdown, refund volume, and pending author royalty liabilities."
      />
      <div className={styles.statsGrid}>
        <StatCard
          label="LKR Gross Revenue"
          value={formatCurrency(stats.grossRevenueLkr, "LKR")}
          accent
        />
        <StatCard
          label="USD Gross Revenue"
          value={formatCurrency(stats.grossRevenueUsd, "USD")}
          accent
        />
        <StatCard
          label="Pending Author Payouts (LKR)"
          value={formatCurrency(stats.outstandingEarningsLkr, "LKR")}
        />
        <StatCard
          label="Pending Author Payouts (USD)"
          value={formatCurrency(stats.outstandingEarningsUsd, "USD")}
        />
      </div>
      <Card variant="surface" padding="md">
        <h2 className={styles.sectionTitle}>Settlement &amp; Audit Policy</h2>
        <p className={styles.mutedCell}>
          Yuverse separates LKR and USD accounting ledgers so historical orders and royalty
          statements remain exact without currency-drift distortion. Automated bank payouts are
          intentionally disabled; Finance Admins approve and record manual settlement references in{" "}
          <strong>/admin/royalties</strong>.
        </p>
      </Card>
    </div>
  );
}
