import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { listAdminAuthors, listAdminBooks, listAdminRoyalties } from "@/services/cms/queries";
import { RoyaltyAgreementForm } from "./RoyaltyAgreementForm";
import styles from "@/components/dashboards/AdminCommon.module.css";

export const metadata: Metadata = {
  title: "Royalties & Settlements",
};

export default async function AdminRoyaltiesPage() {
  const [{ agreements, ledger }, books, authors] = await Promise.all([
    listAdminRoyalties(),
    listAdminBooks(),
    listAdminAuthors(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Commerce & Finance"
        title="Royalty Agreements & Earnings Ledger"
        subtitle="Configure multi-author royalty splits (validated to 100%) and oversee manual author settlement approvals."
      />
      <div className={styles.sectionStack}>
        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Active &amp; Draft Agreements ({agreements.length})</h2>
          {agreements.length === 0 ? (
            <EmptyState
              title="No Royalty Agreements Loaded"
              description="Create a royalty agreement below or connect Supabase to view seeded agreements."
            />
          ) : (
            <p className={styles.mutedCell}>{agreements.length} agreement(s) loaded.</p>
          )}
        </Card>

        <Card variant="surface" padding="md">
          <h2 className={styles.sectionTitle}>Earnings Ledger ({ledger.length})</h2>
          {ledger.length === 0 ? (
            <EmptyState
              title="No Royalty Ledger Entries Yet"
              description="Verified book sales and refund adjustments will automatically post immutable entries here."
            />
          ) : (
            <p className={styles.mutedCell}>{ledger.length} ledger entry(ies) loaded.</p>
          )}
        </Card>

        <RoyaltyAgreementForm
          books={books.map((b) => ({ id: b.id, label: b.title }))}
          authors={authors.map((a) => ({ id: a.id, label: a.pen_name }))}
        />
      </div>
    </div>
  );
}
