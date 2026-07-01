-- Storage Policies for Documents Bucket
-- IMPORTANT: First create the bucket "documents" in Supabase Dashboard > Storage
-- Then run this SQL in the SQL Editor

-- =============================================
-- STEP 1: Create the bucket (if not exists)
-- =============================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- =============================================
-- STEP 2: Storage Policies
-- =============================================

-- Allow anyone to view/download files (public bucket)
CREATE POLICY "Allow public downloads"
ON storage.objects FOR SELECT
USING (bucket_id = 'documents');

-- Allow authenticated admins to upload files
CREATE POLICY "Allow admin uploads"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'documents'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);

-- Allow authenticated admins to update files
CREATE POLICY "Allow admin updates"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'documents'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);

-- Allow authenticated admins to delete files
CREATE POLICY "Allow admin deletes"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'documents'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);
