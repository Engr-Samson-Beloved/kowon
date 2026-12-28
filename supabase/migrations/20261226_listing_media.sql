ALTER TABLE public.gigs
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS video_url TEXT;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS video_url TEXT;

UPDATE public.gigs
SET image_urls = ARRAY[image_url]
WHERE image_url IS NOT NULL AND COALESCE(cardinality(image_urls), 0) = 0;

UPDATE public.products
SET image_urls = ARRAY[image_url]
WHERE image_url IS NOT NULL AND COALESCE(cardinality(image_urls), 0) = 0;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'listing-videos',
  'listing-videos',
  TRUE,
  26214400,
  ARRAY['video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Listing videos are public'
  ) THEN
    CREATE POLICY "Listing videos are public"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'listing-videos');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Owners upload listing videos'
  ) THEN
    CREATE POLICY "Owners upload listing videos"
      ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'listing-videos' AND (storage.foldername(name))[1] = auth.uid()::TEXT);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Owners remove listing videos'
  ) THEN
    CREATE POLICY "Owners remove listing videos"
      ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'listing-videos' AND (storage.foldername(name))[1] = auth.uid()::TEXT);
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
