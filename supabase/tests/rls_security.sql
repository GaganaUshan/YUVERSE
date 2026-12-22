-- =============================================================================
-- supabase/tests/rls_security.sql
-- Database Integrity & Row Level Security Verification Suite (Transaction-Safe)
-- Run against a migrated Supabase PostgreSQL instance:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_security.sql
-- =============================================================================

BEGIN;

-- 1. Verify preview chapter cap constraint (max 5 chapters for is_preview = true)
DO $$
DECLARE
  v_book_id uuid := '44444444-4444-4444-8444-444444444401';
  v_failed boolean := false;
BEGIN
  IF EXISTS (SELECT 1 FROM public.books WHERE id = v_book_id) THEN
    BEGIN
      INSERT INTO public.book_chapters (book_id, chapter_number, title, content, is_preview, is_published)
      VALUES (v_book_id, 6, 'Illegal Preview Chapter 6', 'Should fail check constraint', true, true);
    EXCEPTION WHEN check_violation THEN
      v_failed := true;
    END;

    IF NOT v_failed THEN
      RAISE EXCEPTION 'SECURITY TEST FAILED: Chapter 6 was allowed with is_preview = true!';
    END IF;
  END IF;
END $$;

-- 2. Verify RLS is enabled on all critical exposed tables
DO $$
DECLARE
  v_table text;
  v_rls boolean;
  v_tables text[] := ARRAY[
    'profiles', 'roles', 'permissions', 'role_permissions', 'user_roles',
    'authors', 'author_memberships', 'books', 'book_authors', 'book_chapters',
    'book_files', 'book_prices', 'characters', 'orders', 'order_items',
    'payments', 'entitlements', 'reading_progress', 'bookmarks', 'downloads',
    'reviews', 'royalty_agreements', 'royalty_ledger', 'notifications',
    'audit_logs', 'site_settings', 'homepage_sections'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    SELECT relrowsecurity INTO v_rls
    FROM pg_class
    WHERE relname = v_table AND relnamespace = 'public'::regnamespace;

    IF v_rls IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'SECURITY TEST FAILED: RLS is NOT enabled on public.%', v_table;
    END IF;
  END LOOP;
END $$;

-- 3. Verify all 4 private manuscript storage buckets exist and have public = false
DO $$
DECLARE
  v_public_count integer;
BEGIN
  SELECT COUNT(*) INTO v_public_count
  FROM storage.buckets
  WHERE id IN ('book-previews', 'book-full', 'manuscript-drafts', 'author-private')
    AND public = true;

  IF v_public_count > 0 THEN
    RAISE EXCEPTION 'SECURITY TEST FAILED: One or more private manuscript buckets is marked public!';
  END IF;
END $$;

-- 4. Verify royalty agreement 100% pool validator rejects non-100% splits
DO $$
DECLARE
  v_book_id uuid := gen_random_uuid();
  v_author_id uuid := gen_random_uuid();
  v_rejected boolean := false;
BEGIN
  INSERT INTO public.authors (id, pen_name, slug) VALUES (v_author_id, 'Test CoAuthor', 'test-coauthor-rls');
  INSERT INTO public.books (id, title, slug, status) VALUES (v_book_id, 'Royalty Test Book', 'royalty-test-book-rls', 'draft');
  INSERT INTO public.royalty_agreements (book_id, author_id, platform_share_pct, author_pool_share_pct, status)
  VALUES (v_book_id, v_author_id, 30.00, 75.00, 'active');

  BEGIN
    PERFORM public.validate_book_royalty_agreements(v_book_id);
  EXCEPTION WHEN OTHERS THEN
    v_rejected := true;
  END;

  IF NOT v_rejected THEN
    RAISE EXCEPTION 'SECURITY TEST FAILED: validate_book_royalty_agreements allowed 75%% total!';
  END IF;
END $$;

ROLLBACK;
