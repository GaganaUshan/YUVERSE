import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Checkout Cancelled",
};

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string }>;
}) {
  const { book } = await searchParams;

  return (
    <div className="container-narrow" style={{ paddingBlock: "5rem" }}>
      <Card variant="surface" padding="lg">
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
          <p style={{ fontSize: "0.75rem", letterSpacing: "0.18em", color: "var(--status-warning)" }}>
            CHECKOUT CANCELLED
          </p>
          <h1 style={{ fontSize: "2.1rem" }}>Payment Was Not Completed</h1>
          <p style={{ color: "var(--text-secondary)", maxWidth: "460px", fontSize: "0.95rem" }}>
            No charges were finalized and no book entitlement was created. You may return to the
            book page or continue reading the 5-chapter free preview.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
            {book && (
              <Button href={`/books/${book}`} variant="primary">
                Return to Book
              </Button>
            )}
            <Button href="/catalogue" variant="outline">
              Browse Catalogue
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
