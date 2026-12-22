-- =============================================================================
-- YUVERSE COMPLETE SCHEMA SETUP (Migrations 0001-0010, NO sample books)
-- Paste this entire file into Supabase SQL Editor and click Run.
-- =============================================================================


-- >>> BEGIN 0001_extensions_and_enums.sql <<<

-- =============================================================================
-- 0001_extensions_and_enums.sql
-- Core extensions, custom enums, and shared trigger utilities for Yuverse
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Publication lifecycle
CREATE TYPE public.publication_status AS ENUM (
  'draft',
  'under_review',
  'approved',
  'scheduled',
  'published',
  'unpublished',
  'archived'
);

-- Multi-author roles per book
CREATE TYPE public.author_book_role AS ENUM (
  'primary_author',
  'co_author',
  'contributor'
);

-- Author workspace membership roles
CREATE TYPE public.author_membership_role AS ENUM (
  'owner',
  'manager',
  'assistant'
);

-- Character encyclopedia categories
CREATE TYPE public.character_role AS ENUM (
  'main',
  'supporting',
  'antagonist',
  'historical',
  'mystery'
);

-- Private manuscript & deliverable file types
CREATE TYPE public.book_file_type AS ENUM (
  'preview_pdf',
  'preview_epub',
  'full_pdf',
  'full_epub',
  'manuscript_draft'
);

-- Preview / file moderation status
CREATE TYPE public.file_approval_status AS ENUM (
  'pending',
  'approved',
  'rejected'
);

-- Supported bookstore currencies
CREATE TYPE public.currency_code AS ENUM (
  'LKR',
  'USD'
);

-- Order lifecycle
CREATE TYPE public.order_status AS ENUM (
  'pending',
  'paid',
  'failed',
  'cancelled',
  'refunded',
  'chargeback'
);

-- Payment gateway transaction status
CREATE TYPE public.payment_status AS ENUM (
  'initiated',
  'succeeded',
  'failed',
  'cancelled',
  'refunded',
  'chargeback'
);

-- Reader book entitlement status
CREATE TYPE public.entitlement_status AS ENUM (
  'active',
  'revoked',
  'expired'
);

-- Royalty agreement lifecycle
CREATE TYPE public.royalty_agreement_status AS ENUM (
  'draft',
  'active',
  'superseded',
  'terminated'
);

-- Royalty ledger settlement status
CREATE TYPE public.settlement_status AS ENUM (
  'pending',
  'approved',
  'paid',
  'adjusted'
);

-- Reader review moderation status
CREATE TYPE public.review_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'flagged'
);

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


-- >>> BEGIN 0002_identity_and_rbac.sql <<<

-- =============================================================================
-- 0002_identity_and_rbac.sql
-- User profiles, roles, permissions, role_permissions, user_roles & auth trigger
-- =============================================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  display_name text,
  avatar_url text,
  bio text,
  preferred_currency public.currency_code NOT NULL DEFAULT 'LKR',
  reader_theme text NOT NULL DEFAULT 'midnight' CHECK (reader_theme IN ('midnight', 'dark', 'light')),
  reader_font_size integer NOT NULL DEFAULT 18 CHECK (reader_font_size BETWEEN 14 AND 28),
  email_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  module text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role_id ON public.user_roles(role_id);

