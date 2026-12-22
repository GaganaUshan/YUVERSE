import type { Metadata } from "next";
import { ReaderShelfDashboard, type ShelfBookItem } from "@/components/reader/ReaderShelfDashboard";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getReaderPortalOverview } from "@/services/reader/queries";
import { getPublicCatalogue } from "@/services/public/queries";

export const metadata: Metadata = {
  title: "Reader Dashboard",
};

export default async function ReaderDashboardPage() {
  const user = await getCurrentUserContext();
  const [overview, catalogue] = await Promise.all([
    getReaderPortalOverview(user?.id ?? ""),
    getPublicCatalogue({ pageSize: 12 }),
  ]);

  type EntRow = {
    books: { id: string } | null;
  };
  const ownedIds = new Set(
    (overview.entitlements as unknown as EntRow[])
      .map((e) => e.books?.id)
      .filter((id): id is string => Boolean(id)),
  );

  const shelfBooks: ShelfBookItem[] = catalogue.books.map((b) => ({
    id: b.id,
    title: b.title,
    slug: b.slug,
    authorName: b.authors.map((a) => a.pen_name).join(", ") || "Yuverse Author",
    synopsis: b.short_description || b.full_synopsis?.slice(0, 220) || "Explore this Yuverse edition.",
    coverUrl: b.cover_image_url,
    edition: b.edition,
    owned: ownedIds.has(b.id),
  }));

  return (
    <ReaderShelfDashboard
      books={shelfBooks}
      ownedCount={overview.entitlements.length}
      bookmarkCount={overview.bookmarks.length}
    />
  );
}
