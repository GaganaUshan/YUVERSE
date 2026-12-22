import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { listAdminAuthors, listAdminBooks, listAdminUniverses } from "@/services/cms/queries";
import { BookAdminClient } from "./BookAdminClient";

export const metadata: Metadata = {
  title: "Manage Books",
};

export default async function AdminBooksPage() {
  const [books, authors, universes] = await Promise.all([
    listAdminBooks(),
    listAdminAuthors(),
    listAdminUniverses(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Books & Publication Approvals"
        subtitle="Create publications, manage dual-currency LKR/USD pricing, review author submissions, and control publishing status."
      />
      <BookAdminClient
        books={books}
        authors={authors.map((a) => ({ id: a.id, label: a.pen_name }))}
        universes={universes.map((u) => ({ id: u.id, label: u.name }))}
      />
    </div>
  );
}
