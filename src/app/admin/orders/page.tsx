import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminOrders } from "@/services/cms/queries";
import { formatCurrency } from "@/lib/utils/format";
import type { CurrencyCode } from "@/types/domain";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Orders Management",
};

export default async function AdminOrdersPage() {
  const orders = await listAdminOrders();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Commerce & Finance"
        title="Orders"
        subtitle="Immutable dual-currency (LKR & USD) order records with verified payment states."
      />
      <Card variant="surface" padding="md">
        {orders.length === 0 ? (
          <EmptyState
            title="No Orders Recorded"
            description="Completed and pending PayHere bookstore orders will appear here."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>{o.order_number}</strong>
                    </td>
                    <td>
                      <div>{o.billing_name ?? "—"}</div>
                      <div className={styles.mutedCell}>{o.billing_email ?? "—"}</div>
                    </td>
                    <td>{formatCurrency(Number(o.total_amount), o.currency as CurrencyCode)}</td>
                    <td>
                      <Badge
                        tone={
                          o.status === "paid"
                            ? "success"
                            : o.status === "refunded"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {o.status}
                      </Badge>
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
