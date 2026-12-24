import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type { CharacterRole, CurrencyCode } from "@/types/domain";

export interface PublicBook {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  short_description: string | null;
  full_synopsis: string | null;
  cover_image_url: string | null;
  language: string;
  isbn: string | null;
  edition: string;
  publication_date: string | null;
  page_count: number | null;
  is_featured: boolean;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  authors: Array<{ id: string; pen_name: string; slug: string; short_bio: string | null; portrait_url: string | null }>;
  genres: Array<{ id: string; name: string; slug: string }>;
  universe: { id: string; name: string; slug: string; tagline: string | null } | null;
  series: { id: string; name: string; slug: string; sequence_number: number } | null;
  priceLkr: number | null;
  priceUsd: number | null;
}

export interface PublicAuthor {
  id: string;
  pen_name: string;
  slug: string;
  short_bio: string | null;
  full_bio: string | null;
  portrait_url: string | null;
  country: string | null;
  website_url: string | null;
  is_featured: boolean;
  is_verified: boolean;
}

export interface PublicCharacter {
  id: string;
  name: string;
  slug: string;
  portrait_url: string | null;
  short_description: string | null;
  biography: string | null;
  role: CharacterRole;
  zodiac_sign: string | null;
  element: string | null;
  powers: string | null;
  personality: string | null;
  is_spoiler: boolean;
  spoiler_warning: string | null;
  display_order: number;
  universe_slug?: string | null;
  universe_name?: string | null;
}

export interface PublicUniverse {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  banner_url: string | null;
  cover_url: string | null;
  is_featured: boolean;
}

export interface PublicSeries {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_url: string | null;
  is_featured: boolean;
  universe: { id: string; name: string; slug: string } | null;
  bookCount?: number;
  previewCoverUrl?: string | null;
}

