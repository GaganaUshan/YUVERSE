import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { getAuthorRecordForUser } from "@/services/author/queries";
import { AuthorProfileForm } from "./AuthorProfileForm";

export const metadata: Metadata = {
  title: "Author Profile",
};

export default async function AuthorProfilePage() {
  const user = await getCurrentUserContext();
  const author = await getAuthorRecordForUser(user?.id ?? "");

  return (
    <div>
      <AdminPageHeader
        eyebrow="Public Identity"
        title="Author Profile"
        subtitle="Manage the biography, portrait, and links displayed on your public Yuverse author page."
      />
      <AuthorProfileForm
        defaults={{
          penName: author?.pen_name ?? "",
          shortBio: author?.short_bio ?? "",
          fullBio: author?.full_bio ?? "",
          portraitUrl: author?.portrait_url ?? "",
          country: author?.country ?? "",
          websiteUrl: author?.website_url ?? "",
        }}
      />
    </div>
  );
}