-- Automatically create a profile & assign default 'reader' role on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reader_role_id uuid;
BEGIN
  INSERT INTO public.profiles (id, email, full_name, display_name, email_verified_at)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1)),
    NEW.email_confirmed_at
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        email_verified_at = COALESCE(EXCLUDED.email_verified_at, public.profiles.email_verified_at);

  SELECT id INTO v_reader_role_id FROM public.roles WHERE slug = 'reader' LIMIT 1;
  IF v_reader_role_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role_id)
    VALUES (NEW.id, v_reader_role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- >>> BEGIN 0003_catalog_and_authors.sql <<<

-- =============================================================================
-- 0003_catalog_and_authors.sql
-- Authors, author_memberships, universes, series, books, series_books,
-- book_authors, genres, book_genres
-- =============================================================================

CREATE TABLE public.authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  pen_name text NOT NULL,
  slug text NOT NULL UNIQUE,
  short_bio text,
  full_bio text,
  portrait_url text,
  country text,
  website_url text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_featured boolean NOT NULL DEFAULT false,
  is_verified boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_authors_updated_at
  BEFORE UPDATE ON public.authors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.author_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.authors(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.author_membership_role NOT NULL DEFAULT 'owner',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (author_id, profile_id)
);

CREATE INDEX idx_author_memberships_profile ON public.author_memberships(profile_id);

CREATE TABLE public.universes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  tagline text,
  description text,
  banner_url text,
  cover_url text,
  is_featured boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_universes_updated_at
  BEFORE UPDATE ON public.universes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id uuid REFERENCES public.universes(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  cover_url text,
  is_featured boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_series_updated_at
  BEFORE UPDATE ON public.series
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  slug text NOT NULL UNIQUE,
  short_description text,
  full_synopsis text,
  cover_image_url text,
  language text NOT NULL DEFAULT 'English',
  isbn text UNIQUE,
  edition text NOT NULL DEFAULT 'First Edition',
  publication_date date,
  page_count integer CHECK (page_count IS NULL OR page_count >= 0),
  universe_id uuid REFERENCES public.universes(id) ON DELETE SET NULL,
  status public.publication_status NOT NULL DEFAULT 'draft',
  is_featured boolean NOT NULL DEFAULT false,
  review_notes text,
  submitted_at timestamptz,
  approved_at timestamptz,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  seo_og_image_url text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_books_status_published ON public.books(status, published_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_books_universe ON public.books(universe_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_books_search ON public.books USING gin (
  to_tsvector('english', coalesce(title, '') || ' ' || coalesce(subtitle, '') || ' ' || coalesce(short_description, ''))
);

CREATE TABLE public.series_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id uuid NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  sequence_number numeric(5, 1) NOT NULL CHECK (sequence_number > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (series_id, book_id),
  UNIQUE (series_id, sequence_number)
);

CREATE TABLE public.book_authors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.authors(id) ON DELETE RESTRICT,
  role public.author_book_role NOT NULL DEFAULT 'primary_author',
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_id, author_id)
);

CREATE TRIGGER trg_book_authors_updated_at
  BEFORE UPDATE ON public.book_authors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_book_authors_author ON public.book_authors(author_id);

CREATE TABLE public.genres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_genres_updated_at
  BEFORE UPDATE ON public.genres
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.book_genres (
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  genre_id uuid NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (book_id, genre_id)
);


-- >>> BEGIN 0004_characters_and_content.sql <<<

-- =============================================================================
-- 0004_characters_and_content.sql
-- Characters, character_books, character_relationships, book_files,
-- book_chapters (strict <= 5 preview chapter cap), book_prices
-- =============================================================================

CREATE TABLE public.characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  universe_id uuid REFERENCES public.universes(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  portrait_url text,
  short_description text,
  biography text,
  role public.character_role NOT NULL DEFAULT 'supporting',
  zodiac_sign text,
  element text,
  powers text,
  personality text,
  additional_artwork_urls text[] NOT NULL DEFAULT '{}'::text[],
  is_spoiler boolean NOT NULL DEFAULT false,
  spoiler_warning text,
  display_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TRIGGER trg_characters_updated_at
  BEFORE UPDATE ON public.characters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.character_books (
  character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  role_in_book public.character_role,
  display_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (character_id, book_id)
);

CREATE TABLE public.character_relationships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  target_character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  relationship_type text NOT NULL,
  description text,
  is_spoiler boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (source_character_id <> target_character_id),
  UNIQUE (source_character_id, target_character_id, relationship_type)
);

CREATE TABLE public.book_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  file_type public.book_file_type NOT NULL,
  storage_bucket text NOT NULL CHECK (
    storage_bucket IN ('book-previews', 'book-full', 'manuscript-drafts', 'author-private')
  ),
  storage_path text NOT NULL UNIQUE,
  original_filename text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0),
  checksum_sha256 text,
  approval_status public.file_approval_status NOT NULL DEFAULT 'pending',
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  is_current boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_book_files_updated_at
  BEFORE UPDATE ON public.book_files
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_book_files_book_type ON public.book_files(book_id, file_type) WHERE is_current = true;

CREATE TABLE public.book_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_number integer NOT NULL CHECK (chapter_number >= 1),
  title text NOT NULL,
  content text NOT NULL,
  word_count integer NOT NULL DEFAULT 0 CHECK (word_count >= 0),
  is_preview boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_id, chapter_number),
  CONSTRAINT chk_preview_max_5_chapters CHECK (NOT is_preview OR chapter_number <= 5)
);

CREATE TRIGGER trg_book_chapters_updated_at
  BEFORE UPDATE ON public.book_chapters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_book_chapters_lookup ON public.book_chapters(book_id, is_preview, chapter_number);

CREATE TABLE public.book_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  currency public.currency_code NOT NULL,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  compare_at_amount numeric(12, 2) CHECK (compare_at_amount IS NULL OR compare_at_amount >= amount),
  is_active boolean NOT NULL DEFAULT true,
  effective_from timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_book_prices_updated_at
  BEFORE UPDATE ON public.book_prices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE UNIQUE INDEX uq_book_prices_active_currency
  ON public.book_prices(book_id, currency)
  WHERE is_active = true;


-- >>> BEGIN 0005_commerce_and_reader.sql <<<

