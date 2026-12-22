-- =============================================================================
-- 0009_seed_roles_and_permissions.sql
-- System roles, canonical permissions, role_permissions, default settings & CMS sections
-- =============================================================================

INSERT INTO public.roles (slug, name, description, is_system) VALUES
  ('reader', 'Reader', 'Authenticated reader with bookstore, library, and online reading access.', true),
  ('author', 'Author', 'Published or aspiring author with isolated workspace and royalty tracking.', true),
  ('publishing_admin', 'Publishing Admin', 'Manages authors, publication approvals, characters, series, universes, and reviews.', true),
  ('finance_admin', 'Finance Admin', 'Manages orders, payments, refunds, royalty agreements, and author settlements.', true),
  ('super_admin', 'Super Admin', 'Full platform administrative authority including user roles and site settings.', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.permissions (code, module, description) VALUES
  ('books:read_all', 'books', 'Read all books regardless of publication status'),
  ('books:write', 'books', 'Create and edit books'),
  ('books:approve', 'books', 'Approve, reject, publish, or schedule books'),
  ('books:archive', 'books', 'Archive or unpublish books'),
  ('authors:manage', 'authors', 'Create, edit, verify, and feature authors'),
  ('characters:manage', 'characters', 'Create, edit, and delete characters and relationships'),
  ('taxonomy:manage', 'taxonomy', 'Manage genres, series, and fictional universes'),
  ('reviews:moderate', 'reviews', 'Approve, reject, or flag reader reviews'),
  ('media:manage', 'media', 'Upload and manage public Cloudinary media'),
  ('orders:read_all', 'commerce', 'View all reader orders and transactions'),
  ('payments:refund', 'commerce', 'Process payment refunds and entitlement revocations'),
  ('royalties:manage', 'royalties', 'Create and activate royalty agreements'),
  ('royalties:settle', 'royalties', 'Approve and mark author royalty settlements as paid'),
  ('cms:homepage', 'cms', 'Configure dynamic homepage sections and announcements'),
  ('settings:manage', 'settings', 'Modify platform-wide site settings'),
  ('users:manage_roles', 'users', 'Assign and revoke user roles'),
  ('audit_logs:read', 'audit', 'View immutable administrative audit logs')
ON CONFLICT (code) DO NOTHING;

-- Super Admin gets every permission
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.slug = 'super_admin'
ON CONFLICT DO NOTHING;

-- Publishing Admin permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'books:read_all', 'books:write', 'books:approve', 'books:archive',
  'authors:manage', 'characters:manage', 'taxonomy:manage',
  'reviews:moderate', 'media:manage', 'cms:homepage', 'audit_logs:read'
)
WHERE r.slug = 'publishing_admin'
ON CONFLICT DO NOTHING;

-- Finance Admin permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'orders:read_all', 'payments:refund', 'royalties:manage', 'royalties:settle', 'audit_logs:read'
)
WHERE r.slug = 'finance_admin'
ON CONFLICT DO NOTHING;

-- Default site settings
INSERT INTO public.site_settings (key, value, category, description, is_public) VALUES
  ('platform.name', '"Yuverse"'::jsonb, 'branding', 'Platform display name', true),
  ('platform.tagline', '"A Universe of Stories."'::jsonb, 'branding', 'Primary literary tagline', true),
  ('commerce.default_currency', '"LKR"'::jsonb, 'commerce', 'Default storefront currency', true),
  ('commerce.refund_revokes_entitlement', 'true'::jsonb, 'commerce', 'Automatically revoke book access when an order is refunded', false),
  ('commerce.payhere_fee_pct', '3.30'::jsonb, 'commerce', 'Default PayHere gateway fee percentage for royalty calculations', false),
  ('royalty.default_platform_share_pct', '30.00'::jsonb, 'royalties', 'Default Yuverse platform share percentage', false),
  ('announcement.banner', '{"enabled": false, "text": "", "href": ""}'::jsonb, 'cms', 'Top site announcement bar', true)
ON CONFLICT (key) DO NOTHING;

-- Default dynamic homepage sections
INSERT INTO public.homepage_sections (section_key, title, subtitle, config, display_order, is_enabled) VALUES
  ('hero', 'A Universe of Stories.', 'Independent Literary Publishing House', '{"ctaLabel": "Explore Catalogue", "ctaHref": "/catalogue"}'::jsonb, 1, true),
  ('featured_publications', 'Featured Publications', 'Curated editions from the Yuverse catalogue', '{"limit": 4}'::jsonb, 2, true),
  ('latest_releases', 'Latest Releases', 'Newly published worlds and chapters', '{"limit": 4}'::jsonb, 3, true),
  ('featured_authors', 'Featured Authors', 'The voices shaping our literary universes', '{"limit": 4}'::jsonb, 4, true),
  ('genres_strip', 'Explore Literary Genres', 'Fantasy, Zodiac Mythology, Sci-Fi & Epic Fiction', '{"marquee": true}'::jsonb, 5, true),
  ('featured_universes', 'Fictional Universes', 'Step inside interconnected realms and chronicles', '{"limit": 3}'::jsonb, 6, true),
  ('about_house', 'Who We Are', 'Yuverse is an independent digital publishing house dedicated to immersive speculative and literary fiction from Sri Lanka and beyond.', '{"ctaLabel": "About Yuverse", "ctaHref": "/about"}'::jsonb, 7, true),
  ('author_invitation', 'Publish With Yuverse', 'Submit your manuscript to our editorial board', '{"ctaLabel": "Submission Guidelines", "ctaHref": "/submissions"}'::jsonb, 8, true),
  ('newsletter', 'Join the Literary Circle', 'Receive new release dispatches, previews, and author notes', '{}'::jsonb, 9, true)
ON CONFLICT (section_key) DO NOTHING;
