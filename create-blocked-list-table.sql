-- Create a table to store blocked patient IDs
-- This allows all devices to share the same blocked list

CREATE TABLE IF NOT EXISTS blocked_patient_ids (
    id TEXT PRIMARY KEY,
    blocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    blocked_by TEXT
);

-- Enable Row Level Security
ALTER TABLE blocked_patient_ids ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read the blocked list
CREATE POLICY "Anyone can read blocked IDs" ON blocked_patient_ids
    FOR SELECT USING (true);

-- Allow anyone to insert blocked IDs
CREATE POLICY "Anyone can add blocked IDs" ON blocked_patient_ids
    FOR INSERT WITH CHECK (true);

-- Create an index for faster lookups
CREATE INDEX idx_blocked_patient_ids ON blocked_patient_ids(id);