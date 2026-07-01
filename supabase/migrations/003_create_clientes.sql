-- Migration: Create tables for Clientes (Clients) management
-- Includes: access control (power_users, squads), client CRUD, documents, transcripts placeholder
-- NOTE: All tables are created first, then RLS policies are added after (to avoid forward references)

-- =============================================
-- STEP 1: CREATE ALL TABLES
-- =============================================

-- TABLE: power_users
CREATE TABLE IF NOT EXISTS power_users (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  granted_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- TABLE: squads
CREATE TABLE IF NOT EXISTS squads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_squads_active ON squads(is_active, name);

-- TABLE: squad_members
CREATE TABLE IF NOT EXISTS squad_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  squad_id UUID NOT NULL REFERENCES squads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (squad_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_squad_members_squad ON squad_members(squad_id);
CREATE INDEX IF NOT EXISTS idx_squad_members_user ON squad_members(user_id);

-- TABLE: clients
CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name TEXT NOT NULL,
  contact_name TEXT,
  contact_email TEXT,
  phone TEXT,
  sector TEXT,
  engagement_start_date DATE,
  notes TEXT,
  drive_folder_path TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_clients_active ON clients(is_active, company_name);
CREATE INDEX IF NOT EXISTS idx_clients_company_name ON clients(company_name);

-- TABLE: client_squads
CREATE TABLE IF NOT EXISTS client_squads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  squad_id UUID NOT NULL REFERENCES squads(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (client_id, squad_id)
);

CREATE INDEX IF NOT EXISTS idx_client_squads_client ON client_squads(client_id);
CREATE INDEX IF NOT EXISTS idx_client_squads_squad ON client_squads(squad_id);

-- TABLE: client_users
CREATE TABLE IF NOT EXISTS client_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (client_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_client_users_client ON client_users(client_id);
CREATE INDEX IF NOT EXISTS idx_client_users_user ON client_users(user_id);

-- TABLE: client_documents
CREATE TABLE IF NOT EXISTS client_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  mime_type TEXT,
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_client_documents_client ON client_documents(client_id);
CREATE INDEX IF NOT EXISTS idx_client_documents_active ON client_documents(client_id, is_active, created_at DESC);

-- TABLE: client_document_tags
CREATE TABLE IF NOT EXISTS client_document_tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES client_documents(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_document_tags_document ON client_document_tags(document_id);
CREATE INDEX IF NOT EXISTS idx_client_document_tags_tag ON client_document_tags(tag);

-- TABLE: client_transcripts (Phase 2 placeholder)
CREATE TABLE IF NOT EXISTS client_transcripts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  fireflies_id TEXT UNIQUE,
  title TEXT NOT NULL,
  meeting_date TIMESTAMPTZ,
  duration_seconds FLOAT,
  participants TEXT[],
  transcript_text TEXT,
  summary TEXT,
  action_items TEXT,
  keywords TEXT[],
  transcript_url TEXT,
  audio_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  synced_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_transcripts_client ON client_transcripts(client_id);
CREATE INDEX IF NOT EXISTS idx_client_transcripts_fireflies ON client_transcripts(fireflies_id);


-- =============================================
-- STEP 2: ENABLE RLS ON ALL TABLES
-- =============================================

ALTER TABLE power_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_document_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_transcripts ENABLE ROW LEVEL SECURITY;


-- =============================================
-- STEP 3: CREATE ALL RLS POLICIES
-- (all tables exist now, so forward references are safe)
-- =============================================

-- power_users policies
CREATE POLICY "Admins can view all power_users" ON power_users
  FOR SELECT USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can insert power_users" ON power_users
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete power_users" ON power_users
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- squads policies
CREATE POLICY "Admins can view all squads" ON squads
  FOR SELECT USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can insert squads" ON squads
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can update squads" ON squads
  FOR UPDATE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete squads" ON squads
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- squad_members policies
CREATE POLICY "Admins can view all squad_members" ON squad_members
  FOR SELECT USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can insert squad_members" ON squad_members
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete squad_members" ON squad_members
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- clients policies (references client_users and client_squads which now exist)
CREATE POLICY "Users can view authorized clients" ON clients
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM client_users WHERE user_id = auth.uid() AND client_id = clients.id)
    OR EXISTS (
      SELECT 1 FROM client_squads cs
      JOIN squad_members sm ON cs.squad_id = sm.squad_id
      WHERE cs.client_id = clients.id AND sm.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert clients" ON clients
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can update clients" ON clients
  FOR UPDATE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete clients" ON clients
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- client_squads policies
CREATE POLICY "Admins can view all client_squads" ON client_squads
  FOR SELECT USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can insert client_squads" ON client_squads
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete client_squads" ON client_squads
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- client_users policies
CREATE POLICY "Admins can view all client_users" ON client_users
  FOR SELECT USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can insert client_users" ON client_users
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete client_users" ON client_users
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- client_documents policies
CREATE POLICY "Users can view authorized client documents" ON client_documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM client_users cu WHERE cu.user_id = auth.uid() AND cu.client_id = client_documents.client_id)
    OR EXISTS (
      SELECT 1 FROM client_squads cs
      JOIN squad_members sm ON cs.squad_id = sm.squad_id
      WHERE cs.client_id = client_documents.client_id AND sm.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert client_documents" ON client_documents
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can update client_documents" ON client_documents
  FOR UPDATE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete client_documents" ON client_documents
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- client_document_tags policies
CREATE POLICY "Users can view authorized client document tags" ON client_document_tags
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM client_documents cd WHERE cd.id = client_document_tags.document_id
      AND (
        EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
        OR EXISTS (SELECT 1 FROM client_users cu WHERE cu.user_id = auth.uid() AND cu.client_id = cd.client_id)
        OR EXISTS (
          SELECT 1 FROM client_squads cs
          JOIN squad_members sm ON cs.squad_id = sm.squad_id
          WHERE cs.client_id = cd.client_id AND sm.user_id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Admins can insert client_document_tags" ON client_document_tags
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete client_document_tags" ON client_document_tags
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

-- client_transcripts policies
CREATE POLICY "Users can view authorized client transcripts" ON client_transcripts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM client_users cu WHERE cu.user_id = auth.uid() AND cu.client_id = client_transcripts.client_id)
    OR EXISTS (
      SELECT 1 FROM client_squads cs
      JOIN squad_members sm ON cs.squad_id = sm.squad_id
      WHERE cs.client_id = client_transcripts.client_id AND sm.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can insert client_transcripts" ON client_transcripts
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can update client_transcripts" ON client_transcripts
  FOR UPDATE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete client_transcripts" ON client_transcripts
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));
