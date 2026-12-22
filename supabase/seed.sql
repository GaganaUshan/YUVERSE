-- =============================================================================
-- supabase/seed.sql (DEVELOPMENT DATA ONLY)
-- Seeds genres, The College of Zodiac universe & series, author Gagana Yushan,
-- flagship publication "The College of Zodiac – Book I", LKR/USD prices,
-- sample characters, and 5 preview chapters for end-to-end testing.
-- =============================================================================

-- Genres
INSERT INTO public.genres (name, slug, description, display_order) VALUES
  ('Fantasy', 'fantasy', 'Immersive worlds of magic, myth, and destiny.', 1),
  ('Zodiac Fiction', 'zodiac-fiction', 'Stories woven around celestial signs and elemental powers.', 2),
  ('Young Adult', 'young-adult', 'Coming-of-age epics, academies, and trials of courage.', 3),
  ('Science Fiction', 'science-fiction', 'Speculative futures, starships, and cosmic mysteries.', 4),
  ('Epic Fiction', 'epic-fiction', 'Multi-volume chronicles spanning realms and generations.', 5),
  ('Mythology', 'mythology', 'Ancient legends reimagined for modern readers.', 6)
ON CONFLICT (slug) DO NOTHING;

-- Author: Gagana Yushan
INSERT INTO public.authors (
  id, pen_name, slug, short_bio, full_bio, country, is_featured, is_verified, status
) VALUES (
  '11111111-1111-4111-8111-111111111101',
  'Gagana Yushan',
  'gagana-yushan',
  'Sri Lankan fantasy author and creator of The College of Zodiac universe.',
  'Gagana Yushan is the founding author of Yuverse and the architect behind The College of Zodiac chronicles. Blending celestial lore, elemental alchemy, and character-driven intrigue, his work brings Sri Lankan imaginative storytelling to a global readership.',
  'Sri Lanka',
  true,
  true,
  'active'
) ON CONFLICT (slug) DO NOTHING;

-- Universe: The College of Zodiac
INSERT INTO public.universes (
  id, name, slug, tagline, description, is_featured
) VALUES (
  '22222222-2222-4222-8222-222222222201',
  'The College of Zodiac',
  'the-college-of-zodiac',
  'Twelve Houses. Four Elements. One Celestial Trial.',
  'Hidden beyond mortal constellations stands the Astral Citadel, where youths marked by the twelve zodiac signs awaken elemental powers and uncover an ancient schism threatening the balance of the skies.',
  true
) ON CONFLICT (slug) DO NOTHING;

-- Series: The College of Zodiac Chronicles
INSERT INTO public.series (
  id, universe_id, name, slug, description, is_featured
) VALUES (
  '33333333-3333-4333-8333-333333333301',
  '22222222-2222-4222-8222-222222222201',
  'The College of Zodiac',
  'the-college-of-zodiac-series',
  'The flagship multi-book fantasy chronicle following the initiates of the twelve celestial houses.',
  true
) ON CONFLICT (slug) DO NOTHING;

-- Flagship Book: The College of Zodiac – Book I
INSERT INTO public.books (
  id, title, subtitle, slug, short_description, full_synopsis,
  language, edition, publication_date, page_count, universe_id,
  status, is_featured, published_at, seo_title, seo_description
) VALUES (
  '44444444-4444-4444-8444-444444444401',
  'The College of Zodiac – Book I',
  'Awakening of the Twelve Houses',
  'the-college-of-zodiac-book-1',
  'When the thirteenth eclipse fractures the celestial seal, an unlikely initiate is summoned to the College of Zodiac to master an unstable elemental gift.',
  'Every century, twelve constellations align above the Astral Citadel to choose a new class of initiates. For generations, the houses of Fire, Earth, Air, and Water have kept an uneasy truce beneath the watchful eyes of the Archons.\n\nWhen an unscheduled eclipse scars the midnight sky, a reluctant scholar discovers a dormant celestial mark that should not exist. Thrust into the halls of the College of Zodiac, alliances are forged in starlight, rivals test every boundary of loyalty, and an ancient prophecy begins to wake beneath the citadel stones.',
  'English',
  'First Digital Edition',
  '2026-12-01',
  384,
  '22222222-2222-4222-8222-222222222201',
  'published',
  true,
  now(),
  'The College of Zodiac – Book I by Gagana Yushan | Yuverse',
  'Read the free 5-chapter preview or purchase The College of Zodiac – Book I by Gagana Yushan on Yuverse.'
) ON CONFLICT (slug) DO NOTHING;

-- Link Book to Series, Author, and Genres
INSERT INTO public.series_books (series_id, book_id, sequence_number) VALUES
  ('33333333-3333-4333-8333-333333333301', '44444444-4444-4444-8444-444444444401', 1)
ON CONFLICT DO NOTHING;

INSERT INTO public.book_authors (book_id, author_id, role, display_order) VALUES
  ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111101', 'primary_author', 1)
ON CONFLICT DO NOTHING;

