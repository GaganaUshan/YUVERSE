import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorWorkspaceData } from "@/services/author/queries";
import { ManuscriptUploaderClient } from "./ManuscriptUploaderClient";

export const metadata: Metadata = {
  title: "Manuscripts — Author Studio",
};

export default async function AuthorManuscriptsPage() {
  const user = await getCurrentUserContext();
  const { books } = await getAuthorWorkspaceData(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Private Storage"
        title="Manuscripts & Preview Files"
        subtitle="Upload private manuscript drafts and independent 5-chapter preview editions directly to encrypted Supabase Storage."
      />
      <ManuscriptUploaderClient books={books.map((b) => ({ id: b.id, label: b.title }))} />
    </div>
  );
}
