import type { ReactNode } from "react";
import { AuthorShell } from "@/components/layout/AuthorShell";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { requireRole } from "@/lib/permissions/rbac";
import { getAuthorRecordForUser } from "@/services/author/queries";

export const dynamic = "force-dynamic";

export default async function AuthorLayout({ children }: { children: ReactNode }) {
  if (!getSupabasePublicEnv().isConfigured) {
    return (
      <AuthorShell
        userEmail="author-preview@yuverse.local"
        penName="Gagana Yushan"
        isDevPreview={true}
      >
        {children}
      </AuthorShell>
    );
  }

  const user = await requireRole(["author", "publishing_admin", "super_admin"], "/");
  const author = await getAuthorRecordForUser(user.id);

  return (
    <AuthorShell
      userEmail={user.email}
      penName={author?.pen_name ?? user.profile?.display_name ?? "Author"}
      isDevPreview={false}
    >
      {children}
    </AuthorShell>
  );
}