export interface PublicGenre {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export interface PublicReview {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  is_verified_purchase: boolean;
  created_at: string;
  reviewer_name: string;
}

export interface PublicHomepageSection {
  section_key: string;
  title: string | null;
  subtitle: string | null;
  display_order: number;
  is_enabled: boolean;
}

// =============================================================================
// DEVELOPMENT-ONLY FALLBACK DATA (used ONLY when Supabase is not configured)
// =============================================================================
const DEV_PUBLIC_AUTHOR: PublicAuthor = {
  id: "11111111-1111-4111-8111-111111111101",
  pen_name: "Gagana Yushan",
  slug: "gagana-yushan",
  short_bio: "Sri Lankan fantasy author and creator of The College of Zodiac universe.",
  full_bio:
    "Gagana Yushan is the founding author of Yuverse and the architect behind The College of Zodiac chronicles. Blending celestial lore, elemental alchemy, and character-driven intrigue, his work brings Sri Lankan imaginative storytelling to a global readership.",
  portrait_url: null,
  country: "Sri Lanka",
  website_url: null,
  is_featured: true,
  is_verified: true,
};

const DEV_PUBLIC_UNIVERSE: PublicUniverse = {
  id: "22222222-2222-4222-8222-222222222201",
  name: "The College of Zodiac",
  slug: "the-college-of-zodiac",
  tagline: "Twelve Houses. Four Elements. One Celestial Trial.",
  description:
    "Hidden beyond mortal constellations stands the Astral Citadel, where youths marked by the twelve zodiac signs awaken elemental powers and uncover an ancient schism threatening the balance of the skies.",
  banner_url: null,
  cover_url: null,
  is_featured: true,
};

const DEV_PUBLIC_SERIES: PublicSeries = {
  id: "33333333-3333-4333-8333-333333333301",
  name: "The College of Zodiac",
  slug: "the-college-of-zodiac-series",
  description:
    "The flagship multi-book fantasy chronicle following the initiates of the twelve celestial houses.",
  cover_url: null,
  is_featured: true,
  universe: {
    id: DEV_PUBLIC_UNIVERSE.id,
    name: DEV_PUBLIC_UNIVERSE.name,
    slug: DEV_PUBLIC_UNIVERSE.slug,
  },
};

const DEV_PUBLIC_GENRES: PublicGenre[] = [
  { id: "g1", name: "Fantasy", slug: "fantasy", description: "Immersive worlds of magic and myth." },
  { id: "g2", name: "Zodiac Fiction", slug: "zodiac-fiction", description: "Celestial signs and elemental trials." },
  { id: "g3", name: "Young Adult", slug: "young-adult", description: "Coming-of-age academies and destiny." },
  { id: "g4", name: "Science Fiction", slug: "science-fiction", description: "Cosmic frontiers and speculative futures." },
  { id: "g5", name: "Epic Fiction", slug: "epic-fiction", description: "Multi-volume chronicles spanning realms." },
  { id: "g6", name: "Mythology", slug: "mythology", description: "Ancient legends reimagined." },
];

const DEV_PUBLIC_BOOK: PublicBook = {
  id: "44444444-4444-4444-8444-444444444401",
  title: "The College of Zodiac – Book I",
  subtitle: "Awakening of the Twelve Houses",
  slug: "the-college-of-zodiac-book-1",
  short_description:
    "When the thirteenth eclipse fractures the celestial seal, an unlikely initiate is summoned to the College of Zodiac to master an unstable elemental gift.",
  full_synopsis:
    "Every century, twelve constellations align above the Astral Citadel to choose a new class of initiates. For generations, the houses of Fire, Earth, Air, and Water have kept an uneasy truce beneath the watchful eyes of the Archons.\n\nWhen an unscheduled eclipse scars the midnight sky, a reluctant scholar discovers a dormant celestial mark that should not exist. Thrust into the halls of the College of Zodiac, alliances are forged in starlight, rivals test every boundary of loyalty, and an ancient prophecy begins to wake beneath the citadel stones.",
  cover_image_url: null,
  language: "English",
  isbn: "978-624-000001-1",
  edition: "First Digital Edition",
  publication_date: "2026-12-01",
  page_count: 384,
  is_featured: true,
  published_at: "2026-12-01T00:00:00Z",
  seo_title: "The College of Zodiac – Book I by Gagana Yushan | Yuverse",
  seo_description:
    "Read the free 5-chapter preview or purchase The College of Zodiac – Book I by Gagana Yushan on Yuverse.",
  authors: [
    {
      id: DEV_PUBLIC_AUTHOR.id,
      pen_name: DEV_PUBLIC_AUTHOR.pen_name,
      slug: DEV_PUBLIC_AUTHOR.slug,
      short_bio: DEV_PUBLIC_AUTHOR.short_bio,
      portrait_url: null,
    },
  ],
  genres: DEV_PUBLIC_GENRES.slice(0, 3).map(({ id, name, slug }) => ({ id, name, slug })),
  universe: {
    id: DEV_PUBLIC_UNIVERSE.id,
    name: DEV_PUBLIC_UNIVERSE.name,
    slug: DEV_PUBLIC_UNIVERSE.slug,
    tagline: DEV_PUBLIC_UNIVERSE.tagline,
  },
  series: {
    id: DEV_PUBLIC_SERIES.id,
    name: DEV_PUBLIC_SERIES.name,
    slug: DEV_PUBLIC_SERIES.slug,
    sequence_number: 1,
  },
  priceLkr: 2450,
  priceUsd: 8.99,
};

const DEV_PUBLIC_CHARACTERS: PublicCharacter[] = [
  {
    id: "55555555-5555-4555-8555-555555555501",
    name: "Auren Solis",
    slug: "auren-solis",
    portrait_url: null,
    short_description: "An unassuming observer summoned to the Astral Citadel during the thirteenth eclipse.",
    biography:
      "Raised far from the noble zodiac houses, Auren arrives at the College of Zodiac with an unstable resonance that responds to more than one constellation.",
    role: "main",
    zodiac_sign: "Leo",
    element: "Fire",
    powers: "Solar Resonance, Starlight Channeling",
    personality: "Resolute, curious, fiercely protective of allies",
    is_spoiler: false,
    spoiler_warning: null,
    display_order: 1,
    universe_slug: DEV_PUBLIC_UNIVERSE.slug,
    universe_name: DEV_PUBLIC_UNIVERSE.name,
  },
  {
    id: "55555555-5555-4555-8555-555555555502",
    name: "Lyra Vesper",
    slug: "lyra-vesper",
    portrait_url: null,
    short_description: "Prodigy of the Water House and keeper of the Lunar Archive.",
    biography:
      "Sharp-minded and guarded, Lyra has spent years studying forbidden star charts to uncover why her house lost its seat on the High Council.",
    role: "main",
    zodiac_sign: "Scorpio",
    element: "Water",
    powers: "Tidal Illusion, Memory Reflection",
    personality: "Strategic, composed, deeply loyal once trust is earned",
    is_spoiler: false,
    spoiler_warning: null,
    display_order: 2,
    universe_slug: DEV_PUBLIC_UNIVERSE.slug,
    universe_name: DEV_PUBLIC_UNIVERSE.name,
  },
  {
    id: "55555555-5555-4555-8555-555555555503",
    name: "Archon Malakor",
    slug: "archon-malakor",
    portrait_url: null,
    short_description: "The enigmatic Dean of Eclipses whose motives divide the twelve houses.",
    biography:
      "Serving at the Citadel for longer than any living initiate remembers, Malakor believes the ancient truce was built on a lie—and intends to rewrite the celestial order.",
    role: "antagonist",
    zodiac_sign: "Capricorn",
    element: "Earth",
    powers: "Gravity Binding, Obsidian Wardcraft",
    personality: "Calculating, authoritative, relentless",
    is_spoiler: true,
    spoiler_warning: "Contains late-act revelations from The College of Zodiac – Book I.",
    display_order: 3,
    universe_slug: DEV_PUBLIC_UNIVERSE.slug,
    universe_name: DEV_PUBLIC_UNIVERSE.name,
  },
];

const DEV_PUBLIC_REVIEWS: PublicReview[] = [
  {
    id: "r1",
    rating: 5,
    title: "Atmospheric & Unputdownable",
    body: "The Astral Citadel feels vividly alive from the very first chapter. A rare blend of mythic world-building and sharp character intrigue.",
    is_verified_purchase: true,
    created_at: "2026-12-10T00:00:00Z",
    reviewer_name: "Nethmi K.",
  },
  {
    id: "r2",
    rating: 5,
    title: "A Bold New Fantasy Universe",
    body: "From the zodiac trials to the rivalries between elemental houses, Book I sets up an extraordinary chronicle.",
    is_verified_purchase: true,
    created_at: "2026-12-14T00:00:00Z",
    reviewer_name: "Dinesh R.",
  },
];

const DEV_HOMEPAGE_SECTIONS: PublicHomepageSection[] = [
  { section_key: "hero", title: "A Universe of Stories.", subtitle: "Independent Literary Publishing House", display_order: 1, is_enabled: true },
  { section_key: "about_house", title: "Who We Are", subtitle: "Independent digital publishing crafted for Sri Lanka and readers worldwide.", display_order: 2, is_enabled: true },
  { section_key: "genres_strip", title: "Explore Literary Genres", subtitle: "Fantasy, Zodiac Mythology, Sci-Fi & Epic Fiction", display_order: 3, is_enabled: true },
  { section_key: "featured_publications", title: "Featured Publications", subtitle: "Curated editions from the Yuverse catalogue", display_order: 4, is_enabled: true },
  { section_key: "latest_releases", title: "Latest Releases", subtitle: "Newly published worlds and chapters", display_order: 5, is_enabled: true },
  { section_key: "featured_universes", title: "Fictional Universes", subtitle: "Step inside interconnected realms and chronicles", display_order: 6, is_enabled: true },
  { section_key: "featured_authors", title: "Featured Authors", subtitle: "The voices shaping our literary universes", display_order: 7, is_enabled: true },
  { section_key: "author_invitation", title: "Publish With Yuverse", subtitle: "Submit your manuscript to our editorial board", display_order: 8, is_enabled: true },
  { section_key: "newsletter", title: "Join the Literary Circle", subtitle: "Receive new release dispatches, previews, and author notes", display_order: 9, is_enabled: true },
];

// =============================================================================
// LIVE QUERIES (Supabase with automatic dev fallback when unconfigured)
// =============================================================================

interface RawPublicBookRow {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  short_description: string | null;
  full_synopsis: string | null;
  cover_image_url: string | null;
  language: string;
  isbn: string | null;
  edition: string;
  publication_date: string | null;
  page_count: number | null;
  is_featured: boolean;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  universes: { id: string; name: string; slug: string; tagline: string | null } | null;
  book_authors: Array<{
    display_order: number;
    authors: {
      id: string;
      pen_name: string;
      slug: string;
      short_bio: string | null;
      portrait_url: string | null;
    } | null;
  }> | null;
  book_genres: Array<{
    genres: { id: string; name: string; slug: string } | null;
  }> | null;
  series_books: Array<{
    sequence_number: number;
    series: { id: string; name: string; slug: string } | null;
  }> | null;
  book_prices: Array<{ currency: CurrencyCode; amount: number; is_active: boolean }> | null;
}

function mapRawBook(row: RawPublicBookRow): PublicBook {
  const activePrices = (row.book_prices ?? []).filter((p) => p.is_active);
  const lkr = activePrices.find((p) => p.currency === "LKR");
  const usd = activePrices.find((p) => p.currency === "USD");
  const firstSeries = row.series_books?.[0];

  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    slug: row.slug,
    short_description: row.short_description,
    full_synopsis: row.full_synopsis,
    cover_image_url: row.cover_image_url,
    language: row.language,
    isbn: row.isbn,
    edition: row.edition,
    publication_date: row.publication_date,
    page_count: row.page_count,
    is_featured: row.is_featured,
    published_at: row.published_at,
    seo_title: row.seo_title,
    seo_description: row.seo_description,
    authors: (row.book_authors ?? [])
      .sort((a, b) => a.display_order - b.display_order)
      .map((ba) => ba.authors)
      .filter((a): a is NonNullable<typeof a> => Boolean(a)),
    genres: (row.book_genres ?? [])
      .map((bg) => bg.genres)
      .filter((g): g is NonNullable<typeof g> => Boolean(g)),
    universe: row.universes,
    series: firstSeries?.series
      ? {
          id: firstSeries.series.id,
          name: firstSeries.series.name,
          slug: firstSeries.series.slug,
          sequence_number: Number(firstSeries.sequence_number),
        }
      : null,
    priceLkr: lkr ? Number(lkr.amount) : null,
    priceUsd: usd ? Number(usd.amount) : null,
  };
}

