import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/dashboards/AdminPrimitives";
import { getCurrentUserContext, hasRole } from "@/lib/permissions/rbac";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { ReaderProfileForm } from "./ReaderProfileForm";

export const metadata: Metadata = {
  title: "My Profile",
};

export default async function ReaderProfilePage() {
  const user = await getCurrentUserContext();
  const isAuthor = hasRole(user, "author");

  let bio = "";
  let authorRequestStatus: "none" | "pending" | "declined" = "none";
  let pendingPenName = "";

  if (user && getSupabasePublicEnv().isConfigured) {
    const admin = createSupabaseAdminClient();
    const [{ data: prof }, { data: authorRow }] = await Promise.all([
      admin.from("profiles").select("bio").eq("id", user.id).maybeSingle(),
      admin
        .from("authors")
        .select("pen_name, status, social_links")
        .eq("profile_id", user.id)
        .maybeSingle(),
    ]);

    bio = (prof?.bio as string | null) ?? "";
    if (authorRow && !isAuthor) {
      const links = (authorRow.social_links ?? {}) as Record<string, unknown>;
      if (links.author_request_status === "pending" && authorRow.status === "inactive") {
        authorRequestStatus = "pending";
        pendingPenName = authorRow.pen_name;
      } else if (links.author_request_status === "declined") {
        authorRequestStatus = "declined";
      }
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Account Management"
        title="My Profile"
        subtitle="Upload your profile photo, update your details, and request Author Studio access."
      />
      <ReaderProfileForm
        email={user?.email ?? ""}
        defaultFullName={user?.profile?.full_name ?? ""}
        defaultDisplayName={user?.profile?.display_name ?? ""}
        defaultAvatarUrl={user?.profile?.avatar_url ?? ""}
        defaultBio={bio}
        defaultCurrency={user?.profile?.preferred_currency ?? "LKR"}
        isAuthor={isAuthor}
        authorRequestStatus={authorRequestStatus}
        pendingPenName={pendingPenName}
      />
    </div>
  );
}
