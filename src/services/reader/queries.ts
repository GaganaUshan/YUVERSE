import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import type { CurrencyCode, ReaderTheme } from "@/types/domain";

export interface ReaderChapter {
  id: string;
  chapter_number: number;
  title: string;
  content: string;
  is_preview: boolean;
}

export interface ReaderBookSession {
  bookId: string;
  title: string;
  slug: string;
  authorLine: string;
  priceLkr: number | null;
  priceUsd: number | null;
  hasEntitlement: boolean;
  isAuthenticated: boolean;
  chapters: ReaderChapter[];
  totalChaptersInBook: number;
  initialChapterNumber: number;
  readerTheme: ReaderTheme;
  readerFontSize: number;
  bookmarks: Array<{
    id: string;
    chapter_number: number;
    note: string | null;
    created_at: string;
  }>;
  downloadFiles: Array<{
    id: string;
    file_type: "full_pdf" | "full_epub";
    original_filename: string;
  }>;
  pdfUrl: string | null;
  pdfKind: "full" | "preview" | null;
}

// Development-only preview chapters (strictly capped at 5) for The College of Zodiac – Book I
const DEV_PREVIEW_CHAPTERS: ReaderChapter[] = [
  {
    id: "dev-ch-1",
    chapter_number: 1,
    title: "Chapter I — The Thirteenth Eclipse",
    content:
      "The lanterns along the observatory ridge went out one by one, not from wind, but from the sudden weight of a shadow that had no place in the almanac. Above the sea, twelve constellations burned sharp as cut brass—and between them opened a rift of violet stillness.\n\nAuren pressed a palm against the cold stone parapet. Beneath his skin, a faint geometric warmth pulsed in rhythm with the sky. For nineteen winters he had believed himself unmarked, a scribe's apprentice destined to catalogue other people's stars. Tonight, the sky had written its answer directly into his bones.",
    is_preview: true,
  },
  {
    id: "dev-ch-2",
    chapter_number: 2,
    title: "Chapter II — Summons of the Astral Seal",
    content:
      "By dawn, a courier bearing wax stamped with the twelve-spoked wheel stood at the gate. The letter contained only three lines: a date, a bearing above the cloudline, and a warning that refusing the summons was equivalent to forfeiting one's name.\n\nNo ship sailed to the Astral Citadel. Those chosen ascended by starlight skiff from the cliffside mirrors of Serendib, where glassmakers polished silvered lenses to catch the last rays of dusk.",
    is_preview: true,
  },
  {
    id: "dev-ch-3",
    chapter_number: 3,
    title: "Chapter III — Crossing the Starlight Bridge",
    content:
      "The College of Zodiac did not rise from the mountain; it hung suspended between four obsidian spires, its marble walkways reflecting a sky that shifted with the mood of the houses.\n\nBelow the bridge, clouds rolled like silent tides. Beside Auren walked initiates clad in house silks—crimson for Fire, slate-blue for Water, pale silver for Air, and deep bronze for Earth. His own coat bore no crest at all.",
    is_preview: true,
  },
  {
    id: "dev-ch-4",
    chapter_number: 4,
    title: "Chapter IV — Hall of the Four Elements",
    content:
      "Inside the grand rotunda, initiates gathered beneath banners of gold, crimson, silver, and deep indigo. Lyra Vesper watched from the upper gallery, already noting the quiet anomaly standing beside the Fire brazier.\n\nThe flames leaned toward Auren without scorching his sleeve, yet frost traced the edge of his breath. In the Lunar Archive, Lyra knew of only one chronicle describing dual resonance—and its final pages had been torn out three centuries ago.",
    is_preview: true,
  },
  {
    id: "dev-ch-5",
    chapter_number: 5,
    title: "Chapter V — The First Trial of Resonance",
    content:
      "When Archon Malakor struck the brass astrolabe, every initiate's mark flared to life—except one. For three breathless heartbeats the hall fell silent, until the glass dome overhead cracked with a sound like distant thunder.\n\nA beam of antique gold pierced the rotunda floor, illuminating not one zodiac sign, but the forgotten thirteenth ring etched beneath the marble.",
    is_preview: true,
  },
];

/**
 * Loads a book reading session.
 * SECURITY GUARANTEE:
 * - Guests and unentitled readers ONLY receive independently marked preview chapters
 *   where is_preview = true AND chapter_number <= 5.
 * - Full chapters and book-full download files are ONLY returned when hasEntitlement === true.
 */
