-- Complete storage bucket setup for report media uploads
-- Run this in your Supabase SQL Editor

-- 1. First, check if bucket exists and create if needed
INSERT INTO storage.buckets (id, name, public)
VALUES ('reports-media', 'reports-media', true)
ON CONFLICT (id) DO UPDATE SET
  public = true;

-- 2. Enable RLS on storage.objects (should already be enabled)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Anyone can view report media" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload report media" ON storage.objects;
DROP POLICY IF EXISTS "Public can read report media" ON storage.objects;
DROP POLICY IF EXISTS "Public can upload report media" ON storage.objects;

-- 4. Create policies for public read access
CREATE POLICY "Public can read report media" ON storage.objects
FOR SELECT USING (bucket_id = 'reports-media');

-- 5. Create policies for public upload access
CREATE POLICY "Public can upload report media" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'reports-media' 
  AND (storage.foldername(name))[1] = 'reports'
);

-- 6. Allow public updates (for upsert scenarios)
CREATE POLICY "Public can update report media" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'reports-media' 
  AND (storage.foldername(name))[1] = 'reports'
) WITH CHECK (
  bucket_id = 'reports-media' 
  AND (storage.foldername(name))[1] = 'reports'
);

-- 7. Verify the bucket is public and policies are in place
SELECT 
  id,
  name,
  public,
  created_at
FROM storage.buckets 
WHERE id = 'reports-media';

-- 8. List current policies to verify they were created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE schemaname = 'storage' 
AND tablename = 'objects'
AND policyname LIKE '%report%';