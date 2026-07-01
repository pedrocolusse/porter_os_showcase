-- Storage: Create private bucket for client documents
-- Run this in Supabase SQL Editor after 003_create_clientes.sql

-- =============================================
-- STEP 1: Create the private bucket
-- =============================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('clientes', 'clientes', false)
ON CONFLICT (id) DO NOTHING;

-- =============================================
-- STEP 2: Storage Policies (admin-only access)
-- =============================================

CREATE POLICY "Allow admin downloads from clientes"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'clientes'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);

CREATE POLICY "Allow admin uploads to clientes"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'clientes'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);

CREATE POLICY "Allow admin updates in clientes"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'clientes'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);

CREATE POLICY "Allow admin deletes from clientes"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'clientes'
  AND EXISTS (SELECT 1 FROM public.admins WHERE user_id = auth.uid())
);
