import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import {
  getAdminSettingsAndHomepage,
  listAdminAuthors,
  listAdminBooks,
  listAdminSeries,
  listAdminUniverses,
} from "@/services/cms/queries";
import { SettingsClient } from "./SettingsClient";

export const metadata: Metadata = {
  title: "Site Settings & Homepage CMS",
};

export default async function AdminSettingsPage() {
  const [{ settings, sections }, books, universes, seriesList, authors] = await Promise.all([
    getAdminSettingsAndHomepage(),
    listAdminBooks(),
    listAdminUniverses(),
    listAdminSeries(),
    listAdminAuthors(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Platform Configuration"
        title="Website Settings & Dynamic Homepage"
        subtitle="Control public homepage composition, choose exactly which books, universes, series, and authors are featured, and manage platform policies."
      />
      <SettingsClient
        sections={sections}
        settings={settings}
        curations={{
          books: books.map((b) => ({
            id: b.id,
            title: b.title,
            meta: b.subtitle ? `${b.subtitle} • ${b.status}` : b.status,
            isFeatured: b.is_featured,
          })),
          universes: universes.map((u) => ({
            id: u.id,
            title: u.name,
            meta: u.tagline ?? `/universes/${u.slug}`,
            isFeatured: u.is_featured,
          })),
          series: seriesList.map((s) => ({
            id: s.id,
            title: s.name,
            meta: s.universe_name,
            isFeatured: s.is_featured,
          })),
          authors: authors.map((a) => ({
            id: a.id,
            title: a.pen_name,
            meta: a.country ?? a.status,
            isFeatured: a.is_featured,
          })),
        }}
      />
    </div>
  );
}