-- =============================================================================
-- 0005_commerce_and_reader.sql
-- Orders, order_items, payments, entitlements, reading_progress,
-- bookmarks, downloads, reviews
-- =============================================================================

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  reader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  currency public.currency_code NOT NULL,
  subtotal_amount numeric(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  status public.order_status NOT NULL DEFAULT 'pending',
  billing_name text,
  billing_email text,
  billing_country text,
  paid_at timestamptz,
  refunded_at timestamptz,
  refund_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_orders_reader_created ON public.orders(reader_id, created_at DESC);
CREATE INDEX idx_orders_status ON public.orders(status, created_at DESC);

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  book_title_snapshot text NOT NULL,
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  currency public.currency_code NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_items_order ON public.order_items(order_id);
CREATE INDEX idx_order_items_book ON public.order_items(book_id);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  gateway text NOT NULL DEFAULT 'payhere',
  gateway_payment_id text UNIQUE,
  merchant_id text,
  status public.payment_status NOT NULL DEFAULT 'initiated',
  status_code text,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  currency public.currency_code NOT NULL,
  gateway_fee numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (gateway_fee >= 0),
  method text,
  md5sig_verified boolean NOT NULL DEFAULT false,
  raw_payload jsonb,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_payments_order ON public.payments(order_id);

CREATE TABLE public.entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  status public.entitlement_status NOT NULL DEFAULT 'active',
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revocation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reader_id, book_id)
);

CREATE TRIGGER trg_entitlements_updated_at
  BEFORE UPDATE ON public.entitlements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_entitlements_active ON public.entitlements(reader_id, book_id) WHERE status = 'active';

CREATE TABLE public.reading_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  current_chapter_number integer NOT NULL DEFAULT 1 CHECK (current_chapter_number >= 1),
  scroll_offset numeric(5, 2) NOT NULL DEFAULT 0.00 CHECK (scroll_offset BETWEEN 0 AND 100),
  percent_complete numeric(5, 2) NOT NULL DEFAULT 0.00 CHECK (percent_complete BETWEEN 0 AND 100),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reader_id, book_id)
);

CREATE TRIGGER trg_reading_progress_updated_at
  BEFORE UPDATE ON public.reading_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_number integer NOT NULL CHECK (chapter_number >= 1),
  position_marker text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_bookmarks_updated_at
  BEFORE UPDATE ON public.bookmarks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_bookmarks_reader_book ON public.bookmarks(reader_id, book_id);

CREATE TABLE public.downloads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  book_file_id uuid NOT NULL REFERENCES public.book_files(id) ON DELETE RESTRICT,
  entitlement_id uuid NOT NULL REFERENCES public.entitlements(id) ON DELETE RESTRICT,
  ip_hash text,
  user_agent text,
  downloaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_downloads_reader ON public.downloads(reader_id, downloaded_at DESC);
CREATE INDEX idx_downloads_book ON public.downloads(book_id, downloaded_at DESC);

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  reader_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title text,
  body text,
  is_verified_purchase boolean NOT NULL DEFAULT false,
  status public.review_status NOT NULL DEFAULT 'pending',
  moderated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  UNIQUE (book_id, reader_id)
);

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_reviews_book_approved ON public.reviews(book_id, created_at DESC)
  WHERE status = 'approved' AND deleted_at IS NULL;


-- >>> BEGIN 0006_royalties_and_cms.sql <<<

-- =============================================================================
-- 0006_royalties_and_cms.sql
-- Royalty agreements (with 100% author pool validation), royalty_ledger,
-- notifications, audit_logs, site_settings, homepage_sections, newsletter
-- =============================================================================

CREATE TABLE public.royalty_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  author_id uuid NOT NULL REFERENCES public.authors(id) ON DELETE RESTRICT,
  contract_reference text,
  platform_share_pct numeric(5, 2) NOT NULL DEFAULT 30.00
    CHECK (platform_share_pct >= 0 AND platform_share_pct <= 100),
  author_pool_share_pct numeric(5, 2) NOT NULL
    CHECK (author_pool_share_pct > 0 AND author_pool_share_pct <= 100),
  status public.royalty_agreement_status NOT NULL DEFAULT 'draft',
  effective_from timestamptz,
  effective_to timestamptz,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_royalty_agreements_updated_at
  BEFORE UPDATE ON public.royalty_agreements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE UNIQUE INDEX uq_royalty_agreements_active_book_author
  ON public.royalty_agreements(book_id, author_id)
  WHERE status = 'active';

