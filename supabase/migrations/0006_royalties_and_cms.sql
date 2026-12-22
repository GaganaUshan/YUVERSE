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
