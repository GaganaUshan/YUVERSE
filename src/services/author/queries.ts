import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type { CurrencyCode, PublicationStatus } from "@/types/domain";

export interface AuthorDashboardMetrics {
  totalPublications: number;
  publishedBooks: number;
  draftBooks: number;
  pendingApprovals: number;
  totalCopiesSold: number;
  grossSalesLkr: number;
  grossSalesUsd: number;
  netEarningsLkr: number;
  netEarningsUsd: number;
  pendingEarningsLkr: number;
  pendingEarningsUsd: number;
  paidEarningsLkr: number;
  paidEarningsUsd: number;
}

export interface AuthorBookItem {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  status: PublicationStatus;
  edition: string;
  short_description: string | null;
  full_synopsis: string | null;
  cover_image_url: string | null;
  language: string;
  isbn: string | null;
  page_count: number | null;
  review_notes: string | null;
  submitted_at: string | null;
  updated_at: string;
  role: string;
  priceLkr: number;
  priceUsd: number;
}

export async function getAuthorRecordForUser(userId: string) {
  if (!getSupabasePublicEnv().isConfigured) {
    return {
      id: "11111111-1111-4111-8111-111111111101",
      pen_name: "Gagana Yushan",
      slug: "gagana-yushan",
      short_bio: "Sri Lankan fantasy author and creator of The College of Zodiac universe.",
      full_bio:
        "Gagana Yushan is the founding author of Yuverse and the architect behind The College of Zodiac chronicles.",
      portrait_url: null as string | null,
      country: "Sri Lanka",
      website_url: null as string | null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("authors")
    .select("id, pen_name, slug, short_bio, full_bio, portrait_url, country, website_url")
    .eq("profile_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  return data;
}

export async function getAuthorWorkspaceData(userId: string): Promise<{
  author: Awaited<ReturnType<typeof getAuthorRecordForUser>>;
  books: AuthorBookItem[];
  metrics: AuthorDashboardMetrics;
  agreements: Array<{
    id: string;
    contract_reference: string | null;
    platform_share_pct: number;
    author_pool_share_pct: number;
    status: string;
    book_title: string;
  }>;
  ledger: Array<{
    id: string;
    entry_type: string;
    currency: CurrencyCode;
    gross_amount: number;
    net_distributable: number;
    author_amount: number;
    settlement_status: string;
    settlement_reference: string | null;
    created_at: string;
    book_title: string;
  }>;
  notifications: Array<{
    id: string;
    type: string;
    title: string;
    body: string | null;
    action_url: string | null;
    is_read: boolean;
    created_at: string;
  }>;
}> {
  const author = await getAuthorRecordForUser(userId);
  const emptyMetrics: AuthorDashboardMetrics = {
    totalPublications: 0,
    publishedBooks: 0,
    draftBooks: 0,
    pendingApprovals: 0,
    totalCopiesSold: 0,
    grossSalesLkr: 0,
    grossSalesUsd: 0,
    netEarningsLkr: 0,
    netEarningsUsd: 0,
    pendingEarningsLkr: 0,
    pendingEarningsUsd: 0,
    paidEarningsLkr: 0,
    paidEarningsUsd: 0,
  };

  if (!getSupabasePublicEnv().isConfigured) {
    const devBooks: AuthorBookItem[] = [
      {
        id: "44444444-4444-4444-8444-444444444401",
        title: "The College of Zodiac – Book I",
        subtitle: "Awakening of the Twelve Houses",
        slug: "the-college-of-zodiac-book-1",
        status: "published",
        edition: "First Digital Edition",
        short_description:
          "When the thirteenth eclipse fractures the celestial seal, an unlikely initiate is summoned to the College of Zodiac.",
        full_synopsis:
          "Every century, twelve constellations align above the Astral Citadel to choose a new class of initiates.",
        cover_image_url: null,
        language: "English",
        isbn: "978-624-000001-1",
        page_count: 384,
        review_notes: null,
        submitted_at: "2026-11-28T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
        role: "primary_author",
        priceLkr: 2450,
        priceUsd: 8.99,
      },
    ];
    return {
      author,
      books: devBooks,
      metrics: { ...emptyMetrics, totalPublications: 1, publishedBooks: 1 },
      agreements: [
        {
          id: "dev-roy-1",
          contract_reference: "YUV-2026-COZ-001",
          platform_share_pct: 30,
          author_pool_share_pct: 100,
          status: "active",
          book_title: "The College of Zodiac – Book I",
        },
      ],
      ledger: [],
      notifications: [],
    };
  }

  if (!author) {
    return {
      author: null,
      books: [],
      metrics: emptyMetrics,
      agreements: [],
      ledger: [],
      notifications: [],
    };
  }

  const supabase = await createSupabaseServerClient();
  const [booksRes, agreementsRes, ledgerRes, notifRes] = await Promise.all([
    supabase
      .from("book_authors")
      .select(
        `
        role,
        books(
          id, title, subtitle, slug, status, edition, short_description, full_synopsis,
          cover_image_url, language, isbn, page_count, review_notes, submitted_at, updated_at,
          book_prices(currency, amount, is_active)
        )
      `,
      )
      .eq("author_id", author.id),
    supabase
      .from("royalty_agreements")
      .select("id, contract_reference, platform_share_pct, author_pool_share_pct, status, books(title)")
      .eq("author_id", author.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("royalty_ledger")
      .select(
        "id, entry_type, currency, gross_amount, net_distributable, author_amount, settlement_status, settlement_reference, created_at, books(title)",
      )
      .eq("author_id", author.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("notifications")
      .select("id, type, title, body, action_url, is_read, created_at")
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  type RawBookJoin = {
    role: string;
    books: {
      id: string;
      title: string;
      subtitle: string | null;
      slug: string;
      status: PublicationStatus;
      edition: string;
      short_description: string | null;
      full_synopsis: string | null;
      cover_image_url: string | null;
      language: string;
      isbn: string | null;
      page_count: number | null;
      review_notes: string | null;
      submitted_at: string | null;
      updated_at: string;
      book_prices: Array<{ currency: CurrencyCode; amount: number; is_active: boolean }> | null;
    } | null;
  };

  const books: AuthorBookItem[] = ((booksRes.data ?? []) as unknown as RawBookJoin[])
    .filter((row): row is RawBookJoin & { books: NonNullable<RawBookJoin["books"]> } => Boolean(row.books))
    .map((row) => {
      const activePrices = (row.books.book_prices ?? []).filter((p) => p.is_active);
      return {
        ...row.books,
        role: row.role,
        priceLkr: Number(activePrices.find((p) => p.currency === "LKR")?.amount ?? 0),
        priceUsd: Number(activePrices.find((p) => p.currency === "USD")?.amount ?? 0),
      };
    });

  type RawAgreement = {
    id: string;
    contract_reference: string | null;
    platform_share_pct: number;
    author_pool_share_pct: number;
    status: string;
    books: { title: string } | null;
  };
  const agreements = ((agreementsRes.data ?? []) as unknown as RawAgreement[]).map((a) => ({
    id: a.id,
    contract_reference: a.contract_reference,
    platform_share_pct: Number(a.platform_share_pct),
    author_pool_share_pct: Number(a.author_pool_share_pct),
    status: a.status,
    book_title: a.books?.title ?? "Book",
  }));

  type RawLedger = {
    id: string;
    entry_type: string;
    currency: CurrencyCode;
    gross_amount: number;
    net_distributable: number;
    author_amount: number;
    settlement_status: string;
    settlement_reference: string | null;
    created_at: string;
    books: { title: string } | null;
  };
  const ledger = ((ledgerRes.data ?? []) as unknown as RawLedger[]).map((l) => ({
    id: l.id,
    entry_type: l.entry_type,
    currency: l.currency,
    gross_amount: Number(l.gross_amount),
    net_distributable: Number(l.net_distributable),
    author_amount: Number(l.author_amount),
    settlement_status: l.settlement_status,
    settlement_reference: l.settlement_reference,
    created_at: l.created_at,
    book_title: l.books?.title ?? "Book",
  }));

  const metrics: AuthorDashboardMetrics = {
    ...emptyMetrics,
    totalPublications: books.length,
    publishedBooks: books.filter((b) => b.status === "published").length,
    draftBooks: books.filter((b) => b.status === "draft").length,
    pendingApprovals: books.filter((b) => b.status === "under_review").length,
  };

  for (const entry of ledger) {
    if (entry.entry_type === "sale") {
      metrics.totalCopiesSold += 1;
      if (entry.currency === "LKR") metrics.grossSalesLkr += entry.gross_amount;
      else metrics.grossSalesUsd += entry.gross_amount;
    }
    if (entry.currency === "LKR") {
      metrics.netEarningsLkr += entry.author_amount;
      if (entry.settlement_status === "paid") metrics.paidEarningsLkr += entry.author_amount;
      else metrics.pendingEarningsLkr += entry.author_amount;
    } else {
      metrics.netEarningsUsd += entry.author_amount;
      if (entry.settlement_status === "paid") metrics.paidEarningsUsd += entry.author_amount;
      else metrics.pendingEarningsUsd += entry.author_amount;
    }
  }

  return {
    author,
    books,
    metrics,
    agreements,
    ledger,
    notifications: (notifRes.data ?? []) as Array<{
      id: string;
      type: string;
      title: string;
      body: string | null;
      action_url: string | null;
      is_read: boolean;
      created_at: string;
    }>,
  };
}
