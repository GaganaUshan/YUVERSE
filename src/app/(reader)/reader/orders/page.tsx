import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";
import { formatCurrency } from "@/lib/utils/format";
import type { CurrencyCode } from "@/types/domain";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "My Orders",
};

export default async function ReaderOrdersPage() {
  const user = await getCurrentUserContext();
  const { orders } = await getReaderPortalOverview(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Purchase History"
        title="Orders"
        subtitle="Your immutable LKR and USD digital bookstore receipts."
      />
      <Card variant="surface" padding="md">
        {orders.length === 0 ? (
          <EmptyState
            title="No Orders Yet"
            description="Your completed and pending digital book purchases will appear here."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.order_number}</strong></td>
                    <td>{formatCurrency(Number(o.total_amount), o.currency as CurrencyCode)}</td>
                    <td>
                      <Badge tone={o.status === "paid" ? "success" : "warning"}>{o.status}</Badge>
                    </td>
                    <td className={styles.mutedCell}>
                      {new Date(o.created_at).toLocaleDateString()}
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
