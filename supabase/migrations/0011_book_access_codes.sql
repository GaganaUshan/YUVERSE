-- =============================================================================
-- 0011_book_access_codes.sql
-- Promo / Free Access Codes allowing readers to unlock a book in the Reading
-- Portal without paying (managed by Admins in /admin/books).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.book_access_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  code text NOT NULL,
  label text,
  max_uses integer CHECK (max_uses IS NULL OR max_uses > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_book_access_codes_code_upper
  ON public.book_access_codes (UPPER(code));

CREATE INDEX IF NOT EXISTS idx_book_access_codes_book
  ON public.book_access_codes (book_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_book_access_codes_updated_at ON public.book_access_codes;
CREATE TRIGGER trg_book_access_codes_updated_at
  BEFORE UPDATE ON public.book_access_codes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.book_access_code_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id uuid NOT NULL REFERENCES public.book_access_codes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (code_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_code_redemptions_user
  ON public.book_access_code_redemptions (user_id, redeemed_at DESC);

ALTER TABLE public.book_access_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_access_code_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins_manage_book_access_codes" ON public.book_access_codes;
CREATE POLICY "admins_manage_book_access_codes" ON public.book_access_codes
  FOR ALL USING (public.has_permission('books:write'));

DROP POLICY IF EXISTS "readers_view_own_code_redemptions" ON public.book_access_code_redemptions;
CREATE POLICY "readers_view_own_code_redemptions" ON public.book_access_code_redemptions
  FOR SELECT USING (user_id = auth.uid() OR public.has_permission('books:write'));

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.book_access_codes TO authenticated;
GRANT SELECT, INSERT ON TABLE public.book_access_code_redemptions TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.book_access_codes TO service_role;
GRANT ALL PRIVILEGES ON TABLE public.book_access_code_redemptions TO service_role;

NOTIFY pgrst, 'reload schema';