const BOOK_SELECT = `
  id, title, subtitle, slug, short_description, full_synopsis, cover_image_url,
  language, isbn, edition, publication_date, page_count, is_featured, published_at,
  seo_title, seo_description,
  universes(id, name, slug, tagline),
  book_authors(display_order, authors(id, pen_name, slug, short_bio, portrait_url)),
  book_genres(genres(id, name, slug)),
  series_books(sequence_number, series(id, name, slug)),
  book_prices(currency, amount, is_active)
`;

export interface CatalogueQueryParams {
  q?: string;
  genre?: string;
  author?: string;
  universe?: string;
  featured?: boolean;
  sort?: "latest" | "title" | "featured";
  page?: number;
  pageSize?: number;
}

export async function getPublicCatalogue(params: CatalogueQueryParams = {}): Promise<{
  books: PublicBook[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(24, Math.max(1, params.pageSize ?? 12));

  if (!getSupabasePublicEnv().isConfigured) {
    let items = [DEV_PUBLIC_BOOK];
    if (params.q) {
      const q = params.q.toLowerCase();
      items = items.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          (b.short_description ?? "").toLowerCase().includes(q) ||
          b.authors.some((a) => a.pen_name.toLowerCase().includes(q)),
      );
    }
    if (params.genre) {
      items = items.filter((b) => b.genres.some((g) => g.slug === params.genre));
    }
    if (params.author) {
      items = items.filter((b) => b.authors.some((a) => a.slug === params.author));
    }
    if (params.universe) {
      items = items.filter((b) => b.universe?.slug === params.universe);
    }
    if (params.featured) {
      items = items.filter((b) => b.is_featured);
    }
    return { books: items, total: items.length, page, pageSize };
  }

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("books")
    .select(BOOK_SELECT)
    .eq("status", "published")
    .is("deleted_at", null);

  if (params.q && params.q.trim().length > 0) {
    query = query.ilike("title", `%${params.q.trim()}%`);
  }
  if (params.featured) {
    query = query.eq("is_featured", true);
  }
  if (params.sort === "title") {
    query = query.order("title", { ascending: true });
  } else if (params.sort === "featured") {
    query = query.order("is_featured", { ascending: false }).order("published_at", { ascending: false });
  } else {
    query = query.order("published_at", { ascending: false });
  }

  const { data } = await query;
  let books = ((data ?? []) as unknown as RawPublicBookRow[]).map(mapRawBook);

  if (params.genre) {
    books = books.filter((b) => b.genres.some((g) => g.slug === params.genre));
  }
  if (params.author) {
    books = books.filter((b) => b.authors.some((a) => a.slug === params.author));
  }
  if (params.universe) {
    books = books.filter((b) => b.universe?.slug === params.universe);
  }

  const total = books.length;
  const start = (page - 1) * pageSize;
  return {
    books: books.slice(start, start + pageSize),
    total,
    page,
    pageSize,
  };
}

