-- Migration: Create client_dossiers table for AI-generated client dossiers
-- Stores markdown content, version history, and generation metadata

CREATE TABLE IF NOT EXISTS client_dossiers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  version INTEGER DEFAULT 1,
  custom_input TEXT,
  document_ids UUID[] DEFAULT '{}',
  transcript_ids UUID[] DEFAULT '{}',
  generated_by UUID REFERENCES auth.users(id),
  generation_status TEXT DEFAULT 'completed' CHECK (generation_status IN ('generating', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_dossiers_client ON client_dossiers(client_id);
CREATE INDEX IF NOT EXISTS idx_client_dossiers_latest ON client_dossiers(client_id, version DESC);

ALTER TABLE client_dossiers ENABLE ROW LEVEL SECURITY;

-- SELECT: admins, power_users, client_users, squad members
CREATE POLICY "Users can view authorized client dossiers" ON client_dossiers
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM client_users cu WHERE cu.user_id = auth.uid() AND cu.client_id = client_dossiers.client_id)
    OR EXISTS (
      SELECT 1 FROM client_squads cs
      JOIN squad_members sm ON cs.squad_id = sm.squad_id
      WHERE cs.client_id = client_dossiers.client_id AND sm.user_id = auth.uid()
    )
  );

-- INSERT: all authorized users (admins, power_users, client_users, squad members)
CREATE POLICY "Authorized users can insert client dossiers" ON client_dossiers
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM client_users cu WHERE cu.user_id = auth.uid() AND cu.client_id = client_dossiers.client_id)
    OR EXISTS (
      SELECT 1 FROM client_squads cs
      JOIN squad_members sm ON cs.squad_id = sm.squad_id
      WHERE cs.client_id = client_dossiers.client_id AND sm.user_id = auth.uid()
    )
  );

-- UPDATE: all authorized users
CREATE POLICY "Authorized users can update client dossiers" ON client_dossiers
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM power_users WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM client_users cu WHERE cu.user_id = auth.uid() AND cu.client_id = client_dossiers.client_id)
    OR EXISTS (
      SELECT 1 FROM client_squads cs
      JOIN squad_members sm ON cs.squad_id = sm.squad_id
      WHERE cs.client_id = client_dossiers.client_id AND sm.user_id = auth.uid()
    )
  );
