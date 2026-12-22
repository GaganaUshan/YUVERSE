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
