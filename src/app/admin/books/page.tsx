import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import {
  listAdminAccessCodes,
  listAdminAuthors,
  listAdminBookFiles,
  listAdminBooks,
  listAdminGenres,
  listAdminSeries,
  listAdminUniverses,
} from "@/services/cms/queries";
import { BookAdminClient } from "./BookAdminClient";

export const metadata: Metadata = {
  title: "Manage Books",
};

export default async function AdminBooksPage() {
  const [books, authors, universes, seriesList, genres, bookFiles, accessCodes] = await Promise.all([
    listAdminBooks(),
    listAdminAuthors(),
    listAdminUniverses(),
    listAdminSeries(),
    listAdminGenres(),
    listAdminBookFiles(),
    listAdminAccessCodes(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Books, Files & Access Codes"
        subtitle="Create or edit publications, tag genres, upload Full PDF/EPUB and preview files, manage free access codes, and control publishing status."
      />
      <BookAdminClient
        books={books}
        authors={authors.map((a) => ({ id: a.id, label: a.pen_name }))}
        universes={universes.map((u) => ({ id: u.id, label: u.name }))}
        seriesList={seriesList.map((s) => ({ id: s.id, label: s.name }))}
        genres={genres}
        bookFiles={bookFiles}
        accessCodes={accessCodes}
      />
    </div>
  );
}
