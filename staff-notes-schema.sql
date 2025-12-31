-- Create staff_notes table for Supabase
CREATE TABLE IF NOT EXISTS staff_notes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    color TEXT DEFAULT 'yellow',
    created_by TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_staff_notes_created_at ON staff_notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_notes_created_by ON staff_notes(created_by);

-- Enable Row Level Security (RLS)
ALTER TABLE staff_notes ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all authenticated users to see all notes
-- (Notes are shared among all staff members)
CREATE POLICY "Staff can view all notes" ON staff_notes
    FOR SELECT USING (auth.role() = 'authenticated');

-- Create policy to allow all authenticated users to insert notes
CREATE POLICY "Staff can insert notes" ON staff_notes
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create policy to allow all authenticated users to update notes
CREATE POLICY "Staff can update notes" ON staff_notes
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Create policy to allow all authenticated users to delete notes
CREATE POLICY "Staff can delete notes" ON staff_notes
    FOR DELETE USING (auth.role() = 'authenticated');

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_staff_notes_updated_at 
    BEFORE UPDATE ON staff_notes 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();