-- Function to validate that active author shares for a book total exactly 100.00%
CREATE OR REPLACE FUNCTION public.validate_book_royalty_agreements(p_book_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_pct numeric(7, 2);
  v_distinct_platform_pcts integer;
BEGIN
  SELECT COALESCE(SUM(author_pool_share_pct), 0), COUNT(DISTINCT platform_share_pct)
    INTO v_total_pct, v_distinct_platform_pcts
  FROM public.royalty_agreements
  WHERE book_id = p_book_id AND status = 'active';

  IF v_total_pct <> 100.00 THEN
    RAISE EXCEPTION 'Active author royalty shares for book % must total 100.00 percent (currently % percent)', p_book_id, v_total_pct;
  END IF;

  IF v_distinct_platform_pcts > 1 THEN
    RAISE EXCEPTION 'All active royalty agreements for book % must share the same platform_share_pct', p_book_id;
  END IF;

  RETURN true;
END;
$$;

CREATE TABLE public.royalty_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.royalty_agreements(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  order_item_id uuid NOT NULL REFERENCES public.order_items(id) ON DELETE RESTRICT,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE RESTRICT,
  author_id uuid NOT NULL REFERENCES public.authors(id) ON DELETE RESTRICT,
  entry_type text NOT NULL CHECK (entry_type IN ('sale', 'refund_adjustment', 'manual_adjustment')),
  currency public.currency_code NOT NULL,
  gross_amount numeric(12, 2) NOT NULL,
  gateway_fee numeric(12, 2) NOT NULL DEFAULT 0.00,
  deductions numeric(12, 2) NOT NULL DEFAULT 0.00,
  net_distributable numeric(12, 2) NOT NULL,
  platform_share_pct numeric(5, 2) NOT NULL,
  platform_amount numeric(12, 2) NOT NULL,
  author_share_pct numeric(5, 2) NOT NULL,
  author_amount numeric(12, 2) NOT NULL,
  settlement_status public.settlement_status NOT NULL DEFAULT 'pending',
  settlement_reference text,
  settled_at timestamptz,
  settled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_royalty_ledger_author_status ON public.royalty_ledger(author_id, settlement_status, created_at DESC);
CREATE INDEX idx_royalty_ledger_order ON public.royalty_ledger(order_id);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  action_url text,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient ON public.notifications(recipient_id, is_read, created_at DESC);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  before_state jsonb,
  after_state jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id, created_at DESC);

CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  category text NOT NULL DEFAULT 'general',
  description text,
  is_public boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.homepage_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key text NOT NULL UNIQUE,
  title text,
  subtitle text,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  display_order integer NOT NULL DEFAULT 0,
  is_enabled boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'subscribed' CHECK (status IN ('subscribed', 'unsubscribed')),
  subscribed_at timestamptz NOT NULL DEFAULT now(),
  unsubscribed_at timestamptz
);

CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'submission', 'support', 'rights')),
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);


-- >>> BEGIN 0007_rls_helpers_and_policies.sql <<<

-- =============================================================================
-- 0007_rls_helpers_and_policies.sql
-- SECURITY DEFINER RBAC helpers + Row Level Security on every exposed table
-- =============================================================================

-- Helper: check whether current auth user holds a given role slug
CREATE OR REPLACE FUNCTION public.has_role(p_role_slug text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid()
      AND r.slug = p_role_slug
  );
$$;

-- Helper: check whether current auth user is any admin
CREATE OR REPLACE FUNCTION public.is_any_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid()
      AND r.slug IN ('super_admin', 'publishing_admin', 'finance_admin')
  );
$$;

-- Helper: check granular permission code
CREATE OR REPLACE FUNCTION public.has_permission(p_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role_id = ur.role_id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = auth.uid()
      AND p.code = p_code
  );
$$;

-- Helper: check whether current user owns or manages an author profile
CREATE OR REPLACE FUNCTION public.is_author_owner(p_author_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.authors a
    WHERE a.id = p_author_id AND a.profile_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.author_memberships am
    WHERE am.author_id = p_author_id AND am.profile_id = auth.uid()
  );
$$;

-- Helper: check whether current user is an author of a given book
CREATE OR REPLACE FUNCTION public.is_book_author(p_book_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.book_authors ba
    WHERE ba.book_id = p_book_id
      AND public.is_author_owner(ba.author_id)
  );
$$;

-- Helper: check whether current user has an active purchase entitlement for a book
CREATE OR REPLACE FUNCTION public.has_active_entitlement(p_book_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.entitlements e
    WHERE e.reader_id = auth.uid()
      AND e.book_id = p_book_id
      AND e.status = 'active'
  );
$$;

-- =============================================================================
-- ENABLE RLS ON ALL PUBLIC TABLES
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.author_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.royalty_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.royalty_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- IDENTITY & RBAC POLICIES
-- =============================================================================
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_any_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.has_role('super_admin'));

CREATE POLICY "roles_select_authenticated" ON public.roles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "roles_super_admin_write" ON public.roles
  FOR ALL USING (public.has_role('super_admin'));

CREATE POLICY "permissions_select_authenticated" ON public.permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "permissions_super_admin_write" ON public.permissions
  FOR ALL USING (public.has_role('super_admin'));

CREATE POLICY "role_permissions_select_authenticated" ON public.role_permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "role_permissions_super_admin_write" ON public.role_permissions
  FOR ALL USING (public.has_role('super_admin'));

CREATE POLICY "user_roles_select_own_or_super_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.has_role('super_admin'));

CREATE POLICY "user_roles_super_admin_write" ON public.user_roles
  FOR ALL USING (public.has_role('super_admin'));

-- =============================================================================
-- AUTHORS, UNIVERSES, SERIES, GENRES & BOOKS
-- =============================================================================
CREATE POLICY "authors_select_public_or_owner_or_admin" ON public.authors
  FOR SELECT USING (
    (status = 'active' AND deleted_at IS NULL)
    OR public.is_author_owner(id)
    OR public.is_any_admin()
  );

