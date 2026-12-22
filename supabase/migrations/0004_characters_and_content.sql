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
