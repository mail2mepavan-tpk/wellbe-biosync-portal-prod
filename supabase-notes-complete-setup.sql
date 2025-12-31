-- COMPLETE SUPABASE NOTES SETUP
-- This script will create a fully functional notes system with proper RLS policies

-- First, drop existing table if it exists to start fresh
DROP TABLE IF EXISTS public.notes CASCADE;

-- Create the notes table
CREATE TABLE public.notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    color TEXT DEFAULT 'yellow',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Add table comment
COMMENT ON TABLE public.notes IS 'Staff notes with sticky note styling';

-- Create indexes for better performance
CREATE INDEX idx_notes_user_id ON public.notes(user_id);
CREATE INDEX idx_notes_is_deleted ON public.notes(is_deleted);
CREATE INDEX idx_notes_user_id_created_at ON public.notes(user_id, created_at DESC) WHERE is_deleted = FALSE;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_notes_updated_at
    BEFORE UPDATE ON public.notes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Anonymous users can view all notes" ON public.notes;
DROP POLICY IF EXISTS "Anonymous users can insert notes" ON public.notes;
DROP POLICY IF EXISTS "Anonymous users can update notes" ON public.notes;
DROP POLICY IF EXISTS "Anonymous users can delete notes" ON public.notes;
DROP POLICY IF EXISTS "Authenticated users can view all notes" ON public.notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON public.notes;

-- Create new policies for anonymous access (required for our auth system)
CREATE POLICY "Allow anonymous select" ON public.notes
    FOR SELECT
    USING (is_deleted = FALSE);

CREATE POLICY "Allow anonymous insert" ON public.notes
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON public.notes
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow anonymous delete" ON public.notes
    FOR DELETE
    USING (true);

-- Grant permissions to anonymous role
GRANT ALL ON public.notes TO anon;
GRANT USAGE ON SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Grant permissions to authenticated role as well
GRANT ALL ON public.notes TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Create a view for active (non-deleted) notes
CREATE OR REPLACE VIEW public.active_notes AS
SELECT 
    id,
    user_id,
    title,
    content,
    color,
    created_at,
    updated_at
FROM public.notes
WHERE is_deleted = FALSE
ORDER BY created_at DESC;

-- Grant permissions on the view
GRANT SELECT ON public.active_notes TO anon;
GRANT SELECT ON public.active_notes TO authenticated;

-- Add check constraint for valid colors
ALTER TABLE public.notes 
ADD CONSTRAINT valid_note_color 
CHECK (color IN ('yellow', 'blue', 'green', 'pink', 'purple', 'orange'));

-- Insert a test note to verify everything works
INSERT INTO public.notes (user_id, title, content, color) VALUES 
('admin', 'Test Note', 'This is a test note to verify the system works', 'yellow');

-- Verify the setup
SELECT 
    'Setup complete! Test note created with ID: ' || id as status
FROM public.notes 
WHERE title = 'Test Note' 
LIMIT 1;