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
