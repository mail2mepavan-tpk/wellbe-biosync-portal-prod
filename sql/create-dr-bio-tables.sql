-- Create tables for Dr. Bio chat system
-- Run this in your Supabase SQL editor

-- Create dr_bio_uploads table
CREATE TABLE IF NOT EXISTS dr_bio_uploads (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    storage_path TEXT NOT NULL,
    public_url TEXT,
    upload_type TEXT DEFAULT 'dr-bio-lab',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_dr_bio_uploads_session_id ON dr_bio_uploads(session_id);
CREATE INDEX IF NOT EXISTS idx_dr_bio_uploads_created_at ON dr_bio_uploads(created_at);

-- Create dr_bio_chats table for conversation history
CREATE TABLE IF NOT EXISTS dr_bio_chats (
    id SERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    message_type TEXT NOT NULL CHECK (message_type IN ('user', 'assistant')),
    message TEXT NOT NULL,
    files JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_dr_bio_chats_session_id ON dr_bio_chats(session_id);
CREATE INDEX IF NOT EXISTS idx_dr_bio_chats_created_at ON dr_bio_chats(created_at);

-- Enable Row Level Security
ALTER TABLE dr_bio_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE dr_bio_chats ENABLE ROW LEVEL SECURITY;

-- Create policies for dr_bio_uploads
CREATE POLICY "Allow all operations on dr_bio_uploads" ON dr_bio_uploads
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Create policies for dr_bio_chats
CREATE POLICY "Allow all operations on dr_bio_chats" ON dr_bio_chats
    FOR ALL
    USING (true)
    WITH CHECK (true);

-- Grant permissions
GRANT ALL ON dr_bio_uploads TO anon, authenticated;
GRANT ALL ON dr_bio_chats TO anon, authenticated;
GRANT USAGE ON SEQUENCE dr_bio_chats_id_seq TO anon, authenticated;