export async function getPublicBookBySlug(slug: string): Promise<{
  book: PublicBook | null;
  reviews: PublicReview[];
  characters: PublicCharacter[];
  moreByAuthor: PublicBook[];
}> {
  if (!getSupabasePublicEnv().isConfigured) {
    if (slug !== DEV_PUBLIC_BOOK.slug) {
      return { book: null, reviews: [], characters: [], moreByAuthor: [] };
    }
    return {
      book: DEV_PUBLIC_BOOK,
      reviews: DEV_PUBLIC_REVIEWS,
      characters: DEV_PUBLIC_CHARACTERS,
      moreByAuthor: [],
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("books")
    .select(BOOK_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!data) {
    return { book: null, reviews: [], characters: [], moreByAuthor: [] };
  }

  const book = mapRawBook(data as unknown as RawPublicBookRow);

  const [reviewsRes, charRes] = await Promise.all([
    supabase
      .from("reviews")
      .select("id, rating, title, body, is_verified_purchase, created_at, profiles(display_name)")
      .eq("book_id", book.id)
      .eq("status", "approved")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("character_books")
      .select(
        "display_order, characters(id, name, slug, portrait_url, short_description, biography, role, zodiac_sign, element, powers, personality, is_spoiler, spoiler_warning, display_order)",
      )
      .eq("book_id", book.id)
      .order("display_order", { ascending: true }),
  ]);

  type RawReview = {
    id: string;
    rating: number;
    title: string | null;
    body: string | null;
    is_verified_purchase: boolean;
    created_at: string;
    profiles: { display_name: string | null } | null;
  };
  type RawCharLink = { characters: PublicCharacter | null };

  const reviews: PublicReview[] = ((reviewsRes.data ?? []) as unknown as RawReview[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    is_verified_purchase: r.is_verified_purchase,
    created_at: r.created_at,
    reviewer_name: r.profiles?.display_name ?? "Yuverse Reader",
  }));

  const characters = ((charRes.data ?? []) as unknown as RawCharLink[])
    .map((c) => c.characters)
    .filter((c): c is PublicCharacter => Boolean(c));

  const primaryAuthorSlug = book.authors[0]?.slug;
  const moreByAuthor = primaryAuthorSlug
    ? (await getPublicCatalogue({ author: primaryAuthorSlug, pageSize: 4 })).books.filter(
        (b) => b.id !== book.id,
      )
    : [];

  return { book, reviews, characters, moreByAuthor };
}

export async function getPublicAuthors(): Promise<PublicAuthor[]> {
  if (!getSupabasePublicEnv().isConfigured) return [DEV_PUBLIC_AUTHOR];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("authors")
    .select(
      "id, profile_id, pen_name, slug, short_bio, full_bio, portrait_url, country, website_url, is_featured, is_verified",
    )
    .eq("status", "active")
    .is("deleted_at", null)
    .order("is_featured", { ascending: false })
    .order("pen_name", { ascending: true });

  type RawAuthor = PublicAuthor & { profile_id: string | null };
  const rows = (data ?? []) as unknown as RawAuthor[];

  // Safely fall back to profiles.avatar_url server-side for authors without a separate portrait_url
  const missingProfileIds = rows
    .filter((r) => !r.portrait_url && r.profile_id)
    .map((r) => r.profile_id as string);

  const avatarMap = new Map<string, string>();
  if (missingProfileIds.length > 0) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: profs } = await admin
        .from("profiles")
        .select("id, avatar_url")
        .in("id", missingProfileIds);
      for (const p of profs ?? []) {
        if (p.avatar_url) avatarMap.set(p.id as string, p.avatar_url as string);
      }
    } catch {
      // Non-blocking fallback
    }
  }

  return rows.map((row) => ({
    id: row.id,
    pen_name: row.pen_name,
    slug: row.slug,
    short_bio: row.short_bio,
    full_bio: row.full_bio,
    portrait_url: row.portrait_url ?? (row.profile_id ? avatarMap.get(row.profile_id) ?? null : null),
    country: row.country,
    website_url: row.website_url,
    is_featured: row.is_featured,
    is_verified: row.is_verified,
  }));
}

