import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type { CurrencyCode, PublicationStatus } from "@/types/domain";
import {
  DEV_AUTHORS,
  DEV_BOOKS,
  DEV_CHARACTERS,
  DEV_HOMEPAGE_SECTIONS,
  DEV_SERIES,
  DEV_SITE_SETTINGS,
  DEV_UNIVERSES,
} from "./dev-data";

export interface AdminDashboardStats {
  isDevFallback: boolean;
  totalBooks: number;
  publishedBooks: number;
  draftBooks: number;
  pendingApprovals: number;
  totalAuthors: number;
  registeredReaders: number;
  totalOrders: number;
  grossRevenueLkr: number;
  grossRevenueUsd: number;
  totalRefunds: number;
  outstandingEarningsLkr: number;
  outstandingEarningsUsd: number;
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return {
      isDevFallback: true,
      totalBooks: DEV_BOOKS.length,
      publishedBooks: 1,
      draftBooks: 0,
      pendingApprovals: 0,
      totalAuthors: DEV_AUTHORS.length,
      registeredReaders: 0,
      totalOrders: 0,
      grossRevenueLkr: 0,
      grossRevenueUsd: 0,
      totalRefunds: 0,
      outstandingEarningsLkr: 0,
      outstandingEarningsUsd: 0,
    };
  }

  const supabase = await createSupabaseServerClient();

  const [booksRes, authorsRes, readersRes, ordersRes, ledgerRes] = await Promise.all([
    supabase.from("books").select("status").is("deleted_at", null),
    supabase.from("authors").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("profiles").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("orders").select("status, currency, total_amount"),
    supabase
      .from("royalty_ledger")
      .select("currency, author_amount, settlement_status")
      .in("settlement_status", ["pending", "approved"]),
  ]);

  const books = booksRes.data ?? [];
  const orders = ordersRes.data ?? [];
  const ledger = ledgerRes.data ?? [];

  let grossRevenueLkr = 0;
  let grossRevenueUsd = 0;
  let totalRefunds = 0;

  for (const o of orders) {
    const amt = Number(o.total_amount ?? 0);
    if (o.status === "paid") {
      if (o.currency === "LKR") grossRevenueLkr += amt;
      if (o.currency === "USD") grossRevenueUsd += amt;
    } else if (o.status === "refunded") {
      totalRefunds += 1;
    }
  }

  let outstandingEarningsLkr = 0;
  let outstandingEarningsUsd = 0;
  for (const row of ledger) {
    const amt = Number(row.author_amount ?? 0);
    if (row.currency === "LKR") outstandingEarningsLkr += amt;
    if (row.currency === "USD") outstandingEarningsUsd += amt;
  }

  return {
    isDevFallback: false,
    totalBooks: books.length,
    publishedBooks: books.filter((b) => b.status === "published").length,
    draftBooks: books.filter((b) => b.status === "draft").length,
    pendingApprovals: books.filter((b) => b.status === "under_review").length,
    totalAuthors: authorsRes.count ?? 0,
    registeredReaders: readersRes.count ?? 0,
    totalOrders: orders.length,
    grossRevenueLkr,
    grossRevenueUsd,
    totalRefunds,
    outstandingEarningsLkr,
    outstandingEarningsUsd,
  };
}

export interface AdminBookRow {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  short_description: string;
  full_synopsis: string | null;
  cover_image_url: string | null;
  isbn: string | null;
  publication_date: string | null;
  universe_id: string | null;
  series_id: string | null;
  series_sequence: number | null;
  genreIds: string[];
  primaryAuthorId: string | null;
  seo_title: string | null;
  seo_description: string | null;
  status: PublicationStatus;
  edition: string;
  language: string;
  page_count: number | null;
  is_featured: boolean;
  published_at: string | null;
  authors: string[];
  priceLkr: number | null;
  priceUsd: number | null;
}

export interface AdminUniverseRow {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  banner_url: string | null;
  is_featured: boolean;
}

export interface AdminSeriesRow {
  id: string;
  name: string;
  slug: string;
  universe_id: string | null;
  universe_name: string;
  description: string | null;
  is_featured: boolean;
}

