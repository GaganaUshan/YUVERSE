import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { BookCreationWizard } from "@/components/dashboards/BookCreationWizard";
import { getPublicSeriesList, getPublicUniverses } from "@/services/public/queries";

export const metadata: Metadata = {
  title: "Create Book — Author Studio",
};

export default async function AuthorCreateBookPage() {
  const [universes, seriesList] = await Promise.all([
    getPublicUniverses(),
    getPublicSeriesList(),
  ]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="10-Step Guided Workflow"
        title="Create New Publication"
        subtitle="Your progress autosaves as a private draft. Only you and Yuverse Publishing Admins can view unpublished drafts."
      />
      <BookCreationWizard
        universes={universes.map((u) => ({ id: u.id, label: u.name }))}
        seriesList={seriesList.map((s) => ({ id: s.id, label: s.name }))}
      />
    </div>
  );
}
