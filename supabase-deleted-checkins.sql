-- Create table to track deleted check-ins
-- This prevents deleted records from resurrecting when other devices sync

CREATE TABLE IF NOT EXISTS deleted_checkins (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    checkin_id TEXT NOT NULL UNIQUE,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_by TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_deleted_checkins_checkin_id ON deleted_checkins(checkin_id);

-- Enable Row Level Security
ALTER TABLE deleted_checkins ENABLE ROW LEVEL SECURITY;

-- Allow anonymous users to read and insert (for the sync system)
CREATE POLICY "Anyone can read deleted checkins" ON deleted_checkins
    FOR SELECT TO anon
    USING (true);

CREATE POLICY "Anyone can insert deleted checkins" ON deleted_checkins
    FOR INSERT TO anon
    WITH CHECK (true);

-- Prevent updates to maintain audit trail
CREATE POLICY "No one can update deleted checkins" ON deleted_checkins
    FOR UPDATE TO anon
    USING (false);

-- Prevent deletion to maintain audit trail
CREATE POLICY "No one can delete from deleted checkins" ON deleted_checkins
    FOR DELETE TO anon
    USING (false);

-- Optional: Clean up old deletion records after 30 days
-- This can be run periodically to keep the table small
-- DELETE FROM deleted_checkins WHERE deleted_at < NOW() - INTERVAL '30 days';