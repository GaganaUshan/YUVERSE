import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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

interface UserRoleRow {
  roles:
    | {
        slug: RoleSlug;
        role_permissions: Array<{
          permissions: { code: PermissionCode } | null;
        }>;
      }
    | null;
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

  const [{ data: profileData }, { data: roleRows }, { data: aalData }] = await Promise.all([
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

  const roleSet = new Set<RoleSlug>();
  const permSet = new Set<PermissionCode>();

  const typedRows = (roleRows ?? []) as unknown as UserRoleRow[];
  for (const row of typedRows) {
    if (!row.roles) continue;
    roleSet.add(row.roles.slug);
    for (const rp of row.roles.role_permissions ?? []) {
      if (rp.permissions?.code) {
        permSet.add(rp.permissions.code);
      }
    }
  }

  if (roleSet.size === 0) {
    roleSet.add("reader");
  }

  return {
    id: user.id,
    email: user.email ?? "",
    emailConfirmed: Boolean(user.email_confirmed_at),
    aal: (aalData?.currentLevel as "aal1" | "aal2" | null) ?? null,
    profile: (profileData as UserProfile | null) ?? null,
    roles: Array.from(roleSet),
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
