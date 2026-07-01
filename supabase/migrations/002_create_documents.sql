-- Migration: Create documents table for file uploads
-- Run this in Supabase SQL Editor

-- =============================================
-- TABLE: documents
-- Stores documents/files uploaded by admins
-- Used for: Modelos & Templates, Processos, Gente & Gestão
-- =============================================
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  -- Document type: 'file' for uploaded files, 'link' for external URLs
  document_type TEXT NOT NULL CHECK (document_type IN ('file', 'link')),
  -- File type category for files: excel, powerpoint, word, pdf
  file_type TEXT CHECK (file_type IN ('excel', 'powerpoint', 'word', 'pdf', NULL)),
  -- For files: path in Supabase Storage
  file_path TEXT,
  -- For files: original filename
  file_name TEXT,
  -- For files: file size in bytes
  file_size INTEGER,
  -- For links: external URL
  link_url TEXT,
  -- Section: 'modelos', 'processos', 'gente-gestao'
  section TEXT NOT NULL CHECK (section IN ('modelos', 'processos', 'gente-gestao')),
  -- Category within section (optional, for grouping)
  category TEXT,
  -- Icon customization
  icon_name TEXT NOT NULL DEFAULT 'FileText',
  icon_color TEXT DEFAULT 'blue',
  -- Visibility
  is_active BOOLEAN DEFAULT TRUE,
  display_order INTEGER DEFAULT 0,
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  -- Ensure file fields are set for files and link_url for links
  CONSTRAINT valid_document CHECK (
    (document_type = 'file' AND file_path IS NOT NULL AND file_name IS NOT NULL) OR
    (document_type = 'link' AND link_url IS NOT NULL)
  )
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_documents_section ON documents(section);
CREATE INDEX IF NOT EXISTS idx_documents_active_section ON documents(is_active, section, display_order DESC);
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(section, category);

-- RLS Policies
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- Anyone can view active documents
CREATE POLICY "Anyone can view active documents" ON documents
  FOR SELECT USING (is_active = true);

-- Admins can view all documents
CREATE POLICY "Admins can view all documents" ON documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
  );

-- Admins can insert documents
CREATE POLICY "Admins can insert documents" ON documents
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
  );

-- Admins can update documents
CREATE POLICY "Admins can update documents" ON documents
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
  );

-- Admins can delete documents
CREATE POLICY "Admins can delete documents" ON documents
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
  );

-- =============================================
-- STORAGE BUCKET: documents
-- For storing uploaded files
-- =============================================
-- Run these commands separately in Supabase Dashboard > Storage

-- Create the bucket (do this in the Supabase Dashboard):
-- 1. Go to Storage
-- 2. Create a new bucket called "documents"
-- 3. Set it to public (for downloads) or private with signed URLs

-- Storage policies (run in SQL Editor after creating bucket):
-- Allow anyone to download files
-- INSERT INTO storage.policies (name, bucket_id, operation, definition)
-- VALUES
--   ('Allow public downloads', 'documents', 'SELECT', 'true'),
--   ('Allow admin uploads', 'documents', 'INSERT', 'EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())'),
--   ('Allow admin deletes', 'documents', 'DELETE', 'EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())');

-- Alternative: Use Supabase Dashboard to set these policies on the "documents" bucket
