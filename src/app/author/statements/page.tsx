import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Earnings Statements",
};

export default async function AuthorStatementsPage() {
  const user = await getCurrentUserContext();
  const { author, metrics } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Financial Records"
        title="Earnings Statements"
        subtitle="Summary of settled and pending author payouts approved by Yuverse Finance."
      />
      <Card variant="translucent" padding="lg">
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
          <div>
            <h2 style={{ fontSize: "1.5rem", color: "var(--accent-gold-light)" }}>
              Yuverse Publishing — Author Statement
            </h2>
            <p className={styles.mutedCell}>Author: {author?.pen_name ?? "Author"}</p>
          </div>
          <Badge tone="gold">Manual Settlement Model</Badge>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Currency</th>
                <th>Gross Sales</th>
                <th>Net Earnings</th>
                <th>Pending Payout</th>
                <th>Paid Out</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>LKR</strong></td>
                <td>{formatCurrency(metrics.grossSalesLkr, "LKR")}</td>
                <td>{formatCurrency(metrics.netEarningsLkr, "LKR")}</td>
                <td>{formatCurrency(metrics.pendingEarningsLkr, "LKR")}</td>
                <td>{formatCurrency(metrics.paidEarningsLkr, "LKR")}</td>
              </tr>
              <tr>
                <td><strong>USD</strong></td>
                <td>{formatCurrency(metrics.grossSalesUsd, "USD")}</td>
                <td>{formatCurrency(metrics.netEarningsUsd, "USD")}</td>
                <td>{formatCurrency(metrics.pendingEarningsUsd, "USD")}</td>
                <td>{formatCurrency(metrics.paidEarningsUsd, "USD")}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