export async function getReaderBookSession(slug: string): Promise<ReaderBookSession | null> {
  const { isConfigured } = getSupabasePublicEnv();
  const user = await getCurrentUserContext();

  if (!isConfigured) {
    if (slug !== "the-college-of-zodiac-book-1") return null;
    return {
      bookId: "44444444-4444-4444-8444-444444444401",
      title: "The College of Zodiac – Book I",
      slug: "the-college-of-zodiac-book-1",
      authorLine: "Gagana Yushan",
      priceLkr: 2450,
      priceUsd: 8.99,
      hasEntitlement: false,
      isAuthenticated: false,
      chapters: DEV_PREVIEW_CHAPTERS,
      totalChaptersInBook: 24,
      initialChapterNumber: 1,
      readerTheme: "midnight",
      readerFontSize: 18,
      bookmarks: [],
      downloadFiles: [],
      pdfUrl: null,
      pdfKind: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: book } = await supabase
    .from("books")
    .select(
      `
      id, title, slug,
      book_authors(authors(pen_name)),
      book_prices(currency, amount, is_active)
    `,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!book) return null;

  let hasEntitlement = false;
  let initialChapterNumber = 1;
  let bookmarks: ReaderBookSession["bookmarks"] = [];
  let downloadFiles: ReaderBookSession["downloadFiles"] = [];

  if (user) {
    const [entRes, progRes, bmRes] = await Promise.all([
      supabase
        .from("entitlements")
        .select("id")
        .eq("reader_id", user.id)
        .eq("book_id", book.id)
        .eq("status", "active")
        .maybeSingle(),
      supabase
        .from("reading_progress")
        .select("current_chapter_number")
        .eq("reader_id", user.id)
        .eq("book_id", book.id)
        .maybeSingle(),
      supabase
        .from("bookmarks")
        .select("id, chapter_number, note, created_at")
        .eq("reader_id", user.id)
        .eq("book_id", book.id)
        .or("position_marker.is.null,position_marker.neq.wishlist")
        .order("chapter_number", { ascending: true }),
    ]);

    hasEntitlement = Boolean(entRes.data);
    if (progRes.data?.current_chapter_number) {
      initialChapterNumber = progRes.data.current_chapter_number;
    }
    bookmarks = (bmRes.data ?? []) as ReaderBookSession["bookmarks"];
  }

  // Strictly enforce max-5 preview chapter isolation for unentitled users
  let chapterQuery = supabase
    .from("book_chapters")
    .select("id, chapter_number, title, content, is_preview")
    .eq("book_id", book.id)
    .eq("is_published", true)
    .order("chapter_number", { ascending: true });

  if (!hasEntitlement) {
    chapterQuery = chapterQuery.eq("is_preview", true).lte("chapter_number", 5);
  }

  const { data: chapterRows } = await chapterQuery;
  const chapters = (chapterRows ?? []) as ReaderChapter[];

  let pdfUrl: string | null = null;
  let pdfKind: "full" | "preview" | null = null;

  if (hasEntitlement) {
    const { data: files } = await supabase
      .from("book_files")
      .select("id, file_type, original_filename, storage_bucket, storage_path")
      .eq("book_id", book.id)
      .in("file_type", ["full_pdf", "full_epub"])
      .eq("approval_status", "approved")
      .eq("is_current", true);

    type FileWithStorage = {
      id: string;
      file_type: "full_pdf" | "full_epub";
      original_filename: string;
      storage_bucket: string;
      storage_path: string;
    };

    const fullFiles = (files ?? []) as FileWithStorage[];
    downloadFiles = fullFiles.map((f) => ({
      id: f.id,
      file_type: f.file_type,
      original_filename: f.original_filename,
    }));

    const fullPdf = fullFiles.find((f) => f.file_type === "full_pdf");
    if (fullPdf) {
      try {
        const admin = createSupabaseAdminClient();
        const { data: signed } = await admin.storage
          .from(fullPdf.storage_bucket)
          .createSignedUrl(fullPdf.storage_path, 900);
        if (signed?.signedUrl) {
          pdfUrl = signed.signedUrl;
          pdfKind = "full";
        }
      } catch {
        // Fallback if service role unavailable
      }
    }
  } else {
    // Guests & non-entitled readers ONLY ever receive independently prepared preview_pdf
    try {
      const admin = createSupabaseAdminClient();
      const { data: previewPdf } = await admin
        .from("book_files")
        .select("storage_bucket, storage_path")
        .eq("book_id", book.id)
        .eq("file_type", "preview_pdf")
        .eq("approval_status", "approved")
        .eq("is_current", true)
        .maybeSingle();

      if (previewPdf?.storage_bucket && previewPdf.storage_path) {
        const { data: signed } = await admin.storage
          .from(previewPdf.storage_bucket)
          .createSignedUrl(previewPdf.storage_path, 900);
        if (signed?.signedUrl) {
          pdfUrl = signed.signedUrl;
          pdfKind = "preview";
        }
      }
    } catch {
      // Preview PDF optional
    }
  }

  // Clamp resume chapter to available chapters (only when text chapters exist; PDF mode uses page number)
  if (chapters.length > 0) {
    const maxAvailable = chapters[chapters.length - 1]?.chapter_number ?? 1;
    if (initialChapterNumber > maxAvailable) {
      initialChapterNumber = chapters[0]?.chapter_number ?? 1;
    }
  }

  type RawAuthorJoin = { authors: { pen_name: string } | null };
  type RawPrice = { currency: CurrencyCode; amount: number; is_active: boolean };
  const authors = ((book.book_authors ?? []) as unknown as RawAuthorJoin[])
    .map((a) => a.authors?.pen_name)
    .filter((n): n is string => Boolean(n));
  const prices = ((book.book_prices ?? []) as unknown as RawPrice[]).filter((p) => p.is_active);

  return {
    bookId: book.id,
    title: book.title,
    slug: book.slug,
    authorLine: authors.join(", ") || "Yuverse Author",
    priceLkr: prices.find((p) => p.currency === "LKR")?.amount ?? null,
    priceUsd: prices.find((p) => p.currency === "USD")?.amount ?? null,
    hasEntitlement,
    isAuthenticated: Boolean(user),
    chapters,
    totalChaptersInBook: hasEntitlement ? chapters.length : Math.max(chapters.length + 1, 6),
    initialChapterNumber,
    readerTheme: user?.profile?.reader_theme ?? "midnight",
    readerFontSize: user?.profile?.reader_font_size ?? 18,
    bookmarks,
    downloadFiles,
    pdfUrl,
    pdfKind,
  };
}

export async function getReaderPortalOverview(userId: string) {
  if (!getSupabasePublicEnv().isConfigured) {
    return {
      entitlements: [],
      progressList: [],
      bookmarks: [],
      orders: [],
    };
  }

  const supabase = await createSupabaseServerClient();
  const [entRes, progRes, bmRes, ordRes] = await Promise.all([
    supabase
      .from("entitlements")
      .select(
        "id, granted_at, books(id, title, slug, cover_image_url, edition, book_files(id, file_type, original_filename, approval_status, is_current))",
      )
      .eq("reader_id", userId)
      .eq("status", "active")
      .order("granted_at", { ascending: false }),
    supabase
      .from("reading_progress")
      .select("id, current_chapter_number, percent_complete, last_read_at, books(id, title, slug)")
      .eq("reader_id", userId)
      .order("last_read_at", { ascending: false }),
    supabase
      .from("bookmarks")
      .select("id, chapter_number, note, created_at, books(id, title, slug)")
      .eq("reader_id", userId)
      .or("position_marker.is.null,position_marker.neq.wishlist")
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, order_number, currency, total_amount, status, paid_at, created_at")
      .eq("reader_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    entitlements: entRes.data ?? [],
    progressList: progRes.data ?? [],
    bookmarks: bmRes.data ?? [],
    orders: ordRes.data ?? [],
  };
}

export async function isBookInWishlist(userId: string | null | undefined, bookId: string): Promise<boolean> {
  if (!userId || !getSupabasePublicEnv().isConfigured) return false;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("reader_id", userId)
    .eq("book_id", bookId)
    .eq("position_marker", "wishlist")
    .maybeSingle();
  return Boolean(data);
}

export interface WishlistBookItem {
  id: string;
  bookId: string;
  title: string;
  subtitle: string | null;
  slug: string;
  cover_image_url: string | null;
  edition: string;
  savedAt: string;
}

export async function getReaderWishlist(userId: string): Promise<WishlistBookItem[]> {
  if (!userId || !getSupabasePublicEnv().isConfigured) return [];
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("bookmarks")
    .select("id, created_at, books(id, title, subtitle, slug, cover_image_url, edition)")
    .eq("reader_id", userId)
    .eq("position_marker", "wishlist")
    .order("created_at", { ascending: false });

  type RawWishlist = {
    id: string;
    created_at: string;
    books: {
      id: string;
      title: string;
      subtitle: string | null;
      slug: string;
      cover_image_url: string | null;
      edition: string;
    } | null;
  };

  return ((data ?? []) as unknown as RawWishlist[])
    .filter((row): row is RawWishlist & { books: NonNullable<RawWishlist["books"]> } => Boolean(row.books))
    .map((row) => ({
      id: row.id,
      bookId: row.books.id,
      title: row.books.title,
      subtitle: row.books.subtitle,
      slug: row.books.slug,
      cover_image_url: row.books.cover_image_url,
      edition: row.books.edition,
      savedAt: row.created_at,
    }));
}
