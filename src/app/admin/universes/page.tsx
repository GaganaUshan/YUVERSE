import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { listAdminUniverses } from "@/services/cms/queries";
import { UniverseFormClient } from "./UniverseFormClient";

export const metadata: Metadata = {
  title: "Fictional Universes CMS",
};

export default async function AdminUniversesPage() {
  const universes = await listAdminUniverses();

  return (
    <div>
      <AdminPageHeader
        eyebrow="Publishing CMS"
        title="Fictional Universes"
        subtitle="Manage interconnected literary worlds spanning series, standalone volumes, and character encyclopedias."
      />
      <UniverseFormClient universes={universes} />
    </div>
  );
}
