import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import { WishlistButton } from "@/components/books/WishlistButton";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderWishlist } from "@/services/reader/queries";

export const metadata: Metadata = {
  title: "Saved Wishlist",
};

export default async function ReaderWishlistPage() {
  const user = await getCurrentUserContext();
  const items = await getReaderWishlist(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Read Later"
        title="Saved Wishlist"
        subtitle="Books you have saved to read or purchase later."
      />
      {items.length === 0 ? (
        <EmptyState
          title="Your Wishlist Is Empty"
          description="Tap the Wishlist heart button on any book page to save it here for later."
          action={
            <Button href="/catalogue" variant="primary">
              Browse Catalogue
            </Button>
          }
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
            gap: "1.25rem",
          }}
        >
          {items.map((item) => (
            <Card key={item.id} variant="surface" padding="md">
              {item.cover_image_url && (
                <Link
                  href={`/books/${item.slug}`}
                  style={{
                    display: "block",
                    position: "relative",
                    width: "100%",
                    aspectRatio: "2 / 3",
                    borderRadius: 8,
                    overflow: "hidden",
                    marginBottom: "0.85rem",
                  }}
                >
                  <Image
                    src={item.cover_image_url}
                    alt={item.title}
                    fill
                    sizes="260px"
                    style={{ objectFit: "cover" }}
                  />
                </Link>
              )}
              <h2 style={{ fontSize: "1.3rem", color: "var(--text-primary)" }}>
                <Link href={`/books/${item.slug}`}>{item.title}</Link>
              </h2>
              {item.subtitle && (
                <p
                  style={{
                    fontFamily: "var(--font-serif)",
                    fontStyle: "italic",
                    fontSize: "0.95rem",
                    color: "var(--accent-gold-light)",
                    marginTop: 2,
                  }}
                >
                  {item.subtitle}
                </p>
              )}
              <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: 4 }}>
                {item.edition}
              </p>
              <div style={{ marginTop: "1rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <Button href={`/books/${item.slug}`} variant="primary" size="sm">
                  View Book
                </Button>
                <WishlistButton
                  bookId={item.bookId}
                  bookSlug={item.slug}
                  initialSaved={true}
                  isAuthenticated={true}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