INSERT INTO public.book_genres (book_id, genre_id)
SELECT '44444444-4444-4444-8444-444444444401', id
FROM public.genres
WHERE slug IN ('fantasy', 'zodiac-fiction', 'young-adult')
ON CONFLICT DO NOTHING;

-- Dual Currency Pricing (LKR & USD)
INSERT INTO public.book_prices (book_id, currency, amount, is_active) VALUES
  ('44444444-4444-4444-8444-444444444401', 'LKR', 2450.00, true),
  ('44444444-4444-4444-8444-444444444401', 'USD', 8.99, true)
ON CONFLICT DO NOTHING;

-- Sample Active Royalty Agreement (100% author pool to primary author, 30% platform share)
INSERT INTO public.royalty_agreements (
  book_id, author_id, contract_reference, platform_share_pct, author_pool_share_pct, status, effective_from
) VALUES (
  '44444444-4444-4444-8444-444444444401',
  '11111111-1111-4111-8111-111111111101',
  'YUV-2026-COZ-001',
  30.00,
  100.00,
  'active',
  now()
) ON CONFLICT DO NOTHING;

-- Sample Characters for The College of Zodiac – Book I
INSERT INTO public.characters (
  id, universe_id, name, slug, short_description, biography, role,
  zodiac_sign, element, powers, personality, is_spoiler, display_order
) VALUES
  (
    '55555555-5555-4555-8555-555555555501',
    '22222222-2222-4222-8222-222222222201',
    'Auren Solis',
    'auren-solis',
    'An unassuming observer summoned to the Astral Citadel during the thirteenth eclipse.',
    'Raised far from the noble zodiac houses, Auren arrives at the College of Zodiac with an unstable resonance that responds to more than one constellation.',
    'main',
    'Leo',
    'Fire',
    'Solar Resonance, Starlight Channeling',
    'Resolute, curious, fiercely protective of allies',
    false,
    1
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '22222222-2222-4222-8222-222222222201',
    'Lyra Vesper',
    'lyra-vesper',
    'Prodigy of the Water House and keeper of the Lunar Archive.',
    'Sharp-minded and guarded, Lyra has spent years studying forbidden star charts to uncover why her house lost its seat on the High Council.',
    'main',
    'Scorpio',
    'Water',
    'Tidal Illusion, Memory Reflection',
    'Strategic, composed, deeply loyal once trust is earned',
    false,
    2
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    '22222222-2222-4222-8222-222222222201',
    'Archon Malakor',
    'archon-malakor',
    'The enigmatic Dean of Eclipses whose motives divide the twelve houses.',
    'Serving at the Citadel for longer than any living initiate remembers, Malakor believes the ancient truce was built on a lie.',
    'antagonist',
    'Capricorn',
    'Earth',
    'Gravity Binding, Obsidian Wardcraft',
    'Calculating, authoritative, relentless',
    true,
    3
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.character_books (character_id, book_id, role_in_book, display_order) VALUES
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 'main', 1),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444401', 'main', 2),
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444401', 'antagonist', 3)
ON CONFLICT DO NOTHING;

-- 5 Independent Preview Chapters (strictly chapters 1–5) + Chapter 6 (entitlement-only)
INSERT INTO public.book_chapters (book_id, chapter_number, title, content, word_count, is_preview, is_published) VALUES
  (
    '44444444-4444-4444-8444-444444444401', 1, 'Chapter I — The Thirteenth Eclipse',
    'The lanterns along the observatory ridge went out one by one, not from wind, but from the sudden weight of a shadow that had no place in the almanac. Above the sea, twelve constellations burned sharp as cut brass—and between them opened a rift of violet stillness.\n\nAuren pressed a palm against the cold stone parapet. Beneath his skin, a faint geometric warmth pulsed in rhythm with the sky.',
    72, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444401', 2, 'Chapter II — Summons of the Astral Seal',
    'By dawn, a courier bearing wax stamped with the twelve-spoked wheel stood at the gate. The letter contained only three lines: a date, a bearing above the cloudline, and a warning that refusing the summons was equivalent to forfeiting one''s name.',
    44, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444401', 3, 'Chapter III — Crossing the Starlight Bridge',
    'The College of Zodiac did not rise from the mountain; it hung suspended between four obsidian spires, its marble walkways reflecting a sky that shifted with the mood of the houses.',
    32, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444401', 4, 'Chapter IV — Hall of the Four Elements',
    'Inside the grand rotunda, initiates gathered beneath banners of gold, crimson, silver, and deep indigo. Lyra Vesper watched from the upper gallery, already noting the quiet anomaly standing beside the Fire brazier.',
    34, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444401', 5, 'Chapter V — The First Trial of Resonance',
    'When the Archon struck the astrolabe, every initiate''s mark flared to life—except one. For three breathless heartbeats the hall fell silent, until the glass dome overhead cracked with a sound like distant thunder.',
    35, true, true
  ),
  (
    '44444444-4444-4444-8444-444444444401', 6, 'Chapter VI — Vault of the Forgotten Sign',
    '[Full Edition Content — Accessible only to entitled readers with a verified purchase.]',
    12, false, true
  )
ON CONFLICT (book_id, chapter_number) DO NOTHING;