export async function listAdminBooks(statusFilter?: string, search?: string): Promise<AdminBookRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return DEV_BOOKS.filter((b) => {
      if (statusFilter && statusFilter !== "all" && b.status !== statusFilter) return false;
      if (search && !b.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("books")
    .select(
      `
      id, title, subtitle, slug, short_description, full_synopsis, cover_image_url, isbn,
      publication_date, universe_id, seo_title, seo_description, status, edition, language,
      page_count, is_featured, published_at,
      book_authors(author_id, role, authors(pen_name)),
      series_books(series_id, sequence_number),
      book_genres(genre_id),
      book_prices(currency, amount, is_active)
    `,
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }
  if (search && search.trim().length > 0) {
    query = query.ilike("title", `%${search.trim()}%`);
  }

  const { data } = await query;
  type RawBook = {
    id: string;
    title: string;
    subtitle: string | null;
    slug: string;
    short_description: string;
    full_synopsis: string | null;
    cover_image_url: string | null;
    isbn: string | null;
    publication_date: string | null;
    universe_id: string | null;
    seo_title: string | null;
    seo_description: string | null;
    status: PublicationStatus;
    edition: string;
    language: string;
    page_count: number | null;
    is_featured: boolean;
    published_at: string | null;
    book_authors: Array<{
      author_id: string;
      role: string;
      authors: { pen_name: string } | null;
    }> | null;
    series_books: Array<{ series_id: string; sequence_number: number }> | null;
    book_genres: Array<{ genre_id: string }> | null;
    book_prices: Array<{ currency: CurrencyCode; amount: number; is_active: boolean }> | null;
  };

  return ((data ?? []) as unknown as RawBook[]).map((row) => {
    const activePrices = (row.book_prices ?? []).filter((p) => p.is_active);
    const lkr = activePrices.find((p) => p.currency === "LKR");
    const usd = activePrices.find((p) => p.currency === "USD");
    const primaryAuthor =
      (row.book_authors ?? []).find((ba) => ba.role === "primary_author") ??
      (row.book_authors ?? [])[0];
    const firstSeries = (row.series_books ?? [])[0];
    return {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      slug: row.slug,
      short_description: row.short_description,
      full_synopsis: row.full_synopsis,
      cover_image_url: row.cover_image_url,
      isbn: row.isbn,
      publication_date: row.publication_date,
      universe_id: row.universe_id,
      series_id: firstSeries?.series_id ?? null,
      series_sequence: firstSeries ? Number(firstSeries.sequence_number) : null,
      genreIds: (row.book_genres ?? []).map((bg) => bg.genre_id).filter(Boolean),
      primaryAuthorId: primaryAuthor?.author_id ?? null,
      seo_title: row.seo_title,
      seo_description: row.seo_description,
      status: row.status,
      edition: row.edition,
      language: row.language,
      page_count: row.page_count,
      is_featured: row.is_featured,
      published_at: row.published_at,
      authors: (row.book_authors ?? [])
        .map((ba) => ba.authors?.pen_name)
        .filter((name): name is string => Boolean(name)),
      priceLkr: lkr ? Number(lkr.amount) : null,
      priceUsd: usd ? Number(usd.amount) : null,
    };
  });
}

export interface AdminBookFileRow {
  id: string;
  book_id: string;
  file_type: "preview_pdf" | "preview_epub" | "full_pdf" | "full_epub" | "manuscript_draft";
  original_filename: string;
  file_size_bytes: number;
  approval_status: string;
  created_at: string;
}

export interface AdminAccessCodeRow {
  id: string;
  book_id: string;
  book_title: string;
  code: string;
  label: string | null;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export async function listAdminBookFiles(): Promise<AdminBookFileRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("book_files")
    .select("id, book_id, file_type, original_filename, file_size_bytes, approval_status, created_at")
    .eq("is_current", true)
    .order("created_at", { ascending: false });

  return (data ?? []) as AdminBookFileRow[];
}

export async function listAdminAccessCodes(): Promise<AdminAccessCodeRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("book_access_codes")
    .select("id, book_id, code, label, max_uses, used_count, expires_at, is_active, created_at, books(title)")
    .order("created_at", { ascending: false });

  if (error) return [];

  type RawCode = {
    id: string;
    book_id: string;
    code: string;
    label: string | null;
    max_uses: number | null;
    used_count: number;
    expires_at: string | null;
    is_active: boolean;
    created_at: string;
    books: { title: string } | null;
  };

  return ((data ?? []) as unknown as RawCode[]).map((row) => ({
    id: row.id,
    book_id: row.book_id,
    book_title: row.books?.title ?? "Unknown Book",
    code: row.code,
    label: row.label,
    max_uses: row.max_uses,
    used_count: row.used_count,
    expires_at: row.expires_at,
    is_active: row.is_active,
    created_at: row.created_at,
  }));
}

export interface PendingAuthorRequestRow {
  id: string;
  pen_name: string;
  country: string | null;
  short_bio: string | null;
  pitch: string;
  applicant_email: string;
  requested_at: string;
}

export async function listPendingAuthorRequests(): Promise<PendingAuthorRequestRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("authors")
    .select("id, pen_name, country, short_bio, social_links, created_at, profiles(email)")
    .eq("status", "inactive")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  type RawPending = {
    id: string;
    pen_name: string;
    country: string | null;
    short_bio: string | null;
    social_links: Record<string, unknown> | null;
    created_at: string;
    profiles: { email: string } | null;
  };

  return ((data ?? []) as unknown as RawPending[])
    .filter((row) => row.social_links?.author_request_status === "pending")
    .map((row) => ({
      id: row.id,
      pen_name: row.pen_name,
      country: row.country,
      short_bio: row.short_bio,
      pitch: String(row.social_links?.author_request_pitch ?? ""),
      applicant_email: row.profiles?.email ?? "—",
      requested_at: String(row.social_links?.requested_at ?? row.created_at),
    }));
}

