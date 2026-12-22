import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { listAdminSeries, listAdminUniverses } from "@/services/cms/queries";
import { SeriesFormClient } from "./SeriesFormClient";

export const metadata: Metadata = {
  title: "Book Series CMS",
};

export default async function AdminSeriesPage() {
  const [seriesList, universes] = await Promise.all([listAdminSeries(), listAdminUniverses()]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Book Series"
        subtitle="Organize multi-volume chronicles and link them to their parent fictional universes."
      />
      <SeriesFormClient
        seriesList={seriesList}
        universes={universes.map((u) => ({ id: u.id, label: u.name }))}
      />
    </div>
  );
}
