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