export async function listAdminGenres(): Promise<Array<{ id: string; name: string; slug: string }>> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return [
      { id: "g1", name: "Fantasy", slug: "fantasy" },
      { id: "g2", name: "Zodiac Fiction", slug: "zodiac-fiction" },
      { id: "g3", name: "Science-Fiction", slug: "science-fiction" },
    ];
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("genres")
    .select("id, name, slug")
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  return (data ?? []) as Array<{ id: string; name: string; slug: string }>;
}

export async function listAdminAuthors() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return DEV_AUTHORS;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("authors")
    .select("id, pen_name, slug, country, short_bio, is_featured, is_verified, status")
    .is("deleted_at", null)
    .order("pen_name", { ascending: true });

  return data ?? [];
}

export async function listAdminUniverses(): Promise<AdminUniverseRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return DEV_UNIVERSES;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("universes")
    .select("id, name, slug, tagline, description, banner_url, is_featured")
    .is("deleted_at", null)
    .order("name", { ascending: true });

  return (data ?? []) as AdminUniverseRow[];
}

export async function listAdminSeries(): Promise<AdminSeriesRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return DEV_SERIES;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("series")
    .select("id, name, slug, universe_id, description, is_featured, universes(name)")
    .is("deleted_at", null)
    .order("name", { ascending: true });

  type RawSeries = {
    id: string;
    name: string;
    slug: string;
    universe_id: string | null;
    description: string | null;
    is_featured: boolean;
    universes: { name: string } | null;
  };

  return ((data ?? []) as unknown as RawSeries[]).map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    universe_id: s.universe_id,
    description: s.description,
    is_featured: s.is_featured,
    universe_name: s.universes?.name ?? "Standalone",
  }));
}

export async function listAdminCharacters() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return DEV_CHARACTERS;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("characters")
    .select("id, name, slug, role, zodiac_sign, element, is_spoiler, display_order")
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  return data ?? [];
}

export async function listAdminReaders() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, preferred_currency, is_active, created_at")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  return data ?? [];
}

export async function listAdminOrders() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, billing_name, billing_email, currency, total_amount, status, paid_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return data ?? [];
}

export async function listAdminPayments() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("payments")
    .select("id, gateway, gateway_payment_id, status, amount, currency, gateway_fee, md5sig_verified, processed_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return data ?? [];
}

export async function listAdminRoyalties() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return { agreements: [], ledger: [] };
  }

  const supabase = await createSupabaseServerClient();
  const [agreementsRes, ledgerRes] = await Promise.all([
    supabase
      .from("royalty_agreements")
      .select("id, contract_reference, platform_share_pct, author_pool_share_pct, status, books(title), authors(pen_name)")
      .order("created_at", { ascending: false }),
    supabase
      .from("royalty_ledger")
      .select("id, entry_type, currency, gross_amount, net_distributable, author_amount, settlement_status, created_at, authors(pen_name), books(title)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return {
    agreements: agreementsRes.data ?? [],
    ledger: ledgerRes.data ?? [],
  };
}

export async function listAdminReviews() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, rating, title, body, is_verified_purchase, status, created_at, books(title), profiles(display_name, email)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  return data ?? [];
}

export async function getAdminSettingsAndHomepage() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return {
      settings: DEV_SITE_SETTINGS,
      sections: DEV_HOMEPAGE_SECTIONS,
    };
  }

  const supabase = await createSupabaseServerClient();
  const [settingsRes, sectionsRes] = await Promise.all([
    supabase.from("site_settings").select("key, value, category, description, is_public").order("category"),
    supabase
      .from("homepage_sections")
      .select("id, section_key, title, subtitle, display_order, is_enabled")
      .order("display_order", { ascending: true }),
  ]);

  return {
    settings: settingsRes.data ?? [],
    sections: sectionsRes.data ?? [],
  };
}

export async function listAdminUsersWithRoles() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, is_active, user_roles(roles(slug))")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  type RawUser = {
    id: string;
    email: string;
    full_name: string | null;
    is_active: boolean;
    user_roles: Array<{ roles: { slug: string } | null }> | null;
  };

  return ((data ?? []) as unknown as RawUser[]).map((u) => ({
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    is_active: u.is_active,
    roles: (u.user_roles ?? []).map((ur) => ur.roles?.slug).filter((s): s is string => Boolean(s)),
  }));
}

export interface AdminContactMessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  category: "general" | "submission" | "support" | "rights";
  message: string;
  status: "new" | "read" | "replied" | "archived";
  created_at: string;
}

export async function listAdminContactMessages(): Promise<AdminContactMessageRow[]> {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("contact_messages")
    .select("id, name, email, subject, category, message, status, created_at")
    .order("created_at", { ascending: false })
    .limit(150);

  return (data ?? []) as AdminContactMessageRow[];
}

export async function listAdminAuditLogs(entityType?: string) {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) return [];

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("audit_logs")
    .select("id, actor_role, action, entity_type, entity_id, created_at, profiles(email)")
    .order("created_at", { ascending: false })
    .limit(120);

  if (entityType && entityType !== "all") {
    query = query.eq("entity_type", entityType);
  }

  const { data } = await query;
  return data ?? [];
}