CREATE POLICY "authors_update_owner" ON public.authors
  FOR UPDATE USING (public.is_author_owner(id))
  WITH CHECK (public.is_author_owner(id));

CREATE POLICY "authors_admin_all" ON public.authors
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "author_memberships_select" ON public.author_memberships
  FOR SELECT USING (
    profile_id = auth.uid()
    OR public.is_author_owner(author_id)
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "author_memberships_admin_all" ON public.author_memberships
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "universes_select_public" ON public.universes
  FOR SELECT USING (deleted_at IS NULL OR public.is_any_admin());

CREATE POLICY "universes_author_insert" ON public.universes
  FOR INSERT WITH CHECK (public.has_role('author') OR public.has_role('publishing_admin') OR public.has_role('super_admin'));

CREATE POLICY "universes_admin_all" ON public.universes
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "series_select_public" ON public.series
  FOR SELECT USING (deleted_at IS NULL OR public.is_any_admin());

CREATE POLICY "series_author_insert" ON public.series
  FOR INSERT WITH CHECK (public.has_role('author') OR public.has_role('publishing_admin') OR public.has_role('super_admin'));

CREATE POLICY "series_admin_all" ON public.series
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "genres_select_public" ON public.genres
  FOR SELECT USING (true);

CREATE POLICY "genres_admin_all" ON public.genres
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "books_select_visibility" ON public.books
  FOR SELECT USING (
    (status = 'published' AND deleted_at IS NULL)
    OR public.is_book_author(id)
    OR public.is_any_admin()
  );

-- Authors may insert new draft books, never directly approved/published
CREATE POLICY "books_author_insert_draft" ON public.books
  FOR INSERT WITH CHECK (
    public.has_role('author')
    AND status = 'draft'
    AND created_by = auth.uid()
  );

-- Authors may update only their own draft books and only transition to draft or under_review
CREATE POLICY "books_author_update_draft" ON public.books
  FOR UPDATE USING (
    public.is_book_author(id)
    AND status = 'draft'
  )
  WITH CHECK (
    public.is_book_author(id)
    AND status IN ('draft', 'under_review')
  );

CREATE POLICY "books_admin_all" ON public.books
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "book_authors_select" ON public.book_authors
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.books b
      WHERE b.id = book_id AND (
        (b.status = 'published' AND b.deleted_at IS NULL)
        OR public.is_book_author(b.id)
        OR public.is_any_admin()
      )
    )
  );

CREATE POLICY "book_authors_admin_all" ON public.book_authors
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "book_genres_select" ON public.book_genres
  FOR SELECT USING (true);

CREATE POLICY "book_genres_author_draft" ON public.book_genres
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'draft' AND public.is_book_author(b.id))
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "series_books_select" ON public.series_books
  FOR SELECT USING (true);

CREATE POLICY "series_books_admin_all" ON public.series_books
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

-- =============================================================================
-- CHARACTERS
-- =============================================================================
CREATE POLICY "characters_select" ON public.characters
  FOR SELECT USING (deleted_at IS NULL OR public.is_any_admin());

CREATE POLICY "characters_author_manage" ON public.characters
  FOR ALL USING (
    created_by = auth.uid()
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "character_books_select" ON public.character_books
  FOR SELECT USING (true);

CREATE POLICY "character_books_manage" ON public.character_books
  FOR ALL USING (
    public.is_book_author(book_id)
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "character_relationships_select" ON public.character_relationships
  FOR SELECT USING (true);

CREATE POLICY "character_relationships_admin" ON public.character_relationships
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

-- =============================================================================
-- MANUSCRIPTS, CHAPTERS & PRICES (STRICT PREVIEW & ENTITLEMENT ISOLATION)
-- =============================================================================
CREATE POLICY "book_chapters_select_strict" ON public.book_chapters
  FOR SELECT USING (
    -- Public preview: strictly <= 5 preview chapters of a published book
    (
      is_preview = true
      AND chapter_number <= 5
      AND is_published = true
      AND EXISTS (
        SELECT 1 FROM public.books b
        WHERE b.id = book_id AND b.status = 'published' AND b.deleted_at IS NULL
      )
    )
    -- Entitled reader: all published chapters of purchased book
    OR (
      is_published = true
      AND public.has_active_entitlement(book_id)
    )
    -- Author of this book
    OR public.is_book_author(book_id)
    -- Publishing or Super Admin
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "book_chapters_author_draft" ON public.book_chapters
  FOR ALL USING (
    (public.is_book_author(book_id) AND EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'draft'))
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "book_files_select_strict" ON public.book_files
  FOR SELECT USING (
    -- Approved previews of published books
    (
      file_type IN ('preview_pdf', 'preview_epub')
      AND approval_status = 'approved'
      AND is_current = true
      AND EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'published' AND b.deleted_at IS NULL)
    )
    -- Full files ONLY for actively entitled readers
    OR (
      file_type IN ('full_pdf', 'full_epub')
      AND approval_status = 'approved'
      AND is_current = true
      AND public.has_active_entitlement(book_id)
    )
    -- Author of this book
    OR public.is_book_author(book_id)
    -- Publishing or Super Admin
    OR public.has_role('super_admin')
    OR public.has_role('publishing_admin')
  );

CREATE POLICY "book_files_author_insert" ON public.book_files
  FOR INSERT WITH CHECK (
    public.is_book_author(book_id)
    AND approval_status = 'pending'
    AND uploaded_by = auth.uid()
  );

CREATE POLICY "book_files_admin_all" ON public.book_files
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "book_prices_select" ON public.book_prices
  FOR SELECT USING (
    (is_active = true AND EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'published' AND b.deleted_at IS NULL))
    OR public.is_book_author(book_id)
    OR public.is_any_admin()
  );

CREATE POLICY "book_prices_admin_all" ON public.book_prices
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin') OR public.has_role('finance_admin'));

-- =============================================================================
-- COMMERCE, ENTITLEMENTS & READER ISOLATION
-- =============================================================================
CREATE POLICY "orders_select_own_or_finance" ON public.orders
  FOR SELECT USING (
    reader_id = auth.uid()
    OR public.has_role('finance_admin')
    OR public.has_role('super_admin')
  );

CREATE POLICY "orders_finance_update" ON public.orders
  FOR UPDATE USING (public.has_role('finance_admin') OR public.has_role('super_admin'));

CREATE POLICY "order_items_select_own_or_finance" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (
        o.reader_id = auth.uid()
        OR public.has_role('finance_admin')
        OR public.has_role('super_admin')
      )
    )
  );

