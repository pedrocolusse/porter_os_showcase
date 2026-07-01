-- Migration: Create table for tool visibility settings
-- Admins can toggle tools on/off for all users

-- =============================================
-- TABLE: tool_settings
-- Stores which tools are enabled/disabled
-- =============================================
CREATE TABLE IF NOT EXISTS tool_settings (
  tool_id TEXT PRIMARY KEY,
  is_enabled BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

-- RLS Policies
ALTER TABLE tool_settings ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read tool settings
CREATE POLICY "Authenticated users can view tool_settings" ON tool_settings
  FOR SELECT USING (auth.uid() IS NOT NULL);

-- Only admins can modify
CREATE POLICY "Admins can insert tool_settings" ON tool_settings
  FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can update tool_settings" ON tool_settings
  FOR UPDATE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));

CREATE POLICY "Admins can delete tool_settings" ON tool_settings
  FOR DELETE USING (EXISTS (SELECT 1 FROM admins WHERE user_id = auth.uid()));
