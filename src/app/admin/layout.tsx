import type { ReactNode } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { requireAdmin } from "@/lib/permissions/rbac";
import type { RoleSlug } from "@/types/domain";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { isConfigured } = getSupabasePublicEnv();

  if (!isConfigured) {
    // Development preview only when .env.local Supabase credentials are not yet configured.
    const devRoles: RoleSlug[] = ["super_admin"];
    return (
      <AdminShell userEmail="dev-preview@yuverse.local" roles={devRoles} isDevPreview={true}>
        {children}
      </AdminShell>
    );
  }

  const adminUser = await requireAdmin();
  return (
    <AdminShell userEmail={adminUser.email} roles={adminUser.roles} isDevPreview={false}>
      {children}
    </AdminShell>
  );
}
