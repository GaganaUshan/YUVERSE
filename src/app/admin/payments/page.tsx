import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminPayments } from "@/services/cms/queries";
import { formatCurrency } from "@/lib/utils/format";
import type { CurrencyCode } from "@/types/domain";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Payments Log",
};

export default async function AdminPaymentsPage() {
  const payments = await listAdminPayments();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Commerce & Finance"
        title="Payments & IPN Verification"
        subtitle="Server-verified PayHere gateway transactions, MD5 signature checks, and gateway fees."
      />
      <Card variant="surface" padding="md">
        {payments.length === 0 ? (
          <EmptyState
            title="No Payment Transactions Yet"
            description="Verified PayHere IPN notifications will populate this ledger automatically."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Gateway Ref</th>
                  <th>Amount</th>
                  <th>Fee</th>
                  <th>MD5 Verified</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.gateway_payment_id ?? "Pending"}</strong>
                      <div className={styles.mutedCell}>{p.gateway}</div>
                    </td>
                    <td>{formatCurrency(Number(p.amount), p.currency as CurrencyCode)}</td>
                    <td className={styles.mutedCell}>
                      {formatCurrency(Number(p.gateway_fee), p.currency as CurrencyCode)}
                    </td>
                    <td>
                      <Badge tone={p.md5sig_verified ? "success" : "danger"}>
                        {p.md5sig_verified ? "Verified" : "Unverified"}
                      </Badge>
                    </td>
                    <td>
                      <Badge tone={p.status === "succeeded" ? "success" : "warning"}>
                        {p.status}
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
  );
}