CREATE POLICY "payments_select_finance" ON public.payments
  FOR SELECT USING (public.has_role('finance_admin') OR public.has_role('super_admin'));

CREATE POLICY "entitlements_select_own_or_finance" ON public.entitlements
  FOR SELECT USING (
    reader_id = auth.uid()
    OR public.has_role('finance_admin')
    OR public.has_role('super_admin')
  );

CREATE POLICY "entitlements_admin_manage" ON public.entitlements
  FOR ALL USING (public.has_role('finance_admin') OR public.has_role('super_admin'));

CREATE POLICY "reading_progress_own" ON public.reading_progress
  FOR ALL USING (reader_id = auth.uid()) WITH CHECK (reader_id = auth.uid());

CREATE POLICY "bookmarks_own" ON public.bookmarks
  FOR ALL USING (reader_id = auth.uid()) WITH CHECK (reader_id = auth.uid());

CREATE POLICY "downloads_select_own_or_finance" ON public.downloads
  FOR SELECT USING (
    reader_id = auth.uid()
    OR public.has_role('finance_admin')
    OR public.has_role('super_admin')
  );

CREATE POLICY "reviews_select" ON public.reviews
  FOR SELECT USING (
    (status = 'approved' AND deleted_at IS NULL)
    OR reader_id = auth.uid()
    OR public.has_role('publishing_admin')
    OR public.has_role('super_admin')
  );

CREATE POLICY "reviews_reader_insert" ON public.reviews
  FOR INSERT WITH CHECK (reader_id = auth.uid() AND status = 'pending');

CREATE POLICY "reviews_reader_update_own" ON public.reviews
  FOR UPDATE USING (reader_id = auth.uid()) WITH CHECK (reader_id = auth.uid());

CREATE POLICY "reviews_admin_moderate" ON public.reviews
  FOR ALL USING (public.has_role('publishing_admin') OR public.has_role('super_admin'));

-- =============================================================================
-- ROYALTIES, NOTIFICATIONS, AUDIT LOGS & CMS
-- =============================================================================
CREATE POLICY "royalty_agreements_select_author_or_finance" ON public.royalty_agreements
  FOR SELECT USING (
    public.is_author_owner(author_id)
    OR public.has_role('finance_admin')
    OR public.has_role('super_admin')
  );

CREATE POLICY "royalty_agreements_finance_only_write" ON public.royalty_agreements
  FOR ALL USING (public.has_role('finance_admin') OR public.has_role('super_admin'));

CREATE POLICY "royalty_ledger_select_author_or_finance" ON public.royalty_ledger
  FOR SELECT USING (
    public.is_author_owner(author_id)
    OR public.has_role('finance_admin')
    OR public.has_role('super_admin')
  );

CREATE POLICY "royalty_ledger_finance_update" ON public.royalty_ledger
  FOR UPDATE USING (public.has_role('finance_admin') OR public.has_role('super_admin'));

CREATE POLICY "notifications_own" ON public.notifications
  FOR SELECT USING (recipient_id = auth.uid());

CREATE POLICY "notifications_own_update" ON public.notifications
  FOR UPDATE USING (recipient_id = auth.uid()) WITH CHECK (recipient_id = auth.uid());

-- Audit logs: append-only (no update/delete policies); readable by admins
CREATE POLICY "audit_logs_select_admin" ON public.audit_logs
  FOR SELECT USING (public.is_any_admin());

CREATE POLICY "site_settings_select" ON public.site_settings
  FOR SELECT USING (is_public = true OR public.is_any_admin());

