# Database Architecture & ERD — Yuverse

**Version:** 1.0  
**Engine:** Supabase PostgreSQL 15+  
**Primary Keys:** `uuid` (`gen_random_uuid()`)  
**Financial Precision:** `numeric(12, 2)` for currency amounts, `numeric(5, 2)` for percentages  
**Timestamps:** `timestamptz` (`created_at`, `updated_at`, and `deleted_at` where soft-delete applies)

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    profiles ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned_to
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : granted_by

    profiles ||--o| authors : linked_to
    authors ||--o{ author_memberships : has_memberships
    profiles ||--o{ author_memberships : member_of

    universes ||--o{ series : contains
    universes ||--o{ books : contains
    series ||--o{ series_books : orders
    books ||--o{ series_books : belongs_to

    books ||--o{ book_authors : written_by
    authors ||--o{ book_authors : writes
    books ||--o{ book_genres : categorized_as
    genres ||--o{ book_genres : categorizes

    books ||--o{ book_files : has_files
    books ||--o{ book_chapters : has_chapters
    books ||--o{ book_prices : priced_in

    characters ||--o{ character_books : appears_in
    books ||--o{ character_books : features
    characters ||--o{ character_relationships : source_of
    characters ||--o{ character_relationships : target_of

    profiles ||--o{ orders : places
    orders ||--o{ order_items : contains
    books ||--o{ order_items : purchased_in
    orders ||--o{ payments : paid_by
    profiles ||--o{ entitlements : owns
    books ||--o{ entitlements : unlocks
    orders ||--o{ entitlements : grants

    profiles ||--o{ reading_progress : tracks
    books ||--o{ reading_progress : tracked_for
    profiles ||--o{ bookmarks : saves
    books ||--o{ bookmarks : bookmarked_in
    profiles ||--o{ downloads : performs
    book_files ||--o{ downloads : downloaded_from
    profiles ||--o{ reviews : writes
    books ||--o{ reviews : reviewed_by

    books ||--o{ royalty_agreements : governed_by
    authors ||--o{ royalty_agreements : party_to
    royalty_agreements ||--o{ royalty_ledger : calculates
    orders ||--o{ royalty_ledger : sourced_from
    authors ||--o{ royalty_ledger : earned_by

    profiles ||--o{ notifications : receives
    profiles ||--o{ audit_logs : performs
```

---

## 2. PostgreSQL Enum Types

Defined in `0001_extensions_and_enums.sql`:

- `publication_status`: `'draft'`, `'under_review'`, `'approved'`, `'scheduled'`, `'published'`, `'unpublished'`, `'archived'`
- `author_book_role`: `'primary_author'`, `'co_author'`, `'contributor'`
- `author_membership_role`: `'owner'`, `'manager'`, `'assistant'`
- `character_role`: `'main'`, `'supporting'`, `'antagonist'`, `'historical'`, `'mystery'`
- `book_file_type`: `'preview_pdf'`, `'preview_epub'`, `'full_pdf'`, `'full_epub'`, `'manuscript_draft'`
- `file_approval_status`: `'pending'`, `'approved'`, `'rejected'`
- `currency_code`: `'LKR'`, `'USD'`
- `order_status`: `'pending'`, `'paid'`, `'failed'`, `'cancelled'`, `'refunded'`, `'chargeback'`
- `payment_status`: `'initiated'`, `'succeeded'`, `'failed'`, `'cancelled'`, `'refunded'`, `'chargeback'`
- `entitlement_status`: `'active'`, `'revoked'`, `'expired'`
- `royalty_agreement_status`: `'draft'`, `'active'`, `'superseded'`, `'terminated'`
- `settlement_status`: `'pending'`, `'approved'`, `'paid'`, `'adjusted'`
- `review_status`: `'pending'`, `'approved'`, `'rejected'`, `'flagged'`

---

## 3. Core Table Specifications

### 3.1 Identity & RBAC

| Table | Key Columns & Constraints |
| :--- | :--- |
| **`profiles`** | `id uuid PK REFERENCES auth.users(id) ON DELETE CASCADE`, `email text UNIQUE NOT NULL`, `full_name text`, `display_name text`, `avatar_url text`, `bio text`, `preferred_currency currency_code DEFAULT 'LKR'`, `reader_theme text DEFAULT 'midnight'`, `reader_font_size int DEFAULT 18`, `email_verified_at timestamptz`, `is_active boolean DEFAULT true`, `created_at`, `updated_at`, `deleted_at` |
| **`roles`** | `id uuid PK`, `slug text UNIQUE NOT NULL` (`reader`, `author`, `publishing_admin`, `finance_admin`, `super_admin`), `name text NOT NULL`, `description text`, `is_system boolean DEFAULT true`, `created_at`, `updated_at` |
| **`permissions`** | `id uuid PK`, `code text UNIQUE NOT NULL` (e.g., `books:approve`, `royalties:settle`), `module text NOT NULL`, `description text`, `created_at` |
| **`role_permissions`** | `role_id uuid FK -> roles(id)`, `permission_id uuid FK -> permissions(id)`, `PRIMARY KEY (role_id, permission_id)` |
| **`user_roles`** | `id uuid PK`, `user_id uuid FK -> profiles(id)`, `role_id uuid FK -> roles(id)`, `assigned_by uuid FK -> profiles(id)`, `created_at`, `UNIQUE (user_id, role_id)` |

### 3.2 Authors, Universes, Series & Books

| Table | Key Columns & Constraints |
| :--- | :--- |
| **`authors`** | `id uuid PK`, `profile_id uuid UNIQUE FK -> profiles(id)`, `pen_name text NOT NULL`, `slug text UNIQUE NOT NULL`, `short_bio text`, `full_bio text`, `portrait_url text`, `country text`, `website_url text`, `social_links jsonb DEFAULT '{}'`, `is_featured boolean DEFAULT false`, `is_verified boolean DEFAULT false`, `status text DEFAULT 'active'`, `created_at`, `updated_at`, `deleted_at` |
| **`author_memberships`** | `id uuid PK`, `author_id uuid FK -> authors(id)`, `profile_id uuid FK -> profiles(id)`, `role author_membership_role DEFAULT 'owner'`, `created_at`, `UNIQUE (author_id, profile_id)` |
| **`universes`** | `id uuid PK`, `name text NOT NULL`, `slug text UNIQUE NOT NULL`, `tagline text`, `description text`, `banner_url text`, `cover_url text`, `created_by uuid FK -> profiles(id)`, `is_featured boolean DEFAULT false`, `created_at`, `updated_at`, `deleted_at` |
| **`series`** | `id uuid PK`, `universe_id uuid FK -> universes(id)`, `name text NOT NULL`, `slug text UNIQUE NOT NULL`, `description text`, `cover_url text`, `is_featured boolean DEFAULT false`, `created_at`, `updated_at`, `deleted_at` |
| **`books`** | `id uuid PK`, `title text NOT NULL`, `subtitle text`, `slug text UNIQUE NOT NULL`, `short_description text`, `full_synopsis text`, `cover_image_url text`, `language text DEFAULT 'English'`, `isbn text UNIQUE`, `edition text DEFAULT 'First Edition'`, `publication_date date`, `page_count int CHECK (page_count >= 0)`, `universe_id uuid FK -> universes(id)`, `status publication_status DEFAULT 'draft'`, `is_featured boolean DEFAULT false`, `review_notes text`, `submitted_at timestamptz`, `approved_at timestamptz`, `approved_by uuid FK -> profiles(id)`, `published_at timestamptz`, `seo_title text`, `seo_description text`, `seo_og_image_url text`, `created_by uuid FK -> profiles(id)`, `created_at`, `updated_at`, `deleted_at` |
| **`series_books`** | `id uuid PK`, `series_id uuid FK -> series(id) ON DELETE CASCADE`, `book_id uuid FK -> books(id) ON DELETE CASCADE`, `sequence_number numeric(5,1) NOT NULL`, `UNIQUE (series_id, book_id)`, `UNIQUE (series_id, sequence_number)` |
| **`book_authors`** | `id uuid PK`, `book_id uuid FK -> books(id) ON DELETE CASCADE`, `author_id uuid FK -> authors(id) ON DELETE RESTRICT`, `role author_book_role DEFAULT 'primary_author'`, `display_order int DEFAULT 1`, `created_at`, `updated_at`, `UNIQUE (book_id, author_id)` |
| **`genres`** | `id uuid PK`, `name text UNIQUE NOT NULL`, `slug text UNIQUE NOT NULL`, `description text`, `display_order int DEFAULT 0`, `created_at`, `updated_at` |
| **`book_genres`** | `book_id uuid FK -> books(id) ON DELETE CASCADE`, `genre_id uuid FK -> genres(id) ON DELETE CASCADE`, `PRIMARY KEY (book_id, genre_id)` |

### 3.3 Characters

| Table | Key Columns & Constraints |
| :--- | :--- |
| **`characters`** | `id uuid PK`, `universe_id uuid FK -> universes(id)`, `name text NOT NULL`, `slug text UNIQUE NOT NULL`, `portrait_url text`, `short_description text`, `biography text`, `role character_role DEFAULT 'supporting'`, `zodiac_sign text`, `element text`, `powers text`, `personality text`, `additional_artwork_urls text[] DEFAULT '{}'`, `is_spoiler boolean DEFAULT false`, `spoiler_warning text`, `display_order int DEFAULT 0`, `created_by uuid FK -> profiles(id)`, `created_at`, `updated_at`, `deleted_at` |
| **`character_books`** | `character_id uuid FK -> characters(id) ON DELETE CASCADE`, `book_id uuid FK -> books(id) ON DELETE CASCADE`, `role_in_book character_role`, `display_order int DEFAULT 0`, `PRIMARY KEY (character_id, book_id)` |
| **`character_relationships`** | `id uuid PK`, `source_character_id uuid FK -> characters(id) ON DELETE CASCADE`, `target_character_id uuid FK -> characters(id) ON DELETE CASCADE`, `relationship_type text NOT NULL`, `description text`, `is_spoiler boolean DEFAULT false`, `CHECK (source_character_id <> target_character_id)`, `UNIQUE (source_character_id, target_character_id, relationship_type)` |

### 3.4 Manuscripts, Chapters & Pricing

| Table | Key Columns & Constraints |
| :--- | :--- |
| **`book_files`** | `id uuid PK`, `book_id uuid FK -> books(id) ON DELETE CASCADE`, `file_type book_file_type NOT NULL`, `storage_bucket text NOT NULL`, `storage_path text NOT NULL UNIQUE`, `original_filename text NOT NULL`, `mime_type text NOT NULL`, `file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0)`, `checksum_sha256 text`, `approval_status file_approval_status DEFAULT 'pending'`, `approved_by uuid FK -> profiles(id)`, `approved_at timestamptz`, `uploaded_by uuid FK -> profiles(id)`, `version int DEFAULT 1`, `is_current boolean DEFAULT true`, `created_at`, `updated_at` |
| **`book_chapters`** | `id uuid PK`, `book_id uuid FK -> books(id) ON DELETE CASCADE`, `chapter_number int NOT NULL CHECK (chapter_number >= 1)`, `title text NOT NULL`, `content text NOT NULL`, `word_count int DEFAULT 0`, `is_preview boolean DEFAULT false`, `is_published boolean DEFAULT false`, `created_at`, `updated_at`, `UNIQUE (book_id, chapter_number)`, `CHECK (NOT is_preview OR chapter_number <= 5)` |
| **`book_prices`** | `id uuid PK`, `book_id uuid FK -> books(id) ON DELETE CASCADE`, `currency currency_code NOT NULL`, `amount numeric(12,2) NOT NULL CHECK (amount >= 0)`, `compare_at_amount numeric(12,2)`, `is_active boolean DEFAULT true`, `effective_from timestamptz DEFAULT now()`, `created_at`, `updated_at`, `UNIQUE (book_id, currency)` (partial unique index where `is_active = true`) |

### 3.5 Commerce, Entitlements & Reader Activity

| Table | Key Columns & Constraints |
| :--- | :--- |
| **`orders`** | `id uuid PK`, `order_number text UNIQUE NOT NULL` (e.g., `YUV-2026-000001`), `reader_id uuid NOT NULL FK -> profiles(id)`, `currency currency_code NOT NULL`, `subtotal_amount numeric(12,2) NOT NULL`, `discount_amount numeric(12,2) DEFAULT 0.00`, `total_amount numeric(12,2) NOT NULL`, `status order_status DEFAULT 'pending'`, `billing_name text`, `billing_email text`, `billing_country text`, `paid_at timestamptz`, `refunded_at timestamptz`, `refund_reason text`, `created_at`, `updated_at` |
| **`order_items`** | `id uuid PK`, `order_id uuid NOT NULL FK -> orders(id) ON DELETE CASCADE`, `book_id uuid NOT NULL FK -> books(id)`, `book_title_snapshot text NOT NULL`, `unit_price numeric(12,2) NOT NULL`, `currency currency_code NOT NULL`, `created_at` |
| **`payments`** | `id uuid PK`, `order_id uuid NOT NULL FK -> orders(id)`, `gateway text NOT NULL DEFAULT 'payhere'`, `gateway_payment_id text UNIQUE`, `merchant_id text`, `status payment_status DEFAULT 'initiated'`, `status_code text`, `amount numeric(12,2) NOT NULL`, `currency currency_code NOT NULL`, `gateway_fee numeric(12,2) DEFAULT 0.00`, `method text`, `md5sig_verified boolean DEFAULT false`, `raw_payload jsonb`, `processed_at timestamptz`, `created_at`, `updated_at` |
| **`entitlements`** | `id uuid PK`, `reader_id uuid NOT NULL FK -> profiles(id)`, `book_id uuid NOT NULL FK -> books(id)`, `order_id uuid FK -> orders(id)`, `status entitlement_status DEFAULT 'active'`, `granted_at timestamptz DEFAULT now()`, `revoked_at timestamptz`, `revocation_reason text`, `UNIQUE (reader_id, book_id)` |
| **`reading_progress`** | `id uuid PK`, `reader_id uuid NOT NULL FK -> profiles(id)`, `book_id uuid NOT NULL FK -> books(id)`, `current_chapter_number int DEFAULT 1`, `scroll_offset numeric(5,2) DEFAULT 0.00`, `percent_complete numeric(5,2) DEFAULT 0.00 CHECK (percent_complete BETWEEN 0 AND 100)`, `last_read_at timestamptz DEFAULT now()`, `created_at`, `updated_at`, `UNIQUE (reader_id, book_id)` |
| **`bookmarks`** | `id uuid PK`, `reader_id uuid NOT NULL FK -> profiles(id)`, `book_id uuid NOT NULL FK -> books(id)`, `chapter_number int NOT NULL`, `position_marker text`, `note text`, `created_at`, `updated_at` |
| **`downloads`** | `id uuid PK`, `reader_id uuid NOT NULL FK -> profiles(id)`, `book_id uuid NOT NULL FK -> books(id)`, `book_file_id uuid NOT NULL FK -> book_files(id)`, `entitlement_id uuid NOT NULL FK -> entitlements(id)`, `ip_hash text`, `user_agent text`, `downloaded_at timestamptz DEFAULT now()` |
| **`reviews`** | `id uuid PK`, `book_id uuid NOT NULL FK -> books(id) ON DELETE CASCADE`, `reader_id uuid NOT NULL FK -> profiles(id)`, `rating int NOT NULL CHECK (rating BETWEEN 1 AND 5)`, `title text`, `body text`, `is_verified_purchase boolean DEFAULT false`, `status review_status DEFAULT 'pending'`, `moderated_by uuid FK -> profiles(id)`, `moderated_at timestamptz`, `created_at`, `updated_at`, `deleted_at`, `UNIQUE (book_id, reader_id)` |

### 3.6 Royalties, CMS & Operations

| Table | Key Columns & Constraints |
| :--- | :--- |
| **`royalty_agreements`** | `id uuid PK`, `book_id uuid NOT NULL FK -> books(id)`, `author_id uuid NOT NULL FK -> authors(id)`, `contract_reference text`, `platform_share_pct numeric(5,2) NOT NULL DEFAULT 30.00 CHECK (platform_share_pct BETWEEN 0 AND 100)`, `author_pool_share_pct numeric(5,2) NOT NULL CHECK (author_pool_share_pct > 0 AND author_pool_share_pct <= 100)`, `status royalty_agreement_status DEFAULT 'draft'`, `effective_from timestamptz`, `effective_to timestamptz`, `approved_by uuid FK -> profiles(id)`, `created_at`, `updated_at` |
| **`royalty_ledger`** | `id uuid PK`, `agreement_id uuid NOT NULL FK -> royalty_agreements(id)`, `order_id uuid NOT NULL FK -> orders(id)`, `order_item_id uuid NOT NULL FK -> order_items(id)`, `book_id uuid NOT NULL FK -> books(id)`, `author_id uuid NOT NULL FK -> authors(id)`, `entry_type text NOT NULL CHECK (entry_type IN ('sale', 'refund_adjustment', 'manual_adjustment'))`, `currency currency_code NOT NULL`, `gross_amount numeric(12,2) NOT NULL`, `gateway_fee numeric(12,2) NOT NULL DEFAULT 0.00`, `deductions numeric(12,2) NOT NULL DEFAULT 0.00`, `net_distributable numeric(12,2) NOT NULL`, `platform_share_pct numeric(5,2) NOT NULL`, `platform_amount numeric(12,2) NOT NULL`, `author_share_pct numeric(5,2) NOT NULL`, `author_amount numeric(12,2) NOT NULL`, `settlement_status settlement_status DEFAULT 'pending'`, `settlement_reference text`, `settled_at timestamptz`, `settled_by uuid FK -> profiles(id)`, `created_at` |
| **`notifications`** | `id uuid PK`, `recipient_id uuid NOT NULL FK -> profiles(id) ON DELETE CASCADE`, `type text NOT NULL`, `title text NOT NULL`, `body text`, `action_url text`, `is_read boolean DEFAULT false`, `read_at timestamptz`, `created_at` |
| **`audit_logs`** | `id uuid PK`, `actor_id uuid FK -> profiles(id)`, `actor_role text`, `action text NOT NULL`, `entity_type text NOT NULL`, `entity_id uuid`, `before_state jsonb`, `after_state jsonb`, `ip_hash text`, `created_at timestamptz DEFAULT now()` |
| **`site_settings`** | `key text PK`, `value jsonb NOT NULL`, `category text NOT NULL`, `description text`, `updated_by uuid FK -> profiles(id)`, `updated_at timestamptz DEFAULT now()` |
| **`homepage_sections`** | `id uuid PK`, `section_key text UNIQUE NOT NULL`, `title text`, `subtitle text`, `config jsonb NOT NULL DEFAULT '{}'`, `display_order int NOT NULL`, `is_enabled boolean DEFAULT true`, `updated_by uuid FK -> profiles(id)`, `updated_at` |
| **`newsletter_subscribers`** | `id uuid PK`, `email text UNIQUE NOT NULL`, `status text DEFAULT 'subscribed'`, `subscribed_at timestamptz DEFAULT now()`, `unsubscribed_at timestamptz` |

---

## 4. Database Integrity Constraints & Triggers

1. **Preview Chapter Limit:** `CHECK (NOT is_preview OR chapter_number <= 5)` on `book_chapters`.
2. **Royalty 100% Pool Validation Trigger:** Before activating `royalty_agreements` for a `book_id`, a PostgreSQL function `validate_book_royalty_agreements(p_book_id uuid)` verifies that `SUM(author_pool_share_pct) = 100.00` across all active agreements for that book, and that `platform_share_pct` is consistent across the book's active agreements.
3. **Updated-At Trigger:** `set_updated_at()` trigger attached to all mutable tables.
4. **Auth Profile Provisioning Trigger:** `handle_new_user()` trigger on `auth.users` creates a `profiles` row and assigns the default `reader` role in `user_roles`.
5. **Key Indexes:**
   - `idx_books_status_published_at` on `books(status, published_at DESC)` where `deleted_at IS NULL`
   - `idx_books_search` GIN index on `to_tsvector('english', coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || coalesce(short_description,''))`
   - `idx_book_chapters_book_preview` on `book_chapters(book_id, is_preview, chapter_number)`
   - `idx_orders_reader_created` on `orders(reader_id, created_at DESC)`
   - `idx_entitlements_reader_book_active` on `entitlements(reader_id, book_id)` where `status = 'active'`
   - `idx_royalty_ledger_author_status` on `royalty_ledger(author_id, settlement_status, created_at DESC)`
   - `idx_audit_logs_entity_created` on `audit_logs(entity_type, entity_id, created_at DESC)`

---

## 5. Ordered Migration Plan (`supabase/migrations/`)

| Migration | Purpose |
| :--- | :--- |
| `0001_extensions_and_enums.sql` | `pgcrypto`, `pg_trgm`, all PostgreSQL enums, `set_updated_at()` trigger function. |
| `0002_identity_and_rbac.sql` | `profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `handle_new_user()` trigger. |
| `0003_catalog_and_authors.sql` | `authors`, `author_memberships`, `universes`, `series`, `books`, `series_books`, `book_authors`, `genres`, `book_genres`. |
| `0004_characters_and_content.sql` | `characters`, `character_books`, `character_relationships`, `book_files`, `book_chapters`, `book_prices`. |
| `0005_commerce_and_reader.sql` | `orders`, `order_items`, `payments`, `entitlements`, `reading_progress`, `bookmarks`, `downloads`, `reviews`. |
| `0006_royalties_and_cms.sql` | `royalty_agreements`, `royalty_ledger`, `validate_book_royalty_agreements()`, `notifications`, `audit_logs`, `site_settings`, `homepage_sections`, `newsletter_subscribers`. |
| `0007_rls_helpers_and_policies.sql` | `SECURITY DEFINER` RBAC helpers + Row Level Security policies on all tables. |
| `0008_storage_buckets_and_policies.sql` | Private buckets (`book-previews`, `book-full`, `manuscript-drafts`, `author-private`) and storage RLS policies. |
| `0009_seed_roles_and_permissions.sql` | System roles, canonical permission codes, role-permission mappings, default `site_settings` and `homepage_sections`. |
| `supabase/seed.sql` | Development-only seed: genres, *The College of Zodiac* universe & series, Gagana Yushan author profile, *The College of Zodiac – Book I* (with LKR/USD prices, sample characters, and 5 preview chapters). |
