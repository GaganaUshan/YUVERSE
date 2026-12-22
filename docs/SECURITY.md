# Security Architecture, RBAC Matrix & RLS Policies — Yuverse

**Version:** 1.0  
**Status:** Draft for Architectural Review  

---

## 1. Security Principles

1. **Defense in Depth:** Authorization is enforced both in Next.js server-side guards (`lib/permissions/rbac.ts`) and at the database layer via PostgreSQL Row Level Security (RLS).
2. **Zero Client-Side Trust:** Entitlements, roles, prices, and royalty splits are never trusted from the browser. PayHere IPN webhooks alone grant purchase entitlements.
3. **Least Privilege:** The Supabase `service_role` key is strictly isolated to server-only modules (`lib/supabase/admin.ts`) used only for verified webhooks, system background jobs, and audited admin operations.
4. **No Hardcoded Credentials or Admins:** All secrets live in environment variables; admin roles are granted in `user_roles` via secure bootstrap scripts/CLI, never hardcoded in source code.

---

## 2. RBAC Permission Matrix

Legend: **R** = Read, **C** = Create, **U** = Update, **D** = Delete/Archive, **Own** = Own records only, **Pub** = Published/Public records only, **App** = Approve/Reject, **Settle** = Financial Settlement.

| Domain / Resource | Guest | Reader | Author | Publishing Admin | Finance Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Published Books & Catalogue** | R (Pub) | R (Pub) | R (Pub + Own) | CRUD + App | R | CRUD + App |
| **Draft / Unpublished Books** | — | — | CRU (Own) | R + App | — | CRUD + App |
| **Preview Chapters (<= 5)** | R (Pub) | R (Pub) | CRU (Own) | CRUD + App | — | CRUD + App |
| **Full Chapters & Full Files** | — | R (Entitled) | CRU (Own) | R + App | — | CRUD + App |
| **Authors & Profiles** | R (Pub) | R (Pub), U (Self) | R (Pub), U (Own) | CRUD | R | CRUD |
| **Characters, Series, Universes** | R (Pub) | R (Pub) | CRU (Own Books) | CRUD | R | CRUD |
| **Library, Progress, Bookmarks** | — | CRUD (Own) | CRUD (Own) | — | — | R (Support) |
| **Downloads (Signed URLs)** | — | C/R (Entitled Own) | R (Own Books Stats) | — | R (Audit) | R |
| **Reviews** | R (Approved) | C/U/D (Own) | R (Approved) | R + Moderate | — | CRUD + Moderate |
| **Orders & Payments** | — | C/R (Own) | — | — | R + Refund | R + Refund |
| **Entitlements** | — | R (Own) | — | — | R + Revoke | R + Manage |
| **Royalty Agreements** | — | — | R (Own) | — | CRUD + Activate | CRUD + Activate |
| **Royalty Ledger & Statements** | — | — | R (Own) | — | R + Settle | R + Settle |
| **Homepage & Site Settings** | R (Public) | R (Public) | R (Public) | U (Homepage/Media) | — | CRUD |
| **Users & Roles** | — | — | — | — | — | CRUD |
| **Audit Logs** | — | — | — | R (Content) | R (Finance) | R (All) |

---

## 3. PostgreSQL RLS Helper Functions

All helper functions are created with `SECURITY DEFINER`, `SET search_path = public`, and `STABLE` to prevent RLS recursion and search-path hijacking:

- `public.has_role(p_role_slug text) RETURNS boolean`
  Checks if `auth.uid()` has an active row in `user_roles` joined with `roles.slug = p_role_slug`.
- `public.is_any_admin() RETURNS boolean`
  Returns true if `auth.uid()` has `super_admin`, `publishing_admin`, or `finance_admin`.
- `public.has_permission(p_code text) RETURNS boolean`
  Checks `user_roles` → `role_permissions` → `permissions.code = p_code`.
- `public.is_book_author(p_book_id uuid) RETURNS boolean`
  Checks if `auth.uid()` is linked via `authors.profile_id` or `author_memberships.profile_id` to a `book_authors` row for `p_book_id`.
- `public.has_active_entitlement(p_book_id uuid) RETURNS boolean`
  Checks `entitlements` for `reader_id = auth.uid() AND book_id = p_book_id AND status = 'active'`.

---

## 4. Table-by-Table RLS Policies

RLS is **enabled and forced** on every table in `public`.

