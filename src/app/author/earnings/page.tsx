import type { Metadata } from "next";
import { AdminPageHeader, StatCard } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { formatCurrency } from "@/lib/utils/format";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Earnings & Royalties",
};

export default async function AuthorEarningsPage() {
  const user = await getCurrentUserContext();
  const { metrics, agreements, ledger } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Royalties"
        title="Earnings & Royalty Agreements"
        subtitle="Your active royalty terms (read-only) and itemized net earnings ledger."
      />
      <div className={styles.statsGrid}>
        <StatCard label="Net Earnings (LKR)" value={formatCurrency(metrics.netEarningsLkr, "LKR")} accent />
        <StatCard label="Pending (LKR)" value={formatCurrency(metrics.pendingEarningsLkr, "LKR")} />
        <StatCard label="Paid (LKR)" value={formatCurrency(metrics.paidEarningsLkr, "LKR")} />
        <StatCard label="Net Earnings (USD)" value={formatCurrency(metrics.netEarningsUsd, "USD")} accent />
      </div>

      <div className={styles.sectionStack}>
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>My Royalty Agreements (Read-Only)</h2>
          {agreements.length === 0 ? (
            <EmptyState
              title="No Active Royalty Agreements"
              description="Finance Administrators configure and activate royalty splits before publication."
            />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Contract Ref</th>
                    <th>Yuverse Share</th>
                    <th>Your Author Pool Share</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {agreements.map((a) => (
                    <tr key={a.id}>
                      <td><strong>{a.book_title}</strong></td>
                      <td className={styles.mutedCell}>{a.contract_reference ?? "—"}</td>
                      <td>{a.platform_share_pct}%</td>
                      <td><strong>{a.author_pool_share_pct}%</strong></td>
                      <td>
                        <Badge tone={a.status === "active" ? "success" : "warning"}>{a.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Itemized Royalty Ledger</h2>
          {ledger.length === 0 ? (
            <EmptyState
              title="No Ledger Entries Yet"
              description="Each verified sale or refund adjustment on your books creates an immutable ledger row."
            />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Book</th>
                    <th>Type</th>
                    <th>Net Distributable</th>
                    <th>Your Share</th>
                    <th>Settlement</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((l) => (
                    <tr key={l.id}>
                      <td className={styles.mutedCell}>{new Date(l.created_at).toLocaleDateString()}</td>
                      <td><strong>{l.book_title}</strong></td>
                      <td className={styles.mutedCell}>{l.entry_type}</td>
                      <td>{formatCurrency(l.net_distributable, l.currency)}</td>
                      <td><strong>{formatCurrency(l.author_amount, l.currency)}</strong></td>
                      <td>
                        <Badge tone={l.settlement_status === "paid" ? "success" : "gold"}>
                          {l.settlement_status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
