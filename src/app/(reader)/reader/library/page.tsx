import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { RedeemCodeBox } from "@/components/reader/RedeemCodeBox";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";

export const metadata: Metadata = {
  title: "My Library",
};

export default async function ReaderLibraryPage() {
  const user = await getCurrentUserContext();
  const { entitlements } = await getReaderPortalOverview(user?.id ?? "");

  type EntitlementRow = {
    id: string;
    granted_at: string;
    books: { id: string; title: string; slug: string; edition: string } | null;
  };

  const items = entitlements as unknown as EntitlementRow[];

  return (
    <div>
      <AdminPageHeader
        eyebrow="Reader Portal"
        title="My Library"
        subtitle="All digital editions unlocked on your Yuverse account."
      />
      <div style={{ marginBottom: "1.5rem", maxWidth: 560 }}>
        <RedeemCodeBox
          redirectAfterUnlock="reader"
          title="Unlock a Book with a Free Access Code"
          description="Have a complimentary or promo code? Enter it below to add the book directly to your Library and start reading immediately."
        />
      </div>
      {items.length === 0 ? (
        <EmptyState
          title="Your Library Is Ready"
          description="Purchased books appear here immediately upon verified PayHere payment confirmation."
          action={<Button href="/catalogue" variant="primary">Browse Catalogue</Button>}
        />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.25rem" }}>
          {items.map((item) =>
            item.books ? (
              <Card key={item.id} variant="surface" padding="md">
                <h2 style={{ fontSize: "1.35rem", color: "var(--accent-gold-light)" }}>
                  {item.books.title}
                </h2>
                <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "4px" }}>
                  {item.books.edition}
                </p>
                <div style={{ marginTop: "1rem" }}>
                  <Button href={`/read/${item.books.slug}`} variant="primary" size="sm" fullWidth>
                    Read Online
                  </Button>
                </div>
              </Card>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}
