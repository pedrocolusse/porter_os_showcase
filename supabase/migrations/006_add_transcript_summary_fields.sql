-- Add outline and shorthand_bullet columns to client_transcripts
-- These fields come from Fireflies summary and allow richer dossier generation
-- without needing the full transcript text.

ALTER TABLE client_transcripts ADD COLUMN IF NOT EXISTS outline TEXT;
ALTER TABLE client_transcripts ADD COLUMN IF NOT EXISTS shorthand_bullet TEXT;