| Table | SELECT Policy | INSERT / UPDATE / DELETE Policy |
| :--- | :--- | :--- |
| `profiles` | Own profile OR `is_any_admin()`. | Update own non-privileged fields; Super Admin manages all. |
| `roles`, `permissions`, `role_permissions` | Authenticated read (non-sensitive metadata). | Super Admin only. |
| `user_roles` | Own roles OR `has_role('super_admin')`. | Super Admin only. |
| `authors` | Active/verified authors public; own author profile; Publishing/Super Admin. | Author updates own profile; Publishing/Super Admin full CRUD. |
| `author_memberships` | Own memberships OR Publishing/Super Admin. | Author owner or Publishing/Super Admin. |
| `universes`, `series`, `genres` | Public read (non-deleted). | Author (create/update linked) or Publishing/Super Admin. |
| `books` | `status = 'published' AND deleted_at IS NULL` (public); OR `is_book_author(id)`; OR `is_any_admin()`. | Author inserts/updates own `draft` books (cannot set `status = 'approved'` or `'published'`); Publishing/Super Admin full management. |
| `book_authors`, `book_genres`, `series_books` | Mirrors `books` visibility. | Author on own `draft` books; Publishing/Super Admin all. |
| `characters`, `character_books`, `character_relationships` | Linked to published books (public); OR author of linked book; OR Publishing/Super Admin. | Author of linked book; Publishing/Super Admin all. |
| `book_files` | `file_type IN ('preview_pdf','preview_epub') AND approval_status = 'approved'` on published books; OR `file_type IN ('full_pdf','full_epub')` AND `has_active_entitlement(book_id)`; OR `is_book_author(book_id)`; OR Publishing/Super Admin. | Author uploads drafts/previews/manuscripts for own books (`approval_status = 'pending'`); Publishing/Super Admin approves/manages. |
| `book_chapters` | `(is_preview = true AND chapter_number <= 5 AND book is published)` (public); OR `has_active_entitlement(book_id)` (published book); OR `is_book_author(book_id)`; OR Publishing/Super Admin. | Author edits own `draft` book chapters; Publishing/Super Admin all. |
| `book_prices` | Active prices on published books (public); OR author of book; OR Admin. | Author proposes on `draft`; Publishing/Finance/Super Admin manages. |
| `orders`, `order_items` | `reader_id = auth.uid()` OR `has_role('finance_admin')` OR `has_role('super_admin')`. | Created via server-side checkout; updated only by verified webhook / Finance / Super Admin. |
| `payments` | Order owner (limited summary via view/service) OR Finance/Super Admin. | Server-only (`service_role` via verified PayHere IPN) and Finance/Super Admin refunds. |
| `entitlements` | `reader_id = auth.uid()` OR Finance/Super Admin. | Server-only grant via verified payment; Finance/Super Admin revoke on refund. |
| `reading_progress`, `bookmarks` | `reader_id = auth.uid()` only. | `reader_id = auth.uid()` only. |
| `downloads` | `reader_id = auth.uid()` OR Finance/Super Admin. | Inserted server-side when issuing signed download URL. |
| `reviews` | `status = 'approved'` (public) OR `reader_id = auth.uid()` OR Publishing/Super Admin. | Authenticated reader inserts/updates own (`status = 'pending'`); Publishing/Super Admin moderates. |
| `royalty_agreements` | Author (`authors.profile_id = auth.uid()`) OR Finance/Super Admin. | Finance/Super Admin ONLY (authors cannot modify agreements). |
| `royalty_ledger` | Author (`authors.profile_id = auth.uid()`) OR Finance/Super Admin. | Server-only inserts on verified payment/refund; Finance/Super Admin settlement approval. |
| `notifications` | `recipient_id = auth.uid()` only. | Recipient marks `is_read`; Server creates notifications. |
| `audit_logs` | Super Admin (all), Publishing/Finance Admin (scoped). | Append-only via server/trigger; **no UPDATE or DELETE allowed**. |
| `site_settings`, `homepage_sections` | Public read for public keys/enabled sections. | Super Admin (all); Publishing Admin (`homepage_sections`). |

---

## 5. Storage Bucket Security

All 4 Supabase Storage buckets are **private** (`public = false`):

| Bucket | Allowed MIME Types | Max Size | Access Rule |
| :--- | :--- | :---: | :--- |
| `book-previews` | `application/pdf`, `application/epub+zip` | 25 MB | Signed URL (120s) for approved previews on published books. |
| `book-full` | `application/pdf`, `application/epub+zip` | 100 MB | Signed URL (60s) **only** after server verifies `entitlements.status = 'active'` and logs to `downloads`. |
| `manuscript-drafts` | `application/pdf`, `application/epub+zip`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | 100 MB | Author owner (`is_book_author`) and Publishing/Super Admin only. |
| `author-private` | `application/pdf` | 20 MB | Author owner and Finance/Super Admin only. |

Public artwork (covers, character portraits, author portraits, banners) is stored in **Cloudinary** using server-signed upload parameters (`/api/media/cloudinary/sign`) restricted to authenticated Authors and Admins.

---

## 6. Authentication, Headers & Payment Security

- **Auth:** Supabase Auth with mandatory email verification, password recovery, session revocation, and **mandatory TOTP MFA** (`aal2`) enforced by middleware for all `/admin/*` routes.
- **HTTP Security Headers (`next.config.ts`):**
  - `Content-Security-Policy` (restricting scripts, frames to PayHere checkout, images to Cloudinary + self, connect-src to Supabase)
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **PayHere Webhook Verification:**
  ```text
  local_md5sig = UPPER(MD5(
    merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(MD5(merchant_secret))
  ))
  ```
  Verified with constant-time comparison (`crypto.timingSafeEqual`), matching `merchant_id`, matching `order.total_amount` & `order.currency`, and idempotency lock on `payments.gateway_payment_id`.
- **Rate Limiting:** Applied to auth endpoints, PayHere checkout initiation, signed download URL generation, newsletter, and contact forms.