CREATE POLICY "site_settings_super_admin" ON public.site_settings
  FOR ALL USING (public.has_role('super_admin'));

CREATE POLICY "homepage_sections_select" ON public.homepage_sections
  FOR SELECT USING (is_enabled = true OR public.is_any_admin());

CREATE POLICY "homepage_sections_admin" ON public.homepage_sections
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "newsletter_public_insert" ON public.newsletter_subscribers
  FOR INSERT WITH CHECK (true);

CREATE POLICY "newsletter_admin_select" ON public.newsletter_subscribers
  FOR SELECT USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));

CREATE POLICY "contact_messages_public_insert" ON public.contact_messages
  FOR INSERT WITH CHECK (true);

CREATE POLICY "contact_messages_admin_all" ON public.contact_messages
  FOR ALL USING (public.has_role('super_admin') OR public.has_role('publishing_admin'));


-- >>> BEGIN 0008_storage_buckets_and_policies.sql <<<

-- =============================================================================
-- 0008_storage_buckets_and_policies.sql
-- Private Supabase Storage buckets for Yuverse manuscripts and deliverables
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'book-previews',
    'book-previews',
    false,
    26214400, -- 25 MB
    ARRAY['application/pdf', 'application/epub+zip']
  ),
  (
    'book-full',
    'book-full',
    false,
    104857600, -- 100 MB
    ARRAY['application/pdf', 'application/epub+zip']
  ),
  (
    'manuscript-drafts',
    'manuscript-drafts',
    false,
    104857600, -- 100 MB
    ARRAY[
      'application/pdf',
      'application/epub+zip',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'author-private',
    'author-private',
    false,
    20971520, -- 20 MB
    ARRAY['application/pdf']
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: Admins have controlled access; authors access only their own book/author paths.
-- Reader downloads from 'book-full' are issued exclusively via server-generated 60s signed URLs
-- after verifying active entitlement and logging to public.downloads.

CREATE POLICY "storage_publishing_admin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id IN ('book-previews', 'book-full', 'manuscript-drafts')
    AND (public.has_role('super_admin') OR public.has_role('publishing_admin'))
  )
  WITH CHECK (
    bucket_id IN ('book-previews', 'book-full', 'manuscript-drafts')
    AND (public.has_role('super_admin') OR public.has_role('publishing_admin'))
  );

CREATE POLICY "storage_finance_admin_author_private" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'author-private'
    AND (public.has_role('super_admin') OR public.has_role('finance_admin'))
  )
  WITH CHECK (
    bucket_id = 'author-private'
    AND (public.has_role('super_admin') OR public.has_role('finance_admin'))
  );

-- Authors can upload & view drafts under folder: <book_id>/<filename>
CREATE POLICY "storage_author_manuscript_drafts" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id IN ('manuscript-drafts', 'book-previews')
    AND public.is_book_author((storage.foldername(name))[1]::uuid)
  )
  WITH CHECK (
    bucket_id IN ('manuscript-drafts', 'book-previews')
    AND public.is_book_author((storage.foldername(name))[1]::uuid)
  );


-- >>> BEGIN 0009_seed_roles_and_permissions.sql <<<

-- =============================================================================
-- 0009_seed_roles_and_permissions.sql
-- System roles, canonical permissions, role_permissions, default settings & CMS sections
-- =============================================================================

INSERT INTO public.roles (slug, name, description, is_system) VALUES
  ('reader', 'Reader', 'Authenticated reader with bookstore, library, and online reading access.', true),
  ('author', 'Author', 'Published or aspiring author with isolated workspace and royalty tracking.', true),
  ('publishing_admin', 'Publishing Admin', 'Manages authors, publication approvals, characters, series, universes, and reviews.', true),
  ('finance_admin', 'Finance Admin', 'Manages orders, payments, refunds, royalty agreements, and author settlements.', true),
  ('super_admin', 'Super Admin', 'Full platform administrative authority including user roles and site settings.', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.permissions (code, module, description) VALUES
  ('books:read_all', 'books', 'Read all books regardless of publication status'),
  ('books:write', 'books', 'Create and edit books'),
  ('books:approve', 'books', 'Approve, reject, publish, or schedule books'),
  ('books:archive', 'books', 'Archive or unpublish books'),
  ('authors:manage', 'authors', 'Create, edit, verify, and feature authors'),
  ('characters:manage', 'characters', 'Create, edit, and delete characters and relationships'),
  ('taxonomy:manage', 'taxonomy', 'Manage genres, series, and fictional universes'),
  ('reviews:moderate', 'reviews', 'Approve, reject, or flag reader reviews'),
  ('media:manage', 'media', 'Upload and manage public Cloudinary media'),
  ('orders:read_all', 'commerce', 'View all reader orders and transactions'),
  ('payments:refund', 'commerce', 'Process payment refunds and entitlement revocations'),
  ('royalties:manage', 'royalties', 'Create and activate royalty agreements'),
  ('royalties:settle', 'royalties', 'Approve and mark author royalty settlements as paid'),
  ('cms:homepage', 'cms', 'Configure dynamic homepage sections and announcements'),
  ('settings:manage', 'settings', 'Modify platform-wide site settings'),
  ('users:manage_roles', 'users', 'Assign and revoke user roles'),
  ('audit_logs:read', 'audit', 'View immutable administrative audit logs')
ON CONFLICT (code) DO NOTHING;

-- Super Admin gets every permission
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.slug = 'super_admin'
ON CONFLICT DO NOTHING;

-- Publishing Admin permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'books:read_all', 'books:write', 'books:approve', 'books:archive',
  'authors:manage', 'characters:manage', 'taxonomy:manage',
  'reviews:moderate', 'media:manage', 'cms:homepage', 'audit_logs:read'
)
WHERE r.slug = 'publishing_admin'
ON CONFLICT DO NOTHING;

