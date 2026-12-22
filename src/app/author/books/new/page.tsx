import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { BookCreationWizard } from "@/components/dashboards/BookCreationWizard";

export const metadata: Metadata = {
  title: "Create Book — Author Studio",
};

export default function AuthorCreateBookPage() {
  return (
    <div>
      <AdminPageHeader
        eyebrow="10-Step Guided Workflow"
        title="Create New Publication"
        subtitle="Your progress autosaves as a private draft. Only you and Yuverse Publishing Admins can view unpublished drafts."
      />
      <BookCreationWizard />
    </div>
  );
}
