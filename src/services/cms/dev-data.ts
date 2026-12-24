/**
 * DEVELOPMENT-ONLY preview dataset used ONLY when NEXT_PUBLIC_SUPABASE_URL
 * is not yet configured in .env.local. Never used in production.
 */

export const DEV_BOOKS = [
  {
    id: "44444444-4444-4444-8444-444444444401",
    title: "The College of Zodiac – Book I",
    subtitle: "Awakening of the Twelve Houses",
    slug: "the-college-of-zodiac-book-1",
    short_description: "Twelve houses gather beneath an ancient celestial trial.",
    full_synopsis:
      "When the twelve celestial houses awaken, an academy hidden beyond the veil summons its newest initiates.",
    cover_image_url: null,
    isbn: "978-624-000001-1",
    publication_date: "2026-12-01",
    universe_id: "22222222-2222-4222-8222-222222222201",
    series_id: "33333333-3333-4333-8333-333333333301",
    series_sequence: 1,
    genreIds: ["g1", "g2"],
    primaryAuthorId: "11111111-1111-4111-8111-111111111101",
    seo_title: null,
    seo_description: null,
    status: "published" as const,
    edition: "First Digital Edition",
    language: "English",
    page_count: 384,
    is_featured: true,
    published_at: "2026-12-01T00:00:00Z",
    authors: ["Gagana Yushan"],
    priceLkr: 2450,
    priceUsd: 8.99,
  },
];

export const DEV_AUTHORS = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    pen_name: "Gagana Yushan",
    slug: "gagana-yushan",
    country: "Sri Lanka",
    short_bio: "Sri Lankan fantasy author and creator of The College of Zodiac universe.",
    is_featured: true,
    is_verified: true,
    status: "active",
  },
];

export const DEV_UNIVERSES = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    name: "The College of Zodiac",
    slug: "the-college-of-zodiac",
    tagline: "Twelve Houses. Four Elements. One Celestial Trial.",
    description: "An interconnected mythic academy shaped by the twelve constellations.",
    banner_url: null,
    is_featured: true,
  },
];

export const DEV_SERIES = [
  {
    id: "33333333-3333-4333-8333-333333333301",
    name: "The College of Zodiac",
    slug: "the-college-of-zodiac-series",
    universe_id: "22222222-2222-4222-8222-222222222201",
    universe_name: "The College of Zodiac",
    description: "The core chronicle following the initiates of the twelve celestial houses.",
    is_featured: true,
  },
];

export const DEV_CHARACTERS = [
  {
    id: "55555555-5555-4555-8555-555555555501",
    name: "Auren Solis",
    slug: "auren-solis",
    role: "main",
    zodiac_sign: "Leo",
    element: "Fire",
    is_spoiler: false,
    display_order: 1,
  },
  {
    id: "55555555-5555-4555-8555-555555555502",
    name: "Lyra Vesper",
    slug: "lyra-vesper",
    role: "main",
    zodiac_sign: "Scorpio",
    element: "Water",
    is_spoiler: false,
    display_order: 2,
  },
  {
    id: "55555555-5555-4555-8555-555555555503",
    name: "Archon Malakor",
    slug: "archon-malakor",
    role: "antagonist",
    zodiac_sign: "Capricorn",
    element: "Earth",
    is_spoiler: true,
    display_order: 3,
  },
];

export const DEV_HOMEPAGE_SECTIONS = [
  {
    id: "66666666-6666-4666-8666-666666666601",
    section_key: "hero",
    title: "A Universe of Stories.",
    subtitle: "Independent Literary Publishing House",
    display_order: 1,
    is_enabled: true,
  },
  {
    id: "66666666-6666-4666-8666-666666666602",
    section_key: "featured_publications",
    title: "Featured Publications",
    subtitle: "Curated editions from the Yuverse catalogue",
    display_order: 2,
    is_enabled: true,
  },
  {
    id: "66666666-6666-4666-8666-666666666603",
    section_key: "genres_strip",
    title: "Explore Literary Genres",
    subtitle: "Fantasy, Zodiac Mythology, Sci-Fi & Epic Fiction",
    display_order: 5,
    is_enabled: true,
  },
];

export const DEV_SITE_SETTINGS = [
  {
    key: "platform.name",
    value: "Yuverse",
    category: "branding",
    description: "Platform display name",
    is_public: true,
  },
  {
    key: "commerce.refund_revokes_entitlement",
    value: true,
    category: "commerce",
    description: "Automatically revoke book access when an order is refunded",
    is_public: false,
  },
  {
    key: "commerce.payhere_fee_pct",
    value: 3.3,
    category: "commerce",
    description: "Default PayHere gateway fee percentage",
    is_public: false,
  },
  {
    key: "royalty.default_platform_share_pct",
    value: 30,
    category: "royalties",
    description: "Default Yuverse platform share percentage",
    is_public: false,
  },
];
