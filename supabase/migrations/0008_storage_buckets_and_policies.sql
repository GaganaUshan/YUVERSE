-- =============================================================================
-- 0008_storage_buckets_and_policies.sql
-- Private Supabase Storage buckets for Yuverse manuscripts and deliverables
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'book-previews',
    'book-previews',
    false,
    26214400, -- 25 MB
    ARRAY['application/pdf', 'application/epub+zip']
  ),
  (
    'book-full',
    'book-full',
    false,
    104857600, -- 100 MB
    ARRAY['application/pdf', 'application/epub+zip']
  ),
  (
    'manuscript-drafts',
    'manuscript-drafts',
    false,
    104857600, -- 100 MB
    ARRAY[
      'application/pdf',
      'application/epub+zip',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'author-private',
    'author-private',
    false,
    20971520, -- 20 MB
    ARRAY['application/pdf']
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: Admins have controlled access; authors access only their own book/author paths.
-- Reader downloads from 'book-full' are issued exclusively via server-generated 60s signed URLs
-- after verifying active entitlement and logging to public.downloads.

CREATE POLICY "storage_publishing_admin_all" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id IN ('book-previews', 'book-full', 'manuscript-drafts')
    AND (public.has_role('super_admin') OR public.has_role('publishing_admin'))
  )
  WITH CHECK (
    bucket_id IN ('book-previews', 'book-full', 'manuscript-drafts')
    AND (public.has_role('super_admin') OR public.has_role('publishing_admin'))
  );

CREATE POLICY "storage_finance_admin_author_private" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'author-private'
    AND (public.has_role('super_admin') OR public.has_role('finance_admin'))
  )
  WITH CHECK (
    bucket_id = 'author-private'
    AND (public.has_role('super_admin') OR public.has_role('finance_admin'))
  );

-- Authors can upload & view drafts under folder: <book_id>/<filename>
CREATE POLICY "storage_author_manuscript_drafts" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id IN ('manuscript-drafts', 'book-previews')
    AND public.is_book_author((storage.foldername(name))[1]::uuid)
  )
  WITH CHECK (
    bucket_id IN ('manuscript-drafts', 'book-previews')
    AND public.is_book_author((storage.foldername(name))[1]::uuid)
  );
