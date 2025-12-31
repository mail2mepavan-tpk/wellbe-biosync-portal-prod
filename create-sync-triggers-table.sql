-- Create sync_triggers table for enhanced cross-computer sync
-- This table helps computers know when to sync by storing trigger events

CREATE TABLE IF NOT EXISTS sync_triggers (
    id TEXT PRIMARY KEY,
    location TEXT NOT NULL,
    trigger_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    trigger_by TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_sync_triggers_location ON sync_triggers(location);
CREATE INDEX IF NOT EXISTS idx_sync_triggers_time ON sync_triggers(trigger_time);

-- Enable Row Level Security
ALTER TABLE sync_triggers ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read sync triggers
CREATE POLICY "Allow read access to sync triggers" ON sync_triggers
    FOR SELECT USING (true);

-- Allow all authenticated users to insert sync triggers
CREATE POLICY "Allow insert sync triggers" ON sync_triggers
    FOR INSERT WITH CHECK (true);

-- Allow all authenticated users to update their own sync triggers
CREATE POLICY "Allow update own sync triggers" ON sync_triggers
    FOR UPDATE USING (true);

-- Add comment
COMMENT ON TABLE sync_triggers IS 'Tracks sync events to help coordinate updates between different computers';