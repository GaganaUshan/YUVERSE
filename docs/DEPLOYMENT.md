# Deployment & Production Readiness Guide — Yuverse

## 1. Environment Strategy (Development, Staging, Production)

Configure separate Supabase projects, Cloudinary folders/accounts, and PayHere modes across Vercel environments:

| Variable | Development (`.env.local`) | Staging (Vercel Preview) | Production (Vercel Production) |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `https://staging.yuverse.lk` | `https://yuverse.lk` |
| `NEXT_PUBLIC_APP_ENV` | `development` | `staging` | `production` |
| `NEXT_PUBLIC_SUPABASE_URL` | Dev Supabase URL | Staging Supabase URL | Production Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Dev Anon Key | Staging Anon Key | Production Anon Key |
| `SUPABASE_SERVICE_ROLE_KEY` | Dev Service Key (Server-only) | Staging Service Key | Production Service Key |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Dev Cloud | Staging Cloud | Production Cloud |
| `CLOUDINARY_API_KEY` | Dev API Key | Staging API Key | Production API Key |
| `CLOUDINARY_API_SECRET` | Dev Secret (Server-only) | Staging Secret | Production Secret |
| `PAYHERE_ENV` | `sandbox` | `sandbox` | `live` (only after approval) |
| `PAYHERE_MERCHANT_ID` | Sandbox Merchant ID | Sandbox Merchant ID | Live Merchant ID |
| `PAYHERE_MERCHANT_SECRET` | Sandbox Secret (Server-only) | Sandbox Secret | Live Secret |

---

## 2. Database Migration & Admin Bootstrap Checklist

1. Apply all 9 migrations in strict order (`0001_extensions_and_enums.sql` through `0009_seed_roles_and_permissions.sql`) via Supabase CLI (`npx supabase db push`) or Supabase SQL Editor.
2. **Development/Staging only:** Run `supabase/seed.sql` to onboard *The College of Zodiac – Book I* by Gagana Yushan, 3 characters, LKR/USD pricing, and 5 preview chapters.
3. Run the RLS verification suite:
   ```bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_security.sql
   ```
4. **Bootstrap First Super Admin (Never Hardcode in Source):**
   - Register your admin user through `/register` and verify email.
   - Assign `super_admin` in SQL:
     ```sql
     INSERT INTO public.user_roles (user_id, role_id)
     SELECT p.id, r.id
     FROM public.profiles p, public.roles r
     WHERE p.email = 'your-admin@yuverse.lk' AND r.slug = 'super_admin'
     ON CONFLICT DO NOTHING;
     ```
   - Enroll TOTP MFA on that account before deploying to production (`aal2` is enforced on `/admin/*` when `NEXT_PUBLIC_APP_ENV=production`).

---

## 3. PayHere Sandbox & Production Webhook Verification

1. Set `notify_url` whitelisting in the PayHere Merchant Portal to `https://<your-domain>/api/payments/payhere/notify`.
2. Test a full sandbox purchase of *The College of Zodiac – Book I* in both LKR and USD.
3. Confirm:
   - Successful IPN (`status_code=2`) marks order `paid`, creates `entitlements`, and posts `royalty_ledger`.
   - Failed IPN (`status_code=-2`) creates **no** entitlement.
   - Replaying the exact same IPN `payment_id` returns `200 duplicate_ignored` with no duplicate records.

---

## 4. Mandatory 15-Scenario Acceptance Matrix

| # | Mandatory Scenario | Enforcing Layer | Verification |
| :-: | :--- | :--- | :--- |
| 1 | Guest can browse books | Public `(public)` routes + RLS `books_select_visibility` | Verified in Phase 3 & build |
| 2 | Guest can read up to 5 preview chapters | `book_chapters` `CHECK (NOT is_preview OR chapter_number <= 5)` + `getReaderBookSession()` | Verified in Phase 4 & `rls_security.sql` |
| 3 | Guest cannot access complete publications | RLS `book_chapters_select_strict` & `book_files_select_strict` | Verified in `0007` & `rls_security.sql` |
| 4 | Reader can purchase a publication | `/api/checkout/create` + `PurchaseBookPanel` | Verified in Phase 6 |
| 5 | Verified payment creates entitlement | `/api/payments/payhere/notify` (`status_code === "2"`) | Unit tested (`payhere-and-royalties.test.ts`) |
| 6 | Failed payment creates no entitlement | `/api/payments/payhere/notify` | Verified in Phase 6 |
| 7 | Duplicate IPN creates no duplicate records | Unique `payments.gateway_payment_id` + idempotency check | Verified in Phase 6 |
| 8 | Reader can download purchased books | `/api/reader/downloads/[bookFileId]` (60s signed URL + `downloads` log) | Verified in Phase 4 |
| 9 | Author A cannot access Author B's drafts | RLS `is_book_author()` + isolated `services/author/` | Verified in `0007` & Phase 5 |
| 10 | Author cannot approve own publication | RLS `books_author_update_draft` (`status IN ('draft','under_review')`) | Verified in `0007` & Phase 5 |
| 11 | Administrator can approve publications | `reviewBookStatusAction` (`books:approve`) | Verified in Phase 2 |
| 12 | Multiple authors linked to a book | `book_authors` M:N + `calculateRoyaltySplit()` 100% check | Unit tested (`payhere-and-royalties.test.ts`) |
| 13 | Reader cannot access another reader's orders | RLS `orders_select_own_or_finance` + `/api/orders/[id]/status` | Verified in `0007` & Phase 6 |
| 14 | Refunded purchases follow access policy | `processRefundAction` + `site_settings['commerce.refund_revokes_entitlement']` | Verified in Phase 6 |
| 15 | All admin operations are logged | `recordAuditLog()` + append-only `audit_logs` | Verified in Phase 2 & Phase 6 |
