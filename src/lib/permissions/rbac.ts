import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type {
  AdminRoleSlug,
  AuthenticatedUserContext,
  PermissionCode,
  RoleSlug,
  UserProfile,
} from "@/types/domain";

export const ADMIN_ROLES: readonly AdminRoleSlug[] = [
  "super_admin",
  "publishing_admin",
  "finance_admin",
] as const;

export function hasRole(ctx: AuthenticatedUserContext | null, role: RoleSlug): boolean {
  if (!ctx) return false;
  return ctx.roles.includes(role);
}

export function hasAnyRole(
  ctx: AuthenticatedUserContext | null,
  roles: readonly RoleSlug[],
): boolean {
  if (!ctx) return false;
  return roles.some((role) => ctx.roles.includes(role));
}

export function isAdmin(ctx: AuthenticatedUserContext | null): boolean {
  return hasAnyRole(ctx, ADMIN_ROLES);
}

export function hasPermission(
  ctx: AuthenticatedUserContext | null,
  permission: PermissionCode,
): boolean {
  if (!ctx) return false;
  if (ctx.roles.includes("super_admin")) return true;
  return ctx.permissions.includes(permission);
}

const ROLE_PRIORITY: Record<RoleSlug, number> = {
  super_admin: 1,
  publishing_admin: 2,
  finance_admin: 3,
  author: 4,
  reader: 5,
};

interface NestedRoleObj {
  slug: RoleSlug;
  role_permissions?: Array<{
    permissions?: { code: PermissionCode } | Array<{ code: PermissionCode }> | null;
  }>;
}

interface UserRoleRow {
  roles: NestedRoleObj | NestedRoleObj[] | null;
}

export async function getCurrentUserContext(): Promise<AuthenticatedUserContext | null> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const [{ data: profileData }, { data: roleRows, error: roleError }, { data: aalData }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, email, full_name, display_name, avatar_url, preferred_currency, reader_theme, reader_font_size, email_verified_at, is_active",
        )
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("user_roles")
        .select("roles(slug, role_permissions(permissions(code)))")
        .eq("user_id", user.id),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

  if (roleError) {
    console.error("[Yuverse RBAC] Role lookup error:", roleError.message);
  }

  let effectiveRoleRows = (roleRows ?? []) as unknown as UserRoleRow[];

  // If user-scoped nested join failed or returned empty, fall back to server-only lookup
  // strictly scoped to the JWT-verified user.id
  if (effectiveRoleRows.length === 0) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: adminRoleRows } = await admin
        .from("user_roles")
        .select("roles(slug, role_permissions(permissions(code)))")
        .eq("user_id", user.id);
      effectiveRoleRows = (adminRoleRows ?? []) as unknown as UserRoleRow[];
    } catch {
      // Service role key not configured; continue with user-scoped result
    }
  }

  const roleSet = new Set<RoleSlug>();
  const permSet = new Set<PermissionCode>();

  for (const row of effectiveRoleRows) {
    if (!row.roles) continue;
    const roleObjects = Array.isArray(row.roles) ? row.roles : [row.roles];
    for (const roleObj of roleObjects) {
      if (!roleObj?.slug) continue;
      roleSet.add(roleObj.slug);
      for (const rp of roleObj.role_permissions ?? []) {
        if (!rp.permissions) continue;
        const permObjs = Array.isArray(rp.permissions) ? rp.permissions : [rp.permissions];
        for (const perm of permObjs) {
          if (perm?.code) permSet.add(perm.code);
        }
      }
    }
  }

  if (roleSet.size === 0) {
    roleSet.add("reader");
  }

  const sortedRoles = Array.from(roleSet).sort(
    (a, b) => (ROLE_PRIORITY[a] ?? 99) - (ROLE_PRIORITY[b] ?? 99),
  );

  return {
    id: user.id,
    email: user.email ?? "",
    emailConfirmed: Boolean(user.email_confirmed_at),
    aal: (aalData?.currentLevel as "aal1" | "aal2" | null) ?? null,
    profile: (profileData as UserProfile | null) ?? null,
    roles: sortedRoles,
    permissions: Array.from(permSet),
  };
}

export async function requireAuth(redirectTo = "/login"): Promise<AuthenticatedUserContext> {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect(redirectTo);
  }
  return ctx;
}

export async function requireRole(
  allowedRoles: readonly RoleSlug[],
  redirectTo = "/",
): Promise<AuthenticatedUserContext> {
  const ctx = await requireAuth();
  if (!hasAnyRole(ctx, allowedRoles)) {
    redirect(redirectTo);
  }
  return ctx;
}

export async function requireAdmin(
  allowedAdminRoles: readonly AdminRoleSlug[] = ADMIN_ROLES,
): Promise<AuthenticatedUserContext> {
  const ctx = await requireRole(allowedAdminRoles, "/");
  // In production, enforce AAL2 MFA for administrative routes
  if (process.env.NEXT_PUBLIC_APP_ENV === "production" && ctx.aal !== "aal2") {
    redirect("/mfa?redirect=/admin/dashboard");
  }
  return ctx;
}

export async function assertServerPermission(
  permission: PermissionCode,
): Promise<AuthenticatedUserContext> {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    throw new Error("UNAUTHORIZED");
  }
  if (!hasPermission(ctx, permission)) {
    throw new Error("FORBIDDEN");
  }
  return ctx;
}
