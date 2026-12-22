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

async function fetchUserRolesAndPermissions(
  userId: string,
  useAdmin: boolean,
): Promise<{ roles: RoleSlug[]; permissions: PermissionCode[]; error: string | null }> {
  const client = useAdmin ? createSupabaseAdminClient() : await createSupabaseServerClient();

  const { data: urRows, error: urErr } = await client
    .from("user_roles")
    .select("role_id")
    .eq("user_id", userId);

  if (urErr) {
    return { roles: [], permissions: [], error: `user_roles: ${urErr.message}` };
  }

  const roleIds = (urRows ?? []).map((r) => r.role_id as string).filter(Boolean);
  if (roleIds.length === 0) {
    return { roles: [], permissions: [], error: null };
  }

  const [{ data: roleRows, error: rErr }, { data: rpRows }] = await Promise.all([
    client.from("roles").select("id, slug").in("id", roleIds),
    client.from("role_permissions").select("permission_id").in("role_id", roleIds),
  ]);

  if (rErr) {
    return { roles: [], permissions: [], error: `roles: ${rErr.message}` };
  }

  const roles = (roleRows ?? []).map((r) => r.slug as RoleSlug).filter(Boolean);
  const permIds = Array.from(
    new Set((rpRows ?? []).map((rp) => rp.permission_id as string).filter(Boolean)),
  );

  let permissions: PermissionCode[] = [];
  if (permIds.length > 0) {
    const { data: permRows } = await client.from("permissions").select("code").in("id", permIds);
    permissions = (permRows ?? []).map((p) => p.code as PermissionCode).filter(Boolean);
  }

  return { roles, permissions, error: null };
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

  const [{ data: profileData }, userScopedRoles, { data: aalData }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, email, full_name, display_name, avatar_url, preferred_currency, reader_theme, reader_font_size, email_verified_at, is_active",
      )
      .eq("id", user.id)
      .maybeSingle(),
    fetchUserRolesAndPermissions(user.id, false),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  let resolvedRoles = userScopedRoles.roles;
  let resolvedPerms = userScopedRoles.permissions;

  if (userScopedRoles.error) {
    console.error("[Yuverse RBAC] User-scoped role lookup error:", userScopedRoles.error);
  }

  // Fallback to server-only admin lookup strictly scoped to JWT-verified user.id
  if (resolvedRoles.length === 0) {
    try {
      const adminRoles = await fetchUserRolesAndPermissions(user.id, true);
      if (adminRoles.error) {
        console.error("[Yuverse RBAC] Admin role lookup error:", adminRoles.error);
      } else {
        resolvedRoles = adminRoles.roles;
        resolvedPerms = adminRoles.permissions;
      }
    } catch (err) {
      console.error("[Yuverse RBAC] Admin fallback unavailable:", err);
    }
  }

  const roleSet = new Set<RoleSlug>(resolvedRoles);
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
    permissions: Array.from(new Set(resolvedPerms)),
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
