# API & Server Action Specification — Yuverse

**Version:** 1.0  
**Status:** Draft for Architectural Review  

---

## 1. API Conventions

- **Data Fetching (Reads):** Performed primarily in Next.js Server Components calling `services/*` directly with the authenticated user's Supabase SSR client (so RLS always applies).
- **Mutations (Writes):** Performed via **Next.js Server Actions** (with Zod validation + server-side RBAC guards) for internal UI workflows, and **Route Handlers (`/api/*`)** for external webhooks, file download signing, media upload signing, and client-side polling/autosave.
- **Standard JSON Error Envelope:**
  ```json
  {
    "error": {
      "code": "FORBIDDEN | VALIDATION_ERROR | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL_ERROR",
      "message": "Human-readable explanation",
      "details": {}
    }
  }
  ```

---

## 2. Public Endpoints & Actions

| Endpoint / Action | Method | Auth | Description |
| :--- | :---: | :---: | :--- |
| `/api/health` | `GET` | Public | Returns service health and environment mode (no secrets). |
| `/api/catalogue` | `GET` | Public | Paginated catalogue query (`q`, `genre`, `author`, `universe`, `series`, `sort`, `page`, `limit`). Returns only `published` books. |
| `/api/books/[slug]/preview` | `GET` | Public | Returns approved preview chapters (`is_preview = true AND chapter_number <= 5`) and preview metadata. Never queries full chapters or `book-full` files. |
| `subscribeNewsletterAction` | Action | Public | Validates email with Zod, rate-limited, inserts into `newsletter_subscribers`. |
| `submitContactAction` | Action | Public | Validates contact / publishing submission inquiry, rate-limited, notifies admins. |

---

## 3. Reader Portal Endpoints & Actions

| Endpoint / Action | Method | Auth | Description |
| :--- | :---: | :---: | :--- |
| `/api/reader/books/[slug]/chapters/[chapterNumber]` | `GET` | Reader (Entitled) | Verifies active `entitlement` (or preview chapter <= 5) and returns sanitized chapter content. |
| `/api/reader/progress` | `POST` | Reader | Upserts `reading_progress` (`book_id`, `current_chapter_number`, `scroll_offset`, `percent_complete`). |
| `createBookmarkAction` / `deleteBookmarkAction` | Action | Reader | Manages reader bookmarks for a book/chapter. |
| `/api/reader/downloads/[bookFileId]` | `POST` | Reader (Entitled) | Verifies `entitlements.status = 'active'` for the file's `book_id`, logs row in `downloads`, returns a **60-second** signed Supabase Storage URL (`book-full`). |
| `submitReviewAction` | Action | Reader | Creates/updates reader review (`is_verified_purchase` computed server-side; `status = 'pending'`). |
| `updateReaderProfileAction` | Action | Reader | Updates `profiles` (`full_name`, `display_name`, `preferred_currency`, `reader_theme`, `reader_font_size`). |

---

## 4. Commerce & PayHere Endpoints

| Endpoint | Method | Auth | Description |
| :--- | :---: | :---: | :--- |
| `/api/checkout/create` | `POST` | Reader (Verified Email) | Body: `{ bookId, currency: 'LKR' \| 'USD' }`. Verifies book is `published`, reader does not already hold active entitlement, reads active `book_prices`, creates `pending` order + `order_items`, computes PayHere checkout hash using server secret, returns `{ orderId, orderNumber, payhereParams, checkoutUrl }`. |
| `/api/payments/payhere/notify` | `POST` | PayHere Server IPN | Parses `application/x-www-form-urlencoded` IPN payload. Verifies `merchant_id`, `md5sig`, `order_id`, `payhere_amount`, `payhere_currency`. Enforces idempotency on `payments.gateway_payment_id`. On `status_code = '2'`, atomically marks order `paid`, creates `entitlement`, posts `royalty_ledger` rows, and sends notifications. Always returns `200 OK` after verified processing or `400/403` on invalid signature. |
| `/api/orders/[id]/status` | `GET` | Reader (Own Order) | Polled by `/checkout/success` to confirm server-verified order & entitlement state without ever mutating state. |

---

## 5. Author Portal Endpoints & Actions

| Endpoint / Action | Method | Auth | Description |
| :--- | :---: | :---: | :--- |
| `/api/media/cloudinary/sign` | `POST` | Author / Admin | Validates target folder (`covers`, `characters`, `authors`, `banners`) and returns short-lived Cloudinary upload signature + timestamp. |
| `/api/author/manuscripts/sign` | `POST` | Author (Book Owner) | Validates file type (`.pdf`, `.epub`, `.docx`), size, and `is_book_author(bookId)`. Returns signed upload URL for `manuscript-drafts` or `book-previews` and registers pending `book_files` record. |
| `saveBookDraftAction` | Action | Author (Book Owner) | Autosaves any step (1–8) of the 10-step book creation wizard while `status = 'draft'`. |
| `submitBookForReviewAction` | Action | Author (Book Owner) | Validates required metadata, cover, pricing, and manuscript presence; transitions `draft` → `under_review` and notifies Publishing Admins. |
| `upsertCharacterAction` | Action | Author (Book Owner) | Creates/updates characters linked to the author's books. |
| `updateAuthorProfileAction` | Action | Author | Updates pen name, bio, portrait, social links. |

---

## 6. Administrative CMS Endpoints & Actions

All Admin actions verify role/permission **and** MFA (`aal2`) and write an entry to `audit_logs`.

| Action / Endpoint | Required Role | Description |
| :--- | :--- | :--- |
| `reviewPublicationAction` | Publishing / Super Admin | Transitions `under_review` → `approved`, `published`, `scheduled`, or back to `draft` with `review_notes`. Approves/rejects preview files. |
| `archiveBookAction` | Publishing / Super Admin | Soft-archives or unpublishes a book with confirmation and audit log. |
| `manageAuthorAction` | Publishing / Super Admin | Creates, verifies, features, or updates author profiles & `book_authors`. |
| `manageCatalogTaxonomyAction` | Publishing / Super Admin | CRUD for genres, series, universes, characters, and character relationships. |
| `moderateReviewAction` | Publishing / Super Admin | Approves, rejects, or flags reader reviews. |
| `updateHomepageSectionsAction` | Publishing / Super Admin | Reorders, enables/disables, and configures dynamic homepage sections. |
| `manageRoyaltyAgreementAction` | Finance / Super Admin | Creates/activates `royalty_agreements`. Invokes DB 100% author pool validation before activation. |
| `processRefundAction` | Finance / Super Admin | Records refund in `payments`, transitions order to `refunded`, applies entitlement revocation policy, inserts negative `royalty_ledger` adjustment, logs audit entry. |
| `approveRoyaltySettlementAction` | Finance / Super Admin | Marks `royalty_ledger` entries as `approved` / `paid` with `settlement_reference`. |
| `manageUserRoleAction` | Super Admin | Assigns or revokes roles in `user_roles` (cannot remove last `super_admin`). |
| `updateSiteSettingsAction` | Super Admin | Updates `site_settings` (refund access policy, PayHere fee config, announcements, legal pages). |
