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
