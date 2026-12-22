export type RoleSlug =
  | "reader"
  | "author"
  | "publishing_admin"
  | "finance_admin"
  | "super_admin";

export type AdminRoleSlug = "publishing_admin" | "finance_admin" | "super_admin";

export type PermissionCode =
  | "books:read_all"
  | "books:write"
  | "books:approve"
  | "books:archive"
  | "authors:manage"
  | "characters:manage"
  | "taxonomy:manage"
  | "reviews:moderate"
  | "media:manage"
  | "orders:read_all"
  | "payments:refund"
  | "royalties:manage"
  | "royalties:settle"
  | "cms:homepage"
  | "settings:manage"
  | "users:manage_roles"
  | "audit_logs:read";

export type PublicationStatus =
  | "draft"
  | "under_review"
  | "approved"
  | "scheduled"
  | "published"
  | "unpublished"
  | "archived";

export type CurrencyCode = "LKR" | "USD";

export type ReaderTheme = "midnight" | "dark" | "light";

export type CharacterRole =
  | "main"
  | "supporting"
  | "antagonist"
  | "historical"
  | "mystery";

export type OrderStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded"
  | "chargeback";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  preferred_currency: CurrencyCode;
  reader_theme: ReaderTheme;
  reader_font_size: number;
  email_verified_at: string | null;
  is_active: boolean;
}

export interface AuthenticatedUserContext {
  id: string;
  email: string;
  emailConfirmed: boolean;
  aal: "aal1" | "aal2" | null;
  profile: UserProfile | null;
  roles: RoleSlug[];
  permissions: PermissionCode[];
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message?: string;
  data?: T;
  fieldErrors?: Record<string, string[]>;
}
