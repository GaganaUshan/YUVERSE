import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { BookCreationWizard } from "@/components/dashboards/BookCreationWizard";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";

export const metadata: Metadata = {
  title: "Edit Book Draft",
};

export default async function AuthorEditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUserContext();
  const { books } = await getAuthorWorkspaceData(user?.id ?? "");
  const book = books.find((b) => b.id === id);

  if (!book) notFound();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Edit Draft"
        title={book.title}
        subtitle="Continue editing your draft publication and submit when ready for editorial approval."
      />
      <BookCreationWizard
        initial={{
          id: book.id,
          title: book.title,
          subtitle: book.subtitle ?? "",
          slug: book.slug,
          shortDescription: book.short_description ?? "",
          fullSynopsis: book.full_synopsis ?? "",
          coverImageUrl: book.cover_image_url ?? "",
          language: book.language,
          isbn: book.isbn ?? "",
          edition: book.edition,
          pageCount: book.page_count ?? undefined,
          priceLkr: book.priceLkr,
          priceUsd: book.priceUsd,
        }}
      />
    </div>
  );
}