-- Finance Admin permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'orders:read_all', 'payments:refund', 'royalties:manage', 'royalties:settle', 'audit_logs:read'
)
WHERE r.slug = 'finance_admin'
ON CONFLICT DO NOTHING;

-- Default site settings
INSERT INTO public.site_settings (key, value, category, description, is_public) VALUES
  ('platform.name', '"Yuverse"'::jsonb, 'branding', 'Platform display name', true),
  ('platform.tagline', '"A Universe of Stories."'::jsonb, 'branding', 'Primary literary tagline', true),
  ('commerce.default_currency', '"LKR"'::jsonb, 'commerce', 'Default storefront currency', true),
  ('commerce.refund_revokes_entitlement', 'true'::jsonb, 'commerce', 'Automatically revoke book access when an order is refunded', false),
  ('commerce.payhere_fee_pct', '3.30'::jsonb, 'commerce', 'Default PayHere gateway fee percentage for royalty calculations', false),
  ('royalty.default_platform_share_pct', '30.00'::jsonb, 'royalties', 'Default Yuverse platform share percentage', false),
  ('announcement.banner', '{"enabled": false, "text": "", "href": ""}'::jsonb, 'cms', 'Top site announcement bar', true)
ON CONFLICT (key) DO NOTHING;

-- Default dynamic homepage sections
INSERT INTO public.homepage_sections (section_key, title, subtitle, config, display_order, is_enabled) VALUES
  ('hero', 'A Universe of Stories.', 'Independent Literary Publishing House', '{"ctaLabel": "Explore Catalogue", "ctaHref": "/catalogue"}'::jsonb, 1, true),
  ('featured_publications', 'Featured Publications', 'Curated editions from the Yuverse catalogue', '{"limit": 4}'::jsonb, 2, true),
  ('latest_releases', 'Latest Releases', 'Newly published worlds and chapters', '{"limit": 4}'::jsonb, 3, true),
  ('featured_authors', 'Featured Authors', 'The voices shaping our literary universes', '{"limit": 4}'::jsonb, 4, true),
  ('genres_strip', 'Explore Literary Genres', 'Fantasy, Zodiac Mythology, Sci-Fi & Epic Fiction', '{"marquee": true}'::jsonb, 5, true),
  ('featured_universes', 'Fictional Universes', 'Step inside interconnected realms and chronicles', '{"limit": 3}'::jsonb, 6, true),
  ('about_house', 'Who We Are', 'Yuverse is an independent digital publishing house dedicated to immersive speculative and literary fiction from Sri Lanka and beyond.', '{"ctaLabel": "About Yuverse", "ctaHref": "/about"}'::jsonb, 7, true),
  ('author_invitation', 'Publish With Yuverse', 'Submit your manuscript to our editorial board', '{"ctaLabel": "Submission Guidelines", "ctaHref": "/submissions"}'::jsonb, 8, true),
  ('newsletter', 'Join the Literary Circle', 'Receive new release dispatches, previews, and author notes', '{}'::jsonb, 9, true)
ON CONFLICT (section_key) DO NOTHING;


-- >>> BEGIN 0010_table_grants.sql <<<

-- =============================================================================
-- 0010_table_grants.sql
-- Explicit PostgreSQL schema, table, sequence, and function grants
-- Row Level Security (0007) enforces row-level authorization on every table.
-- =============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Service role (server-only admin client & verified webhooks)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

-- Anonymous (Guest) read access to public publishing & preview tables only
GRANT SELECT ON
  public.authors,
  public.universes,
  public.series,
  public.series_books,
  public.books,
  public.book_authors,
  public.genres,
  public.book_genres,
  public.characters,
  public.character_books,
  public.character_relationships,
  public.book_chapters,
  public.book_files,
  public.book_prices,
  public.reviews,
  public.site_settings,
  public.homepage_sections
TO anon;

-- Anonymous public form submissions (rate-limited & validated server-side)
GRANT INSERT ON
  public.newsletter_subscribers,
  public.contact_messages
TO anon;

-- Authenticated users (Readers, Authors, Admins) â€” strictly gated by RLS policies
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Protect immutable audit_logs: revoke UPDATE and DELETE from authenticated users
REVOKE UPDATE, DELETE ON public.audit_logs FROM authenticated;