export async function getPublicAuthorBySlug(slug: string): Promise<{
  author: PublicAuthor | null;
  books: PublicBook[];
}> {
  const authors = await getPublicAuthors();
  const author = authors.find((a) => a.slug === slug) ?? null;
  if (!author) return { author: null, books: [] };
  const { books } = await getPublicCatalogue({ author: author.slug, pageSize: 24 });
  return { author, books };
}

export async function getPublicGenres(): Promise<PublicGenre[]> {
  if (!getSupabasePublicEnv().isConfigured) return DEV_PUBLIC_GENRES;

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("genres")
    .select("id, name, slug, description")
    .order("display_order", { ascending: true });
  return (data ?? []) as PublicGenre[];
}

export async function getPublicUniverses(): Promise<PublicUniverse[]> {
  if (!getSupabasePublicEnv().isConfigured) return [DEV_PUBLIC_UNIVERSE];

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("universes")
    .select("id, name, slug, tagline, description, banner_url, cover_url, is_featured")
    .is("deleted_at", null)
    .order("is_featured", { ascending: false })
    .order("name", { ascending: true });

  return (data ?? []) as PublicUniverse[];
}

export async function getPublicUniverseBySlug(slug: string): Promise<{
  universe: PublicUniverse | null;
  series: PublicSeries[];
  books: PublicBook[];
  characters: PublicCharacter[];
}> {
  const [universes, allSeries] = await Promise.all([
    getPublicUniverses(),
    getPublicSeriesList(),
  ]);
  const universe = universes.find((u) => u.slug === slug) ?? null;
  if (!universe) return { universe: null, series: [], books: [], characters: [] };

  const universeSeries = allSeries.filter((s) => s.universe?.id === universe.id);
  const universeSeriesIds = new Set(universeSeries.map((s) => s.id));

  const { books: allBooks } = await getPublicCatalogue({ pageSize: 100 });
  const books = allBooks.filter(
    (b) =>
      b.universe?.id === universe.id ||
      (b.series && universeSeriesIds.has(b.series.id)),
  );

  if (!getSupabasePublicEnv().isConfigured) {
    return { universe, series: universeSeries, books, characters: DEV_PUBLIC_CHARACTERS };
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("characters")
    .select(
      "id, name, slug, portrait_url, short_description, biography, role, zodiac_sign, element, powers, personality, is_spoiler, spoiler_warning, display_order",
    )
    .eq("universe_id", universe.id)
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  return {
    universe,
    series: universeSeries,
    books,
    characters: (data ?? []) as PublicCharacter[],
  };
}

export async function getPublicSeriesList(): Promise<PublicSeries[]> {
  if (!getSupabasePublicEnv().isConfigured) {
    return [{ ...DEV_PUBLIC_SERIES, bookCount: 1, previewCoverUrl: null }];
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("series")
    .select(
      `
      id, name, slug, description, cover_url, is_featured,
      universes(id, name, slug),
      series_books(sequence_number, books(id, status, deleted_at, cover_image_url))
    `,
    )
    .is("deleted_at", null)
    .order("is_featured", { ascending: false })
    .order("name", { ascending: true });

  type RawSeries = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    cover_url: string | null;
    is_featured: boolean;
    universes: { id: string; name: string; slug: string } | null;
    series_books: Array<{
      sequence_number: number;
      books: { id: string; status: string; deleted_at: string | null; cover_image_url: string | null } | null;
    }> | null;
  };

  return ((data ?? []) as unknown as RawSeries[]).map((s) => {
    const publishedEntries = (s.series_books ?? [])
      .filter((sb) => sb.books && sb.books.status === "published" && !sb.books.deleted_at)
      .sort((a, b) => Number(a.sequence_number) - Number(b.sequence_number));

    const firstCover =
      s.cover_url ??
      publishedEntries.find((sb) => sb.books?.cover_image_url)?.books?.cover_image_url ??
      null;

    return {
      id: s.id,
      name: s.name,
      slug: s.slug,
      description: s.description,
      cover_url: s.cover_url,
      is_featured: s.is_featured,
      universe: s.universes,
      bookCount: publishedEntries.length,
      previewCoverUrl: firstCover,
    };
  });
}

export async function getPublicSeriesBySlug(slug: string): Promise<{
  series: PublicSeries | null;
  books: PublicBook[];
}> {
  const list = await getPublicSeriesList();
  const series = list.find((s) => s.slug === slug) ?? null;
  if (!series) return { series: null, books: [] };

  const { books } = await getPublicCatalogue({ pageSize: 24 });
  const inSeries = books
    .filter((b) => b.series?.slug === series.slug)
    .sort((a, b) => (a.series?.sequence_number ?? 99) - (b.series?.sequence_number ?? 99));

  return { series, books: inSeries };
}

export async function getPublicCharacterBySlug(slug: string): Promise<PublicCharacter | null> {
  if (!getSupabasePublicEnv().isConfigured) {
    return DEV_PUBLIC_CHARACTERS.find((c) => c.slug === slug) ?? null;
  }

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("characters")
    .select(
      "id, name, slug, portrait_url, short_description, biography, role, zodiac_sign, element, powers, personality, is_spoiler, spoiler_warning, display_order, universes(name, slug)",
    )
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (!data) return null;
  const typed = data as unknown as PublicCharacter & { universes: { name: string; slug: string } | null };
  return {
    ...typed,
    universe_name: typed.universes?.name ?? null,
    universe_slug: typed.universes?.slug ?? null,
  };
}

export async function getHomepageData() {
  const [catalogue, authors, genres, universes, seriesList] = await Promise.all([
    getPublicCatalogue({ pageSize: 24 }),
    getPublicAuthors(),
    getPublicGenres(),
    getPublicUniverses(),
    getPublicSeriesList(),
  ]);

  let sections: PublicHomepageSection[] = DEV_HOMEPAGE_SECTIONS;
  if (getSupabasePublicEnv().isConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("homepage_sections")
      .select("section_key, title, subtitle, display_order, is_enabled")
      .eq("is_enabled", true)
      .order("display_order", { ascending: true });
    if (data && data.length > 0) {
      sections = data as PublicHomepageSection[];
    }
  }

  return {
    sections,
    featuredBooks: catalogue.books.filter((b) => b.is_featured),
    latestBooks: catalogue.books,
    featuredAuthors: authors.filter((a) => a.is_featured),
    genres,
    featuredUniverses: universes.filter((u) => u.is_featured),
    featuredSeries: seriesList.filter((s) => s.is_featured),
  };
}
