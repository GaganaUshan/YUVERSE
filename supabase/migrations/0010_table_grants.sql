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

-- Authenticated users (Readers, Authors, Admins) — strictly gated by RLS policies
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Protect immutable audit_logs: revoke UPDATE and DELETE from authenticated users
REVOKE UPDATE, DELETE ON public.audit_logs FROM authenticated;
